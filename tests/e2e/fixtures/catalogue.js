/**
 * Deterministic mock of the DummyJSON catalogue for the browser tests.
 * 60 products in 10 categories, shaped like the real API. Prices are USD (the app shows INR at 84 per USD).
 * Images are inline SVG data URIs, so no test depends on an external image host.
 *
 * Facts the journeys rely on (verified by tests/unit/e2e-fixtures.test.js):
 *  - smartphones 1-8: ids 1-4 cost under ₹30,000; id 7 is out of stock; id 8 has 3 left
 *  - mobile-accessories 15-18 are headphones/earbuds/headset/earphones, 19-24 are not
 *  - sunglasses 25-30 support colour options; Blue is unavailable only for id 26
 */
const svg = (label, hue) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${hue},40%,88%)"/><text x="200" y="210" font-size="26" text-anchor="middle" fill="#1b2430" font-family="sans-serif">${label}</text></svg>`,
  ).toString("base64")}`;

// [id, title, category, priceUSD, rating, tags, brand, stock]
const ROWS = [
  [1, "Aster One", "smartphones", 120, 4.1, ["phone"], "Aster", 25],
  [2, "Aster Two", "smartphones", 180, 4.5, ["phone"], "Aster", 25],
  [3, "Boreal X", "smartphones", 250, 4.7, ["phone"], "Boreal", 25],
  [4, "Boreal Pro", "smartphones", 320, 4.0, ["phone"], "Boreal", 25],
  [5, "Cobalt S", "smartphones", 399, 4.8, ["phone"], "Cobalt", 25],
  [6, "Cobalt Max", "smartphones", 480, 4.3, ["phone"], "Cobalt", 25],
  [7, "Dune Lite", "smartphones", 600, 3.9, ["phone"], "Dune", 0],
  [8, "Dune Ultra", "smartphones", 700, 4.9, ["phone"], "Dune", 3],
  [9, "Atlas Air 13", "laptops", 450, 4.4, ["laptop"], "Atlas", 25],
  [10, "Atlas Pro 14", "laptops", 600, 4.6, ["laptop"], "Atlas", 25],
  [11, "Basalt 15", "laptops", 750, 4.2, ["laptop"], "Basalt", 25],
  [12, "Basalt Studio", "laptops", 900, 4.7, ["laptop"], "Basalt", 25],
  [13, "Cinder Max", "laptops", 1100, 4.5, ["laptop"], "Cinder", 25],
  [14, "Cinder Ultra", "laptops", 1500, 4.8, ["laptop"], "Cinder", 25],
  [15, "Pulse Wireless Headphones", "mobile-accessories", 40, 4.6, ["headphones", "wireless"], "Pulse", 25],
  [16, "Nimbus Earbuds", "mobile-accessories", 25, 4.2, ["earbuds"], "Nimbus", 25],
  [17, "Studio Headset Pro", "mobile-accessories", 90, 4.8, ["headset"], "Studio", 25],
  [18, "Echo Earphones", "mobile-accessories", 15, 3.8, ["earphones"], "Echo", 25],
  [19, "Volt Fast Charger", "mobile-accessories", 12, 4.4, ["charger"], "Volt", 25],
  [20, "Power Bank 20k", "mobile-accessories", 30, 4.5, ["power bank"], "Volt", 25],
  [21, "Clear Phone Case", "mobile-accessories", 8, 4.0, ["case"], "Clearly", 25],
  [22, "Braided Cable Pack", "mobile-accessories", 6, 4.1, ["cable"], "Volt", 25],
  [23, "Wireless Charger Pad", "mobile-accessories", 22, 4.3, ["charger"], "Volt", 25],
  [24, "Screen Guard Duo", "mobile-accessories", 5, 3.9, ["screen"], "Clearly", 25],
  [25, "Ridge Aviator", "sunglasses", 20, 4.1, ["sunglasses"], "Ridge", 25],
  [26, "Ridge Round", "sunglasses", 30, 4.2, ["sunglasses"], "Ridge", 25],
  [27, "Sable Wayfarer", "sunglasses", 40, 4.3, ["sunglasses"], "Sable", 25],
  [28, "Sable Sport", "sunglasses", 55, 4.4, ["sunglasses"], "Sable", 25],
  [29, "Tern Classic", "sunglasses", 65, 4.5, ["sunglasses"], "Tern", 25],
  [30, "Tern Cat-Eye", "sunglasses", 80, 4.5, ["sunglasses"], "Tern", 25],
  [31, "Glow Lipstick Red", "beauty", 14, 4.4, ["lipstick"], "Glow", 25],
  [32, "Glow Mascara", "beauty", 12, 4.1, ["mascara"], "Glow", 25],
  [33, "Silk Foundation", "beauty", 28, 4.3, ["foundation"], "Silk", 25],
  [34, "Rose Palette", "beauty", 35, 4.6, ["palette"], "Rose", 25],
  [35, "Velvet Blush", "beauty", 16, 4.2, ["blush"], "Velvet", 25],
  [36, "Dew Primer", "beauty", 21, 4.0, ["primer"], "Dew", 25],
  [37, "Ember Eau de Parfum", "fragrances", 70, 4.7, ["perfume"], "Ember", 25],
  [38, "Mist Cologne", "fragrances", 45, 4.1, ["cologne"], "Mist", 25],
  [39, "Oud Noir", "fragrances", 120, 4.8, ["perfume"], "Oud", 25],
  [40, "Citrus Splash", "fragrances", 38, 4.0, ["perfume"], "Citrus", 25],
  [41, "Amber Night", "fragrances", 85, 4.5, ["perfume"], "Amber", 25],
  [42, "Linen Breeze", "fragrances", 33, 4.2, ["perfume"], "Linen", 25],
  [43, "Oak Coffee Table", "furniture", 180, 4.3, ["table"], "Oakley", 25],
  [44, "Linen Sofa", "furniture", 620, 4.6, ["sofa"], "Oakley", 25],
  [45, "Teak Chair", "furniture", 140, 4.4, ["chair"], "Teakwood", 25],
  [46, "Walnut Shelf", "furniture", 95, 4.1, ["shelf"], "Walnut", 25],
  [47, "Cedar Bed Frame", "furniture", 540, 4.5, ["bed"], "Cedar", 25],
  [48, "Pine Desk", "furniture", 260, 4.2, ["desk"], "Pine", 25],
  [49, "Calm Moisturiser", "skin-care", 18, 4.4, ["moisturiser"], "Calm", 25],
  [50, "Dew Serum", "skin-care", 32, 4.6, ["serum"], "Dew", 25],
  [51, "Clay Face Mask", "skin-care", 14, 4.0, ["mask"], "Clay", 25],
  [52, "Sun Shield SPF 50", "skin-care", 20, 4.5, ["sunscreen"], "Sun", 25],
  [53, "Marigold Dress", "womens-dresses", 48, 4.3, ["dress"], "Marigold", 25],
  [54, "Indigo Dress", "womens-dresses", 55, 4.5, ["dress"], "Indigo", 25],
  [55, "Coral Dress", "womens-dresses", 42, 4.1, ["dress"], "Coral", 25],
  [56, "Ivory Gown", "womens-dresses", 110, 4.7, ["gown"], "Ivory", 25],
  [57, "Oxford Shirt", "mens-shirts", 30, 4.2, ["shirt"], "Oxford", 25],
  [58, "Linen Shirt", "mens-shirts", 36, 4.4, ["shirt"], "Linen", 25],
  [59, "Check Shirt", "mens-shirts", 28, 4.0, ["shirt"], "Check", 25],
  [60, "Denim Shirt", "mens-shirts", 44, 4.5, ["shirt"], "Denim", 25],
];

export const CATEGORIES = [...new Set(ROWS.map((r) => r[2]))].map((slug) => ({ slug, name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), url: `https://dummyjson.com/products/category/${slug}` }));

