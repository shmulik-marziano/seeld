import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(__dirname, "..", "..", file), "utf8");

describe("standalone comparison tool", () => {
  it("links the calculator hub to the public document ahead of the SPA fallback", () => {
    const { rewrites } = JSON.parse(read("vercel.json"));
    const page = read("src/pages/Calculators.tsx");
    const route = { source: "/calculator", destination: "/calculator/index.html" };
    expect(rewrites[0]).toMatchObject(route);
    expect(page).toContain('href="https://seeld.co.il/calculator"');
    const html = read("public" + route.destination);
    expect(html).toContain('id="journeyNav"');
    expect(html).toContain('href="https://seeld.co.il/calculators"');
    expect(html).toContain('<script id="initial" type="application/json">null</script>');
  });

  it("separates the two types of pension funds and keeps the display agency-branded", () => {
    const html = read("public/calculator/index.html");
    expect(html).toContain("קרן פנסיה מקיפה");
    expect(html).toContain("קרן פנסיה כללית (משלימה)");
    expect(html).toContain("https://data.gov.il/he/datasets/cma/pensia-net");
    expect(html).toContain("שילד ביטוח ופיננסים");
    expect(html).not.toMatch(/רישיו?ן\s+\d{4,}/);
    expect(html).toContain('id="touchSlider"');
  });
  it("pairs providers with the official track IDs and uses a neutral date label", () => {
    const html = read("public/calculator/index.html");
    expect(html).toContain('id="dataSource">נתונים עד 11/2026');
    expect(html).toContain('data-track-id="${f.id}"');
    expect(html).toContain("trackKeys(selected())");
    expect(html).toContain("שם ומספר המסלול");
    expect(html).not.toMatch(/(?:גמל|פנסיה)[־ -]*נט/);
    expect(read("src/pages/Calculators.tsx")).not.toMatch(/(?:גמל|פנסיה)[־ -]*נט/);
  });

  it("resolves full report IDs, filters peers and keeps product comparisons distinct", () => {
    const html = read("public/calculator/index.html");
    const source = (start: string, end: string) => {
      const from = html.indexOf(start);
      const to = html.indexOf(end, from);
      expect(from).toBeGreaterThan(-1);
      expect(to).toBeGreaterThan(from);
      return html.slice(from, to);
    };
    const api = runInNewContext([
      source("const db=", ",logos=") + ";",
      "const index = new Map(db.map(f => [f.id, f]));",
      source("function reportMatch(", "const trackIcon="),
      source("const eligiblePeers=", "const missingNumber="),
      "const W = {}; let selection = []; const routeFunds = () => selection;",
      source("function readyToCompare(", "function routeTitle("),
      "const products = [...new Set(db.map(f => f.p))];",
      source("const sideCompany=", "function pairConflict("),
      source("function pairValid(", "function modeBar("),
      "({ db, reportMatch, eligiblePeers, phase(ids, step, patch) {",
      "  W.route = 'pair'; selection = ids.map(reportMatch);",
      "  W.sides = selection.map(f => ({ p:f.p, c:f.c, id:f.id, text:String(f.id) }));",
      "  Object.assign(W.sides[1], patch);",
      "  return [pairValid(step), canSwitchToCompanies()]",
      "}, valid(route, ids) {",
      "W.route = route; selection = ids.map(reportMatch); return readyToCompare() } })",
    ].join("\n"), {}, { timeout: 2000 });
    expect(api.db.length).toBeGreaterThan(700);
    expect(api.db.every((f: { id: number }) => api.reportMatch(String(f.id)) === f)).toBe(true);
    expect(api.reportMatch(" 8522 ")).toMatchObject({ c: "הראל", p: "גמל להשקעה", t: "מניות" });
    expect(api.reportMatch("8522-763")).toBeNull();
    expect(api.reportMatch("00000")).toBeNull();
    expect(api.eligiblePeers(api.reportMatch("8522"))).toContainEqual(api.reportMatch("12537"));
    expect(api.valid("lookup", [8522, 12537])).toBe(true);
    expect(api.valid("lookup", [8522, 763])).toBe(false);
    expect(api.valid("pair", [8522, 763])).toBe(true);
    expect(api.valid("pair", [12537, 2184])).toBe(true);
    expect(api.valid("pair", [8522, 12537])).toBe(false);
    expect(api.valid("pair", [8522, 8522])).toBe(false);
    expect(api.valid("pair", [8522, 999999])).toBe(false);

    // Each step only accepts choices available for that product.
    const pending = { c: "", id: null, text: "" };
    expect(api.phase([8522, 763], 0, pending)[0]).toBe(true);
    expect(api.phase([8522, 763], 1, pending)[0]).toBe(false);
    expect(api.phase([8522, 763], 1, { ...pending, c: "הראל" })[0]).toBe(true);
    expect(api.phase([8522, 763], 2, { ...pending, c: "הראל" })[0]).toBe(false);
    expect(api.phase([8522, 763], 2, {})).toEqual([true, false]);
    expect(api.phase([8522, 763], 2, { c: "מור" })[0]).toBe(false);
    expect(api.phase([8522, 12537], 0, {})).toEqual([false, true]);
    expect(api.phase([8522, 8522], 0, {})).toEqual([false, false]);
  });
});
