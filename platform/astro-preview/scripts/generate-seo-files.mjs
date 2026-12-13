import assert from "node:assert/strict";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { resolveSiteUrl } from "./site-url.mjs";

const distRoot = new URL("../dist/", import.meta.url);
const configuredSite = new URL(resolveSiteUrl(process.env));
const productionIndexingEnabled = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && configuredSite.protocol === "https:"
  && configuredSite.hostname === "comercialhmatiasps.com";

// Keep the generated production policy aligned with the reviewed repository policy.
// Public company pages are discoverable; internal SOURCE AO and administrative
// routes remain excluded. GPTBot is intentionally blocked; OAI-SearchBot is
// allowed to discover public pages and inherits the operational exclusions.
const operationalDisallows = [
  "/admin/",
  "/.git/",
  "/node_modules/",
  "/source-ao/ops.html",
  "/source-ao/review.html",
  "/source-ao/requests.html",
  "/source-ao/website-leads.html",
  "/source-ao/supplier-discovery.html",
  "/source-ao/backend/",
  "/source-ao/docs/",
  "/source-ao/ops/",
  "/source-ao/review/",
  "/source-ao/requests/",
  "/source-ao/confirm/",
  "/source-ao/track/",
  "/source-ao/operations/",
  "/en/source-ao/operations/",
  "/source-ao/website-leads.html",
  "/source-ao/supplier-discovery.html"
];
const disallowRules = operationalDisallows.map((path) => `Disallow: ${path}`).join("\n");

async function collectHtml(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectHtml(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

const robots = productionIndexingEnabled
  ? `# Public HMATIAS pages are discoverable; operational routes remain excluded.
User-agent: OAI-SearchBot
Allow: /
${disallowRules}

# Do not allow GPTBot to crawl the website for model training.
User-agent: GPTBot
Disallow: /

# Google, Bing and other general search crawlers.
User-agent: *
Allow: /
${disallowRules}

Sitemap: ${new URL("/sitemap.xml", configuredSite).toString()}
`
  : `User-agent: *
Disallow: /
`;

await writeFile(new URL("robots.txt", distRoot), robots, "utf8");

async function completeStaticLegalSocialMetadata() {
  const legalPaths = [
    "source-ao/privacy.html",
    "source-ao/terms.html",
    "en/source-ao/privacy.html",
    "en/source-ao/terms.html",
  ];
  for (const relativePath of legalPaths) {
    const path = new URL(relativePath, distRoot);
    let html = await readFile(path, "utf8");
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    const descriptionTag = html.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i)?.[0];
    const description = descriptionTag?.match(/\bcontent=["']([^"']+)["']/i)?.[1];
    const canonicalTag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
    const canonical = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];
    assert.ok(title && description && canonical, "Static SOURCE AO legal page is missing title, description or canonical: " + relativePath);
    const escapeAttribute = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const metadata = [
      ['property="og:title"', '<meta property="og:title" content="' + escapeAttribute(title) + '">'],
      ['property="og:description"', '<meta property="og:description" content="' + escapeAttribute(description) + '">'],
      ['property="og:type"', '<meta property="og:type" content="website">'],
      ['property="og:url"', '<meta property="og:url" content="' + escapeAttribute(canonical) + '">'],
      ['property="og:image"', '<meta property="og:image" content="' + configuredSite.origin + '/og-hmatias.jpg">'],
      ['name="twitter:card"', '<meta name="twitter:card" content="summary_large_image">'],
      ['name="twitter:title"', '<meta name="twitter:title" content="' + escapeAttribute(title) + '">'],
      ['name="twitter:description"', '<meta name="twitter:description" content="' + escapeAttribute(description) + '">'],
      ['name="twitter:image"', '<meta name="twitter:image" content="' + configuredSite.origin + '/og-hmatias.jpg">'],
    ];
    const missing = metadata.filter(([marker]) => !html.includes(marker)).map(([, tag]) => tag);
    if (missing.length) html = html.replace(/<\/head>/i, "  " + missing.join("\n  ") + "\n</head>");
    await writeFile(path, html, "utf8");
  }
}

await completeStaticLegalSocialMetadata();

const sitemapPath = new URL("sitemap.xml", distRoot);
if (!productionIndexingEnabled) {
  // Preview deployments must not advertise an indexable sitemap.
  const { rm } = await import("node:fs/promises");
  await rm(sitemapPath, { force: true });
  console.log("SEO files generated: preview robots.txt blocks crawling; sitemap intentionally omitted.");
  process.exit(0);
}

const urls = new Set();
for (const file of await collectHtml(distRoot)) {
  const relativePath = relative(new URL(distRoot).pathname, file);
  if (relativePath === "404.html" || relativePath.startsWith(`404${sep}`)) continue;

  const html = await readFile(file, "utf8");
  const robotsMatch = html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i);
  if (!robotsMatch || !/^index,\s*follow$/i.test(robotsMatch[1])) continue;

  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  assert.ok(canonicalMatch, `Indexable page is missing canonical: ${relativePath}`);

  const canonical = new URL(canonicalMatch[1]);
  assert.equal(canonical.origin, configuredSite.origin, `Canonical must use the configured production origin: ${relativePath}`);
  assert.ok(canonical.pathname.endsWith("/"), `Canonical must follow the trailing-slash policy: ${relativePath}`);
  urls.add(canonical.toString());
}

assert.ok(urls.has(new URL("/", configuredSite).toString()), "Production sitemap must include the canonical homepage");
assert.ok(urls.size >= 40, `Production sitemap unexpectedly small: ${urls.size} URLs`);

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...urls].sort().map((url) => `  <url><loc>${url.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</loc></url>`),
  '</urlset>',
  ''
].join("\n");

await writeFile(sitemapPath, xml, "utf8");
console.log(`SEO files generated: production robots.txt and sitemap.xml with ${urls.size} canonical, indexable URLs.`);
