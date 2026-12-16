"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

/**
 * Product image that never leaves a blank hole: a missing or broken image shows a neutral placeholder.
 * Fills its (relatively positioned) parent. Pass `alt=""` when a text label sits right next to the image,
 * and the placeholder is then hidden from assistive technology too.
 */
export function ProductImage({ src, alt = "", sizes, priority = false, className = "object-contain" }) {
  const [failed, setFailed] = useState(null); // remembers which src failed, so a new src gets a fresh try
  if (!src || failed === src) {
    return (
      <span role={alt ? "img" : undefined} aria-label={alt ? `${alt} (image unavailable)` : undefined} aria-hidden={alt ? undefined : "true"} className="absolute inset-0 grid place-items-center text-ink-soft">
        <ImageOff className="h-1/3 w-1/3 max-h-10 max-w-10" aria-hidden="true" />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} onError={() => setFailed(src)} />;
}
