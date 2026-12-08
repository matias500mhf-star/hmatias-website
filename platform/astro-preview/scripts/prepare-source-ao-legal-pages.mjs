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
const robotsTag = '<meta name="robots" content="' + robotsContent + '">';

function escapeAttribute(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

for (const relativePath of legalPages) {
  const path = join(publicRoot, relativePath);
  const original = await readFile(path, "utf8");
  assert.match(original, /<head>/i, "Legal SOURCE AO page is missing a head element: " + relativePath);

  // Public-folder pages bypass Astro's BaseLayout. Keep canonicals, language
  // alternates and social metadata on the current deployment host.
  const withDeploymentUrls = original.replaceAll("https://comercialhmatiasps.com", siteOrigin);
  const withoutRobots = withDeploymentUrls.replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>\s*/gi, "");
  const prepared = withoutRobots.replace(/<head>/i, "<head>\n  " + robotsTag);

  const title = prepared.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const descriptionTag = prepared.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i)?.[0];
  const description = descriptionTag?.match(/\bcontent=["']([^"']+)["']/i)?.[1];
  const canonicalTag = prepared.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  const canonical = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];

  assert.ok(title, "Legal SOURCE AO page must define a title: " + relativePath);
  assert.ok(description, "Legal SOURCE AO page must define a meta description: " + relativePath);
  assert.ok(canonical, "Legal SOURCE AO page must define a canonical URL: " + relativePath);

  // These static pages bypass Astro's BaseLayout. Complete social metadata here
  // so PT and EN pages have the same share-card quality and deployment-safe URLs.
  const escapedTitle = escapeAttribute(title);
  const escapedDescription = escapeAttribute(description);
  const socialMetadata = [
    {
      pattern: /<meta\b[^>]*\bproperty=["']og:title["']/i,
      tag: '<meta property="og:title" content="' + escapedTitle + '">',
    },
    {
      pattern: /<meta\b[^>]*\bproperty=["']og:description["']/i,
      tag: '<meta property="og:description" content="' + escapedDescription + '">',
    },
    {
      pattern: /<meta\b[^>]*\bproperty=["']og:type["']/i,
      tag: '<meta property="og:type" content="website">',
    },
    {
      pattern: /<meta\b[^>]*\bproperty=["']og:url["']/i,
      tag: '<meta property="og:url" content="' + escapeAttribute(canonical) + '">',
    },
    {
      pattern: /<meta\b[^>]*\bproperty=["']og:image["']/i,
      tag: '<meta property="og:image" content="' + siteOrigin + '/og-hmatias.jpg">',
    },
    {
      pattern: /<meta\b[^>]*\bname=["']twitter:card["']/i,
      tag: '<meta name="twitter:card" content="summary_large_image">',
    },
    {
      pattern: /<meta\b[^>]*\bname=["']twitter:title["']/i,
      tag: '<meta name="twitter:title" content="' + escapedTitle + '">',
    },
    {
      pattern: /<meta\b[^>]*\bname=["']twitter:description["']/i,
      tag: '<meta name="twitter:description" content="' + escapedDescription + '">',
    },
    {
      pattern: /<meta\b[^>]*\bname=["']twitter:image["']/i,
      tag: '<meta name="twitter:image" content="' + siteOrigin + '/og-hmatias.jpg">',
    },
  ];
  const missingSocialTags = socialMetadata
    .filter(({ pattern }) => !pattern.test(prepared))
    .map(({ tag }) => tag);
  const withSocialMetadata = missingSocialTags.length
    ? prepared.replace(/<\/head>/i, "  " + missingSocialTags.join("\n  ") + "\n</head>")
    : prepared;

  assert.equal((withSocialMetadata.match(/<meta\b[^>]*\bname=["']robots["']/gi) || []).length, 1,
    "Expected exactly one robots directive: " + relativePath);
  assert.ok(withSocialMetadata.includes(robotsTag), "Robots policy mismatch: " + relativePath);
  assert.match(withSocialMetadata, /<meta\s+property=["']og:title["']\s+content=["'][^"']+["']/i,
    "Legal page must expose an Open Graph title: " + relativePath);
  assert.match(withSocialMetadata, /<meta\s+property=["']og:description["']\s+content=["'][^"']+["']/i,
    "Legal page must expose an Open Graph description: " + relativePath);
  assert.match(withSocialMetadata, /<meta\s+name=["']twitter:card["']\s+content=["']summary_large_image["']/i,
    "Legal page must expose a large-image social card: " + relativePath);

  if (!productionIndexingEnabled) {
    assert.doesNotMatch(withSocialMetadata, /https:\/\/comercialhmatiasps\.com(?:\/|["'])/i,
      "Preview legal page still references the production host: " + relativePath);
  }
  await writeFile(path, withSocialMetadata, "utf8");
}

console.log("SOURCE AO legal pages prepared for " + siteOrigin + " with " + robotsContent
  + " and complete social metadata (" + legalPages.length + " files).");
