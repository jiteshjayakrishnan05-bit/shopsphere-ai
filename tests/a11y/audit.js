import axe from "axe-core";

/**
 * Run axe-core (the engine behind most accessibility tools) on a rendered element.
 * Colour contrast needs real layout, so it is checked separately from the design tokens
 * (tests/unit/contrast.test.js). "region" is a page-level rule that does not apply to isolated components.
 * @returns {Promise<string[]>} a readable line per violation (empty when the screen is clean)
 */
export async function audit(element) {
  const results = await axe.run(element, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}