export const CATALOGUE = ROWS.map(([id, title, category, price, rating, tags, brand, stock]) => ({
  id,
  title,
  description: `${title} is a well made ${category.replace(/-/g, " ")} item for everyday use.`,
  category,
  price,
  discountPercentage: (id % 4) * 5,
  rating,
  stock,
  tags,
  brand,
  sku: `MOCK-${String(id).padStart(3, "0")}`,
  weight: 2 + (id % 5),
  dimensions: { width: 10.5, height: 20.25, depth: 5 },
  warrantyInformation: "1 year warranty",
  shippingInformation: "Ships in 1-2 business days",
  availabilityStatus: stock === 0 ? "Out of Stock" : stock <= 5 ? "Low Stock" : "In Stock",
  reviews: [
    { rating: 5, comment: "Great quality and fast delivery", date: "2026-10-01T10:00:00.000Z", reviewerName: "Alex M.", reviewerEmail: "alex@example.com" },
    { rating: 4, comment: "Good value for the price", date: "2026-10-05T10:00:00.000Z", reviewerName: "Sam R.", reviewerEmail: "sam@example.com" },
  ],
  returnPolicy: "30 days return policy",
  minimumOrderQuantity: 1,
  meta: { createdAt: `2026-0${1 + (id % 9)}-15T09:00:00.000Z`, updatedAt: "2026-10-01T00:00:00.000Z" },
  images: [svg(title, (id * 37) % 360), svg(`${title} (2)`, (id * 37 + 40) % 360)],
  thumbnail: svg(title, (id * 37) % 360),
}));

/**
 * Answer a DummyJSON request the way the real API does (paged lists, limit=0 for everything, search, category,
 * single product, categories). Pure, so it can be unit-tested without a browser.
 * @returns {{status: number, body: unknown}}
 */
export function mockResponse(urlString) {
  const url = new URL(urlString);
  const path = url.pathname;
  const q = url.searchParams;
  const page = (list) => {
    const limit = Number(q.get("limit") ?? 30);
    const skip = Number(q.get("skip") ?? 0);
    return { products: limit === 0 ? list.slice(skip) : list.slice(skip, skip + limit), total: list.length, skip, limit };
  };

  if (path === "/products/categories") return { status: 200, body: CATEGORIES };
  if (path === "/products/search") {
    const term = String(q.get("q") ?? "").toLowerCase();
    return { status: 200, body: page(CATALOGUE.filter((p) => `${p.title} ${p.description} ${p.category} ${p.tags.join(" ")}`.toLowerCase().includes(term))) };
  }
  const category = path.match(/^\/products\/category\/(.+)$/);
  if (category) return { status: 200, body: page(CATALOGUE.filter((p) => p.category === decodeURIComponent(category[1]))) };
  const one = path.match(/^\/products\/(\d+)$/);
  if (one) {
    const product = CATALOGUE.find((p) => p.id === Number(one[1]));
    return product ? { status: 200, body: product } : { status: 404, body: { message: `Product with id '${one[1]}' not found` } };
  }
  if (path === "/products") {
    const sortBy = q.get("sortBy");
    const dir = q.get("order") === "desc" ? -1 : 1;
    const list = sortBy ? [...CATALOGUE].sort((a, b) => (a[sortBy] > b[sortBy] ? dir : a[sortBy] < b[sortBy] ? -dir : a.id - b.id)) : CATALOGUE;
    return { status: 200, body: page(list) };
  }
  return { status: 404, body: { message: "Not found" } };
}
