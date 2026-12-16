"use client";

import { useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import { Skeleton } from "@/components/feedback/skeleton";
import { useProductsByIds } from "@/hooks/use-products";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRecentlyViewedStore } from "@/store";

/** The full browsing history (up to 20 products), most recent first. */
export function RecentlyViewedView() {
  const hydrated = useHydrated();
  const ids = useRecentlyViewedStore((s) => s.ids);
  const clear = useRecentlyViewedStore((s) => s.clear);
  const results = useProductsByIds(hydrated ? ids : []);
  const [confirming, setConfirming] = useState(false);
  const products = results.map((r) => r.data).filter(Boolean); // products that no longer exist simply drop out
  const loading = hydrated && ids.length > 0 && products.length === 0 && results.some((r) => r.isPending);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/account" className="text-sm text-brand-600 underline">
        ← Your account
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Recently viewed</h1>
      <p className="mt-1 text-sm text-ink-soft">Your browsing history on this device, most recent first. It helps shape your recommendations.</p>

      {!hydrated || loading ? (
        <Skeleton className="mt-6 h-48 w-full" />
      ) : products.length === 0 ? (
        <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-10 text-center">
          <History className="mx-auto h-10 w-10 text-ink-soft" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold">Nothing viewed yet</h2>
          <p className="mt-1 text-sm text-ink-soft">Products you open will show up here.</p>
          <Link href="/products" className="mt-4 inline-block rounded-md bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {products.length} {products.length === 1 ? "product" : "products"}
            </p>
            {confirming ? (
              <span role="alertdialog" aria-label="Confirm clearing history" className="flex flex-wrap items-center gap-2 text-sm">
                Clear your browsing history?
                <button type="button" onClick={() => { clear(); setConfirming(false); }} className="font-medium text-danger underline">
                  Yes, clear it
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="underline">
                  Cancel
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="text-sm font-medium text-danger hover:underline">
                Clear history
              </button>
            )}
          </div>
          <h2 className="sr-only">Products you viewed</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
