import { mockResponse } from "./catalogue.js";

/**
 * Serve the DummyJSON API from the local fixture and block every other external request, so the journeys
 * are deterministic and run offline.
 */
export async function installMockApi(page) {
  // Registered first, so the more specific DummyJSON route below wins.
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
  await page.route("https://dummyjson.com/**", (route) => {
    const { status, body } = mockResponse(route.request().url());
    return route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  });
}
