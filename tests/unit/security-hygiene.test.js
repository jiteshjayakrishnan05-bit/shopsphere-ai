import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Automated security hygiene for a frontend-only demo (PRD §11). */
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
const sourceFiles = walk("src").filter((f) => /\.(js|jsx|mjs)$/.test(f));
const read = (f) => readFileSync(f, "utf8");

describe("no unsafe code patterns in src", () => {
  it.each([
    ["dangerouslySetInnerHTML", /dangerouslySetInnerHTML/],
    ["innerHTML assignment", /\.innerHTML\s*=/],
    ["eval()", /\beval\s*\(/],
    ["new Function()", /new Function\s*\(/],
    ["document.write", /document\.write\s*\(/],
  ])("has no %s", (_name, pattern) => {
    const offenders = sourceFiles.filter((f) => pattern.test(read(f)));
    expect(offenders).toEqual([]);
  });
});

describe("secrets and credentials", () => {
  it("keeps .env.local out of version control and ships an example file", () => {
    expect(read(".gitignore")).toMatch(/^\.env\.local$/m);
    expect(existsSync(".env.example")).toBe(true);
  });
  it("has no secrets in .env.example, only the public API address", () => {
    const lines = read(".env.example").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
    expect(lines).toEqual(["NEXT_PUBLIC_API_BASE_URL=https://dummyjson.com"]);
  });
  it("has no hard-coded API keys or tokens in src", () => {
    const pattern = /(api[_-]?key|secret|bearer)\s*[:=]\s*["'][A-Za-z0-9_\-./+]{12,}["']/i;
    expect(sourceFiles.filter((f) => pattern.test(read(f)))).toEqual([]);
  });
  it("stores only password hashes in the demo accounts, never plain passwords", () => {
    for (const user of JSON.parse(read("src/data/demo-users.json"))) {
      expect(Object.keys(user)).not.toContain("password");
      expect(user.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    }
  });
  it("does not use real-looking personal or financial data in fixtures", () => {
    const fixtures = ["src/data/orders.json", "src/data/reviews.json", "src/data/demo-users.json"].map(read).join("\n");
    expect(fixtures).not.toMatch(/\b(?:\d[ -]?){13,19}\b/); // card-number shaped digit runs
    expect(fixtures).not.toMatch(/@(gmail|yahoo|outlook|hotmail)\./i);
  });
  it("never reads or sends card numbers, CVVs or PINs", () => {
    const payment = read("src/features/checkout/mock-payment.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(payment).not.toMatch(/cvv|cardNumber|card number|\bpin\b/i);
  });
});

describe("dependencies stay minimal", () => {
  it("uses exactly the approved runtime stack", () => {
    const { dependencies } = JSON.parse(read("package.json"));
    expect(Object.keys(dependencies).sort()).toEqual(["@tanstack/react-query", "clsx", "lucide-react", "next", "react", "react-dom", "tailwind-merge", "zustand"]);
  });
  it("every runtime dependency is actually imported somewhere", () => {
    const code = sourceFiles.map(read).join("\n");
    for (const dep of ["@tanstack/react-query", "clsx", "lucide-react", "next", "react", "tailwind-merge", "zustand"]) expect(code, dep).toContain(`"${dep}`);
  });
  it("uses JavaScript, not TypeScript, as required", () => {
    expect(sourceFiles.length).toBeGreaterThan(100);
    expect(walk("src").filter((f) => /\.tsx?$/.test(f))).toEqual([]);
  });
});
