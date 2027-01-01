// Build step: adds the reading measurement (public/letters-reading.js) to the BUILT letters, dist/letters/**/index.html.
//
// The tag lives here and not in public/letters/** on purpose. Those pages are written by another tool, which may replace
// them whole at any time; this way it never sees the tag, cannot drop it, and never conflicts with it.
// It must never stop a letter from shipping: every problem is a warning, and the exit code is always 0.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TAG = '<script defer src="/letters-reading.js"></script>';

/** The page with the tag as the last thing in its head; unchanged when it is already there or there is no head. */
export function withReading(html) {
  if (html.includes(TAG)) return html;
  const at = html.search(/<\/head\s*>/i);
  return at < 0 ? html : html.slice(0, at) + TAG + "\n" + html.slice(at);
}

/** Tags every index.html under <dist>/letters. Returns the paths it changed, relative to dist. */
export function addReading(dist) {
  const changed = [];
  const walk = (dir) => {
    for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (entry.name === "index.html") {
        const html = readFileSync(join(dist, path), "utf8");
        const next = withReading(html);
        if (next !== html) { writeFileSync(join(dist, path), next); changed.push(path); }
      }
    }
  };
  if (existsSync(join(dist, "letters"))) walk("letters");
  return changed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
    const dist = process.env.PRERENDER_DIST ? resolve(process.env.PRERENDER_DIST) : join(root, "dist");
    const changed = addReading(dist);
    if (changed.length) console.log(`[letters-reading] added to ${changed.join(", ")}`);
    else console.warn("[letters-reading] no letter page was changed; readings will not be counted");
  } catch (e) {
    console.warn(`[letters-reading] skipped: ${e.message}`);
  }
}
