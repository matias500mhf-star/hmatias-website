import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputRoot = resolve(process.argv[2] || resolve(scriptDir, "../dist"));
const manifestPath = resolve(process.argv[3] || resolve(scriptDir, "../migration/legacy-url-manifest.json"));
const siteUrl = "https://comercialhmatiasps.com";
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const protectedCanonicalPages = new Set([
  "/index.html",
  "/source-ao/index.html",
  "/source-ao/privacy.html",
  "/source-ao/terms.html",
]);
const intentionallyPrivatePaths = new Set([
  "/source-ao/ops.html",
  "/source-ao/requests.html",
  "/source-ao/review.html",
  "/source-ao/supplier-discovery.html",
  "/source-ao/website-leads.html",
]);

let updated = 0;
let redirected = 0;
let skipped = 0;

for (const route of manifest.routes || []) {
  const sourceUrl = new URL(route.source_url, siteUrl);
  const sourcePath = decodeURIComponent(sourceUrl.pathname);
  const isConsolidatedRoute = route.treatment === "preview_route_consolidated";
  if ((!sourcePath.endsWith(".html") && !isConsolidatedRoute) || protectedCanonicalPages.has(sourcePath) || intentionallyPrivatePaths.has(sourcePath)) {
    skipped += 1;
    continue;
  }

  const targetPath = route.preview_target
    ? new URL(route.preview_target, siteUrl).pathname
    : null;
  if (targetPath && (targetPath === sourcePath || targetPath === sourcePath.replace(/index\.html$/i, ""))) {
    skipped += 1;
    continue;
  }

  const basePath = resolve(outputRoot, sourcePath.replace(/^\/+/, ""));
  const fileCandidates = [basePath, resolve(basePath, "index.html")];
  const filePath = fileCandidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
  if (!filePath) {
    if (route.treatment === "preview_route_pending_redirect_approval" || route.treatment === "preview_route_consolidated" || route.treatment === "preserve_official") {
      throw new Error("A legacy compatibility route marked for preservation is missing from the production artifact: " + sourcePath);
    }
    skipped += 1;
    continue;
  }

  if (isConsolidatedRoute) {
    const destination = new URL(route.preview_target, siteUrl);
    if (destination.origin !== new URL(siteUrl).origin) {
      throw new Error("A consolidated route cannot redirect outside the HMATIAS site: " + route.preview_target);
    }

    const isEnglish = sourcePath.startsWith("/en/");
    const language = isEnglish ? "en" : "pt-AO";
    const title = isEnglish ? "Integrated service area | HMATIAS" : "Página integrada nas áreas HMATIAS";
    const message = isEnglish
      ? "This service is now part of a main HMATIAS business area. Continue to the relevant section:"
      : "Este serviço passou a integrar uma das áreas principais da HMATIAS. Continue para a secção correspondente:";
    const destinationPath = destination.pathname + destination.search + destination.hash;
    const canonical = destination.origin + destination.pathname;
    const escapeAttribute = (value) => String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    const redirectHtml = [
      "<!doctype html>",
      '<html lang="' + language + '">',
      "<head>",
      '<meta charset="utf-8">',
      '<meta name="robots" content="noindex, follow">',
      '<link rel="canonical" href="' + escapeAttribute(canonical) + '">',
      '<meta http-equiv="refresh" content="0;url=' + escapeAttribute(destinationPath) + '">',
      "<title>" + title + "</title>",
      "</head>",
      "<body>",
      "<main><p>" + message + ' <a href="' + escapeAttribute(destinationPath) + '">' + (isEnglish ? "Continue" : "Continuar") + "</a></p></main>",
      "</body>",
      "</html>",
      ""
    ].join("\n");
    writeFileSync(filePath, redirectHtml, "utf8");
    updated += 1;
    redirected += 1;
    continue;
  }

  let html = readFileSync(filePath, "utf8");
  if (!/<head\b[^>]*>/i.test(html) || !/<\/head>/i.test(html)) {
    throw new Error("Legacy HTML page has no complete head element: " + sourcePath);
  }

  html = html.replace(/<meta\s+name=["']robots["'][^>]*>/gi, "");
  if (targetPath) {
    html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/gi, "");
  }

  const canonical = targetPath
    ? `<link rel="canonical" href="${new URL(targetPath, siteUrl).toString()}" />`
    : "";
  const metadata = `<meta name="robots" content="noindex, follow" />${canonical}`;
  html = html.replace(/<\/head>/i, `${metadata}</head>`);
  writeFileSync(filePath, html, "utf8");
  updated += 1;
}

console.log(`Legacy compatibility pages prepared: ${redirected} consolidated redirects; ${updated} noindex pages; ${skipped} canonical or unavailable entries skipped.`);
