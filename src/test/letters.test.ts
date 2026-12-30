import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LETTERS_PATH } from "../components/sd/chromeData";

const root = join(__dirname, "../../public");
const html = (url: string) => readFileSync(join(root, url, "index.html"), "utf8");

describe("static publication routes", () => {
  it("serves the archive and its annual issue as independent documents", () => {
    const issue = LETTERS_PATH + "/2026";
    expect(html(LETTERS_PATH)).toContain('href="' + issue + '"');
    const doc = html(issue);
    expect(doc).toContain('href="' + LETTERS_PATH + '"');
    expect(doc).toContain('rel="canonical" href="https://seeld.co.il' + issue + '"');
    expect(doc.match(/data-chapter="/g)).toHaveLength(26);
    for (const [, path] of doc.matchAll(/(?:src|href)="(\/letters\/2026\/[^"#]+)"/g)) {
      expect(existsSync(join(root, path)), path).toBe(true);
    }
    const share = doc.match(/property="og:image" content="https:\/\/seeld\.co\.il(\/[^"]+)"/)?.[1];
    expect(share).toBeTruthy();
    expect(existsSync(join(root, share!))).toBe(true);
  });
});
