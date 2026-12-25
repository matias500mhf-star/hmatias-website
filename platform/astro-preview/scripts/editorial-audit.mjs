import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputRoot = resolve(process.argv[2] || resolve(scriptDir, "../dist"));

if (!existsSync(outputRoot)) {
  throw new Error("Built site directory not found: " + outputRoot);
}

function collectFiles(directory, extensions) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(fullPath, extensions);
    if (!entry.isFile()) return [];
    return extensions.some((extension) => entry.name.toLowerCase().endsWith(extension)) ? [fullPath] : [];
  });
}

function extractEditorialText(html) {
  const attributes = [...html.matchAll(/\b(?:alt|title|aria-label)=["']([^"']+)["']/gi)].map((match) => match[1]);
  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((match) => match[1]);
  const descriptions = [...html.matchAll(/<meta\b[^>]*>/gi)].flatMap(([tag]) => {
    const name = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    return content && ["description", "og:title", "og:description", "twitter:title", "twitter:description"].includes(name) ? [content] : [];
  });
  const visible = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, " and ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ");
  return [visible, ...attributes, ...titles, ...descriptions].join(" ").replace(/\s+/g, " ");
}

const legacySpellings = [
  ["arquitectónico / arquitectónica", /\\barquitect(?:ónico|ónica|ónicos|ónicas)\\b/giu],
  ["projecto / projectos", /\bprojectos?\b/giu],
  ["actualização / actualizar", /\bactual(?:ização|izar|izado|izada|mente)\b/giu],
  ["actual / actuais", /\b(?:actual|actuais)\b/giu],
  ["afectar / afecta", /\bafect(?:ar|a|am|ado|ada|ados|adas)\b/giu],
  ["activação / desactivação", /\b(?:activação|desactiv(?:ação|ado|ada|ar))\b/giu],
  ["inspecção", /\binspecção\b/giu],
  ["perspectiva / perspectivas", /\bperspectivas?\b/giu],
  ["protecção", /\bprotecção\b/giu],
  ["acção / acções", /\bacç(?:ão|ões)\b/giu],
  ["recepção", /\brecepção\b/giu],
  ["objecto / objectos", /\bobjectos?\b/giu],
  ["correcto / correcta / correctamente", /\bcorrect(?:o|a|os|as|amente)\b/giu],
  ["efectivo / efectivamente", /\befectiv(?:o|a|os|as|amente)\b/giu],
  ["redacção", /\bredacção\b/giu],
  ["interacção", /\binteracção\b/giu],
  ["adjectivo / adjectivos", /\badjectivos?\b/giu],
  ["objectivo / objectivos", /\bobjectivos?\b/giu],
  ["actividade / actividades", /\bactividades?\b/giu],
  ["direcção", /\bdirecção\b/giu],
  ["óptimo / óptima", /\bóptim[oa]s?\b/giu],
  ["factura / facturação", /\bfactura(?:ção|s)?\b/giu],
  ["construcção", /\bconstrucção\b/giu],
  ["reflectir / reflecte", /\breflect(?:ir|e|em|iu)\b/giu],
  ["eléctrico / eléctrica", /\beléctric[oa]s?\b/giu],
  ["electrónico / electrónica", /\belectrónic[oa]s?\b/giu],
  ["percepção", /\bpercepção\b/giu],
  ["selecção", /\bselecção\b/giu],
  ["correcção", /\bcorrecção\b/giu],
  ["inspecção", /\binspecção\b/giu],
  ["excepção", /\bexcepção\b/giu],
  ["adopção", /\badopção\b/giu],
];

const nonPortugueseCommercialTerms = [
  ["procurement", /\bprocurement\b/giu],
  ["sourcing", /\bsourcing\b/giu],
  ["Facilities", /\bFacilities\b/giu],
  ["Business Services", /\bBusiness Services\b/giu],
  ["Supply & Procurement", /\bSupply\s*&\s*Procurement\b/giu],
];
 
