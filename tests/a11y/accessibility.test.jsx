import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { audit } from "./audit";
import { cartItem, hydrateStores, rawProduct, renderWithClient } from "../helpers";
import { normalizeProduct } from "@/services/api/normalize-product";
import { useAdminProductsStore, useAssistantStore, useAuthStore, useCartStore, useCheckoutStore, useCompareStore, useOrdersStore, useProfileStore, useRecAnalyticsStore, useRecentlyViewedStore, useReviewsStore, useWishlistStore } from "@/store";
import { initialAdminState } from "@/store/admin-products-store";
import { emptyContext } from "@/services/assistant/conversation-service";
import seedOrders from "@/data/orders.json";

// Keep the real payment rules but skip the artificial processing delay.
vi.mock("@/features/checkout/mock-payment", async (orig) => {
  const actual = await orig();
  return { ...actual, simulatePayment: (m, d) => actual.simulatePayment(m, d, { delayMs: 0 }) };
});
vi.mock("next/image", () => ({ default: ({ fill, priority, ...p }) => <img {...p} /> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/admin/products", useSearchParams: () => ({ get: () => null, getAll: () => [] }) }));

import { LoginForm } from "@/features/auth/login-form";
import { RegisterForm } from "@/features/auth/register-form";
import { AuthCard } from "@/components/common/auth-card";
import { ProductCard } from "@/components/products/product-card";
import { QuickView } from "@/components/products/quick-view";
import { FilterPanel } from "@/features/products/filter-panel";
import { ActiveFilters } from "@/features/products/active-filters";
import { Pagination } from "@/features/products/pagination";
import { SortSelect } from "@/features/products/sort-select";
import { FilterDrawer } from "@/features/products/filter-drawer";
import { CatalogueView } from "@/features/products/catalogue-view";
import { SearchBox } from "@/components/navigation/search-box";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProductDetail } from "@/features/products/product-detail";
import { CartView } from "@/features/cart/cart-view";
import { WishlistView } from "@/features/wishlist/wishlist-view";
import { CompareView } from "@/features/compare/compare-view";
import { CheckoutFlow } from "@/features/checkout/checkout-flow";
import { OrdersView } from "@/features/orders/orders-view";
import { OrderDetail } from "@/features/orders/order-detail";
import { AddressesView } from "@/features/account/addresses-view";
import { ProfileView } from "@/features/account/profile-view";
import { RecentlyViewedView } from "@/features/account/recently-viewed-view";
import { AssistantWidget } from "@/features/ai-assistant/assistant-widget";
import { ProductReviews } from "@/features/reviews/product-reviews";
import { MyReviewsView } from "@/features/reviews/my-reviews-view";
import { PreferencesView } from "@/features/recommendations/preferences-view";
import { AdminShell } from "@/features/admin/admin-shell";
import { OverviewView } from "@/features/admin/overview-view";
import { AdminProductsView } from "@/features/admin/products-view";
import { AdminProductEditor } from "@/features/admin/product-editor";
import { AdminCategoriesView } from "@/features/admin/categories-view";
import { AdminOrdersView } from "@/features/admin/orders-view";
import { AnalyticsView } from "@/features/admin/analytics-view";
import { AdminReviewsView } from "@/features/admin/admin-reviews-view";
import { ErrorState } from "@/components/feedback/error-state";

const ok = (json) => ({ ok: true, json: async () => json });
const catalogue = Array.from({ length: 12 }, (_, i) => rawProduct(i + 1, { title: `Item ${i + 1}`, category: ["laptops", "beauty", "sunglasses"][i % 3], price: 10 + i, stock: i === 2 ? 0 : 9, brand: i % 2 ? "Acme" : "Zed", tags: ["a", "b"] }));
const categories = [{ slug: "laptops", name: "Laptops" }, { slug: "beauty", name: "Beauty" }, { slug: "sunglasses", name: "Sunglasses" }];
const customer = { id: "demo-customer", name: "Demo Customer", email: "customer@shopsphere.dev", phone: "9876543210", role: "customer" };
const admin = { id: "demo-admin", name: "Demo Admin", email: "admin@shopsphere.dev", role: "admin" };
const card = normalizeProduct(catalogue[0]);

function seed(user = customer) {
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ session: user ? { token: "t", expiresAt: Date.now() + 3600000, user } : null });
  useCartStore.setState({ items: [cartItem(1, 2, { price: 840 }), cartItem(2, 1, { price: 924 })], savedForLater: [cartItem(4, 1)], couponCode: null });
  useWishlistStore.setState({ ids: [1, 2] });
  useCompareStore.setState({ ids: [1, 2] });
  useRecentlyViewedStore.setState({ ids: [1, 2] });
  useOrdersStore.setState({ orders: seedOrders });
  useCheckoutStore.setState({ step: 0, data: { ownerId: user?.id } });
  useRecAnalyticsStore.setState({ stats: { trending: { impressions: 5, clicks: 2, addToCarts: 1 } } });
  useAdminProductsStore.setState(initialAdminState());
  useAssistantStore.setState({ open: false, messages: [], context: emptyContext() });
  useProfileStore.setState({ profiles: {} });
  useReviewsStore.setState({ reviews: [{ id: "r1", productId: 1, userId: "demo-customer", authorName: "Demo Customer", rating: 5, text: "Works nicely for me every day", createdAt: "2026-11-01T00:00:00Z", helpful: 2, notHelpful: 0 }], votes: {} });
  hydrateStores();
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const u = String(url);
    if (u.includes("/products/categories")) return ok(categories);
    if (u.includes("/products/search")) return ok({ products: [], total: 0, skip: 0, limit: 0 });
    if (/\/products\?/.test(u) && !u.includes("/products/")) return ok({ products: catalogue, total: catalogue.length, skip: 0, limit: 0 });
    const m = u.match(/\/products\/(\d+)/);
    const p = m && catalogue.find((x) => x.id === Number(m[1]));
    return p ? ok(p) : { ok: false, status: 404 };
  }));
}
afterEach(() => vi.unstubAllGlobals());

