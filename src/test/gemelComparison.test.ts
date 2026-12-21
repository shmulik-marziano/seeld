import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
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
});
