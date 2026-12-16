import { describe, it, expect, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { cartItem } from "../helpers";
import { useCartStore, useWishlistStore } from "@/store";
import { StoreHydrator } from "@/providers/store-hydrator";

/** Another browser tab changes saved data; this tab must pick it up without a reload (PRD: multiple tabs). */
const savedCart = (items) => JSON.stringify({ state: { items, savedForLater: [], couponCode: null }, version: 2 });
const fromAnotherTab = (key) => window.dispatchEvent(new StorageEvent("storage", { key }));

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ items: [], savedForLater: [], couponCode: null });
  useWishlistStore.setState({ ids: [] });
});

describe("StoreHydrator: cross-tab synchronisation", () => {
  it("updates a store when another tab changes its saved data", async () => {
    render(<StoreHydrator />);
    expect(useCartStore.getState().items).toEqual([]);
    localStorage.setItem("shopsphere-cart", savedCart([cartItem(1, 2)]));
    fromAnotherTab("shopsphere-cart");
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(useCartStore.getState().items[0]).toMatchObject({ productId: 1, quantity: 2 });
  });

  it("only refreshes the store whose data changed", async () => {
    render(<StoreHydrator />);
    useWishlistStore.setState({ ids: [7] }); // this tab's own unsaved-looking state must not be disturbed
    localStorage.setItem("shopsphere-cart", savedCart([cartItem(2, 1)]));
    fromAnotherTab("shopsphere-cart");
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(useWishlistStore.getState().ids).toEqual([7]);
  });

  it("ignores storage changes that belong to other sites or unknown keys", async () => {
    render(<StoreHydrator />);
    localStorage.setItem("shopsphere-cart", savedCart([cartItem(3, 1)]));
    fromAnotherTab("some-other-key");
    fromAnotherTab(null); // a clear() from another tab carries no key
    await new Promise((r) => setTimeout(r, 20));
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("stops listening when the app unmounts", async () => {
    const { unmount } = render(<StoreHydrator />);
    unmount();
    localStorage.setItem("shopsphere-cart", savedCart([cartItem(4, 1)]));
    fromAnotherTab("shopsphere-cart");
    await new Promise((r) => setTimeout(r, 20));
    expect(useCartStore.getState().items).toEqual([]);
  });
});