async function expectClean(container) {
  expect(await audit(container)).toEqual([]);
}

describe("accessibility audit (axe-core, WCAG 2.2 AA + best practice)", () => {
  describe("authentication", () => {
    it("login", async () => { seed(null); const { container } = render(<AuthCard title="Sign in"><LoginForm /></AuthCard>); await expectClean(container); });
    it("register, with validation errors showing", async () => {
      seed(null);
      const { container } = render(<AuthCard title="Create your account"><RegisterForm /></AuthCard>);
      await userEvent.click(screen.getByRole("button", { name: "Create account" }));
      await screen.findByText("Enter your full name.");
      await expectClean(container);
    });
  });

  describe("catalogue", () => {
    it("product card", async () => { seed(); const { container } = render(<ul><li><ProductCard product={card} reason="Trending right now" /></li></ul>); await expectClean(container); });
    it("quick view dialog", async () => { seed(); const { baseElement } = render(<QuickView product={card} hasOptions={false} canAdd atLimit={false} onAdd={() => {}} onClose={() => {}} />); await expectClean(baseElement); });
    it("filters, chips, sort and pagination", async () => {
      seed();
      const facets = { categories: [{ value: "laptops", count: 3 }], brands: [{ value: "Acme", count: 2 }], priceBounds: { min: 0, max: 100 } };
      const params = { q: "", categories: ["laptops"], brands: ["Acme"], minPrice: 100, maxPrice: 900, minRating: 4, stock: "in", onSale: true, sort: "relevance", page: 2 };
      const { container } = render(<div><FilterPanel facets={facets} params={params} onChange={() => {}} /><ActiveFilters params={params} onChange={() => {}} onClear={() => {}} /><SortSelect value="relevance" onChange={() => {}} /><Pagination page={2} pageCount={9} onChange={() => {}} /></div>);
      await expectClean(container);
    });
    it("filter drawer dialog", async () => { seed(); const { baseElement } = render(<FilterDrawer open onClose={() => {}} resultCount={4}><p>filters</p></FilterDrawer>); await expectClean(baseElement); });
    it("search box with suggestions open", async () => {
      seed();
      const { container } = renderWithClient(<SearchBox />);
      await userEvent.click(screen.getByRole("combobox"));
      await screen.findByRole("listbox");
      await expectClean(container);
    });
    it("site header and footer", async () => {
      seed();
      const { container } = renderWithClient(<div><SiteHeader /><SiteFooter /></div>);
      await screen.findByRole("button", { name: /Demo|Account/ });
      await expectClean(container);
    });
  });

  describe("product page", () => {
    it("detail page with reviews, gallery and delivery estimate", async () => {
      seed();
      const { container } = renderWithClient(<ProductDetail id="1" />);
      await screen.findByRole("heading", { level: 1, name: "Item 1" });
      await expectClean(container);
    });
    it("reviews with the form open", async () => {
      seed();
      useReviewsStore.setState({ reviews: [], votes: {} });
      const { container } = render(<ProductReviews product={{ id: 1, raw: { reviews: [{ rating: 4, comment: "Good value overall", reviewerName: "Sam", date: "2026-01-01T00:00:00Z" }] } }} />);
      await expectClean(container);
    });
  });

  describe("shopping", () => {
    it("cart", async () => { seed(); const { container } = renderWithClient(<CartView />); await screen.findAllByText("Product 1"); await expectClean(container); });
    it("wishlist", async () => { seed(); const { container } = renderWithClient(<WishlistView />); await screen.findAllByText("Item 1"); await expectClean(container); });
    it("compare table", async () => { seed(); const { container } = renderWithClient(<CompareView />); await screen.findAllByText("Item 1"); await expectClean(container); });
  });

  describe("checkout", () => {
    it("customer step", async () => { seed(); const { container } = renderWithClient(<CheckoutFlow />); await screen.findByRole("heading", { name: "Customer" }); await expectClean(container); });
    it("address step", async () => {
      seed();
      useCheckoutStore.setState({ step: 1, data: { ownerId: "demo-customer", customer: { name: "A B", email: "a@b.co", phone: "9876543210" } } });
      const { container } = renderWithClient(<CheckoutFlow />);
      await screen.findByRole("heading", { name: "Address" });
      await expectClean(container);
    });
    it("payment step with a failure message", async () => {
      seed();
      useCheckoutStore.setState({ step: 4, data: { ownerId: "demo-customer", customer: { name: "A B", email: "a@b.co", phone: "9876543210" }, address: { address: "12 Anna Salai", city: "Chennai", state: "TN", pincode: "600002", country: "India" }, deliveryId: "standard" } });
      const { container } = renderWithClient(<CheckoutFlow />);
      await screen.findByRole("heading", { name: "Payment" });
      await userEvent.click(screen.getByRole("radio", { name: /ending 0002/ }));
      await userEvent.click(screen.getByRole("button", { name: /Pay .* \(test\)/ }));
      await screen.findByRole("alert");
      await expectClean(container);
    });
  });

  describe("account and orders", () => {
    it("orders list", async () => { seed(); const { container } = render(<OrdersView />); await expectClean(container); });
    it("order tracking timeline", async () => { seed(); const { container } = render(<OrderDetail id="SS-20261110-DEMO4" />); await expectClean(container); });
    it("addresses", async () => { seed(); const { container } = render(<AddressesView />); await userEvent.click(screen.getByRole("button", { name: "Add new address" })); await expectClean(container); });
    it("my reviews", async () => { seed(); const { container } = renderWithClient(<MyReviewsView />); await screen.findByRole("link", { name: /Item 1/ }); await expectClean(container); });
    it("recommendation preferences", async () => { seed(); const { container } = renderWithClient(<PreferencesView />); await screen.findByRole("heading", { name: "Typical price range" }); await expectClean(container); });
  });

  describe("profile, history and the catalogue page", () => {
    it("profile with the edit form open and a validation error", async () => {
      seed();
      const { container } = render(<ProfileView />);
      await userEvent.click(screen.getByRole("button", { name: "Edit profile" }));
      await userEvent.clear(screen.getByLabelText("Full name"));
      await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
      await screen.findByText("Enter your full name.");
      await expectClean(container);
    });
    it("recently viewed history", async () => { seed(); const { container } = renderWithClient(<RecentlyViewedView />); await screen.findByText(/products?$/); await expectClean(container); });
    it("the full catalogue page with filters, chips, sort, grid and pagination", async () => {
      seed();
      const { container } = renderWithClient(<CatalogueView source={{ type: "all" }} title="All products" />);
      await screen.findAllByRole("article");
      await expectClean(container);
    });
    it("search page with no results", async () => {
      seed();
      const { container } = renderWithClient(<CatalogueView source={{ type: "search", query: "zzzzzz" }} title="Results" />);
      await screen.findByRole("heading", { name: /No results for/ });
      await expectClean(container);
    });
  });

  describe("shopping assistant", () => {
    it("open panel with a conversation", async () => {
      seed();
      const { baseElement } = renderWithClient(<AssistantWidget />);
      await userEvent.click(await screen.findByRole("button", { name: "Open shopping assistant" }));
      await userEvent.type(await screen.findByLabelText("Message the shopping assistant"), "laptops{Enter}");
      await screen.findByRole("list", { name: "Suggested products" });
      await userEvent.click(screen.getByRole("button", { name: "About this assistant" }));
      await expectClean(baseElement);
    });
  });

  describe("administrator screens", () => {
    it("shell with overview", async () => { seed(admin); const { container } = renderWithClient(<AdminShell><OverviewView /></AdminShell>); await screen.findByRole("heading", { name: "Dashboard overview" }); await expectClean(container); });
    it("products table", async () => { seed(admin); const { container } = renderWithClient(<AdminProductsView />); await screen.findByRole("table", { name: "Products" }); await expectClean(container); });
    it("product editor", async () => { seed(admin); const { container } = renderWithClient(<AdminProductEditor />); await screen.findByRole("button", { name: "Create product" }); await userEvent.click(screen.getByRole("button", { name: "Create product" })); await expectClean(container); });
    it("categories", async () => { seed(admin); const { container } = renderWithClient(<AdminCategoriesView />); await screen.findByRole("list", { name: "Categories" }); await expectClean(container); });
    it("orders table", async () => { seed(admin); const { container } = render(<AdminOrdersView />); await expectClean(container); });
    it("analytics", async () => { seed(admin); const { container } = render(<AnalyticsView />); await expectClean(container); });
    it("review moderation", async () => { seed(admin); const { container } = render(<AdminReviewsView />); await expectClean(container); });
  });

  describe("feedback states", () => {
    it("error state", async () => { const { container } = render(<ErrorState title="Oops" message="Something failed" onRetry={() => {}} />); await expectClean(container); });
  });
});