const genericCommercialClaims = [
  ["soluções completas", /\bsoluções completas\b/giu],
  ["soluções à medida", /\bsoluções à medida\b/giu],
  ["excelência", /\bexcelência\b/giu],
  ["qualidade superior", /\bqualidade superior\b/giu],
  ["parceiro de confiança", /\bparceiro de confiança\b/giu],
  ["líder de mercado", /\blíder de mercado\b/giu],
  ["melhores preços", /\bmelhores preços\b/giu],
  ["entrega imediata", /\bentrega imediata\b/giu],
  ["stock permanente", /\bstock permanente\b/giu],
];


const htmlFiles = collectFiles(outputRoot, [".html"]);
const findings = [];
let portuguesePages = 0;

for (const filePath of htmlFiles) {
  const html = readFileSync(filePath, "utf8");
  const language = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)?.[1] || "";
  const corpus = extractEditorialText(html);
  const relativePagePath = filePath.slice(outputRoot.length + 1).replaceAll("\\", "/");
  // These two paths are the only approved legacy KARTA compatibility aliases.
  // They may retain the old URL label only while noindex and canonical to SOURCE AO.
  const retiredRedirectTargets = new Map([
    ["karta/index.html", "/source-ao/"],
    ["en/karta/index.html", "/en/source-ao/"],
  ]);
  const retiredRedirectTarget = retiredRedirectTargets.get(relativePagePath);
  if (retiredRedirectTarget) {
    const robotsContent = html.match(/<meta\b[^>]*name=["']robots["'][^>]*content=["']([^"']+)["']/i)?.[1] ?? "";
    const canonicalHref = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
    let canonicalPath = "";
    try { canonicalPath = canonicalHref ? new URL(canonicalHref).pathname : ""; } catch {}
    if (!/\bnoindex\b/i.test(robotsContent)) {
      findings.push({ file: relativePagePath, term: "KARTA compatibility indexability", context: "Retired KARTA compatibility pages must remain noindex." });
    }
    if (canonicalPath !== retiredRedirectTarget) {
      findings.push({ file: relativePagePath, term: "KARTA compatibility canonical", context: "Retired KARTA compatibility pages must canonicalise to " + retiredRedirectTarget });
    }
  }
  if (/\bKARTA\b/i.test(corpus) && !retiredRedirectTarget) {
    findings.push({ file: relativePagePath, term: "retired KARTA product", context: "KARTA must not appear in current institutional pages." });
  }
  if (!language.toLowerCase().startsWith("pt")) continue;
  portuguesePages += 1;

  const isNoindexPage = /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*\bnoindex\b/i.test(html);
  const editorialRules = isNoindexPage
    ? [...legacySpellings, ...genericCommercialClaims]
    : [...legacySpellings, ...nonPortugueseCommercialTerms, ...genericCommercialClaims];
  for (const [label, pattern] of editorialRules) {
    pattern.lastIndex = 0;
    const matches = [...corpus.matchAll(pattern)].slice(0, 3);
    for (const match of matches) {
      findings.push({
        file: relativePagePath,
        term: label,
        context: corpus.slice(Math.max(0, match.index - 65), Math.min(corpus.length, match.index + match[0].length + 65)).trim(),
      });
    }
  }
}

const globalPublicFiles = ["llms.txt", "company-profile.json"]
  .map((name) => join(outputRoot, name))
  .filter(existsSync);
for (const filePath of globalPublicFiles) {
  const content = readFileSync(filePath, "utf8");
  if (/\bKARTA\b/i.test(content)) {
    findings.push({ file: filePath.slice(outputRoot.length + 1), term: "retired KARTA product", context: "KARTA must not appear in current institutional discovery content." });
  }
}

if (findings.length) {
  console.error("Editorial audit failed. Correct the following Portuguese copy before release:");
  for (const finding of findings) {
    console.error("- " + finding.file + " — " + finding.term + " — " + finding.context);
  }
  process.exit(1);
}

console.log("Editorial audit passed: " + portuguesePages + " Portuguese pages checked for spelling consistency and commercial terminology.");
