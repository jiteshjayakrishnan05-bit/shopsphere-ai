"use client";

import { lazy, Suspense, useRef } from "react";
import { MessageCircle, X } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAssistantStore, useCompareStore } from "@/store";
import { cn } from "@/lib/utils";

// The chat panel is only needed once the shopper opens it, so it loads as a separate chunk.
const AssistantPanel = lazy(() => import("./assistant-panel").then((m) => ({ default: m.AssistantPanel })));

/** Floating launcher plus the chat panel. Mounted once in the root layout. */
export function AssistantWidget() {
  const hydrated = useHydrated();
  const open = useAssistantStore((s) => s.open);
  const toggle = useAssistantStore((s) => s.toggle);
  const compareCount = useCompareStore((s) => s.ids.length);
  const launcherRef = useRef(null);
  if (!hydrated) return null; // the chat comes from sessionStorage, so render it only after hydration

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="assistant-panel"
        aria-label={open ? "Close shopping assistant" : "Open shopping assistant"}
        className={cn("fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-pop hover:bg-brand-700 sm:right-6", compareCount > 0 ? "bottom-24" : "bottom-4 sm:bottom-6", open && "max-sm:hidden")}
      >
        {open ? <X className="h-6 w-6" aria-hidden="true" /> : <MessageCircle className="h-6 w-6" aria-hidden="true" />}
      </button>
      {open && (
        <Suspense fallback={null}>
          <AssistantPanel launcherRef={launcherRef} />
        </Suspense>
      )}
    </>
  );
}
