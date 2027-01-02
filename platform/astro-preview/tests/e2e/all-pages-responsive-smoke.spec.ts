import AxeBuilder from "@axe-core/playwright";
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test } from "@playwright/test";

const distRoot = join(process.cwd(), "dist");
function collectHtmlFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectHtmlFiles(fullPath);
    if (!entry.isFile() || !entry.name.endsWith(".html")) return [];
    const rel = relative(distRoot, fullPath).replaceAll("\\", "/");
    if (rel === "404.html" || rel.endsWith("/404.html")) return [];
    if ([
      "coberturas-industriais/index.html",
      "fornecimento-de-epi-e-fardamento/index.html",
      "en/industrial-roofing/index.html",
      "en/ppe-workwear/index.html",
      "coberturas-industriais.html/index.html",
      "fornecimento-de-epi-e-fardamento.html/index.html",
      "areas-de-negocio/index.html",
      "en/business-areas/index.html",
      "karta/index.html",
      "en/karta/index.html",
      "en/source-ao/partner-application.html/index.html",
      "rfq-en.html/index.html",
      "rfq.html/index.html",
      "source-ao/partner-application.html/index.html",
      "source-ao/rfq.html/index.html",
    ].includes(rel)) return [];
    return [fullPath];
  });
}
function routeFromFile(file: string): string {
  const rel = relative(distRoot, file).replaceAll("\\", "/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return "/" + rel.slice(0, -"index.html".length);
  return "/" + rel;
}
const generatedRoutes = [...new Set(collectHtmlFiles(distRoot).map(routeFromFile))].sort();
const viewports = [
  { name: "desktop 1440px", width: 1440, height: 1000 },
  { name: "mobile 390px", width: 390, height: 844 },
];
test("the static build contains the expected bilingual page set", async ({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "The page inventory is checked once.");
  expect(generatedRoutes.length, "The static build must expose its complete HTML page set").toBeGreaterThanOrEqual(50);
});
for (const route of generatedRoutes) {
  test(`generated page ${route} passes responsive and accessibility checks`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "One Chromium run checks both viewport sizes for every generated route.");
    test.setTimeout(60_000);
    const issues: string[] = [];
    let routeReady = true;
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const response = await page.goto(route, { waitUntil: "load" });
      if (response?.status() !== 200) {
        issues.push("HTTP " + (response?.status() ?? "sem resposta") + " em " + viewport.name);
        routeReady = false;
        break;
      }
      const inspection = await page.evaluate(() => ({
        title: document.title.trim(),
        language: document.documentElement.lang,
        robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") || "",
        headingCount: document.querySelectorAll("h1").length,
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        imagesWithoutAlt: [...document.images].filter((image) => !image.hasAttribute("alt")).map((image) => image.getAttribute("src") || "(source não identificada)"),
        bodyText: document.body.innerText,
      }));
      if (!inspection.title) issues.push("título vazio em " + viewport.name);
      if (inspection.headingCount === 0) issues.push("sem H1 em " + viewport.name);
      const englishInternalRoutes = new Set(["/source-ao/ops.html"]);
      const expectedLanguage = englishInternalRoutes.has(route) || route === "/en/" || route.startsWith("/en/") ? "en" : "pt-AO";
      if (inspection.language !== expectedLanguage) issues.push("idioma " + inspection.language + ", esperado " + expectedLanguage);
      if (inspection.documentWidth > inspection.viewportWidth + 1) issues.push("overflow horizontal de " + (inspection.documentWidth - inspection.viewportWidth) + "px em " + viewport.name);
      if (inspection.imagesWithoutAlt.length) issues.push("imagens sem atributo alt em " + viewport.name + ": " + inspection.imagesWithoutAlt.join(", "));
      if (route === "/en/supply/international-partners/" && (!inspection.bodyText.includes("Submit a supply requirement") || inspection.bodyText.includes("Enviar uma necessidade de fornecimento"))) {
        issues.push("English international-partners CTA is not fully translated in " + viewport.name);
      }
      const internalToolRoutes = new Set([
        "/source-ao/ops.html",
        "/source-ao/requests.html",
        "/source-ao/review.html",
        "/source-ao/confirm.html",
        "/source-ao/supplier-discovery.html",
        "/source-ao/website-leads.html",
        "/source-ao/track.html",
        "/source-ao/track/",
        "/en/source-ao/track/",
        "/source-ao/operations/",
        "/en/source-ao/operations/"
      ]);
      const sourceAoLegalRoutes = new Set(["/source-ao/privacy.html", "/source-ao/terms.html"]);
      const internalToolPage = internalToolRoutes.has(route) || sourceAoLegalRoutes.has(route);
      if (!internalToolPage && route !== "/en/" && !route.startsWith("/en/")) {
        // Cloudflare Workers AI is the vendor's official product name, not untranslated editorial copy.
        const editorialBodyText = inspection.bodyText.replace(/\bCloudflare Workers AI\b/g, " ");
        const forbiddenPortuguese = [
          /\bactualiza[cç][aã]o\b/i,
          /\bprojectos?\b/i,
          /\bprotecção\b/i,
          /\beléctrico\b/i,
          /\belectricidade\b/i,
          /\bfactura\b/i,
          /\bdirectamente\b/i,
          /\bdirecto\b/i,
          /\bactividade\b/i,
          /\bactuação\b/i,
          /\bperspectiva\b/i,
          /\bSeleccione\b/i,
          /\bescopo\b/i,
          /\bprocurement\b/i,
          /\bsourcing\b/i,
          /\bactual\b/i,
          /\binteracções\b/i,
          /\befectu(?:ado|ada|ar|ou|ando)\b/i,
          /\brecepção\b/i,
          /\boptimiza[cç][aã]o\b/i,
          /\bexact[oa]s?\b/i,
          /\bselecção\b/i,
          /\binteracção\b/i,
          /\bactualizad[oa]s?\b/i,
          /\bactivad[oa]s?\b/i,
          /\bactiva\b/i,
          /\bprotecções\b/i,
          /\bFacilities\b/i,
          /\bBusiness Services\b/i,
          /\bAI\b/i,
        ];
        for (const pattern of forbiddenPortuguese) {
          if (pattern.test(editorialBodyText)) issues.push("termo a normalizar " + pattern + " em " + viewport.name);
        }
      }
      if (route === "/") {
        if (/A plataforma digital da HMATIAS está em actualização|Abrir Assistente HMATIAS|KARTA Identity Wallet|HMATIAS Clean/i.test(inspection.bodyText)) {
          issues.push("conteúdo legado ou widget desatualizado na homepage em " + viewport.name);
        }
      }
    }
    if (routeReady) {
      await page.setViewportSize({ width: 1440, height: 1000 });
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      for (const violation of axe.violations.filter((item) => item.impact === "critical" || item.impact === "serious")) {
        issues.push("axe " + violation.impact + " / " + violation.id + " — " + violation.nodes.map((node) => node.target.join(" ")).join("; "));
      }
    }
    expect(issues, "Audit findings for " + route).toEqual([]);
  });
}
