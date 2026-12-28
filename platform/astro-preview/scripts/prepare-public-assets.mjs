import { cpSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { resolveSiteUrl } from "./site-url.mjs";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repositoryFonts = resolve(scriptDir, "../../../fonts");
const publicFonts = resolve(scriptDir, "../public/fonts");
const repositoryPhotos = resolve(scriptDir, "../../../images/catalogue");
const publicPhotos = resolve(scriptDir, "../public/images/hmatias");
const publicCataloguePhotos = resolve(scriptDir, "../public/images/catalogue");
const publicCatalogues = resolve(scriptDir, "../public/catalogos");

const repositoryRoot = resolve(scriptDir, "../../../");
const requiredAssistantAssets = ["assistant.css", "assistant-api-bridge.js", "assistant.js", "source-ao-assistant-knowledge.js", "website-lead-client.js", "website-lead-intake.js"];
const requiredMachineReadableAssets = ["llms.txt", "company-profile.json"];
const requiredCatalogues = ["hmatias-ferramentas-diamantadas-2026.pdf", "hmatias-diamond-tools-2026.pdf"];
const approvedEpiCatalogue = "ady-ferraz-catalogo-epi.pdf";
const requiredRootPhotos = ["projeto-01.jpg", "projeto-03.jpg"];
const requiredPhotos = [
  "logistica-estrutura-metalica.webp",
  "perfis-metalicos-estrutura.webp",
  "chapas-cobertura-fornecimento.webp",
  "cobertura-metalica-substituicao.webp",
  "galpao-estrutura-metalica.webp",
  "anexo-coberto-estrutura-metalica.webp",
  "instalacoes-embutidas-construcao.webp",
  "pavilhoes-rurais-concluidos.webp",
  "terraplanagem-preparacao-terreno.webp",
  "alvenaria-elementos-estruturais.webp",
  "reservatorio-compartimentado-betao.webp",
  "caixilharia-vidro-fumado.webp",
  "cobertura-metalica-antes-depois-2026.webp",
  "pavilhao-industrial-vista-exterior-2026.webp",
  "ref-betonagem-misturadores.webp",
  "ref-pavimento-pavilhao-comparativo.webp",
  "remodelacao-escritorio-antes-depois-2026.webp",
  "ref-fundacao-alvenaria.webp",
  "alvenaria-vao-acesso-2026.webp"
];
const requiredFonts = [
  "inter-latin-variable.woff2",
  "manrope-latin-variable.woff2",
  "ibm-plex-mono-latin-600.woff2"
];

if (!existsSync(repositoryFonts)) {
  throw new Error("Repository font directory was not found.");
}
mkdirSync(publicFonts, { recursive: true });
for (const filename of requiredFonts) {
  const source = resolve(repositoryFonts, filename);
  if (!existsSync(source)) throw new Error(`Required font asset is missing: ${filename}`);
  cpSync(source, resolve(publicFonts, filename));
}
if (!existsSync(repositoryPhotos)) throw new Error("HMATIAS project photo directory was not found.");
mkdirSync(publicPhotos, { recursive: true });
mkdirSync(publicCataloguePhotos, { recursive: true });
for (const filename of requiredRootPhotos) {
  const source = resolve(repositoryRoot, filename);
  if (!existsSync(source)) throw new Error(`Required original HMATIAS project photograph is missing: ${filename}`);
  cpSync(source, resolve(publicPhotos, filename));
  cpSync(source, resolve(publicCataloguePhotos, filename));
}
for (const filename of requiredPhotos) {
  const source = resolve(repositoryPhotos, filename);
  if (!existsSync(source)) throw new Error(`Required HMATIAS project photo is missing: ${filename}`);
  cpSync(source, resolve(publicPhotos, filename));
  // Preserve legacy catalogue URLs used by the bilingual Supply pages.
  cpSync(source, resolve(publicCataloguePhotos, filename));
}

for (const filename of requiredAssistantAssets) {
  const source = resolve(repositoryRoot, filename);
  if (!existsSync(source)) throw new Error(`Required HMATIAS assistant asset is missing: ${filename}`);
  cpSync(source, resolve(scriptDir, "../public", filename));
}
for (const filename of requiredMachineReadableAssets) {
  const source = resolve(repositoryRoot, filename);
  if (!existsSync(source)) throw new Error(`Required HMATIAS public profile asset is missing: ${filename}`);
  cpSync(source, resolve(scriptDir, "../public", filename));
}
mkdirSync(publicCatalogues, { recursive: true });
const epiSource = resolve(repositoryRoot, "catalogos", approvedEpiCatalogue);
if (!existsSync(epiSource)) throw new Error("Approved EPI catalogue is missing: " + approvedEpiCatalogue);
cpSync(epiSource, resolve(publicCatalogues, approvedEpiCatalogue));
for (const filename of requiredCatalogues) {
  const generated = resolve(publicCatalogues, filename);
  if (!existsSync(generated)) throw new Error(`Generated HMATIAS catalogue is missing: ${filename}`);
}
console.log(`Prepared ${requiredFonts.length} licensed font assets and ${requiredPhotos.length + requiredRootPhotos.length} authentic HMATIAS project photos. The unreadable poultry-project source remains quarantined and is not published. Prepared ${requiredAssistantAssets.length} assistant assets, ${requiredMachineReadableAssets.length} machine-readable company profile assets and ${requiredCatalogues.length} generated HMATIAS supply catalogues.`);


// Preserve the existing private SOURCE AO workspaces inside the Astro deployment.
// These are static interfaces over the existing authenticated Worker APIs; no
// second database, request queue or admin credential store is introduced.
const sourceAoRoot = resolve(repositoryRoot, "source-ao");
const publicSourceAo = resolve(scriptDir, "../public/source-ao");
mkdirSync(publicSourceAo, { recursive: true });
const privateOperationsAssets = [
  "sourceao.css",
  "ops.css", "ops.html", "ops.js",
  "requests.css", "requests.html", "requests.js",
  "review.css", "review.html", "review.js",
  "supplier-discovery.html", "supplier-discovery.js",
  "website-leads.html", "website-leads-ops.js",
  "confirm.css", "confirm.html", "confirm.js",
  "track.css", "track.html", "track.js"
];
for (const filename of privateOperationsAssets) {
  const source = resolve(sourceAoRoot, filename);
  if (!existsSync(source)) throw new Error("Required private SOURCE AO operations asset is missing: " + filename);
  cpSync(source, resolve(publicSourceAo, filename));
}

const deploymentSite = new URL(resolveSiteUrl(process.env));
const officialProductionBuild = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && deploymentSite.protocol === "https:"
  && deploymentSite.hostname === "comercialhmatiasps.com";
const candidateOperationsApi = String(process.env.PUBLIC_SOURCE_AO_API_BASE ?? "").trim();
let operationsApiBase = "";
let operationsEnvironment = "preview";
if (candidateOperationsApi) {
  let parsedApi;
  try {
    parsedApi = new URL(candidateOperationsApi);
  } catch {
    throw new Error("SOURCE AO private operations require PUBLIC_SOURCE_AO_API_BASE to be a valid HTTPS URL.");
  }
  const apiHostname = parsedApi.hostname.toLowerCase();
  const productionApi =
    apiHostname === "source-ao-api.matias500-mhf.workers.dev";
  const stagingApi =
    apiHostname === "source-ao-api-staging.matias500-mhf.workers.dev";
  const safeApiOrigin =
    !parsedApi.username && !parsedApi.password && !parsedApi.port &&
    parsedApi.pathname === "/" && !parsedApi.search && !parsedApi.hash;
  const environmentMatches = officialProductionBuild
    ? productionApi
    : stagingApi;
  if (parsedApi.protocol !== "https:" || !safeApiOrigin || !environmentMatches) {
    if (officialProductionBuild) {
      throw new Error("Official SOURCE AO operations must use a HTTPS production API and must never target staging or development.");
    }
    throw new Error("Preview SOURCE AO operations must use the dedicated isolated staging Worker.");
  }
  operationsApiBase = parsedApi.origin;
  operationsEnvironment = officialProductionBuild ? "production" : "staging";
} else if (officialProductionBuild) {
  throw new Error("Official SOURCE AO operations require PUBLIC_SOURCE_AO_API_BASE.");
}

const operationsRuntime = [
  "(() => {",
  "  'use strict';",
  "  window.SOURCE_AO_RUNTIME = Object.freeze({",
  "    environment: " + JSON.stringify(operationsEnvironment) + ",",
  "    apiBase: " + JSON.stringify(operationsApiBase),
  "  });",
  "})();",
  ""
].join("\n");
writeFileSync(resolve(publicSourceAo, "runtime-config.js"), operationsRuntime, "utf8");

const operationsPages = [
  "ops.html",
  "requests.html",
  "review.html",
  "supplier-discovery.html",
  "website-leads.html",
  "confirm.html",
  "track.html"
];
for (const filename of operationsPages) {
  const filePath = resolve(publicSourceAo, filename);
  let html = readFileSync(filePath, "utf8");
  const isEnglish = /<html\b[^>]*\blang=["']en["']/i.test(html);
  // Internal tools do not require third-party analytics or consent tooling.
  html = html
    .replace(/<script\b[^>]*id=["']Cookiebot["'][^>]*>[\s\S]*?<\/script>\s*/gi, "")
    .replace(/<script\b[^>]*src=["'][^"']*tag-manager\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi, "")
    .replaceAll('href="index.html"', 'href="' + (isEnglish ? "/en/source-ao/" : "/source-ao/") + '"')
    .replaceAll('href="https://source-ao-api.matias500-mhf.workers.dev/internal/website-leads" target="_blank" rel="noopener noreferrer"', 'href="website-leads.html"');

  html = html.replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>\s*/gi, "");
  html = html.replace(/<meta\b[^>]*\bname=["']referrer["'][^>]*>\s*/gi, "");
  html = html.replace(/<head\b[^>]*>/i, '<head>\n  <meta name="robots" content="noindex, nofollow, noarchive">\n  <meta name="referrer" content="no-referrer">');

  const hubLabel = isEnglish ? "Operations Hub" : "Centro de Operações";
  const hubHref = isEnglish ? "/en/source-ao/operations/" : "/source-ao/operations/";
  const hubLink = '<a class="btn btn-outline btn-small" href="' + hubHref + '">' + hubLabel + '</a>';
  if (html.includes('class="nav-actions">')) {
    html = html.replace('class="nav-actions">', 'class="nav-actions">' + hubLink);
  } else if (html.includes('class="nav-actions"')) {
    html = html.replace(/(<div\b[^>]*class=["'][^"']*\bnav-actions\b[^"']*["'][^>]*>)/, '$1' + hubLink);
  }
  writeFileSync(filePath, html, "utf8");
}

console.log("Prepared " + privateOperationsAssets.length + " existing private SOURCE AO operation assets, session-only API runtime config (" + operationsEnvironment + "), and noindex/no-referrer internal pages. No admin token or private supplier data is copied.");
