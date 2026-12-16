"use client";

import Link from "next/link";
import { ErrorState } from "@/components/feedback/error-state";

/** Catches unexpected errors in any page, so the shopper gets a way forward instead of a blank screen. */
export default function ErrorPage({ reset }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <ErrorState title="Something went wrong" message="An unexpected error stopped this page from loading. Your cart and saved items are safe." onRetry={reset} />
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="font-medium text-brand-600 underline">
          Go to the home page
        </Link>
      </p>
    </div>
  );
}
