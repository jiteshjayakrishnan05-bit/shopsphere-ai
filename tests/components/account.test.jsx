import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateStores, rawProduct, renderWithClient, stubProductApi } from "../helpers";
import { useAuthStore, useProfileStore, useRecentlyViewedStore, useReviewsStore } from "@/store";
import { AVATAR_MAX_BYTES } from "@/store/profile-store";

vi.mock("next/image", () => ({ default: ({ fill, priority, ...p }) => <img {...p} /> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/account", useSearchParams: () => ({ get: () => null }) }));
import { ProfileView } from "@/features/account/profile-view";
import { RecentlyViewedView } from "@/features/account/recently-viewed-view";
import { ProductReviews } from "@/features/reviews/product-reviews";
import { useAuth } from "@/hooks/use-auth";

const customer = { id: "demo-customer", name: "Demo Customer", email: "customer@shopsphere.dev", phone: "9876543210", role: "customer" };
function seed({ viewed = [] } = {}) {
  localStorage.clear();
  useAuthStore.setState({ session: { token: "t", expiresAt: Date.now() + 3600000, user: customer } });
  useProfileStore.setState({ profiles: {} });
  useRecentlyViewedStore.setState({ ids: viewed });
  useReviewsStore.setState({ reviews: [], votes: {} });
  hydrateStores();
}
const png = (name = "me.png", size = 1200, type = "image/png") => new File([new Uint8Array(size)], name, { type });
afterEach(() => vi.unstubAllGlobals());

describe("ProfileView", () => {
  it("shows the profile with initials when there is no photo", () => {
    seed();
    render(<ProfileView />);
    expect(screen.getByText("Demo Customer")).toBeInTheDocument();
    expect(screen.getByText("customer@shopsphere.dev")).toBeInTheDocument();
    expect(screen.getByText("DC")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add photo" })).toBeInTheDocument();
  });

  it("validates, saves and shows the edited name and phone, keeping the email read-only", async () => {
    seed();
    render(<ProfileView />);
    await userEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(screen.getByLabelText("Email")).toHaveAttribute("readonly");
    await userEvent.clear(screen.getByLabelText("Full name"));
    await userEvent.clear(screen.getByLabelText("Mobile number"));
    await userEvent.type(screen.getByLabelText("Mobile number"), "123");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid 10-digit mobile number.")).toBeInTheDocument();
    expect(useProfileStore.getState().profiles).toEqual({});

    await userEvent.type(screen.getByLabelText("Full name"), "Asha Rao");
    await userEvent.clear(screen.getByLabelText("Mobile number"));
    await userEvent.type(screen.getByLabelText("Mobile number"), "98765 11111");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Profile saved in this browser.")).toBeInTheDocument();
    expect(useProfileStore.getState().profiles["demo-customer"]).toEqual({ name: "Asha Rao", phone: "9876511111" });
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("AR")).toBeInTheDocument();
  });

  it("uploads a profile photo and can remove it", async () => {
    seed();
    render(<ProfileView />);
    await userEvent.upload(screen.getByLabelText("Upload profile photo"), png());
    const img = await screen.findByRole("img", { name: "Your profile photo" });
    expect(img.getAttribute("src")).toMatch(/^data:image\/png;base64,/);
    expect(screen.getByRole("button", { name: "Change photo" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(screen.queryByRole("img", { name: "Your profile photo" })).not.toBeInTheDocument();
    expect(useProfileStore.getState().profiles["demo-customer"].avatar).toBeNull();
  });

  it("rejects unsafe file types and oversized images", async () => {
    seed();
    render(<ProfileView />);
    const input = screen.getByLabelText("Upload profile photo");
    await userEvent.upload(input, new File(["<svg onload=alert(1)>"], "evil.svg", { type: "image/svg+xml" }), { applyAccept: false });
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose a PNG, JPEG or WebP image.");
    await userEvent.upload(input, png("big.png", AVATAR_MAX_BYTES + 1));
    expect(await screen.findByRole("alert")).toHaveTextContent("under 150 KB");
    expect(useProfileStore.getState().profiles).toEqual({});
  });

  it("applies profile edits everywhere the signed-in user is read, including new reviews", async () => {
    seed();
    function Probe() {
      const { user } = useAuth();
      return <p data-testid="who">{user?.name}</p>;
    }
    render(<><Probe /><ProductReviews product={{ id: 77, raw: {} }} /></>);
    expect(screen.getByTestId("who")).toHaveTextContent("Demo Customer");
    useProfileStore.getState().saveProfile("demo-customer", { name: "Asha Rao" });
    await waitFor(() => expect(screen.getByTestId("who")).toHaveTextContent("Asha Rao"));
    await userEvent.click(screen.getByLabelText("5 stars", { exact: true }));
    await userEvent.type(screen.getByLabelText("Your review"), "Wonderful and works well");
    await userEvent.click(screen.getByRole("button", { name: "Submit review" }));
    expect(useReviewsStore.getState().reviews[0].authorName).toBe("Asha Rao");
  });
});

describe("RecentlyViewedView", () => {
  it("shows the full history, most recent first, and drops products that no longer exist", async () => {
    seed({ viewed: [5, 3, 9, 1] });
    stubProductApi({ 1: rawProduct(1), 3: rawProduct(3), 5: rawProduct(5), 9: "404" });
    renderWithClient(<RecentlyViewedView />);
    await screen.findByText("3 products");
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Product 5", "Product 3", "Product 1"]);
  });

  it("shows an empty state", async () => {
    seed();
    stubProductApi({});
    renderWithClient(<RecentlyViewedView />);
    expect(await screen.findByText("Nothing viewed yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse products" })).toHaveAttribute("href", "/products");
  });

  it("clears the history only after confirming", async () => {
    seed({ viewed: [1, 2] });
    stubProductApi({ 1: rawProduct(1), 2: rawProduct(2) });
    renderWithClient(<RecentlyViewedView />);
    await userEvent.click(await screen.findByRole("button", { name: "Clear history" }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    expect(useRecentlyViewedStore.getState().ids).toEqual([1, 2]);
    await userEvent.click(screen.getByRole("button", { name: "Clear history" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, clear it" }));
    expect(useRecentlyViewedStore.getState().ids).toEqual([]);
    expect(await screen.findByText("Nothing viewed yet")).toBeInTheDocument();
  });
});
