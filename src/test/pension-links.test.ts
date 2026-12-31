import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(__dirname, "..", "..", file), "utf8");
const path = "/pension/balance";
const url = "https://seeld.co.il" + path;
const balance = "public" + path + "/index.html";
const issue = "public/letters/2026/index.html";
const hub = "src/pages/SeeldTools.tsx";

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

  it("keeps preview hosts and the incomplete expenses tool out of the public journey", () => {
    for (const file of [issue, hub, balance, "public/pension/app.js", "src/pages/Calculators.tsx"]) {
      expect(read(file)).not.toMatch(/chatgpt|\bgpt\b|openai\.com|\/expenses\b/i);
    }
  });
});
