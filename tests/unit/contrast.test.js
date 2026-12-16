import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * WCAG 2.2 AA contrast, checked against the real design tokens in globals.css.
 * Text needs 4.5:1; borders and icons that identify a control need 3:1.
 */
const css = readFileSync("src/app/globals.css", "utf8");
const token = Object.fromEntries([...css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
// Tailwind palette colours used by the amber notices and the "low stock" text (v3 hex values, within rounding of v4).
const palette = { white: "#ffffff", "amber-50": "#fffbeb", "amber-100": "#fef3c7", "amber-700": "#b45309", "amber-900": "#78350f" };
const hex = (name) => token[name] ?? palette[name];

function luminance(h) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("design tokens", () => {
  it("are all defined", () => {
    for (const name of ["canvas", "surface", "surface-muted", "ink", "ink-soft", "line", "field", "brand-50", "brand-600", "brand-700", "danger", "success"]) expect(token[name], name).toBeTruthy();
  });
  it("computes known contrast ratios correctly", () => {
    expect(ratio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(ratio("#777777", "#ffffff")).toBeGreaterThan(4.4);
    expect(ratio("#777777", "#ffffff")).toBeLessThan(4.6);
  });
});

describe("text contrast (4.5:1)", () => {
  const pairs = [
    ["ink", "canvas"], ["ink", "surface"], ["ink", "surface-muted"], ["ink", "brand-50"],
    ["ink-soft", "canvas"], ["ink-soft", "surface"], ["ink-soft", "surface-muted"], ["ink-soft", "brand-50"],
    ["brand-600", "canvas"], ["brand-600", "surface"], ["brand-600", "brand-50"],
    ["brand-700", "canvas"], ["brand-700", "surface"], ["brand-700", "brand-50"],
    ["white", "brand-600"], ["white", "brand-700"], ["white", "ink"], ["white", "danger"],
    ["danger", "canvas"], ["danger", "surface"], ["success", "canvas"], ["success", "surface"],
    ["amber-900", "amber-100"], ["amber-900", "amber-50"], ["amber-700", "surface"], ["amber-700", "canvas"],
  ];
  it.each(pairs)("%s on %s", (fg, bg) => {
    expect(ratio(hex(fg), hex(bg))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("non-text contrast (3:1) and placeholders", () => {
  it.each(["canvas", "surface"])("form-field borders against %s", (bg) => {
    expect(ratio(hex("field"), hex(bg))).toBeGreaterThanOrEqual(3);
  });
  it("applies the stronger border to form controls, with an error colour for invalid fields", () => {
    expect(css).toMatch(/:where\(input[^)]*\)[^{]*\{\s*border-color:\s*var\(--color-field\)/s);
    expect(css).toMatch(/\[aria-invalid="true"\]/);
  });
  it("keeps placeholder text readable", () => {
    expect(css).toMatch(/::placeholder\s*\{[^}]*color:\s*var\(--color-ink-soft\)[^}]*opacity:\s*1/s);
    expect(ratio(hex("ink-soft"), hex("surface"))).toBeGreaterThanOrEqual(4.5);
  });
  it("shows a visible keyboard focus ring in the brand colour", () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-brand-600\)/s);
    expect(ratio(hex("brand-600"), hex("canvas"))).toBeGreaterThanOrEqual(3);
  });
  it("respects the reduced-motion preference", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
