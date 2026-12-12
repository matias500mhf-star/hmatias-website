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

const poultryPhotoParts = [
  "avicultura-nave-03-vista-implantacao.webp.b64.part-01",
  "avicultura-nave-03-vista-implantacao.webp.b64.part-02"
];
const repositoryRoot = resolve(scriptDir, "../../../");
const requiredAssistantAssets = ["assistant.css", "assistant-api-bridge.js", "assistant.js", "source-ao-assistant-knowledge.js", "website-lead-client.js", "website-lead-intake.js"];
const requiredMachineReadableAssets = ["llms.txt", "company-profile.json"];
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

const poultryBase64 = poultryPhotoParts.map((filename) => {
  const source = resolve(repositoryPhotos, filename);
  if (!existsSync(source)) throw new Error("Poultry project photo source part is missing: " + filename);
  return readFileSync(source, "utf8").trim();
}).join("");
if (!poultryBase64 || poultryBase64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(poultryBase64)) {
  throw new Error("Poultry project photo base64 source is incomplete or invalid.");
}
const poultryBytes = Buffer.from(poultryBase64, "base64");
if (poultryBytes.length < 1000 || poultryBytes.subarray(0, 4).toString("ascii") !== "RIFF" || poultryBytes.subarray(8, 12).toString("ascii") !== "WEBP") {
  throw new Error("Poultry project photo did not decode to a valid WebP image.");
}
if (poultryBytes.readUInt32LE(4) + 8 !== poultryBytes.length) {
  throw new Error("Poultry project photo WebP RIFF length does not match the complete source file.");
}
const originalPoultryPhoto = readFileSync(resolve(repositoryPhotos, "avicultura-nave-03-vista-implantacao.webp"));
if (!poultryBytes.equals(originalPoultryPhoto)) {
  throw new Error("Poultry project photo parts do not match the original source image.");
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
console.log(`Prepared ${requiredFonts.length} licensed font assets, ${requiredPhotos.length} authentic HMATIAS project photos, verified one poultry-project source photo, ${requiredAssistantAssets.length} assistant assets, ${requiredMachineReadableAssets.length} machine-readable company profile assets and ${requiredCatalogues.length} generated HMATIAS supply catalogues.`);
