import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateStores, rawProduct, renderWithClient } from "../helpers";

let search = "";
const replace = vi.fn((url) => {
  search = url.includes("?") ? url.split("?")[1] : "";
});
vi.mock("next/image", () => ({ default: ({ fill, priority, ...p }) => <img {...p} /> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(search),
}));
import { CatalogueView } from "@/features/products/catalogue-view";

// 30 products: ids 1-10 laptops, 11-20 beauty, 21-30 furniture; price rises with id; id 5 is out of stock.
const catalogue = Array.from({ length: 30 }, (_, i) => {
  const id = i + 1;
  return rawProduct(id, { title: `Item ${id}`, category: id <= 10 ? "laptops" : id <= 20 ? "beauty" : "furniture", price: 10 * id, rating: 3 + (id % 3) * 0.5 + (id % 2) * 0.4, stock: id === 5 ? 0 : 9, brand: id % 2 ? "Acme" : "Zed", discountPercentage: id % 4 === 0 ? 10 : 0 });
});
const ok = (json) => ({ ok: true, json: async () => json });

function stubApi({ failCatalogue = false } = {}) {
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const u = new URL(String(url));
    if (failCatalogue) return { ok: false, status: 500 };
    if (u.pathname === "/products/search") {
      const q = (u.searchParams.get("q") ?? "").toLowerCase();
      const found = catalogue.filter((p) => p.title.toLowerCase().includes(q) || p.category.includes(q));
      return ok({ products: found, total: found.length, skip: 0, limit: 0 });
    }
    const cat = u.pathname.match(/^\/products\/category\/(.+)$/);
    if (cat) {
      const list = catalogue.filter((p) => p.category === cat[1]);
      return ok({ products: list, total: list.length, skip: 0, limit: 0 });
    }
    if (u.pathname === "/products") return ok({ products: catalogue, total: 30, skip: 0, limit: 0 });
    return { ok: false, status: 404 };
  }));
}
const all = { type: "all" };
const titles = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const view = (source = all, extra = {}) => renderWithClient(<CatalogueView source={source} title="All products" {...extra} />);

beforeEach(() => {
  localStorage.clear();
  search = "";
  replace.mockClear();
  hydrateStores();
  stubApi();
});
afterEach(() => vi.unstubAllGlobals());

describe("CatalogueView: the product grid", () => {
  it("shows a loading skeleton, then 24 products per page with the total and pagination", async () => {
    view();
    expect(screen.getByLabelText("Loading products")).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("30 products")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(24);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("shows the requested page from the URL", async () => {
    search = "page=2";
    view();
    await screen.findByText("30 products");
    expect(screen.getAllByRole("article")).toHaveLength(6);
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  it("applies filters from the URL and reports the match count", async () => {
    // Prices are id x 10 USD x 84: beauty ids 12-16 cost ₹10,080 to ₹13,440, and id 17 costs ₹14,280.
    search = "category=beauty&min=10000&max=14000&stock=in";
    view();
    await screen.findByText("5 products match your filters");
    expect(titles()).toEqual(["Item 12", "Item 13", "Item 14", "Item 15", "Item 16"]);
  });

  it("filters by rating, stock and sale together", async () => {
    search = "sale=1&stock=in&rating=4";
    view();
    await screen.findByText(/match your filters/);
    const shown = screen.getAllByRole("article");
    expect(shown.length).toBeGreaterThan(0);
    for (const card of shown) expect(within(card).getByText(/% off/)).toBeInTheDocument();
    expect(titles()).not.toContain("Item 5"); // out of stock
  });

  it("sorts from the URL", async () => {
    search = "sort=price-desc";
    view();
    await screen.findByText("30 products");
    expect(titles().slice(0, 3)).toEqual(["Item 30", "Item 29", "Item 28"]);
  });

  it("writes filter, sort and page changes back to the URL and resets to page 1", async () => {
    search = "page=2";
    view();
    await screen.findByText("30 products");
    await userEvent.selectOptions(screen.getByLabelText("Sort by"), "price-asc");
    expect(replace).toHaveBeenLastCalledWith("/products?sort=price-asc", { scroll: false }); // page param dropped

    replace.mockClear();
    await userEvent.click(screen.getByLabelText(/^Beauty/));
    expect(replace).toHaveBeenLastCalledWith("/products?category=beauty", { scroll: false });

    replace.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(replace).toHaveBeenLastCalledWith("/products?page=2", { scroll: false });
  });

  it("shows removable chips and a Clear filters action", async () => {
    search = "category=laptops&sale=1";
    view();
    await screen.findByText(/match your filters/);
    const chips = screen.getByRole("list", { name: "Active filters" });
    expect(within(chips).getByRole("button", { name: "Remove filter: Laptops" })).toBeInTheDocument();
    await userEvent.click(within(chips).getByRole("button", { name: "Remove filter: On sale" }));
    expect(replace).toHaveBeenLastCalledWith("/products?category=laptops", { scroll: false });
    await userEvent.click(within(chips).getByRole("button", { name: "Clear filters" }));
    expect(replace).toHaveBeenLastCalledWith("/products", { scroll: false });
  });

  it("handles an invalid or inverted filter range without crashing", async () => {
    search = "min=900&max=100&rating=banana&sort=chaos&page=-4";
    view();
    await screen.findByText(/products? match your filters/); // the inverted range is swapped, the garbage ignored
    expect(screen.getAllByRole("article").length).toBeGreaterThan(0);
  });

  it("explains when nothing matches and offers a way out", async () => {
    search = "min=999999";
    view();
    expect(await screen.findByRole("heading", { name: "No products match these filters" })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Clear filters" }).at(-1));
    expect(replace).toHaveBeenLastCalledWith("/products", { scroll: false });
  });

  it("shows a recoverable error when the catalogue cannot be loaded", async () => {
    stubApi({ failCatalogue: true });
    view();
    expect(await screen.findByText("Couldn't load products")).toBeInTheDocument();
    stubApi();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("30 products")).toBeInTheDocument();
  });

  it("opens the filter drawer as an accessible dialog and closes it with Escape", async () => {
    view();
    await screen.findByText("30 products");
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    const dialog = screen.getByRole("dialog", { name: "Filters" });
    expect(within(dialog).getByRole("button", { name: /^Show 30 products$/ })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("lists only one category on a category page, hiding the category filter", async () => {
    view({ type: "category", category: "furniture" }, { title: "Furniture" });
    expect(await screen.findByText("10 products")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Beauty/)).not.toBeInTheDocument();
  });

  it("search with an empty query asks for input and never calls the API", async () => {
    view({ type: "search", query: "" }, { title: "Search" });
    expect(await screen.findByText("What are you looking for?")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining("/products/search"));
    expect(screen.getByRole("link", { name: "laptop" })).toHaveAttribute("href", "/search?q=laptop");
  });

  it("shows search results", async () => {
    view({ type: "search", query: "item 1" }, { title: "Results" });
    await screen.findAllByRole("article");
    expect(titles()).toContain("Item 1");
  });

  it("search with no matches explains and suggests popular searches", async () => {
    view({ type: "search", query: "zzzz" }, { title: "Results" });
    expect(await screen.findByRole("heading", { name: "No results for “zzzz”" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "smartphone" })).toBeInTheDocument();
  });
});
