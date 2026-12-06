import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveSiteUrl } from "./site-url.mjs";

const scriptDir = fileURLToPath(new URL(".", import.meta.url));
const publicRoot = join(scriptDir, "../public");
const legalPages = [
  "source-ao/privacy.html",
  "source-ao/terms.html",
  "en/source-ao/privacy.html",
  "en/source-ao/terms.html",
];

const configuredSite = new URL(resolveSiteUrl(process.env));
const productionIndexingEnabled = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && configuredSite.protocol === "https:"
  && configuredSite.hostname === "comercialhmatiasps.com";
const robotsContent = productionIndexingEnabled ? "index, follow" : "noindex, nofollow";
const robotsTag = `<meta name="robots" content="${robotsContent}">`;

for (const relativePath of legalPages) {
  const path = join(publicRoot, relativePath);
  const original = await readFile(path, "utf8");
  assert.match(original, /<head>/i, `Legal SOURCE AO page is missing a head element: ${relativePath}`);

  // Public-folder HTML bypasses Astro's BaseLayout, so set the deployment robots
  // policy here and remove any prior directive to guarantee exactly one tag.
  const withoutRobots = original.replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>\s*/gi, "");
  const prepared = withoutRobots.replace(/<head>/i, `<head>\n  ${robotsTag}`);

  assert.equal((prepared.match(/<meta\b[^>]*\bname=["']robots["']/gi) || []).length, 1,
    `Expected exactly one robots directive: ${relativePath}`);
  assert.ok(prepared.includes(robotsTag), `Robots policy mismatch: ${relativePath}`);
  await writeFile(path, prepared, "utf8");
}

console.log(`SOURCE AO legal pages prepared with ${robotsContent} (${legalPages.length} files).`);
