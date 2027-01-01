import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(__dirname, "../..");
const TAG = '<script defer src="/letters-reading.js"></script>';

function build(pages: Record<string, string>) {
  const dist = mkdtempSync(join(tmpdir(), "letters-"));
  for (const [dir, html] of Object.entries(pages)) {
    mkdirSync(join(dist, dir), { recursive: true });
    writeFileSync(join(dist, dir, "index.html"), html);
  }
  const run = () => execFileSync(process.execPath, [join(root, "scripts/letters-reading.mjs")], {
    env: { ...process.env, PRERENDER_DIST: dist }, stdio: "pipe",
  });
  run();
  return { run, read: (dir: string) => readFileSync(join(dist, dir, "index.html"), "utf8") };
}

// Fixtures only, on purpose: nothing here reads public/letters, so an update of the letter can never fail this test.
describe("reading measurement of the letters (build step)", () => {
  it("adds one tag at the end of the head of the archive and of every issue, and only there", () => {
    const page = "<!doctype html><html><head><title>x</title></head><body>&lt;/head> $& $1</body></html>";
    const { run, read } = build({ letters: page, "letters/2026": page, "letters/2027": page, review: page });
    run(); // a second run changes nothing
    for (const dir of ["letters", "letters/2026", "letters/2027"]) {
      expect(read(dir)).toBe(page.replace("</head><body>", () => TAG + "\n</head><body>"));
    }
    expect(read("review")).toBe(page);
  });

  it("never stops a build: no letters, or a page without a head", () => {
    expect(build({ about: "<p>x</p>" }).read("about")).toBe("<p>x</p>");
    expect(build({ letters: "<p>x</p>" }).read("letters")).toBe("<p>x</p>");
  });

  it("the page script stores nothing about a reader and sends no cookie", () => {
    const js = readFileSync(join(root, "public/letters-reading.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
    expect(js).not.toMatch(/document\.cookie|sessionStorage|indexedDB|document\.referrer/);
    expect(js.match(/localStorage\.setItem\(([^,]+)/g)).toEqual(["localStorage.setItem(OFF_KEY"]);
    expect(js).toContain("credentials: 'omit'");
  });
});
