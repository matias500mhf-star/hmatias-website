import { cpSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repositoryFonts = resolve(scriptDir, "../../../fonts");
const publicFonts = resolve(scriptDir, "../public/fonts");
const repositoryPhotos = resolve(scriptDir, "../../../images/catalogue");
const publicPhotos = resolve(scriptDir, "../public/images/hmatias");
const publicCataloguePhotos = resolve(scriptDir, "../public/images/catalogue");
const publicCatalogues = resolve(scriptDir, "../public/catalogos");

const repositoryRoot = resolve(scriptDir, "../../../");
const requiredAssistantAssets = ["assistant.css", "assistant-api-bridge.js", "assistant.js", "source-ao-assistant-knowledge.js"];
const requiredCatalogues = ["hmatias-ferramentas-diamantadas-2026.pdf", "hmatias-diamond-tools-2026.pdf"];
const approvedEpiCatalogue = "ady-ferraz-catalogo-epi.pdf";
const requiredPhotos = [
  "logistica-estrutura-metalica.webp",
  "perfis-metalicos-estrutura.webp",
  "chapas-cobertura-fornecimento.webp",
  "cobertura-metalica-substituicao.webp",
  "instalacoes-embutidas-construcao.webp",
  "pavilhoes-rurais-concluidos.webp"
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
mkdirSync(publicCatalogues, { recursive: true });
const epiSource = resolve(repositoryRoot, "catalogos", approvedEpiCatalogue);
if (!existsSync(epiSource)) throw new Error("Approved EPI catalogue is missing: " + approvedEpiCatalogue);
cpSync(epiSource, resolve(publicCatalogues, approvedEpiCatalogue));
for (const filename of requiredCatalogues) {
  const generated = resolve(publicCatalogues, filename);
  if (!existsSync(generated)) throw new Error(`Generated HMATIAS catalogue is missing: ${filename}`);
}
console.log(`Prepared ${requiredFonts.length} licensed font assets and ${requiredPhotos.length} authentic HMATIAS project photos. The unreadable poultry-project source remains quarantined and is not published. Prepared ${requiredAssistantAssets.length} assistant assets and ${requiredCatalogues.length} generated HMATIAS supply catalogues.`);
