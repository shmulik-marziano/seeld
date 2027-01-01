import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";

// Public marketing copy describes the service as conversations, checks, comparison and planning.
// The explanatory FAQ on the investment page is the one place that names the separate licensed services.
const EXPLAINS = "src/pages/savings/Investment.tsx";
const files = [
  ...readdirSync("src/pages/savings").filter((f) => f.endsWith(".tsx")).map((f) => `src/pages/savings/${f}`),
  "src/pages/insurance/PartnersRisk.tsx", "src/pages/Wellness.tsx", "src/pages/BlogPost.tsx",
  "src/components/InsuranceEnrollmentForm.tsx", "src/components/PensionAnalysisForm.tsx",
];

describe("marketing terms", () => {
  it.each(files)("%s offers no service under the reserved term", (f) => {
    const text = readFileSync(f, "utf8").replace(/היועץ הדיגיטלי|ליועץ הדיגיטלי/gu, "")
      .split(/\r?\n/).filter((l) => !(f === EXPLAINS && /^\s*[qa]: "/.test(l))).join("\n");
    expect(text).not.toMatch(/ייעוץ|יועץ/u);
  });
});
