import { describe, it, expect } from "vitest";
import { CATALOGUE, CATEGORIES, mockResponse } from "../e2e/fixtures/catalogue.js";
import { normalizeProduct, normalizeProductList } from "@/services/api/normalize-product";
import { filterProducts, sortProducts } from "@/features/products/catalogue-filter";
import { getVariantConfig } from "@/features/products/variants";
import { respondToMessage } from "@/services/assistant/assistant-service";
import { emptyContext } from "@/services/assistant/conversation-service";
import { getRecommendations } from "@/services/recommendation/recommendation-service";
import { STRATEGY } from "@/services/recommendation/recommendation-strategies";
import { formatPrice } from "@/lib/formatters";

/**
 * The browser journeys run against this mock instead of the live API. These tests prove the mock is valid for the
 * app's own data pipeline and that the facts each journey depends on are true, so a journey cannot fail on bad data.
 */
const get = (path) => mockResponse(`https://dummyjson.com${path}`);
const products = normalizeProductList(get("/products?limit=0").body).products;
const byTitle = (t) => products.find((p) => p.title === t);

describe("mock DummyJSON API", () => {
  it("returns data the app's normaliser accepts for every endpoint", () => {
    expect(normalizeProductList(get("/products?limit=0").body).products).toHaveLength(60);
    expect(() => CATALOGUE.map(normalizeProduct)).not.toThrow();
    expect(get("/products/categories").body).toHaveLength(10);
    expect(CATEGORIES.every((c) => c.slug && c.name)).toBe(true);
  });
  it("pages like the real API", () => {
    expect(get("/products?limit=8&sortBy=rating&order=desc").body.products.map((p) => p.rating)).toEqual([...CATALOGUE].map((p) => p.rating).sort((a, b) => b - a).slice(0, 8));
    expect(get("/products?limit=24&skip=24").body.products).toHaveLength(24);
    expect(get("/products?limit=24&skip=48").body.products).toHaveLength(12);
    expect(get("/products?limit=0").body.products).toHaveLength(60);
  });
  it("serves a single product and a 404 for an unknown one", () => {
    expect(get("/products/1").body.title).toBe("Aster One");
    expect(get("/products/99999")).toMatchObject({ status: 404 });
  });
  it("searches and lists by category", () => {
    expect(get("/products/search?q=phone&limit=0").body.products.length).toBeGreaterThanOrEqual(8);
    expect(get("/products/search?q=zzzqq&limit=0").body.products).toEqual([]);
    expect(get("/products/category/furniture?limit=0").body.products).toHaveLength(6);
    expect(get("/nope")).toMatchObject({ status: 404 });
  });
  it("has unique ids, valid images and enough products per category", () => {
    expect(new Set(CATALOGUE.map((p) => p.id)).size).toBe(60);
    expect(CATALOGUE.every((p) => p.thumbnail.startsWith("data:image/svg+xml;base64,"))).toBe(true);
    for (const c of CATEGORIES) expect(CATALOGUE.filter((p) => p.category === c.slug).length).toBeGreaterThanOrEqual(4);
  });
});

describe("facts the journeys rely on", () => {
  it("has an out-of-stock and a low-stock phone", () => {
    expect(byTitle("Dune Lite")).toMatchObject({ inStock: false });
    expect(byTitle("Dune Ultra")).toMatchObject({ stock: 3, inStock: true });
  });
  it("shows prices the journeys expect", () => {
    expect(formatPrice(byTitle("Aster One").price)).toBe("₹10,080");
    expect(formatPrice(byTitle("Boreal X").price)).toBe("₹21,000");
  });
  it("answers the assistant journeys exactly as the specs expect", async () => {
    const ask = (text, context = emptyContext()) => respondToMessage({ text, context, catalogue: products });
    let r = await ask("Show me smartphones under 30000 rupees");
    expect(r.message.text).toBe("I found 4 smartphones under ₹30,000, best rated first.");
    expect(r.message.productIds.map((id) => byTitle("Boreal X").id === id)).toEqual([true, false, false, false]); // best rated first
    r = await ask("Show me something cheaper", r.context);
    expect(r.message.text).toBe("I found 2 smartphones under ₹18,059, best rated first.");
    r = await ask("Something with better ratings", r.context);
    expect(r.message.text).toContain("rated 4★ or more");
    r = await ask("Show me more like the first one", r.context);
    expect(r.message.text).toBe("Here are products similar to Aster Two.");
    r = await ask("Never mind, show me headphones instead", r.context);
    expect(r.message.text).toMatch(/^I found 3 headphones under ₹18,059/);
    expect((await ask("Headphones under 5000 with good ratings")).message.productIds).toHaveLength(2);
    expect((await ask("Sunglasses in blue")).message.text).toMatch(/^I found 5 sunglasses in blue/);
    expect((await ask("Show me laptops below 60k")).message.productIds).toHaveLength(2);
    expect((await ask("what is the meaning of life")).message.productIds).toEqual([]);
  });
  it("supports the catalogue filter journey", () => {
    const base = { categories: [], brands: [], minPrice: null, maxPrice: null, minRating: null, stock: "all", onSale: false };
    const inRange = filterProducts(products, { ...base, minPrice: 10000, maxPrice: 30000 });
    expect(inRange.length).toBeGreaterThan(3);
    const sorted = sortProducts(inRange, "price-asc").map((p) => p.price);
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
  });
  it("has colour options for sunglasses, with Blue unavailable only on id 26", () => {
    const blue = (id) => getVariantConfig(byTitle(CATALOGUE.find((p) => p.id === id).title)).options.find((o) => o.value === "Blue").available;
    expect([25, 26, 27, 28, 29, 30].map(blue)).toEqual([true, false, true, true, true, true]);
  });
  it("gives every recommendation journey something to show", async () => {
    const signals = { viewedIds: [10, 9], wishlistIds: [], cartProductIds: [], purchasedProductIds: [], searchTerms: [] };
    for (const strategy of [STRATEGY.trending, STRATEGY.personalized, STRATEGY.becauseViewed]) {
      expect((await getRecommendations({ strategy, catalogue: products, signals, limit: 4 })).items.length, strategy).toBeGreaterThan(0);
    }
    const fbt = await getRecommendations({ strategy: STRATEGY.frequentlyBoughtTogether, catalogue: products, signals, seed: byTitle("Atlas Air 13"), limit: 4 });
    expect(fbt.items.length).toBeGreaterThan(0);
    const cart = await getRecommendations({ strategy: STRATEGY.cart, catalogue: products, signals: { ...signals, cartProductIds: [9] }, limit: 4 });
    expect(cart.items.length).toBeGreaterThan(0);
  });
});
