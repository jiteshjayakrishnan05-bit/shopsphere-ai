import Link from "next/link";
import { SearchX } from "lucide-react";

export const metadata = { title: "Page not found" };

/** Friendly 404, so a wrong link never lands on a bare error screen. */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <SearchX className="mx-auto h-12 w-12 text-ink-soft" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-sm text-ink-soft">The link may be out of date, or the page may have moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-md bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
          Back to the store
        </Link>
        <Link href="/products" className="rounded-md border border-line px-5 py-2.5 text-sm font-medium hover:bg-surface-muted">
          Browse products
        </Link>
      </div>
    </div>
  );
}
