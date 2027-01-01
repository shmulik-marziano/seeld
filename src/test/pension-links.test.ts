import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(__dirname, "..", "..", file), "utf8");
const path = "/pension/balance";
const url = "https://seeld.co.il" + path;
const balance = "public" + path + "/index.html";
const issue = "public/letters/2026/index.html";
const hub = "src/data/toolDirectory.ts";

describe("Public pension comparison", () => {
  it("serves the same agency URL from the issue and the tools hub", () => {
    expect(JSON.parse(read("vercel.json")).rewrites).toContainEqual({
      source: path, destination: path + "/index.html",
    });
    expect(read(issue)).toContain('href="' + url + '"');
    expect(read(hub)).toContain('href: "' + url + '"');
    expect(read(balance)).toContain('rel="canonical" href="' + url + '"');
    for (const asset of ["app.js", "data.js", "style.css"]) {
      expect(read(balance)).toContain('="/pension/' + asset + '"');
      expect(read("public/pension/" + asset)).toBeTruthy();
    }
  });

  it("serves the expense comparison only from the first-party tools hub", () => {
    const route = "/pension/expenses";
    const entry = read("public" + route + "/index.html");
    expect(JSON.parse(read("vercel.json")).rewrites).toContainEqual({
      source: route, destination: route + "/index.html",
    });
    expect(entry).toContain('rel="canonical" href="https://seeld.co.il/pension/expenses"');
    expect(entry).toContain("noindex,nofollow");
    expect(read(hub)).toContain('href: "https://seeld.co.il/pension/expenses"');
    for (const file of ["data.js", "app.js", "style.css"]) {
      expect(entry).toContain('="' + route + "/" + file + '"');
      expect(read("public" + route + "/" + file)).toBeTruthy();
    }
    expect(read(hub) + entry).not.toMatch(/chatgpt|\bgpt\b|openai\.com/i);
  });

  it("keeps the letter, calculators and actuarial comparison separate", () => {
    for (const file of [issue, balance, "public/pension/app.js", "src/pages/Calculators.tsx"]) {
      expect(read(file)).not.toMatch(/chatgpt|\bgpt\b|openai\.com|\/expenses\b/i);
    }
  });
});
