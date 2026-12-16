"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, History, MapPin, MessageSquareText, PackageOpen, SlidersHorizontal } from "lucide-react";
import { RouteGuard } from "@/components/common/route-guard";
import { ProfileView } from "@/features/account/profile-view";
import { useAuth } from "@/hooks/use-auth";

function AccountDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null; // the route guard normally prevents this; stay safe on the first render
  const sections = [
    { href: "/orders", label: user.role === "admin" ? "All orders" : "Orders", text: "History, status and tracking", icon: PackageOpen },
    { href: "/wishlist", label: "Wishlist", text: "Products you saved", icon: Heart },
    { href: "/account/addresses", label: "Saved addresses", text: "Add, edit and set a default", icon: MapPin },
    { href: "/account/recently-viewed", label: "Recently viewed", text: "Your full browsing history", icon: History },
    { href: "/account/reviews", label: "Your reviews", text: "Edit or remove your reviews", icon: MessageSquareText },
    { href: "/account/preferences", label: "Recommendation preferences", text: "What shapes your suggestions", icon: SlidersHorizontal },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Your account</h1>
      <div className="mt-6">
        <ProfileView />
      </div>
      <nav aria-label="Account sections" className="mt-8">
        <ul className="grid gap-3 sm:grid-cols-2">
          {sections.map(({ href, label, text, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="flex h-full items-start gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 hover:bg-surface-muted">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-ink-soft">{text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={() => {
          logout();
          router.replace("/");
        }}
        className="mt-8 rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted"
      >
        Sign out
      </button>
    </div>
  );
}

export default function AccountPage() {
  return (
    <RouteGuard roles={["customer", "admin"]}>
      <AccountDashboard />
    </RouteGuard>
  );
}
