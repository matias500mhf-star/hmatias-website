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
const siteOrigin = configuredSite.origin;
const productionIndexingEnabled = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && configuredSite.protocol === "https:"
  && configuredSite.hostname === "comercialhmatiasps.com";
const robotsContent = productionIndexingEnabled ? "index, follow" : "noindex, nofollow";
const robotsTag = `<meta name="robots" content="${robotsContent}">`;

for (const relativePath of legalPages) {
  const path = join(publicRoot, relativePath);
  const original = await readFile(path, "utf8");
  assert.match(original, /<head>/i, `Legal SOURCE AO page is missing a head element: ${relativePath}`);

  // These public-folder pages bypass Astro's BaseLayout. Rewrite absolute
  // production URLs so preview canonicals, language alternates and social
  // metadata stay on the isolated preview host.
  const withDeploymentUrls = original.replaceAll("https://comercialhmatiasps.com", siteOrigin);
  const withoutRobots = withDeploymentUrls.replace(/<meta\\b[^>]*\\bname=["']robots["'][^>]*>\\s*/gi, "");
  const prepared = withoutRobots.replace(/<head>/i, `<head>\\n  ${robotsTag}`);

  assert.equal((prepared.match(/<meta\\b[^>]*\\bname=["']robots["']/gi) || []).length, 1,
    `Expected exactly one robots directive: ${relativePath}`);
  assert.ok(prepared.includes(robotsTag), `Robots policy mismatch: ${relativePath}`);
  if (!productionIndexingEnabled) {
    assert.doesNotMatch(prepared, /https:\\/\\/comercialhmatiasps\\.com(?:\\/|["'])/i,
      `Preview legal page still references the production host: ${relativePath}`);
  }
  await writeFile(path, prepared, "utf8");
}

console.log(`SOURCE AO legal pages prepared for ${siteOrigin} with ${robotsContent} (${legalPages.length} files).`);
