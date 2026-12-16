"use client";

import { RouteGuard } from "@/components/common/route-guard";
import { RecentlyViewedView } from "@/features/account/recently-viewed-view";

export default function RecentlyViewedPage() {
  return (
    <RouteGuard roles={["customer", "admin"]}>
      <RecentlyViewedView />
    </RouteGuard>
  );
}
