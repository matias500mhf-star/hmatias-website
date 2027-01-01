import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveSiteUrl } from "./site-url.mjs";

const outDir = fileURLToPath(new URL("../dist/", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const indexPath = join(outDir, "index.html");
assert.ok(existsSync(indexPath), "Astro build must generate dist/index.html");

const html = readFileSync(indexPath, "utf8");
const configuredLeadApiBase = String(process.env.PUBLIC_SOURCE_AO_API_BASE ?? "").trim();
const expectedContactPreviewAttribute = configuredLeadApiBase
  ? 'data-preview="false"'
  : 'data-preview="true"';
for (const route of [
  "index.html",
  "contacto/index.html",
  "en/index.html",
  "en/contact/index.html",
]) {
  const pagePath = join(outDir, route);
  assert.ok(existsSync(pagePath), "Commercial contact page must exist: " + route);
  const page = readFileSync(pagePath, "utf8");
  assert.ok(page.includes("data-hm-contact-panel"), "Contact form must render on " + route);
  assert.ok(
    page.includes(expectedContactPreviewAttribute),
    "Contact form must reflect whether a validated API is configured on " + route,
  );
}


const retiredEpiCataloguePath = join(outDir, "catalogos", "ady-ferraz-catalogo-epi.pdf");
assert.ok(!existsSync(retiredEpiCataloguePath), "Retired ADY-FERRAZ catalogue PDF must not be published");
assert.ok(!existsSync(join(outDir, "qr-catalogue-ppe-ady-ferraz.svg")), "Retired ADY-FERRAZ QR must not be published");
const configuredSite = new URL(resolveSiteUrl(process.env));
const expectedHomepageCanonical = new URL("/", configuredSite).toString();
assert.ok(
  html.includes(`<link rel="canonical" href="${expectedHomepageCanonical}"`),
  "Homepage canonical must use the resolved deployment host",
);
const productionIndexingEnabled = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && configuredSite.protocol === "https:"
  && configuredSite.hostname === "comercialhmatiasps.com";
const expectedRobotsPattern = productionIndexingEnabled
  ? /name="robots" content="index, follow"/
  : /name="robots" content="noindex, nofollow"/;
if (process.env.PUBLIC_INDEXING_ENABLED === "true") {
  assert.ok(productionIndexingEnabled, "An indexable build must use the official HTTPS production hostname");
  const productionApiBase = String(process.env.PUBLIC_SOURCE_AO_API_BASE ?? "").trim();
  assert.ok(productionApiBase, "Production builds must configure PUBLIC_SOURCE_AO_API_BASE");
  const parsedProductionApi = new URL(productionApiBase);
  assert.equal(parsedProductionApi.protocol, "https:", "Production SOURCE AO API must use HTTPS");
  assert.ok(!parsedProductionApi.hostname.toLowerCase().includes("staging"), "Production SOURCE AO API must never target staging");
  const productionSourceAoRoutes = [
    "source-ao/index.html",
    "en/source-ao/index.html",
    "source-ao/radar/index.html",
    "en/source-ao/radar/index.html",
    "source-ao/parceiros/index.html",
    "en/source-ao/partners/index.html",
    "source-ao/smart-rfq/index.html",
    "en/source-ao/smart-rfq/index.html",
    "source-ao/track/index.html",
    "en/source-ao/track/index.html",
  ];
  for (const route of productionSourceAoRoutes) {
    const page = readFileSync(join(outDir, route), "utf8");
    assert.ok(page.includes(parsedProductionApi.origin), "Official SOURCE AO route must target the production API: " + route);
    assert.ok(page.includes('environment: "production"'), "Official SOURCE AO route must expose the production runtime: " + route);
  }
  const privateOperationsRuntime = readFileSync(join(outDir, "source-ao", "runtime-config.js"), "utf8");
  assert.ok(privateOperationsRuntime.includes(parsedProductionApi.origin), "Private operations tools must target the production Worker");
  assert.ok(privateOperationsRuntime.includes('environment: "production"'), "Private operations tools must use the production runtime");
}
assert.match(html, /<html lang="pt-AO"/, "Portuguese Angola document language must be present");
assert.match(html, expectedRobotsPattern, productionIndexingEnabled ? "Official production build must be indexable" : "Preview must not be indexed");
const robotsTxtPath = join(outDir, "robots.txt");
assert.ok(existsSync(robotsTxtPath), "Every deployment must publish an explicit robots.txt");
const robotsTxt = readFileSync(robotsTxtPath, "utf8");
if (productionIndexingEnabled) {
  assert.ok(robotsTxt.includes("User-agent: OAI-SearchBot\nAllow: /"), "Production robots.txt must explicitly allow ChatGPT search crawling");
  assert.ok(robotsTxt.includes("User-agent: GPTBot\nDisallow: /"), "Production robots.txt must keep GPTBot blocked");
  assert.ok(robotsTxt.includes("User-agent: *\nAllow: /"), "Production robots.txt must allow general search crawling");
  for (const privatePath of ["/admin/", "/source-ao/ops.html", "/source-ao/review.html", "/source-ao/requests.html", "/source-ao/backend/", "/source-ao/docs/", "/source-ao/confirm/", "/source-ao/track/", "/source-ao/operations/", "/en/source-ao/operations/", "/source-ao/website-leads.html", "/source-ao/supplier-discovery.html"]) {
    assert.ok(robotsTxt.includes("Disallow: " + privatePath), "Production robots.txt must exclude operational path: " + privatePath);
  }
  assert.ok(robotsTxt.includes("Sitemap: https://comercialhmatiasps.com/sitemap.xml"), "Production robots.txt must reference the official sitemap");
  const sitemapPath = join(outDir, "sitemap.xml");
  assert.ok(existsSync(sitemapPath), "Indexable production build must generate sitemap.xml");
  const sitemapXml = readFileSync(sitemapPath, "utf8");
  assert.ok(sitemapXml.includes("http://www.sitemaps.org/schemas/sitemap/0.9"), "Production sitemap XML namespace is missing");
  assert.ok(sitemapXml.includes("https://comercialhmatiasps.com/"), "Production sitemap must include canonical official URLs");
  assert.ok((sitemapXml.match(/<url>/g) || []).length >= 40, "Production sitemap must include the complete public page set");
} else {
  assert.ok(robotsTxt.includes("User-agent: *\nDisallow: /"), "Preview robots.txt must block crawling");
  assert.ok(!existsSync(join(outDir, "sitemap.xml")), "No indexable sitemap may be emitted for a noindex preview");
}
assert.match(html, /property="og:title"/, "Open Graph title is missing");
assert.match(html, /property="og:description"/, "Open Graph description is missing");
assert.match(html, /name="twitter:card" content="summary_large_image"/, "Twitter card metadata is missing");
assert.match(html, /Construção, remodelação, manutenção/, "Homepage H1 must identify HMATIAS core services");
assert.match(html, /clientes particulares/, "Homepage must explicitly include private clients");
assert.match(html, /<body class="site-preview"(?:\s|>)/, "Non-production builds must keep the preview environment marker");
const sharedStyles = readFileSync(join(repoRoot, "platform/astro-preview/src/styles/global.css"), "utf8");
assert.match(sharedStyles, /body\.site-production \.preview-bar,[\s\S]*?body\.site-production \.preview-disclaimer\s*\{[^}]*display:\s*none/, "Preview labels must be hidden in production builds");
assert.match(html, /geral@comercialhmatiasps\.com/, "Commercial email is missing");
assert.match(html, /info@comercialhmatiasps\.com/, "Institutional email is missing");
assert.match(html, /Rua A, Casa n.º 31, Bairro 1.º de Maio, Viana, Luanda/, "Company address is missing");
assert.match(html, /WhatsApp/, "WhatsApp contact is missing");
assert.match(html, /Construção/, "Footer construction links are missing");
assert.match(html, /Serviços/, "Footer services links are missing");
assert.match(html, /Contacto e localização/, "Footer contact column is missing");
assert.match(html, /Todos os direitos reservados/, "Footer legal copyright line is missing");
assert.match(html, /Pesquisa orientada/, "Homepage supply section must use the approved wording");
assert.doesNotMatch(html, /Posouisa orientada/, "Homepage must not contain the corrupted supply heading");
assert.match(html, /Atendemos empresas, instituições e clientes particulares\. Descreva a obra, o serviço ou o fornecimento pretendido, a localização e o prazo\. Para materiais, indique a referência, quantidade e especificação técnica\./, "Homepage contact introduction must remain complete and readable");
assert.doesNotMatch(html, /info@comercialhmatiasps\.com\.\s*·/, "Institutional email must not contain an extra full stop");
assert.match(html, /alt="Interior em construção com alvenaria, tubagens e caixas técnicas embutidas"/, "Homepage must render the third authentic embedded-installations photograph");
const copyrightLine = html.match(/<p class="footer-legal-id">([\s\S]*?)<\/p>/)?.[1] ?? "";
assert.ok(copyrightLine.includes("HMATIAS"), "Footer copyright must contain the Latin company name");
assert.doesNotMatch(copyrightLine, /[\u0370-\u03FF]/, "Footer copyright must not use Greek lookalike characters");
assert.match(html, /Projetos em desenvolvimento/, "Portuguese footer must follow the established pre-agreement spelling");
assert.match(html, /Voltar ao topo/, "Footer back-to-top link is missing");
const menuTabsHtml = html.match(/<nav class="hm-navigation-tabs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(menuTabsHtml, "Contextual primary navigation tabs are missing");
for (const label of ["Empresa", "Soluções", "Fornecimento", "Projetos", "SOURCE AO"]) {
  assert.ok(menuTabsHtml.includes(label), "Portuguese contextual navigation is missing: " + label);
}
for (const key of ["company", "solutions", "supply", "projects", "source"]) {
  assert.ok(menuTabsHtml.includes('data-menu-tab="' + key + '"'), "Portuguese navigation tab is missing: " + key);
  assert.ok(html.includes('data-menu-panel="' + key + '"'), "Portuguese navigation panel is missing: " + key);
}
for (const href of [
  "/empresa/", "/credibilidade/", "/brochura-institucional/",
  "/construcao/", "/facilities/", "/business-services/",
  "/supply/", "/supply/solucoes-arquitetonicas/", "/source-ao/smart-rfq/",
  "/catalogo-obras/", "/estaleiro/", "/blog/",
  "/source-ao/", "/source-ao/radar/"
]) {
  assert.ok(html.includes('href="' + href + '"'), "Portuguese contextual navigation destination is missing: " + href);
}
assert.match(html, /class="hm-menu-trigger"/, "Menu trigger is missing");
assert.match(html, /<a\b[^>]*class="[^"]*hm-header-cta[^"]*"[^>]*href="#contacto"/, "Portuguese header must provide direct commercial contact");
const englishHomeHtml = readFileSync(join(outDir, "en", "index.html"), "utf8");
const englishMenuTabsHtml = englishHomeHtml.match(/<nav class="hm-navigation-tabs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(englishMenuTabsHtml, "English contextual navigation tabs are missing");
for (const label of ["Company", "Solutions", "Supply", "Projects", "SOURCE AO"]) {
  assert.ok(englishMenuTabsHtml.includes(label), "English contextual navigation is missing: " + label);
}
for (const href of [
  "/en/about/", "/en/credibility/", "/en/company-brochure/",
  "/en/construction/", "/en/facilities/", "/en/business-services/",
  "/en/supply/", "/en/supply/architectural-solutions/", "/en/source-ao/smart-rfq/",
  "/en/works-catalogue/", "/en/integrated-yard/", "/en/blog/",
  "/en/source-ao/", "/en/source-ao/radar/"
]) {
  assert.ok(englishHomeHtml.includes('href="' + href + '"'), "English contextual navigation destination is missing: " + href);
}
assert.match(englishHomeHtml, /<a\b[^>]*class="[^"]*hm-header-cta[^"]*"[^>]*href="#contact"/, "English header must provide direct commercial contact");
assert.match(html, /mailto:geral@comercialhmatiasps\.com/, "Footer commercial mail link is missing");
assert.match(html, /tel:\+244948806673/, "Footer telephone link is missing");
assert.match(html, /SOURCE AO/, "Source AO footer link is missing");
for (const [relativePath, destination] of [
  ["areas-de-negocio/index.html", "/#servicos"],
  ["en/business-areas/index.html", "/en/#services"],
  ["karta/index.html", "/source-ao/"],
  ["en/karta/index.html", "/en/source-ao/"],
  ["coberturas-industriais/index.html", "/construcao/#coberturas-industriais"],
  ["fornecimento-de-epi-e-fardamento/index.html", "/supply/#epi-fardamento"],
  ["en/industrial-roofing/index.html", "/en/construction/#industrial-roofing"],
  ["en/ppe-workwear/index.html", "/en/supply/#ppe-workwear"],
  ["coberturas-industriais.html/index.html", "/construcao/#coberturas-industriais"],
  ["fornecimento-de-epi-e-fardamento.html/index.html", "/supply/#epi-fardamento"],
]) {
  const redirectPath = join(outDir, relativePath);
  assert.ok(existsSync(redirectPath), `Retired business-area URL must remain available as a redirect: /${relativePath}`);
  const redirectHtml = readFileSync(redirectPath, "utf8");
  assert.match(redirectHtml, /http-equiv=["']refresh["']/i, `Retired route must redirect automatically: /${relativePath}`);
  assert.ok(redirectHtml.includes(destination), `Retired route must lead to ${destination}: /${relativePath}`);
}

const constructionPt = readFileSync(join(outDir, "construcao", "index.html"), "utf8");
assert.ok(constructionPt.includes('id="coberturas-industriais"'), "Construction must contain the consolidated industrial-roofing section");
assert.match(constructionPt, /href="\/contacto\/\?service=construction(?:&amp;|&)request=project"/, "Industrial-roofing CTA must route to the construction contact form");
const constructionEn = readFileSync(join(outDir, "en", "construction", "index.html"), "utf8");
assert.ok(constructionEn.includes('id="industrial-roofing"'), "English Construction must contain the consolidated industrial-roofing section");
assert.match(constructionEn, /href="\/en\/contact\/\?service=construction(?:&amp;|&)request=project"/, "English industrial-roofing CTA must route to the construction contact form");
const supplyPt = readFileSync(join(outDir, "supply", "index.html"), "utf8");
assert.ok(supplyPt.includes('id="epi-fardamento"'), "Supply must contain the consolidated EPI and workwear family");
assert.match(supplyPt, /href="\/source-ao\/smart-rfq\/\?category=industrial-supply(?:&amp;|&)request=EPI%20e%20fardamento%20profissional"/, "EPI and workwear must prefill the Portuguese SOURCE AO quotation");
assert.ok(!supplyPt.includes("ady-ferraz") && !supplyPt.includes("qr-catalogue-ppe"), "Portuguese Supply must not publish the retired ADY-FERRAZ catalogue or QR");
const supplyEn = readFileSync(join(outDir, "en", "supply", "index.html"), "utf8");
assert.ok(supplyEn.includes('id="ppe-workwear"'), "English Supply must contain the consolidated PPE and workwear family");
assert.match(supplyEn, /href="\/en\/source-ao\/smart-rfq\/\?category=industrial-supply(?:&amp;|&)request=PPE%20and%20professional%20workwear"/, "PPE and workwear must prefill the English SOURCE AO quotation");
assert.ok(!supplyEn.includes("ady-ferraz") && !supplyEn.includes("qr-catalogue-ppe"), "English Supply must not publish the retired ADY-FERRAZ catalogue or QR");

const publicSourceAoCatalogPath = join(outDir, "api", "source-ao", "catalog.json");
assert.ok(existsSync(publicSourceAoCatalogPath), "Sanitised static SOURCE AO catalogue endpoint must be generated");
const publicSourceAoCatalog = JSON.parse(readFileSync(publicSourceAoCatalogPath, "utf8"));
assert.equal(publicSourceAoCatalog.version, "1.0", "Static public catalogue version must match the reviewed release");
const reviewedPublicCataloguePath = join(repoRoot, "source-ao", "data", "public-catalog.json");
assert.ok(existsSync(reviewedPublicCataloguePath), "Reviewed public catalogue source must exist");
const reviewedPublicCatalogue = JSON.parse(readFileSync(reviewedPublicCataloguePath, "utf8"));
assert.equal(publicSourceAoCatalog.items.length, reviewedPublicCatalogue.items.length,
  "Static public catalogue must include every reviewed public entry");
assert.deepEqual(publicSourceAoCatalog.items, reviewedPublicCatalogue.items,
  "Static public catalogue entries must match the reviewed and sanitised source");
assert.equal(
  publicSourceAoCatalog.items.filter((item) => item.id.startsWith("item-carbodiam-sku-")).length,
  reviewedPublicCatalogue.items.filter((item) => item.id.startsWith("item-carbodiam-sku-")).length,
  "Static public catalogue must preserve every reviewed Carbodiam SKU reference",
);
assert.ok(!publicSourceAoCatalog.items.some((item) => item.id === "item-formaldehyde"),
  "Restricted chemical item must remain excluded from the public catalogue");
const publicCatalogueItemKeys = new Set(["id", "name", "aliases", "category", "subcategory", "specification", "keywords", "name_pt", "specification_pt"]);
for (const item of publicSourceAoCatalog.items) {
  for (const key of Object.keys(item)) {
    assert.ok(publicCatalogueItemKeys.has(key), `Unapproved field ${key} in static public catalogue item ${item.id}`);
  }
}
assert.match(publicSourceAoCatalog.public_rule, /Supplier identities, sourcing channels, prices, stock, availability and internal commercial data are not included/i,
  "Static public catalogue must declare its privacy boundary");

const sourceAoLanding = readFileSync(join(outDir, "source-ao", "index.html"), "utf8");
assert.ok(sourceAoLanding.includes('href="/source-ao/radar/"'), "SOURCE AO landing page must link to the opportunity Radar");
assert.ok(sourceAoLanding.includes('href="/source-ao/parceiros/"'), "SOURCE AO landing page must link to the partner application");
const sourceAoLandingEn = readFileSync(join(outDir, "en", "source-ao", "index.html"), "utf8");
assert.ok(sourceAoLandingEn.includes('href="/en/source-ao/radar/"'), "English SOURCE AO landing page must link to the opportunity Radar");
assert.ok(sourceAoLandingEn.includes('href="/en/source-ao/partners/"'), "English SOURCE AO landing page must link to the partner application");
assert.match(html, /Blog · (?:Novidades|Guias técnicos)/, "Blog footer link must identify the updates and editorial content area");

const footerHtml = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0];
assert.ok(footerHtml, "Homepage footer is missing");
const portugueseFooterOrder = ["footer-identity", "footer-explore", "footer-operations", "footer-contacts"]
  .map((className) => footerHtml.indexOf('class="footer-column ' + className + '"'));
assert.ok(portugueseFooterOrder.every((position) => position >= 0), "Every Portuguese footer column must be present");
assert.ok(portugueseFooterOrder.every((position, index) => index === 0 || position > portugueseFooterOrder[index - 1]), "Portuguese footer order must be Identity, Explore, Operational Areas, Contact");
assert.equal((footerHtml.match(/class="footer-column footer-(?:identity|operations|explore|contacts)"/g) || []).length, 4, "Footer must have four organised columns");
const operationsHtml = footerHtml.match(/<nav class="footer-column footer-operations"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(operationsHtml, "Operational areas footer column is missing");
assert.equal((operationsHtml.match(/class="footer-area-link"/g) || []).length, 4, "Footer must list the four HMATIAS operational areas");
assert.equal((operationsHtml.match(/class="footer-subnav"/g) || []).length, 1, "Construction must contain one nested resources group");
assert.match(operationsHtml, /href="\/catalogo-obras\//, "Works catalogue must be nested under Construction");
assert.match(operationsHtml, /href="\/estaleiro\//, "Development project must be nested under Construction");
assert.doesNotMatch(operationsHtml, /KARTA Wallet/, "KARTA must remain outside operational areas");
const exploreHtml = footerHtml.match(/<nav class="footer-column footer-explore"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(exploreHtml, "Explore footer column is missing");
assert.equal((exploreHtml.match(/<a\b/g) || []).length, 3, "Explore must contain exactly three links");
assert.doesNotMatch(exploreHtml, /KARTA|karta/i, "Retired KARTA product must not appear in Explore");
assert.match(exploreHtml, /footer-source-link/, "SOURCE AO must receive a restrained Explore accent");
assert.doesNotMatch(exploreHtml, /Smart RFQ|Projetos|Catálogo de Obras/, "Construction resources must not be duplicated in Explore");
assert.doesNotMatch(html, /<section class="karta-feature"/, "KARTA must not be a homepage section");
const portugueseHomepageMain = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
assert.doesNotMatch(portugueseHomepageMain, /<section[^>]*class=["'][^"']*\bsource-ao-highlight\b/i,
  "Portuguese homepage must not contain a dedicated SOURCE AO promotional section");
const contextualSupplyRfq = portugueseHomepageMain.match(/<div class=["']contact-rfq-note["'][\s\S]*?<\/div>/)?.[0] ?? "";
assert.match(contextualSupplyRfq, /href=["']\/source-ao\/smart-rfq\//,
  "The commercial contact section must retain its contextual multi-item supply RFQ route");
assert.match(footerHtml ?? "", /footer-source-link/, "SOURCE AO must remain accessible from the footer");

assert.doesNotMatch(englishHomeHtml, /href=["\']https?:\/\/(?:www\.)?synvor-industrial\.com\/?["\']/i, "English homepage must not link the SYNVOR logo to its external website");
const englishNavHtml = englishMenuTabsHtml;
assert.ok(englishNavHtml, "English contextual navigation is missing");
for (const label of ["Company", "Solutions", "Supply", "Projects", "SOURCE AO"]) {
  assert.ok(englishNavHtml.includes(label), "English contextual navigation is missing: " + label);
}
for (const href of [
  "/en/about/", "/en/credibility/", "/en/company-brochure/",
  "/en/construction/", "/en/facilities/", "/en/business-services/",
  "/en/supply/", "/en/supply/architectural-solutions/", "/en/source-ao/smart-rfq/",
  "/en/works-catalogue/", "/en/integrated-yard/", "/en/blog/",
  "/en/source-ao/", "/en/source-ao/radar/"
]) {
  assert.ok(englishHomeHtml.includes('href="' + href + '"'), "English contextual navigation destination is missing: " + href);
}
assert.match(englishHomeHtml, /class="hm-menu-trigger"/, "English menu trigger is missing");
assert.match(englishHomeHtml, /class="header-cta hm-header-cta"[^>]*href="#contact"/, "English header must retain direct commercial contact");
const englishFooterHtml = englishHomeHtml.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0];
assert.ok(englishFooterHtml, "English homepage footer is missing");
const englishFooterOrder = ["footer-identity", "footer-explore", "footer-operations", "footer-contacts"]
  .map((className) => englishFooterHtml.indexOf('class="footer-column ' + className + '"'));
assert.ok(englishFooterOrder.every((position) => position >= 0), "Every English footer column must be present");
assert.ok(englishFooterOrder.every((position, index) => index === 0 || position > englishFooterOrder[index - 1]), "English footer order must be Identity, Explore, Operational Areas, Contact");
const englishOperationsHtml = englishFooterHtml.match(/<nav class="footer-column footer-operations"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(englishOperationsHtml, "English operational areas footer column is missing");
assert.equal((englishOperationsHtml.match(/class="footer-area-link"/g) || []).length, 4, "English footer must list the four operational areas");
assert.match(englishOperationsHtml, /href="\/en\/works-catalogue\//, "English works catalogue must be nested under Construction");
assert.match(englishOperationsHtml, /href="\/en\/integrated-yard\//, "English projects must be nested under Construction");
const englishExploreHtml = englishFooterHtml.match(/<nav class="footer-column footer-explore"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(englishExploreHtml, "English Explore footer column is missing");
assert.equal((englishExploreHtml.match(/<a\b/g) || []).length, 3, "English Explore must contain exactly three links");
assert.doesNotMatch(englishExploreHtml, /KARTA|karta/i, "Retired KARTA product must not appear in English Explore");
const englishHomepageMain = englishHomeHtml.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
assert.doesNotMatch(englishHomepageMain, /<section[^>]*class=["'][^"']*\bsource-ao-highlight\b/i,
  "English homepage must not contain a dedicated SOURCE AO promotional section");
const englishContextualSupplyRfq = englishHomepageMain.match(/<div class=["']contact-rfq-note["'][\s\S]*?<\/div>/)?.[0] ?? "";
assert.match(englishContextualSupplyRfq, /href=["']\/en\/source-ao\/smart-rfq\//,
  "The English commercial contact section must retain its contextual multi-item supply RFQ route");
assert.doesNotMatch(englishHomeHtml, /<section class="karta-feature"/, "KARTA must not be an English homepage section");
assert.doesNotMatch(html, /class="hero-slogan"/, "Portuguese homepage must not reintroduce the generic hero slogan");
assert.doesNotMatch(footerHtml ?? "", /class="footer-slogan"/, "Portuguese footer must remain factual and must not reintroduce a generic slogan");
assert.doesNotMatch(englishHomeHtml, /class="hero-slogan"/, "English homepage must not reintroduce the generic hero slogan");
assert.doesNotMatch(englishFooterHtml ?? "", /class="footer-slogan"/, "English footer must remain factual and must not reintroduce a generic slogan");
assert.match(html, /class="[^"]*\bhero-photo-note\b/, "Portuguese hero must identify the authentic project photograph");
assert.match(html, /projeto-2\./i, "Portuguese hero must use the approved HMATIAS project photograph");
assert.doesNotMatch(html, /ARQUITECTURA CONCEPTUAL|IMAGEM ILUSTRATIVA/, "Portuguese hero must not retain the retired conceptual-image label");
assert.match(englishHomeHtml, /class="[^"]*\bhero-photo-note\b/, "English hero must identify the authentic project photograph");
assert.match(englishHomeHtml, /projeto-2\./i, "English hero must use the approved HMATIAS project photograph");
assert.doesNotMatch(englishHomeHtml, /CONCEPTUAL ARCHITECTURE|ILLUSTRATIVE IMAGE/, "English hero must not retain the retired conceptual-image label");
assert.match(html, /Instalações Técnicas Embutidas/, "Portuguese homepage gallery must include embedded technical installations");
assert.match(englishHomeHtml, /Embedded Technical Installations/, "English homepage gallery must include embedded technical installations");

const ptHeroStart = html.indexOf('<section class="hero hero-architectural hero-premium"');
const ptIntroStart = html.indexOf('<section class="home-intro"');
const ptServicesStart = html.indexOf('<section class="services section-pad"');
const ptProjectsStart = html.indexOf('<section class="portfolio section-pad"');
const ptSupplyStart = html.indexOf('<section class="home-supply"');
const ptSourceStart = html.indexOf('<section class="home-source"');
const ptSectionOrder = [ptHeroStart, ptIntroStart, ptServicesStart, ptProjectsStart, ptSupplyStart, ptSourceStart];
assert.ok(ptSectionOrder.every((position) => position >= 0), "Portuguese homepage must render every approved section");
assert.ok(ptSectionOrder.every((position, index) => index === 0 || position > ptSectionOrder[index - 1]),
  "Portuguese homepage must preserve Hero, introduction, capabilities, work records, supply and SOURCE AO order");

const enHeroStart = englishHomeHtml.indexOf('<section class="hero hero-architectural hero-premium"');
const enIntroStart = englishHomeHtml.indexOf('<section class="home-intro"');
const enServicesStart = englishHomeHtml.indexOf('<section class="services section-pad"');
const enProjectsStart = englishHomeHtml.indexOf('<section class="portfolio section-pad"');
const enSupplyStart = englishHomeHtml.indexOf('<section class="home-supply"');
const enSourceStart = englishHomeHtml.indexOf('<section class="home-source"');
const enSectionOrder = [enHeroStart, enIntroStart, enServicesStart, enProjectsStart, enSupplyStart, enSourceStart];
assert.ok(enSectionOrder.every((position) => position >= 0), "English homepage must render every approved section");
assert.ok(enSectionOrder.every((position, index) => index === 0 || position > enSectionOrder[index - 1]),
  "English homepage must preserve Hero, introduction, capabilities, work records, supply and SOURCE AO order");

for (const label of ["Ferramentas diamantadas", "sistemas de bombagem", "equipamentos de proteção individual", "fardamento profissional"]) {
  assert.ok(html.includes(label), "Portuguese homepage Supply summary must identify the product family: " + label);
}
for (const label of ["Diamond tools", "pumping systems", "personal protective equipment", "professional workwear"]) {
  assert.ok(englishHomeHtml.includes(label), "English homepage Supply summary must identify the product family: " + label);
}
assert.doesNotMatch(html, /home-2027|projetos-2027|Soluções 2027/i, "Portuguese homepage must keep dynamic initiatives in the Blog, not on the homepage");
assert.doesNotMatch(englishHomeHtml, /home-2027|projects-2027|2027 solutions/i, "English homepage must keep dynamic initiatives in the Blog, not on the homepage");
assert.match(footerHtml ?? "", /<a\b[^>]*href="\/empresa\/"[^>]*>\s*Sobre a HMATIAS\s*<\/a>/, "Footer About link must point to the About page");
assert.match(footerHtml ?? "", /<a\b[^>]*href="\/credibilidade\/"[^>]*>\s*Credibilidade\s*<\/a>/, "Footer credibility link must point to the credibility page");
assert.match(html, /Política de Privacidade/, "Privacy Policy footer link is missing");
assert.match(html, /Política de Cookies/, "Cookie Policy footer link is missing");
assert.match(html, /Termos e Condições/, "Terms footer link is missing");
assert.match(html, /Acessibilidade/, "Accessibility footer link is missing");
assert.match(html, /5001578065/, "Company tax number is missing");
assert.match(html, /24\.094-23/, "Company commercial registration is missing");
assert.match(html, /"contactType":"Aquisição e fornecimento"/, "Portuguese structured contact metadata must identify the Supply inbox correctly");
assert.match(html, /Instagram/, "Instagram footer link is missing");
assert.match(html, /REFERÊNCIAS VISUAIS · ELEMENTOS VISÍVEIS/, "Portuguese homepage project gallery must use evidence-safe visual-reference wording");
assert.doesNotMatch(html, /href=["\']https?:\/\/(?:www\.)?synvor-industrial\.com\/?["\']/i, "Portuguese homepage must not link the SYNVOR logo to its external website");
assert.doesNotMatch(html, /OBRA REAL HMATIAS|IMAGENS DE TRABALHOS REAIS/, "Portuguese homepage must not attribute unverified archive photos to HMATIAS work");

for (const activity of ["Construção e remodelação", "Manutenção de instalações", "Aquisição e fornecimento", "Serviços empresariais"]) {
  assert.ok(html.includes(activity), `Activity missing: ${activity}`);
}
for (const project of ["Preparação de Terreno", "Pavilhões com Cobertura Metálica", "Instalações Técnicas Embutidas"]) {
  assert.ok(html.includes(project), `Selected homepage project missing: ${project}`);
}
assert.equal((html.match(/class="project-card"/g) || []).length, 3, "Portuguese homepage must show three selected supporting project photographs");
assert.equal((englishHomeHtml.match(/class="project-card"/g) || []).length, 3, "English homepage must show three selected supporting project photographs");

const blogPath = join(outDir, "blog", "index.html");
assert.ok(existsSync(blogPath), "Blog page must be generated");
const blogHtml = readFileSync(blogPath, "utf8");
assert.match(blogHtml, /Novidades e conhecimento técnico/, "Portuguese Blog must position updates and applied technical knowledge");
assert.match(blogHtml, /Painéis acústicos/, "Portuguese Blog must include acoustic technical content");
assert.match(blogHtml, /Bombagem solar/, "Portuguese Blog must include solar pumping technical content");
assert.match(blogHtml, /Guias técnicos/, "Portuguese Blog must group evergreen articles as technical guides");
assert.match(blogHtml, /Obras documentadas/, "Portuguese Blog must group work records separately from technical guides");
assert.ok(blogHtml.includes("/blog/como-preparar-um-pedido-de-cotacao/"), "Blog must link to its published Supply guide");
assert.ok(!blogHtml.includes("EM PREPARAÇÃO"), "The blog must not present the featured article as a placeholder");
assert.match(blogHtml, /editorial-feature-visual/, "Featured Blog article must include an editorial image");
assert.match(blogHtml, /Imagem ilustrativa/, "Portuguese Blog must label editorial imagery as illustrative");
assert.match(blogHtml, /Crédito fotográfico/, "Portuguese Blog must credit editorial photography");
assert.match(blogHtml, /images\.unsplash\.com/, "Portuguese Blog must use its approved illustrative image source");
const englishBlogHtml = readFileSync(join(outDir, "en", "blog", "index.html"), "utf8");
assert.match(englishBlogHtml, /Illustrative image only/, "English Blog must label editorial imagery as illustrative");
assert.match(englishBlogHtml, /Photo credit/, "English Blog must credit editorial photography");
assert.match(englishBlogHtml, /images\.unsplash\.com/, "English Blog must use its approved illustrative image source");
assert.match(englishBlogHtml, /Updates and technical insight/, "English Blog must position updates and applied technical knowledge");
assert.match(englishBlogHtml, /Acoustic panels/, "English Blog must include acoustic technical content");
assert.match(englishBlogHtml, /solar water pumping/i, "English Blog must include solar water pumping technical content");
assert.match(englishBlogHtml, /Technical guides/, "English Blog must group evergreen articles as technical guides");
assert.match(englishBlogHtml, /Documented work/, "English Blog must group work records separately from technical guides");

const brochurePtPath = join(outDir, "brochura-institucional", "index.html");
const brochureEnPath = join(outDir, "en", "company-brochure", "index.html");
assert.ok(existsSync(brochurePtPath), "Portuguese institutional brochure must be generated");
assert.ok(existsSync(brochureEnPath), "English company brochure must be generated");
const brochurePt = readFileSync(brochurePtPath, "utf8");
const brochureEn = readFileSync(brochureEnPath, "utf8");
assert.equal((brochurePt.match(/class="brochure-sheet brochure-v2-sheet/g) || []).length, 6, "Portuguese institutional brochure must contain six A4 sheets");
assert.equal((brochureEn.match(/class="brochure-sheet brochure-v2-sheet/g) || []).length, 6, "English company brochure must contain six A4 sheets");
for (const label of ["Armazém em estrutura metálica", "Preparação e movimentação de terreno", "Substituição localizada de cobertura", "Pavilhões com cobertura metálica", "Avaliação", "Planeamento", "Coordenação", "Monitorização e controlo", "Painéis acústicos", "Sistemas de bombagem solar", "Drenagem e infraestruturas hidráulicas", "Pavimentação e pisos industriais", "Acabamentos interiores"]) {
  assert.ok(brochurePt.includes(label), "Portuguese brochure is missing portfolio/capability content: " + label);
}
for (const label of ["Steel-framed warehouse", "Site preparation and earthmoving", "Localised metal roof replacement", "Metal-roofed pavilions", "Assessment", "Planning", "Coordination", "Monitoring and control", "Acoustic panels", "Solar pumps", "Drainage and hydraulic infrastructure", "Industrial paving and flooring", "Interior finishes"]) {
  assert.ok(brochureEn.includes(label), "English brochure is missing portfolio/capability content: " + label);
}
assert.match(brochurePt, /Sistema de Gestão da Qualidade ISO 9001:2015 em implementação/, "Portuguese brochure must not imply ISO certification");
assert.match(brochureEn, /ISO 9001:2015 Quality Management System implementation is in progress/, "English brochure must not imply ISO certification");
assert.match(brochurePt, /\+244 974 429 090/, "Portuguese brochure must use the current alternate management contact");
assert.match(brochureEn, /\+244 974 429 090/, "English brochure must use the current alternate management contact");
assert.doesNotMatch(brochurePt + brochureEn, /\+244 972 429 090|BNI\s*,?\s*C Tower/i, "Brochures must not repeat the outdated alternative phone or unverified additional address from the uploaded English PDF");

for (const [archiveHtml, languageLabel] of [[blogHtml, "Portuguese"], [englishBlogHtml, "English"]]) {
  assert.match(archiveHtml, /width="1200" height="675"/, languageLabel + " Blog archive must reserve a 16:9 image frame");
  assert.match(archiveHtml, /1920w/, languageLabel + " Blog archive must offer a large-screen responsive image source");
  assert.match(archiveHtml, /h=675/, languageLabel + " Blog archive image URLs must use the 16:9 crop");
}
const editorialStyles = readFileSync(join(repoRoot, "platform/astro-preview/src/styles/global.css"), "utf8");
assert.match(editorialStyles, /\.editorial-feature-visual img,[\s\S]*?aspect-ratio:\s*16\s*\/\s*9/, "Blog archive imagery must keep a consistent 16:9 crop");
assert.match(editorialStyles, /\.article-cover-figure img[\s\S]*?aspect-ratio:\s*16\s*\/\s*9/, "Blog article covers must keep a consistent 16:9 crop");
assert.match(editorialStyles, /\.editorial-card-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/, "Blog archive must use a readable single-column layout on mobile");
const supplyStyles = readFileSync(join(repoRoot, "platform/astro-preview/src/styles/supply-enhancements.css"), "utf8");
assert.match(supplyStyles, /\.supply-hero-actions,\s*\.supply-source-actions[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/, "Supply calls to action must stack on mobile");
assert.match(supplyStyles, /\.supply-other-needs>a\s*\{[^}]*width:\s*100%/, "Off-catalogue Supply enquiry button must fit the mobile viewport");
const supplyGuidePath = join(outDir, "blog", "como-preparar-um-pedido-de-cotacao", "index.html");
assert.ok(existsSync(supplyGuidePath), "The published HMATIAS Supply guide must be generated");
const supplyGuideHtml = readFileSync(supplyGuidePath, "utf8");
assert.match(supplyGuideHtml, /Como preparar um pedido de cotação/, "Supply guide title is missing");
assert.match(supplyGuideHtml, /quantidade e unidade/i, "Supply guide must explain quantities and units");
assert.match(supplyGuideHtml, /local de entrega/i, "Supply guide must explain delivery destination");
assert.match(supplyGuideHtml, /até 20 linhas/i, "Supply guide must reflect the Smart RFQ item limit");
assert.ok(supplyGuideHtml.includes('href="/source-ao/smart-rfq/"'), "Supply guide must link to Smart RFQ");
assert.match(supplyGuideHtml, /article-cover-figure/, "Supply article must include its editorial cover image");
assert.match(supplyGuideHtml, /Imagem ilustrativa/, "Supply article must disclose that its cover image is illustrative");
assert.match(supplyGuideHtml, /Crédito fotográfico/, "Supply article must credit its editorial cover image");
const accessibilityPath = join(outDir, "acessibilidade", "index.html");
assert.ok(existsSync(accessibilityPath), "Accessibility page must be generated");
const accessibilityHtml = readFileSync(accessibilityPath, "utf8");
assert.match(accessibilityHtml, /acessibilidade/i, "Accessibility page content is missing");


const yardPath = join(outDir, "estaleiro", "index.html");
assert.ok(existsSync(yardPath), "Integrated Yard page must be generated");
const yardHtml = readFileSync(yardPath, "utf8");
assert.match(yardHtml, /Estaleiro Integrado HMATIAS/, "Integrated Yard title is missing");
assert.match(yardHtml, /1\.200 m²/, "Integrated Yard verified plot area must be 1,200 square metres");
assert.match(yardHtml, /40 × 30 m/, "Integrated Yard verified plot dimensions must be 40 by 30 metres");
assert.match(yardHtml, /Estado da implantação/, "Integrated Yard must publish its current implementation status");
assert.match(yardHtml, /Em revisão/, "Integrated Yard must remain marked as under review");
assert.match(yardHtml, /levantamento topográfico/, "Integrated Yard must state the required topographical survey");
assert.match(yardHtml, /projetos de arquitetura, estruturas, drenagem, segurança contra incêndios e instalações técnicas/, "Integrated Yard must identify the outstanding technical design disciplines");
assert.doesNotMatch(yardHtml, /378,53 m²|15,141 × 25 m|Armazém compacto com cobertura lateral|Armazém ampliado com acesso lateral/, "Obsolete plot measurements and superseded layout alternatives must not be published");
assert.doesNotMatch(yardHtml, /yard-plan-image|planta definitiva|plantas de execução/i, "Preliminary project material must not be presented as an approved execution plan");
assert.doesNotMatch(yardHtml, /obra concluída|instalação concluída/i, "Integrated Yard must not be presented as completed");
assert.equal((yardHtml.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length, (yardHtml.match(/<img\b/g) || []).length, "Every yard image must have alt text");

const constructionPath = join(outDir, "construcao", "index.html");
assert.ok(existsSync(constructionPath), "Construction page must be generated");
const constructionHtml = readFileSync(constructionPath, "utf8");
assert.match(constructionHtml, /Construção e/, "Construction page title is missing");
assert.match(constructionHtml, /Pavilhões com cobertura metálica/, "Construction page visual reference is missing");
assert.match(constructionHtml, /Pedido de orçamento/i, "Construction page contact section is missing");
assert.match(constructionHtml, /href="https:\/\/wa\.me\/244948806673\?text=/, "Construction WhatsApp enquiry must include a prefilled service brief");
const constructionImgCount = (constructionHtml.match(/<img\b/g) || []).length;
const constructionImgWithAltCount = (constructionHtml.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(constructionImgWithAltCount, constructionImgCount, "Every construction page image must have an alt attribute");
assert.match(constructionHtml, /anexo-coberto-estrutura-metalica/i, "Construction hero must use its distinct construction-archive photograph");
assert.doesNotMatch(constructionHtml, /instalacoes-embutidas-construcao/i, "Construction hero must not reuse the homepage photograph");

const facilitiesPath = join(outDir, "facilities", "index.html");
assert.ok(existsSync(facilitiesPath), "Facilities page must be generated");
const facilitiesHtml = readFileSync(facilitiesPath, "utf8");
assert.match(facilitiesHtml, /Manutenção de<br[^>]*>\s*<em[^>]*>instalações\./, "Facilities page H1 must use the approved Portuguese service title");
assert.match(facilitiesHtml, /Manutenção de instalações/, "Facilities services are missing");
assert.match(facilitiesHtml, /Chapas perfiladas novas junto a chapas existentes/, "Facilities roofing intervention visual reference is missing");
assert.doesNotMatch(facilitiesHtml, /Registo fotográfico em validação|facilities-photo-validation/i, "Facilities page must not expose internal photo-validation notes");
assert.match(facilitiesHtml, /Pontos de instalação técnica e tubagens embutidas numa parede em construção/i, "Facilities page must retain the available technical-installations photograph");
assert.doesNotMatch(facilitiesHtml, /facilities-interior-stair-finishing/i, "Undecodable Facilities stair photo must not be published");
assert.match(facilitiesHtml, /Pedido de serviço/i, "Facilities contact section is missing");
assert.match(facilitiesHtml, /href="https:\/\/wa\.me\/244948806673\?text=/, "Facilities WhatsApp enquiry must include a prefilled service brief");
const facilitiesImgCount = (facilitiesHtml.match(/<img\b/g) || []).length;
const facilitiesImgWithAltCount = (facilitiesHtml.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(facilitiesImgWithAltCount, facilitiesImgCount, "Every Facilities page image must have an alt attribute");


const supplyPath = join(outDir, "supply", "index.html");
assert.ok(existsSync(supplyPath), "Supply page must be generated");
const supplyHtml = readFileSync(supplyPath, "utf8");
assert.ok(supplyHtml.includes("Ferramentas, bombagem, corte e"), "Portuguese Supply must identify the actual product families in its opening");
assert.ok(supplyHtml.includes("Shakti Pumps") && supplyHtml.includes("SYNVOR Industrial") && !supplyHtml.includes("ADY-FERRAZ"), "Portuguese Supply must identify the three remaining catalogue sources without ADY-FERRAZ");
assert.ok(supplyHtml.includes("qr-catalogue-technical-tools.svg"), "Portuguese Supply must display the direct technical catalogue QR");
assert.ok(supplyHtml.includes('id="epi-fardamento"') && supplyHtml.includes("Pedir cotação de EPI e fardamento"), "Portuguese Supply must retain a generic PPE quotation route without a partner catalogue");
assert.ok(supplyHtml.includes("Reúna os dados antes de pedir cotação.") && supplyHtml.includes("supply-request-checklist"), "Portuguese Supply must render the interactive React request-preparation checklist.");
assert.ok(!supplyHtml.includes("qr-catalogue-ppe-ady-ferraz.svg"), "Portuguese Supply must not display the retired ADY-FERRAZ QR");
assert.ok(supplyHtml.includes('href="/supply/catalogos/ferramentas-tecnicas/"'), "Portuguese Supply must link directly to the technical catalogue");
assert.ok(!supplyHtml.includes("ady-ferraz-catalogo-epi.pdf"), "Portuguese Supply must not expose the retired ADY-FERRAZ PDF link");
assert.ok(supplyHtml.includes('href="/source-ao/smart-rfq/'), "Supply quotation requests must route to SOURCE AO");
assert.ok(supplyHtml.includes("Não encontrou a referência?") && supplyHtml.includes("fabricante ou modelo") && supplyHtml.includes("local de entrega"), "Portuguese Supply must explain what to provide for an off-catalogue request");
assert.ok(!supplyHtml.includes("supplySearchInput") && !supplyHtml.includes("supplyProductGrid") && !supplyHtml.includes("supplyCatalogData") && !supplyHtml.includes("supplyQuoteCart") && !supplyHtml.includes("108 referências"), "Supply homepage must not carry the detailed catalogue or long product list");
assert.ok(!supplyHtml.includes("hmatias-ferramentas-diamantadas-2026.pdf") && !supplyHtml.includes("PREVIEW · PRODUTO DIGITAL") && !supplyHtml.includes("IMAGEM DE REFERÊNCIA · PERFIS E LOGÍSTICA DE FORNECIMENTO"), "Supply must not publish broken PDFs or preview labels");
const supplyImgCount = (supplyHtml.match(/<img/g) || []).length;
const supplyImgWithAltCount = (supplyHtml.match(/<img[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(supplyImgWithAltCount, supplyImgCount, "Every Supply image must have alt text");

const englishSupplyPath = join(outDir, "en", "supply", "index.html");
assert.ok(existsSync(englishSupplyPath), "English Supply page must be generated");
const englishSupplyHtml = readFileSync(englishSupplyPath, "utf8");
assert.ok(englishSupplyHtml.includes("Tools, pumping, cutting and"), "English Supply must identify the actual product families in its opening");
assert.ok(englishSupplyHtml.includes("Shakti Pumps") && englishSupplyHtml.includes("SYNVOR Industrial") && !englishSupplyHtml.includes("ADY-FERRAZ"), "English Supply must identify the three remaining catalogue sources without ADY-FERRAZ");
assert.ok(englishSupplyHtml.includes("qr-catalogue-technical-tools-en.svg"), "English Supply must display the direct technical catalogue QR");
assert.ok(englishSupplyHtml.includes('id="ppe-workwear"') && englishSupplyHtml.includes("Request a PPE and workwear quotation"), "English Supply must retain a generic PPE quotation route without a partner catalogue");
assert.ok(englishSupplyHtml.includes("Gather the details before requesting a quote.") && englishSupplyHtml.includes("supply-request-checklist"), "English Supply must render the interactive React request-preparation checklist.");
assert.ok(!englishSupplyHtml.includes("qr-catalogue-ppe-ady-ferraz.svg"), "English Supply must not display the retired ADY-FERRAZ QR");
assert.ok(englishSupplyHtml.includes('href="/en/supply/catalogues/technical-tools/"'), "English Supply must link directly to the technical catalogue");
assert.ok(!englishSupplyHtml.includes("ady-ferraz-catalogo-epi.pdf"), "English Supply must not expose the retired ADY-FERRAZ PDF link");
assert.ok(englishSupplyHtml.includes('href="/en/source-ao/smart-rfq/'), "English Supply must route quotation requests through SOURCE AO");
assert.ok(englishSupplyHtml.includes("Could not find the reference?") && englishSupplyHtml.includes("manufacturer or model") && englishSupplyHtml.includes("delivery location"), "English Supply must explain what to provide for an off-catalogue request");
assert.ok(!englishSupplyHtml.includes("supplySearchInput") && !englishSupplyHtml.includes("supplyProductGrid") && !englishSupplyHtml.includes("supplyCatalogData") && !englishSupplyHtml.includes("supplyQuoteCart") && !englishSupplyHtml.includes("108 references"), "English Supply homepage must not carry the detailed catalogue or long product list");
const englishSupplyImgCount = (englishSupplyHtml.match(/<img/g) || []).length;
const englishSupplyImgWithAltCount = (englishSupplyHtml.match(/<img[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(englishSupplyImgWithAltCount, englishSupplyImgCount, "Every English Supply image must have alt text");

for (const [route, heading, rfqPath] of [
  ["supply/catalogos/ferramentas-tecnicas/index.html", "Ferramentas diamantadas e equipamento técnico.", "/source-ao/smart-rfq/"],
  ["en/supply/catalogues/technical-tools/index.html", "Diamond tools and technical equipment.", "/en/source-ao/smart-rfq/"]
]) {
  const routePath = join(outDir, route);
  assert.ok(existsSync(routePath), "Dedicated technical catalogue route must be generated: " + route);
  const routeHtml = readFileSync(routePath, "utf8");
  assert.ok(routeHtml.includes(heading), "Dedicated technical catalogue heading is missing: " + route);
  assert.ok(routeHtml.includes('id="supplySearchInput"'), "Dedicated technical catalogue must include search: " + route);
  assert.ok(routeHtml.includes('id="supplyQuoteCart"'), "Dedicated technical catalogue must retain multi-item RFQ selection: " + route);
  assert.ok(routeHtml.includes(rfqPath), "Dedicated catalogue must route quotation requests through SOURCE AO: " + route);
  const marker = '<script type="application/json" id="supplyCatalogData">';
  const embeddedStart = routeHtml.indexOf(marker);
  const embeddedEnd = routeHtml.indexOf("</script>", embeddedStart);
  assert.ok(embeddedStart >= 0 && embeddedEnd > embeddedStart, "Dedicated catalogue must embed its reviewed search index: " + route);
  const index = JSON.parse(routeHtml.slice(embeddedStart + marker.length, embeddedEnd));
  assert.equal(index.length, 108, "Dedicated catalogue must preserve all 108 reviewed technical references: " + route);
}

for (const [route, heading, technical, qrTechnical] of [
  ["supply/catalogos/index.html", "Catálogos técnicos por QR.", "/supply/catalogos/ferramentas-tecnicas/", "qr-catalogue-technical-tools.svg"],
  ["en/supply/catalogues/index.html", "Technical catalogues by QR.", "/en/supply/catalogues/technical-tools/", "qr-catalogue-technical-tools-en.svg"]
]) {
  const routePath = join(outDir, route);
  assert.ok(existsSync(routePath), "Catalogue library route must be generated: " + route);
  const routeHtml = readFileSync(routePath, "utf8");
  assert.ok(routeHtml.includes(heading), "Catalogue library heading is missing: " + route);
  assert.ok(routeHtml.includes(technical), "Catalogue library must link to the dedicated technical catalogue: " + route);
  assert.ok(routeHtml.includes(qrTechnical), "Catalogue library must display the technical catalogue QR: " + route);
  assert.equal((routeHtml.match(/class="supply-catalogue-qr-card"/g) || []).length, 3, "Catalogue library must expose exactly three catalogue cards: " + route);
  assert.ok(!/ADY-FERRAZ|ady-ferraz/i.test(routeHtml), "Catalogue library must not contain the retired ADY-FERRAZ catalogue: " + route);
  assert.ok(routeHtml.includes('target="_blank"'), "Catalogue links must open in a new tab: " + route);
}
for (const [filename, destination] of [
  ["qr-catalogue-technical-tools.svg", "https://comercialhmatiasps.com/supply/catalogos/ferramentas-tecnicas/"],
  ["qr-catalogue-technical-tools-en.svg", "https://comercialhmatiasps.com/en/supply/catalogues/technical-tools/"],
  ["qr-catalogue-shakti-pumps.svg", "https://shaktipumps.com/all-products/"],
  ["qr-catalogue-synvor-industrial.svg", "https://synvor-industrial.com/"]
]) {
  const qrPath = join(outDir, filename);
  assert.ok(existsSync(qrPath), "Direct catalogue QR SVG must be published: " + filename);
  const qrSvg = readFileSync(qrPath, "utf8");
  assert.ok(qrSvg.includes("<svg") && qrSvg.includes("<path") && qrSvg.includes("</svg>"), "Direct catalogue QR must be a valid vector SVG: " + filename);
  assert.ok(qrSvg.includes(destination), "Direct catalogue QR metadata must identify its destination: " + filename);
}
const legacySupplyQrPath = join(outDir, "supply-catalogues-qr.svg");
assert.ok(existsSync(legacySupplyQrPath), "Previous catalogue-library QR asset must remain available for compatibility");
const legacySupplyQrSvg = readFileSync(legacySupplyQrPath, "utf8");
assert.ok(legacySupplyQrSvg.includes("<svg") && legacySupplyQrSvg.includes("<path"), "Legacy QR must remain a vector SVG");

const sourceAoHome = readFileSync(join(outDir, "source-ao", "index.html"), "utf8");
assert.ok(sourceAoHome.includes("até 20 linhas"), "SOURCE AO must explain its multi-line RFQ capacity");
assert.ok(sourceAoHome.includes("Ordem de Compra só é emitida após proposta aceite e adjudicação formal"), "SOURCE AO must state the formal PO issuance gate");
const lifecycleLabels = ["RFQ estruturada", "Pesquisa e verificação de fornecedores", "Proposta e adjudicação", "PO e entrega"];
let lifecyclePosition = -1;
for (const label of lifecycleLabels) {
  const nextPosition = sourceAoHome.indexOf(label, lifecyclePosition + 1);
  assert.ok(nextPosition > lifecyclePosition, "SOURCE AO procurement lifecycle must contain ordered stage: " + label);
  lifecyclePosition = nextPosition;
}
const sourceAoHub = readFileSync(join(outDir, "source-ao", "operations", "index.html"), "utf8");
assert.ok(sourceAoHub.includes("Sourcing Desk, PO e Cockpit Comercial"), "Internal SOURCE AO hub must identify its PO and commercial cockpit functions");
assert.ok(sourceAoHub.includes("3-Way Matching"), "Internal SOURCE AO hub must identify the PO compliance control");

const contactPtPath = join(outDir, "contacto", "index.html");
assert.ok(existsSync(contactPtPath), "Portuguese commercial contact page must be generated");
const contactPtHtml = readFileSync(contactPtPath, "utf8");
const contactEnPath = join(outDir, "en", "contact", "index.html");
assert.ok(existsSync(contactEnPath), "English commercial contact page must be generated");
const contactEnHtml = readFileSync(contactEnPath, "utf8");
const englishHomepageHtml = readFileSync(join(outDir, "en", "index.html"), "utf8");
assert.match(englishHomepageHtml, /"contactType":"Supply & Procurement"/, "English structured contact metadata must identify the Supply inbox correctly");
for (const [label, pageHtml] of [
  ["Portuguese homepage", html],
  ["Portuguese contact page", contactPtHtml],
  ["English homepage", englishHomepageHtml],
  ["English contact page", contactEnHtml],
]) {
  assert.match(pageHtml, /id="contactForm"/, label + " must render the general contact form");
  assert.match(pageHtml, /href="tel:\+244974429090"[^>]*>\s*\+244 974 429 090/, label + " must display the confirmed management telephone number");
  assert.doesNotMatch(pageHtml, /972[\s.-]*429[\s.-]*090/, label + " must not expose the obsolete alternate telephone number");
  assert.match(pageHtml, /hm-contact-consent/, label + " must include explicit privacy consent");
  assert.match(pageHtml, /hm-contact-details/, label + " must collect a structured request description");
  assert.doesNotMatch(pageHtml, /http-equiv=["']refresh["']/i, label + " must not redirect the visitor through a meta refresh");
}
assert.match(html, /class="header-cta hm-header-cta"[^>]*href="#contacto"/, "Portuguese homepage header CTA must remain on the homepage contact section");
assert.match(englishHomepageHtml, /class="header-cta hm-header-cta"[^>]*href="#contact"/, "English homepage header CTA must remain on the homepage contact section");
assert.match(html, /class="hm-menu-trigger"/, "Portuguese homepage must expose the contextual menu trigger");
assert.match(englishHomepageHtml, /class="hm-menu-trigger"/, "English homepage must expose the contextual menu trigger");
const privacyPtHtml = readFileSync(join(outDir, "privacidade", "index.html"), "utf8");
const privacyEnHtml = readFileSync(join(outDir, "en", "privacy", "index.html"), "utf8");
assert.doesNotMatch(privacyPtHtml, /Nota sobre esta pré-visualização|protótipo Astro em avaliação/i, "Portuguese privacy copy must not expose preview-only notices");
assert.doesNotMatch(privacyEnHtml, /Preview notice|Astro prototype under review/i, "English privacy copy must not expose preview-only notices");
const llmsText = readFileSync(join(outDir, "llms.txt"), "utf8");
assert.match(llmsText, /HMATIAS — Official Company Information/, "The deployed llms.txt must identify the current company profile");
assert.match(llmsText, /https:\/\/comercialhmatiasps\.com\/contacto\//, "The deployed llms.txt must use the canonical Portuguese contact route");
assert.match(llmsText, /https:\/\/comercialhmatiasps\.com\/source-ao\/smart-rfq\//, "The deployed llms.txt must use the canonical Smart RFQ route");
assert.doesNotMatch(llmsText, /(?:rfq|supply|facilities|construction|credibilidade|contacto)\.html|karta/i, "The deployed llms.txt must not advertise retired HTML routes or KARTA");
const machineProfile = JSON.parse(readFileSync(join(outDir, "company-profile.json"), "utf8"));
const sourceMachineProfile = JSON.parse(readFileSync(join(repoRoot, "company-profile.json"), "utf8"));
assert.match(machineProfile.lastUpdated, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, "The machine-readable HMATIAS profile must use a valid ISO update date");
assert.equal(machineProfile.lastUpdated, sourceMachineProfile.lastUpdated, "The generated machine-readable HMATIAS profile must match the reviewed source profile");
assert.equal(machineProfile.officialPages.contact, "https://comercialhmatiasps.com/contacto/", "The machine-readable profile must point to the canonical contact route");
assert.equal(machineProfile.officialPages.smartRfq, "https://comercialhmatiasps.com/source-ao/smart-rfq/", "The machine-readable profile must point to the canonical Smart RFQ route");
assert.doesNotMatch(JSON.stringify(machineProfile), /KARTA|karta|rfq\.html|supply\.html/i, "The machine-readable profile must not advertise retired products or legacy URLs");
const sourceAoLandingHtml = readFileSync(join(outDir, "source-ao", "index.html"), "utf8");
assert.match(sourceAoLandingHtml, /assistant\.js\?v=20261212-sourceao2/, "SOURCE AO pages must load the refreshed public assistant");
assert.doesNotMatch(html, /assistant\.js|Abrir Assistente HMATIAS|KARTA Identity Wallet|HMATIAS Clean/i, "The institutional homepage must not load the outdated general assistant or unrelated product lines");
assert.doesNotMatch(sourceAoLandingHtml, /Formol 37%/i, "The public SOURCE AO landing page must not use a hazardous chemical as a sample search");
for (const asset of ["assistant.css", "assistant-api-bridge.js", "assistant.js", "source-ao-assistant-knowledge.js"]) {
  assert.ok(existsSync(join(outDir, asset)), "SOURCE AO assistant asset must be available: " + asset);
}
const assistantBundle = readFileSync(join(outDir, "assistant.js"), "utf8");
assert.match(assistantBundle, /source-ao-assistant-knowledge\.js\?v=20261212-sourceao2/, "SOURCE AO assistant must load the refreshed knowledge bundle");
const leadIntakeBundle = readFileSync(join(outDir, "website-lead-intake.js"), "utf8");
assert.match(leadIntakeBundle, /officialHosts=\['comercialhmatiasps\.com','www\.comercialhmatiasps\.com'\]/, "Website lead intake must be restricted to the official HMATIAS hosts");
assert.match(leadIntakeBundle, /document\.body\?\.classList\.contains\('site-preview'\)/, "Preview builds must never activate production lead capture");

const smartRfqPath = join(outDir, "source-ao", "smart-rfq", "index.html");
assert.ok(existsSync(smartRfqPath), "SOURCE AO Smart RFQ page must be generated");
const smartRfqHtml = readFileSync(smartRfqPath, "utf8");
assert.match(smartRfqHtml, /<h1[^>]*data-en="What materials or services do you need quoted\?"/, "SOURCE AO RFQ heading must describe the sourcing task");
for (const id of ["rfqForm", "rfqItems", "addItem", "deliveryFields", "contactFields", "rfqReview", "rfqConsent", "rfqSubmit", "rfqResult", "rfqNext", "rfqBack", "catalogStatus", "rfqLanguage"]) {
  assert.ok(smartRfqHtml.includes('id="' + id + '"'), "SOURCE AO RFQ control is missing: " + id);
}
assert.match(smartRfqHtml, /Your item list|A sua lista de artigos/, "RFQ item stage is missing");
assert.match(smartRfqHtml, /Delivery and purchasing needs|Entrega e condições do pedido/, "RFQ delivery stage is missing");
assert.match(smartRfqHtml, /Who should receive the proposal|Quem deve receber a proposta/, "RFQ contact stage is missing");
const stagingApiConfigured = Boolean(String(process.env.PUBLIC_SOURCE_AO_API_BASE ?? "").trim());
if (productionIndexingEnabled) {
  assert.doesNotMatch(smartRfqHtml, /Pré-visualização isolada|isolated preview/i, "Production RFQ must not be labelled as a preview");
} else {
  const expectedRfqPreviewNotice = stagingApiConfigured
    ? /pedidos são registados apenas na API de staging|requests are registered only in the staging API/i
    : /registo online está desativado|online registration is disabled/i;
  assert.match(smartRfqHtml, expectedRfqPreviewNotice, "RFQ preview must explain its staging or disabled registration state");
}
assert.doesNotMatch(smartRfqHtml, /id="smartRfqForm"|id="rfqEmailSend"|id="rfqWhatsapp"/, "Obsolete browser-only Smart RFQ controls must not return");
assert.doesNotMatch(smartRfqHtml, /comercialhmatiasps\.com\/(?:rfq|rfq-en)\.html/i, "SOURCE AO RFQ must not link to the legacy RFQ pages");

const radarPreviewLabel = productionIndexingEnabled
  ? ["Feed público oficial", "Official public feed"]
  : stagingApiConfigured
    ? ["Feed de staging", "Staging feed"]
    : ["Pré-visualização isolada", "Isolated preview"];
const radarRoutes = [
  ["source-ao/radar", "pt-AO", radarPreviewLabel[0], "/source-ao/smart-rfq/"],
  ["en/source-ao/radar", "en", radarPreviewLabel[1], "/en/source-ao/smart-rfq/"],
];
for (const [route, language, previewLabel, rfqHref] of radarRoutes) {
  const file = join(outDir, route, "index.html");
  assert.ok(existsSync(file), `SOURCE AO Radar route must be generated: /${route}/`);
  const content = readFileSync(file, "utf8");
  assert.match(content, new RegExp(`<html lang="${language}"`), `Radar language is incorrect: /${route}/`);
  assert.match(content, /data-radar-preview/, `Radar preview marker is missing: /${route}/`);
  assert.match(content, /id="opList"/, `Radar opportunity list is missing: /${route}/`);
  assert.match(content, /id="refreshRadar"/, `Radar refresh control is missing: /${route}/`);
  assert.match(content, new RegExp(previewLabel), `Radar staging isolation notice is missing: /${route}/`);
  assert.match(content, new RegExp(rfqHref.replaceAll("/", "\\/")), `Radar must link to the matching-language RFQ route: /${route}/`);
}

const partnerRoutes = [
  ["source-ao/parceiros", "pt-AO", "/source-ao/privacy.html", "/en/source-ao/partners/"],
  ["en/source-ao/partners", "en", "/en/source-ao/privacy.html", "/source-ao/parceiros/"],
];
for (const [route, language, privacyHref, languageHref] of partnerRoutes) {
  const file = join(outDir, route, "index.html");
  assert.ok(existsSync(file), `SOURCE AO partner application route must be generated: /${route}/`);
  const content = readFileSync(file, "utf8");
  assert.match(content, new RegExp(`<html lang="${language}"`), `Partner application language is incorrect: /${route}/`);
  for (const id of ["partnerForm", "confirmAccuracy", "formStatus", "submitPartner", "capabilities"]) {
    assert.ok(content.includes(`id="${id}"`), `Partner application control ${id} is missing: /${route}/`);
  }
  assert.match(content, /name="privacy_consent"/, `Partner privacy consent field is missing: /${route}/`);
  assert.ok(content.includes(`href="${privacyHref}"`), `Partner privacy link is incorrect: /${route}/`);
  assert.ok(content.includes(`href="${languageHref}"`), `Partner language switch is incorrect: /${route}/`);
  assert.match(content, /staging/i, `Partner application must disclose isolated staging state: /${route}/`);
}

const lighthouseConfig = readFileSync(new URL("../lighthouserc.cjs", import.meta.url), "utf8");
const lighthouseRoutes = [...lighthouseConfig.matchAll(/http:\/\/127\.0\.0\.1:4321([^"]+)/g)].map((match) => match[1]);
assert.equal(lighthouseRoutes.length, 29, "Lighthouse must audit 29 representative PT/EN routes");
assert.equal(new Set(lighthouseRoutes).size, 29, "Lighthouse route list must contain 29 unique routes");
assert.ok(lighthouseRoutes.includes("/") && lighthouseRoutes.includes("/en/"), "Lighthouse must include both homepages");
for (const route of lighthouseRoutes) {
  const segments = route.split("/").filter(Boolean);
  const file = join(outDir, ...segments, "index.html");
  assert.ok(existsSync(file), "Lighthouse route must resolve to generated HTML: " + route);
  const content = readFileSync(file, "utf8");
  const language = route.startsWith("/en/") ? "en" : "pt-AO";
  assert.match(content, new RegExp('<html lang="' + language + '"'), "Generated route language is incorrect: " + route);
}
for (const route of [


  "/source-ao/radar/",
  "/en/source-ao/radar/",
  "/source-ao/operations/",
  "/en/source-ao/operations/",
  "/source-ao/parceiros/",
  "/en/source-ao/partners/",
]) {
  assert.ok(lighthouseRoutes.includes(route), `Lighthouse route coverage is missing ${route}`);
}

const sourceRfqScript = readFileSync(new URL("../../../source-ao/rfq.js", import.meta.url), "utf8");
const radarScript = readFileSync(new URL("../../../source-ao/opportunity-radar.js", import.meta.url), "utf8");
assert.match(radarScript, /data-radar-preview/, "Radar preview must route analysis into local Smart RFQ");
assert.match(radarScript, /\/source-ao\/smart-rfq\//, "Portuguese Radar must prefill Smart RFQ internally");
assert.match(radarScript, /\/en\/source-ao\/smart-rfq\//, "English Radar must prefill Smart RFQ internally");
const partnerScript = readFileSync(new URL("../../../source-ao/partner-application.js", import.meta.url), "utf8");
assert.match(partnerScript, /privacy_consent:consent/, "Partner application must transmit explicit privacy consent");
assert.match(sourceRfqScript, /apiBase\(\)\+'\/api\/catalog'/, "SOURCE AO RFQ must prefer the live catalog API when configured");
assert.match(sourceRfqScript, /staticCatalogUrl=.*'\/source-ao\/data\/public-catalog\.json'/, "SOURCE AO RFQ must retain the sanitised local catalogue fallback");
assert.match(sourceRfqScript, /loadCatalog\(staticCatalogUrl\)/, "SOURCE AO RFQ must retry the local catalogue when the live API is unavailable");
const previewCatalogEndpoint = readFileSync(new URL('../src/pages/api/source-ao/catalog.json.ts', import.meta.url), 'utf8');
assert.ok(previewCatalogEndpoint.includes('public-catalog.json'), 'Astro fallback must use the sanitised public catalogue');
assert.match(sourceRfqScript, /fetch\(apiBase\(\)\+'\/api\/sourcing-requests'/, "SOURCE AO RFQ must post requests to its configured API");
assert.match(sourceRfqScript, /result\?\.ok!==true/, "SOURCE AO RFQ must require a confirmed API response");
assert.match(sourceRfqScript, /trackingUrl\(result\.request\.status_path\)/, "SOURCE AO RFQ must validate and expose the private tracking link");
assert.match(sourceRfqScript, /isAstroSmartRfqRoute/, "Astro Smart RFQ must use its private tracking route");
assert.ok(sourceRfqScript.includes("source-ao/track/"), "Astro Smart RFQ must route tracking links to the dedicated SOURCE AO page");
const sourceAoTrackScript = readFileSync(new URL("../../../source-ao/track.js", import.meta.url), "utf8");
assert.match(sourceAoTrackScript, /cache:'no-store'/, "Private tracking must request current status without caching");
assert.match(sourceAoTrackScript, /location.hash/, "Private tracking must read private access tokens from the URL fragment");
for (const [route, language, heading] of [
  ["source-ao/track", "pt-AO", "Acompanhe o pedido sem expor os seus dados."],
  ["en/source-ao/track", "en", "Track your request without exposing your details."],
]) {
  const trackPath = join(outDir, route, "index.html");
  assert.ok(existsSync(trackPath), "Private SOURCE AO tracking page must be generated: /" + route + "/");
  const trackHtml = readFileSync(trackPath, "utf8");
  assert.ok(trackHtml.includes('<html lang="' + language + '"'), "Private tracking language is incorrect: /" + route + "/");
  assert.ok(trackHtml.includes('content="noindex, nofollow, noarchive"'), "Private tracking must remain noindex: /" + route + "/");
  assert.ok(trackHtml.includes('name="referrer" content="no-referrer"'), "Private tracking must suppress referrer data: /" + route + "/");
  assert.ok(trackHtml.includes(heading), "Private tracking heading is missing: /" + route + "/");
  for (const id of ["loadingState", "errorState", "poPanel", "requestPanel", "publicRef", "poPublicCode", "timeline", "poTimeline"]) {
    assert.ok(trackHtml.includes('id="' + id + '"'), "Private tracking control " + id + " is missing: /" + route + "/");
  }
}

for (const [route, language, heading, subheading] of [
  ["source-ao/operations", "pt-AO", "Um centro de operações.", "Controlos por função."],
  ["en/source-ao/operations", "en", "One operating desk.", "Distinct control points."],
]) {
  const operationsPath = join(outDir, route, "index.html");
  assert.ok(existsSync(operationsPath), "Private SOURCE AO operations hub must be generated: /" + route + "/");
  const operationsHtml = readFileSync(operationsPath, "utf8");
  const actualLanguage = operationsHtml.match(/<html\b[^>]*\blang=["\']([^"\']+)["\']/i)?.[1] ?? "missing";
  assert.equal(
    actualLanguage,
    language,
    "Private operations language is incorrect: /" + route + "/ (expected " + language + ", received " + actualLanguage + "; document start: " + operationsHtml.slice(0, 180).replace(/\s+/g, " ") + ")",
  );
  assert.ok(operationsHtml.includes('content="noindex, nofollow, noarchive"'), "Private operations hub must remain noindex: /" + route + "/");
  assert.ok(operationsHtml.includes('name="referrer" content="no-referrer"'), "Private operations hub must suppress referrer data: /" + route + "/");
  assert.ok(operationsHtml.includes(heading) && operationsHtml.includes(subheading), "Private operations heading is missing: /" + route + "/");
}

const englishSmartRfqHtml = readFileSync(join(outDir, "en", "source-ao", "smart-rfq", "index.html"), "utf8");
assert.match(englishSmartRfqHtml, /<html lang="en"/, "English SOURCE AO RFQ must declare its language");
assert.match(englishSmartRfqHtml, /data-en="What materials or services do you need quoted\?"/, "English SOURCE AO RFQ heading is missing");
assert.match(englishSmartRfqHtml, /id="rfqForm"/, "English SOURCE AO RFQ form is missing");
assert.match(englishSmartRfqHtml, /id="rfqSubmit"/, "English SOURCE AO RFQ submit control is missing");
assert.doesNotMatch(englishSmartRfqHtml, /comercialhmatiasps\.com\/(?:rfq|rfq-en)\.html/i, "English SOURCE AO RFQ must not redirect to the official legacy form");
const privateOperationsRuntimePath = join(outDir, "source-ao", "runtime-config.js");
assert.ok(existsSync(privateOperationsRuntimePath), "Private SOURCE AO operations runtime config must be generated");
const privateOperationsRuntime = readFileSync(privateOperationsRuntimePath, "utf8");
if (productionIndexingEnabled) {
  assert.ok(privateOperationsRuntime.includes('environment: "production"'), "Private operations runtime must be production");
  assert.ok(privateOperationsRuntime.includes(new URL(process.env.PUBLIC_SOURCE_AO_API_BASE).origin), "Private operations runtime must target the configured production Worker");
} else if (String(process.env.PUBLIC_SOURCE_AO_API_BASE ?? "").trim()) {
  const previewApi = new URL(process.env.PUBLIC_SOURCE_AO_API_BASE);
  assert.ok(previewApi.hostname.toLowerCase().includes("staging"), "Preview operations runtime must never use the production API");
  assert.ok(privateOperationsRuntime.includes('environment: "staging"'), "Preview operations with a staging API must be labelled staging");
  assert.ok(privateOperationsRuntime.includes(previewApi.origin), "Preview operations runtime must use the configured staging API");
} else {
  assert.ok(privateOperationsRuntime.includes('environment: "preview"'), "Unconfigured private operations must be marked as preview");
  assert.ok(privateOperationsRuntime.includes('apiBase: ""'), "Unconfigured private operations must not call a live API");
}
for (const filename of ["ops.html", "requests.html", "review.html", "supplier-discovery.html", "website-leads.html", "confirm.html", "track.html"]) {
  const privateHtmlPath = join(outDir, "source-ao", filename);
  assert.ok(existsSync(privateHtmlPath), "Existing private SOURCE AO page must be preserved: " + filename);
  const privateHtml = readFileSync(privateHtmlPath, "utf8");
  assert.match(privateHtml, /<meta name="robots" content="noindex, nofollow, noarchive"/, "Private page must remain noindex: " + filename);
  assert.match(privateHtml, /<meta name="referrer" content="no-referrer"/, "Private page must suppress referrer data: " + filename);
  assert.doesNotMatch(privateHtml, /Cookiebot|tag-manager\.js/i, "Private page must not load third-party consent or analytics scripts: " + filename);
  assert.doesNotMatch(privateHtml, /https:\/\/source-ao-api\.matias500-mhf\.workers\.dev/i, "Private page must not hardcode the production API: " + filename);
  assert.ok(privateHtml.includes('src="runtime-config.js"'), "Private page must load the safe runtime configuration: " + filename);
  if (filename === "ops.html") {
    assert.ok(privateHtml.includes('href="website-leads.html"'), "Verification Desk must route to the local Website Leads tool");
  }
}
for (const filename of ["sourceao.css", "ops.css", "ops.js", "requests.css", "requests.js", "review.css", "review.js", "supplier-discovery.js", "website-leads-ops.js", "confirm.css", "confirm.js", "track.css", "track.js"]) {
  assert.ok(existsSync(join(outDir, "source-ao", filename)), "Existing private SOURCE AO asset must be preserved: " + filename);
}
for (const [filename, target] of [
  ["ops.html", "/en/source-ao/operations/"],
  ["requests.html", "/source-ao/operations/"],
  ["review.html", "/source-ao/operations/"],
  ["supplier-discovery.html", "/source-ao/operations/"],
  ["website-leads.html", "/source-ao/operations/"],
]) {
  const privateHtml = readFileSync(join(outDir, "source-ao", filename), "utf8");
  assert.ok(privateHtml.includes('href="' + target + '"'), "Private page must link back to the localised operations hub: " + filename);
}
const businessPath = join(outDir, "business-services", "index.html");
assert.ok(existsSync(businessPath), "Business Services page must be generated");
const businessHtml = readFileSync(businessPath, "utf8");
assert.match(businessHtml, /HMATIAS · SERVIÇOS EMPRESARIAIS/, "Portuguese Business Services identity is missing");
for (const service of ["Expediente Administrativo e Redação Institucional", "Estruturação de CV Profissional", "Gestão e Organização Documental", "Propostas Comerciais e Apoio Empresarial", "Apresentações Empresariais", "Apoio Administrativo Recorrente para PME"]) {
  assert.ok(businessHtml.includes(service), `Business Services offer missing: ${service}`);
}
assert.match(businessHtml, /wa\.me\/244948806673/, "Business Services WhatsApp enquiry channel is missing");
assert.match(businessHtml, /mailto:geral@comercialhmatiasps\.com/, "Business Services email enquiry channel is missing");
assert.match(businessHtml, /Consultar Política de Privacidade/, "Business Services privacy notice is missing");
assert.ok(businessHtml.includes('href="/contacto/?service=business"'), "Portuguese Business Services must route enquiries to the prefilled local contact form");
assert.match(businessHtml, /href="\/contacto\/\?service=business(?:&amp;|&)request=appointment"/,
  "Portuguese Business Services must expose the distinct appointment route through the prefilled contact form");
assert.doesNotMatch(businessHtml, /comercialhmatiasps\.com\/(?:rfq|rfq-en)\.html/i, "Business Services must not be diverted to either legacy Smart RFQ form");
const englishBusinessPath = join(outDir, "en", "business-services", "index.html");
assert.ok(existsSync(englishBusinessPath), "English Business Services page must be generated");
const englishBusinessHtml = readFileSync(englishBusinessPath, "utf8");
assert.match(englishBusinessHtml, /HMATIAS BUSINESS SERVICES/, "English Business Services identity is missing");
assert.ok(englishBusinessHtml.includes('href="/en/contact/?service=business"'), "English Business Services must route enquiries to the prefilled local contact form");
assert.match(englishBusinessHtml, /href="\/en\/contact\/\?service=business(?:&amp;|&)request=appointment"/,
  "English Business Services must expose the distinct appointment route through the prefilled contact form");


const aboutPath = join(outDir, "empresa", "index.html");
assert.ok(existsSync(aboutPath), "About page must be generated");
const aboutHtml = readFileSync(aboutPath, "utf8");
const aboutText = aboutHtml.replace(/<[^>]*>/g, " ");
assert.ok(aboutHtml.includes("SOBRE A HMATIAS"), "About page label is missing");
assert.match(aboutText, /Uma empresa angolana, com quatro áreas de serviço/, "About page must identify the company and its business areas");
assert.match(aboutText, /A HMATIAS iniciou ac?tividade em Angola em 2023 e presta serviços em quatro áreas/, "About page must identify the company and its service areas");
assert.match(aboutText, /Com sede em Viana, Luanda, a HMATIAS recebe pedidos de diferentes províncias/, "About page must describe the company operating base and reach");
assert.doesNotMatch(aboutText, /O que confirmamos antes de avançar|Da descrição do pedido à entrega|Apresentar proposta|Executar ou entregar/, "About page must not repeat generic commercial process copy");
assert.match(aboutText, /Uma empresa identificada e contactável/, "About page registered profile is missing");
for (const fact of ["5001578065", "24.094-23", "2023", "Viana"]) {
  assert.ok(aboutText.includes(fact), "About page company identity is missing: " + fact);
}
assert.equal((aboutHtml.match(/class="about-purpose-card(?:\s|")/g) || []).length, 0, "About page must not reintroduce repetitive purpose/process cards");
assert.equal((aboutHtml.match(/class="about-process-list"/g) || []).length, 1, "About page must show one concise operating-method section");
assert.equal((aboutHtml.match(/class="about-process-step"/g) || []).length, 4, "About page must explain the four operating stages");
assert.match(aboutText, /Receção e enquadramento/, "About page must explain how HMATIAS receives and defines requests");
assert.equal((aboutHtml.match(/class="about-profile-data"/g) || []).length, 1, "About page must present the registered company data block");
assert.doesNotMatch(aboutHtml, /source-ao-highlight|portfolio|project-gallery/i, "About page must not duplicate homepage platform or project sections");
const aboutMainHtml = aboutHtml.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? aboutHtml;
assert.doesNotMatch(aboutMainHtml, /class="(?:construction-scope-card|facilities-service-card|supply-product-card|business-service-card)/i, "About page main content must not repeat operational service cards");

const credibilityPath = join(outDir, "credibilidade", "index.html");
assert.ok(existsSync(credibilityPath), "Dedicated credibility page must be generated");
const credibilityHtml = readFileSync(credibilityPath, "utf8");
assert.ok(credibilityHtml.includes("5001578065"), "Company NIF is missing from credibility page");
assert.ok(credibilityHtml.includes("24.094-23"), "Commercial registration is missing from credibility page");
assert.ok(credibilityHtml.includes("IDENTIFICAÇÃO EMPRESARIAL"), "Company identification section is missing");
assert.ok(credibilityHtml.includes("CONTACTO OFICIAL"), "Official contact section is missing");
assert.ok(credibilityHtml.includes("HMATIAS – Prestação de Serviços, (SU), LDA."), "Company legal name must match the official company profile");
assert.match(credibilityHtml, /Certificado n.º 3451\/2026/, "MPME certificate number must be displayed accurately");
assert.match(credibilityHtml, /classificação Microempresa/, "MPME classification must be described accurately");
assert.match(credibilityHtml, /A certificação ainda não foi emitida/, "ISO 9001 must not be presented as certified");
assert.match(credibilityHtml, /supplier-qualification/, "Supplier qualification section must be present");
assert.match(credibilityHtml, /não representa inscrição aprovada, homologação ou pré-qualificação concluída/i, "Qualification status must not be overstated");
assert.match(credibilityHtml, /mailto:geral@comercialhmatiasps\.com/i, "Procurement dossier request must have a working email channel");
assert.doesNotMatch(credibilityHtml, /Empresa certificada ISO|ISO 9001 certified/i, "Credibility page must not claim ISO certification");
assert.equal([...credibilityHtml.matchAll(/class="([^"]+)"/g)].filter(([, classes]) => classes.split(" ").includes("credibility-principle")).length, 4, "Credibility page must present four practical trust blocks");
assert.ok(!credibilityHtml.includes("HMATIAS – Prestação de Serviços SU, LDA"), "Legacy company name without the registered (SU) form must not return");
assert.ok(credibilityHtml.includes('href="/empresa/"'), "Credibility page must link back to About");

for (const [route, heading, marker] of [
  ["privacidade", /Política de Privacidade/, /Cookies, consentimento e estatísticas/],
  ["cookies", /Política de Cookies/, /Cookiebot/],
  ["termos", /Termos &amp; Condições/, /Propriedade intelectual/],
]) {
  const path = join(outDir, route, "index.html");
  assert.ok(existsSync(path), `${route} legal page must be generated`);
  const content = readFileSync(path, "utf8");
  assert.match(content, heading, `${route} legal heading is missing`);
  assert.match(content, marker, `${route} legal content is incomplete`);
  if (route === "privacidade") {
    assert.match(content, /Microsoft Clarity/, "Privacy policy must disclose the consent-gated Clarity integration");
    assert.match(content, /candidaturas à rede de parceiros SOURCE AO/i, "Privacy policy must describe SOURCE AO partner application data");
    assert.match(content, /perfil privado cifrado/i, "Privacy policy must describe encrypted partner contact storage");
  }
}

const englishCredibilityHtml = readFileSync(join(outDir, "en", "credibility", "index.html"), "utf8");
assert.match(englishCredibilityHtml, /Certificate No\. 3451\/2026/, "English MPME certificate number must be accurate");
assert.match(englishCredibilityHtml, /Microenterprise/, "English MPME classification must be shown");
assert.match(englishCredibilityHtml, /Certification has not been issued/, "English page must not claim ISO certification");
assert.match(englishCredibilityHtml, /supplier-qualification/, "English supplier qualification section must be present");
assert.match(englishCredibilityHtml, /does not represent approved registration/i, "English qualification status must not be overstated");
assert.match(englishCredibilityHtml, /mailto:geral@comercialhmatiasps\.com/i, "English Procurement dossier request must have a working email channel");
assert.doesNotMatch(englishCredibilityHtml, /ISO 9001 certified/i, "English credibility page must not claim ISO certification");
const englishPrivacyHtml = readFileSync(join(outDir, "en", "privacy", "index.html"), "utf8");
const englishCookieHtml = readFileSync(join(outDir, "en", "cookies", "index.html"), "utf8");
assert.match(englishCookieHtml, /Cookiebot/, "English Cookie Policy must describe the consent platform");
assert.match(englishPrivacyHtml, /SOURCE AO partner applications may collect/i, "English privacy policy must describe partner application data");
assert.match(englishPrivacyHtml, /encrypted private profile/i, "English privacy policy must describe encrypted partner contact storage");

const worksCataloguePath = join(outDir, "catalogo-obras", "index.html");
assert.ok(existsSync(worksCataloguePath), "Works catalogue page must be generated");
const worksCatalogueHtml = readFileSync(worksCataloguePath, "utf8");
assert.match(worksCatalogueHtml, /Catálogo de obras/, "Works catalogue heading must retain its current Portuguese title");
const worksCatalogueHeading = worksCatalogueHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
const worksCatalogueHeadingText = worksCatalogueHeading.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
assert.match(worksCatalogueHeadingText, /Catálogo de obras e trabalhos documentados\./, "Works catalogue heading must retain the reviewed Portuguese wording");
const worksCatalogueEmphasis = worksCatalogueHeading.match(/<em\b[^>]*>([\s\S]*?)<\/em>/)?.[1] ?? "";
const worksCatalogueEmphasisText = worksCatalogueEmphasis.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
assert.equal(worksCatalogueEmphasisText, "e trabalhos documentados.", "Works catalogue heading emphasis must preserve the reviewed Portuguese wording");
assert.match(worksCatalogueHtml, /associação de uma imagem a uma obra, cliente ou localização só é publicada quando confirmada e autorizada/i, "Catalogue must preserve image association and disclosure controls");
assert.match(worksCatalogueHtml, /autos? de medição,[\s\S]*certificados? técnicos/i, "Catalogue disclaimer must distinguish photos from technical records");
assert.match(worksCatalogueHtml, /Apresente o seu projeto/, "Catalogue CTA must use current Portuguese orthography");
const worksPtSection = worksCatalogueHtml.match(/<section[^>]*id="obras"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(worksPtSection, "Portuguese selected works section must exist");
assert.equal((worksPtSection.match(/<article class="works-catalogue-card"/g) || []).length, 8, "Portuguese gallery must contain all eight high-resolution curated work records");
assert.doesNotMatch(worksCatalogueHtml, /id="(?:terceira-nave-avicultura|fornecimentos|referencias-visuais)"/, "Removed poultry, supply and low-resolution visual-reference sections must not render in Portuguese");
for (const removed of ["Cofragem e preparação de fundações", "Alvenaria na zona de fundação", "Anexo com cobertura apoiada em estrutura metálica", "Perfis metálicos", "Chapas perfiladas para cobertura", "Transporte de elementos metálicos"]) {
  assert.ok(!worksPtSection.includes(removed), "Removed low-quality or worker-containing photograph/card must not render: " + removed);
}
const catalogueImgCount = (worksCatalogueHtml.match(/<img\b/g) || []).length;
const catalogueImgWithAltCount = (worksCatalogueHtml.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(catalogueImgWithAltCount, catalogueImgCount, "Every Portuguese catalogue image must have alt text");
assert.equal((worksPtSection.match(/<img\b/g) || []).length, 11, "Portuguese gallery must render all eleven approved photographs across eight work records");

const worksCatalogueEnPath = join(outDir, "en", "works-catalogue", "index.html");
assert.ok(existsSync(worksCatalogueEnPath), "English works catalogue must be generated");
const worksCatalogueEnHtml = readFileSync(worksCatalogueEnPath, "utf8");
assert.match(worksCatalogueEnHtml, /Works catalogue/, "English catalogue heading must be present");
const worksEnSection = worksCatalogueEnHtml.match(/<section[^>]*id="works"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(worksEnSection, "English selected works section must exist");
assert.equal((worksEnSection.match(/<article class="works-catalogue-card"/g) || []).length, 8, "English gallery must contain all eight high-resolution curated work records");
assert.doesNotMatch(worksCatalogueEnHtml, /id="(?:third-poultry-house|supply-records|visual-references)"/, "Removed poultry, supply and low-resolution visual-reference sections must not render in English");
const catalogueImgEnCount = (worksCatalogueEnHtml.match(/<img\b/g) || []).length;
const catalogueImgEnWithAltCount = (worksCatalogueEnHtml.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(catalogueImgEnWithAltCount, catalogueImgEnCount, "Every English catalogue image must have alt text");
assert.equal((worksEnSection.match(/<img\b/g) || []).length, 11, "English gallery must render all eleven approved photographs across eight work records");

const assetDir = join(outDir, "_astro");
assert.ok(existsSync(assetDir), "Astro must emit processed assets");
const assets = readdirSync(assetDir).filter((file) => statSync(join(assetDir, file)).isFile());
assert.ok(assets.length >= 5, "Expected optimized local project images, fonts or styles in the build output");
const compiledCss = assets
  .filter((file) => file.endsWith(".css"))
  .map((file) => readFileSync(join(assetDir, file), "utf8"))
  .join("\n");
assert.match(compiledCss, /HMATIAS Manrope/, "Local Manrope display font must be active");
assert.match(compiledCss, /HMATIAS IBM Plex Mono/, "Local IBM Plex Mono utility font must be active");
assert.ok(existsSync(join(outDir, "fonts", "manrope-latin-variable.woff2")), "Manrope font asset must be copied to the public fonts directory");
assert.ok(existsSync(join(outDir, "fonts", "ibm-plex-mono-latin-600.woff2")), "IBM Plex Mono font asset must be copied to the public fonts directory");

for (const route of ["construcao", "facilities", "coberturas-industriais", "limpeza-pos-obra", "fornecimento-de-epi-e-fardamento", "remodelacao-de-escritorios", "supply", "business-services", "catalogo-obras", "empresa", "credibilidade", "blog", "blog/como-preparar-um-pedido-de-cotacao", "blog/registo-intervencao-cobertura-metalica", "blog/registo-pavilhoes-cobertura-metalica", "blog/registo-preparacao-movimentacao-terreno", "en/blog/documented-metal-roof-intervention", "en/blog/documented-metal-roof-pavilions", "en/blog/documented-site-preparation-earthworks", "acessibilidade", "privacidade", "termos", "source-ao/smart-rfq", "source-ao/radar", "source-ao/parceiros", "source-ao/track", "source-ao/operations", "supply/catalogos", "supply/catalogos/ferramentas-tecnicas", "en/supply/catalogues", "en/supply/catalogues/technical-tools"]) {
  const content = readFileSync(join(outDir, route, "index.html"), "utf8");
  const visibleText = content
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|nbsp|quot|#39);/g, " ");
  assert.doesNotMatch(
    visibleText,
    /informacção|instalacção|criaccção|relacção|configuracção|pre-visualizacção|Prestacção|Seleccione|Selecção|directa|optimizada|facturas|recepção|actualizados|actualização/i,
    `Malformed visible copy detected in /${route}/`
  );
  assert.equal(content.includes("</p>\\n"), false, `Literal newline escape detected in ${route}`);
}

// English routes must exist as independently translated pages, not as Portuguese pages with a changed label.
const englishRoutes = [
  ["en", /Construction, refurbishment <em>and maintenance\.<\/em>/, /Technical and operational services for businesses and institutions/],
  ["en/about", /An Angolan company across four business areas/, /HMATIAS began operating in Angola in 2023/],
  ["en/credibility", /HMATIAS CREDIBILITY/, /COMPANY IDENTIFICATION/],
  ["en/construction", /Construction and/, /Metal-frame building/],
  ["en/post-construction-cleaning", /Post-construction cleaning/, /Scope agreed before execution/],
  ["en/office-remodelling", /Office and commercial premises remodelling/, /Proposal after site assessment/],
  ["en/facilities", /Facilities and/, /Building maintenance/],
  ["en/clean", /Cleaning and hygiene products for business supply/, /Identify the item, required quantity, format and delivery location to request a quotation/],
  ["en/supply", /Tools, pumping, cutting and <em>professional protection\./, /Shakti Pumps.*SYNVOR Industrial/s],
  ["en/business-services", /Administrative,/, /Professional CV structuring/],
  ["en/works-catalogue", /Works catalogue/, /Metal roof intervention/],
  ["en/blog", /Updates and technical insight/, /LATEST PUBLICATION/],
  ["en/blog/how-to-prepare-a-comparable-supply-quotation", /How to prepare a quotation request/, /quantity and unit/i],
  ["en/blog/documented-metal-roof-intervention", /Documented metal roof intervention/, /localised replacement/i],
  ["en/blog/documented-metal-roof-pavilions", /Documented metal-roof pavilions/, /two elongated pavilions/i],
  ["en/blog/documented-site-preparation-earthworks", /Documented site preparation/, /earthmoving equipment/i],
  ["en/source-ao/smart-rfq", /<h1[^>]*data-en="What materials or services do you need quoted\?"/, productionIndexingEnabled
    ? /Who should receive the proposal\?/
    : stagingApiConfigured
      ? /Isolated preview: requests are registered only in the staging API/
      : /Isolated preview: online registration is disabled/],
  ["en/source-ao/track", /Track your request without exposing your details\./, /This private link shows the status/],
  ["en/accessibility", /more accessible to everyone/i, /independent audit/i],
  ["en/privacy", /Privacy Policy/, /Cookiebot/],
  ["en/cookies", /Cookie Policy/, /Cookiebot/],
  ["en/terms", /Terms and Conditions/, /Intellectual property/],
  ["en/integrated-yard", /HMATIAS Integrated Yard/, /preliminary site-layout study/i],
];
for (const [route, heading, marker] of englishRoutes) {
  const path = join(outDir, route, "index.html");
  assert.ok(existsSync(path), `English route must be generated: /${route}/`);
  const content = readFileSync(path, "utf8");
  assert.match(content, /<html lang="en"/, `English document language is missing: /${route}/`);
  assert.match(content, heading, `English heading is missing: /${route}/`);
  assert.match(content, marker, `English key content is missing: /${route}/`);
  if (route === "en/source-ao/smart-rfq") {
    assert.ok(content.includes('id="rfqLanguage"'), "RFQ language control is missing: /" + route + "/");
  } else if (route === "en/source-ao/operations") {
    assert.ok(content.includes('class="hub-language" href="/source-ao/operations/"'), "Operations hub language switch missing: " + route);
  } else {
    assert.match(content, /class="[^"]*language-switch[^"]*"/, `Language switch is missing: /${route}/`);
  }
}

const cleanPortuguese = readFileSync(join(outDir, "clean", "index.html"), "utf8");
const cleanEnglish = readFileSync(join(outDir, "en", "clean", "index.html"), "utf8");
assert.match(cleanPortuguese, /HMATIAS Clean/);
assert.match(cleanPortuguese, /Produtos em destaque/);
assert.match(cleanPortuguese, /Taurus technical catalogue|Catálogo técnico Taurus/);
assert.match(cleanPortuguese, /clean-catalog-search/);
assert.match(cleanPortuguese, /clean-catalog-tabs/);
assert.match(cleanPortuguese, /clean-catalog-results/);
assert.match(cleanPortuguese, /cleanQuoteForm/);
assert.match(cleanPortuguese, /clean-privacy-consent/);
assert.match(cleanPortuguese, /O registo automático só é confirmado quando a plataforma apresenta uma referência/);
assert.match(cleanPortuguese, /website-lead-client\.js/);
assert.match(cleanPortuguese, expectedRobotsPattern);
assert.match(cleanPortuguese, /href="https:\/\/www\.tmpn\.com\/resources\/taurus-catalogue\.pdf"/);
assert.match(cleanEnglish, /HMATIAS Clean/);
assert.match(cleanEnglish, /Featured product references|Featured product/);
assert.match(cleanEnglish, /clean-catalog-search/);
assert.match(cleanEnglish, /clean-catalog-tabs/);
assert.match(cleanEnglish, /clean-catalog-results/);
assert.match(cleanEnglish, /cleanQuoteForm/);
assert.match(cleanEnglish, /clean-privacy-consent/);
assert.match(cleanEnglish, /Automatic registration is confirmed only when the platform returns a reference/);
assert.match(cleanEnglish, /website-lead-client\.js/);
assert.match(cleanEnglish, expectedRobotsPattern);

const englishHomepage = readFileSync(join(outDir, "en", "index.html"), "utf8");
assert.ok(englishHomepage.includes('href="/en/construction/"'), "English homepage must link to English construction");
assert.ok(englishHomepage.includes('href="/en/facilities/"'), "English homepage must link to English facilities");
assert.ok(englishHomepage.includes('href="/en/supply/"'), "English homepage must link to English supply");
assert.ok(englishHomepage.includes('href="/en/business-services/"'), "English homepage must link to English Business Services");

const englishAbout = readFileSync(join(outDir, "en", "about", "index.html"), "utf8");
const englishAboutText = englishAbout.replace(/<[^>]*>/g, " ");
assert.match(englishAboutText, /An Angolan company across four business areas/, "English About page must identify the company and its business areas");
assert.match(englishAboutText, /HMATIAS began operating in Angola in 2023/, "English About page must identify the company and its service areas");
assert.match(englishAboutText, /Based in Viana, Luanda, HMATIAS receives enquiries from across Angola/, "English About page must describe the company operating base and reach");
assert.doesNotMatch(englishAboutText, /What we confirm before proceeding|From request details to delivery|Send a quotation|Complete the work or delivery/, "English About page must not repeat the full commercial process");
assert.match(englishAboutText, /A registered and contactable company/, "English About registered profile is missing");
for (const fact of ["5001578065", "24.094-23", "2023", "Viana"]) {
  assert.ok(englishAboutText.includes(fact), "English About company identity is missing: " + fact);
}
assert.equal((englishAbout.match(/class="about-purpose-card(?:\s|")/g) || []).length, 0, "English About page must not reintroduce repetitive purpose/process cards");
assert.equal((englishAbout.match(/class="about-process-list"/g) || []).length, 1, "English About page must show one concise operating-method section");
assert.equal((englishAbout.match(/class="about-process-step"/g) || []).length, 4, "English About page must explain the four operating stages");
assert.match(englishAboutText, /Receiving and defining the request/, "English About page must explain how HMATIAS receives and defines requests");
assert.equal((englishAbout.match(/class="about-profile-data"/g) || []).length, 1, "English About page must present the registered company data block");
if (!productionIndexingEnabled) {
  for (const [pageName, pageHtml] of [
    ["Portuguese About", aboutHtml],
    ["Portuguese Credibility", credibilityHtml],
    ["English About", englishAbout],
    ["English Credibility", englishCredibilityHtml],
  ]) {
    assert.match(pageHtml, /href="mailto:geral@comercialhmatiasps\.com\?subject=/i, `${pageName} preview must provide an email enquiry route`);
    assert.doesNotMatch(pageHtml, /href="https:\/\/comercialhmatiasps\.com\/(?:#contacto|en\.html#contact)/i, `${pageName} preview must not send enquiries to the live production form`);
  }
}


for (const [route] of englishRoutes) {
  const content = readFileSync(join(outDir, route, "index.html"), "utf8");
  const imageCount = (content.match(/<img\b/g) || []).length;
  const imageAltCount = (content.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
  assert.equal(imageAltCount, imageCount, `Every image in English route /${route}/ must have alt text`);
  assert.doesNotMatch(content, /Lorem ipsum|This is a space to share|Coming soon|EM PREPARAÇÃO|Publicação em preparação/i, `Placeholder copy must not appear in /${route}/`);
}

const portugueseAbout = readFileSync(join(outDir, "empresa", "index.html"), "utf8");
const portugueseArticle = readFileSync(join(outDir, "blog", "como-preparar-um-pedido-de-cotacao", "index.html"), "utf8");
const englishBlogArticle = readFileSync(join(outDir, "en", "blog", "how-to-prepare-a-comparable-supply-quotation", "index.html"), "utf8");
const languageSwitchHref = (pageHtml) => {
  const anchor = pageHtml.match(/<a\b(?=[^>]*\bclass="[^"]*\blanguage-switch\b[^"]*")[^>]*>/)?.[0] ?? "";
  return anchor.match(/\bhref="([^"]+)"/)?.[1] ?? null;
};
assert.equal(languageSwitchHref(html), "/en/", "Portuguese homepage must switch to the English homepage");
assert.equal(languageSwitchHref(englishHomepage), "/", "English homepage must switch to the Portuguese homepage");
assert.equal(languageSwitchHref(portugueseAbout), "/en/about/", "Portuguese About page must switch to English About");
assert.equal(languageSwitchHref(englishAbout), "/empresa/", "English About page must switch to Portuguese About");
assert.equal(languageSwitchHref(portugueseArticle), "/en/blog/how-to-prepare-a-comparable-supply-quotation/", "Portuguese article must switch to its English counterpart");
assert.equal(languageSwitchHref(englishBlogArticle), "/blog/como-preparar-um-pedido-de-cotacao/", "English article must switch to its Portuguese counterpart");

const englishHomepagePortfolio = englishHomepage.match(/<section class="portfolio section-pad"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
assert.match(englishHomepagePortfolio, /VISUAL REFERENCES/, "English homepage gallery must identify its evidence-safe visual references");
assert.match(englishHomepagePortfolio, /Captions describe only what is visible\./, "English homepage gallery must limit captions to visible evidence");
const englishHomepageVisibleText = englishHomepage.replace(/\s(?:alt|title|content)="[^"]*"/g, "");
assert.doesNotMatch(englishHomepageVisibleText, /REAL WORK RECORDS|HMATIAS PROJECT RECORD|Completed rural pavilions/, "English homepage visible copy must not attribute unverified archive photos to HMATIAS work");
const englishConstruction = readFileSync(join(outDir, "en", "construction", "index.html"), "utf8");
assert.match(englishConstruction, /anexo-coberto-estrutura-metalica/i, "English construction hero must use its distinct construction-archive photograph");
assert.doesNotMatch(englishConstruction, /instalacoes-embutidas-construcao/i, "English construction hero must not reuse the homepage photograph");
assert.match(englishConstruction, /href="https:\/\/wa\.me\/244948806673\?text=/, "English construction WhatsApp enquiry must include a prefilled service brief");
const englishFacilities = readFileSync(join(outDir, "en", "facilities", "index.html"), "utf8");
assert.match(englishFacilities, /href="https:\/\/wa\.me\/244948806673\?text=/, "English Facilities WhatsApp enquiry must include a prefilled service brief");
assert.doesNotMatch(englishFacilities, /Photographic record under validation|facilities-photo-validation/i, "English Facilities page must not expose internal photo-validation notes");
assert.match(englishFacilities, /Technical installation points and pipes embedded in a wall under construction/i, "English Facilities page must retain the available technical-installations photograph");
assert.doesNotMatch(englishFacilities, /facilities-interior-stair-finishing/i, "Undecodable English Facilities stair photo must not be published");

const englishArticle = readFileSync(join(outDir, "en", "blog", "how-to-prepare-a-comparable-supply-quotation", "index.html"), "utf8");
assert.ok(englishArticle.includes('href="/en/source-ao/smart-rfq/"'), "English article must link to the English SOURCE AO RFQ page");

const htmlImgCount = (html.match(/<img\b/g) || []).length;
const htmlImgWithAltCount = (html.match(/<img\b[^>]*\balt(?:=|\s|>)/g) || []).length;
assert.equal(htmlImgWithAltCount, htmlImgCount, "Every image must have an alt attribute");


const languagePairs = [
  ["", "en", "/", "/en/"],
  ["empresa", "en/about", "/empresa/", "/en/about/"],
  ["credibilidade", "en/credibility", "/credibilidade/", "/en/credibility/"],
  ["construcao", "en/construction", "/construcao/", "/en/construction/"],
  ["facilities", "en/facilities", "/facilities/", "/en/facilities/"],
  ["limpeza-pos-obra", "en/post-construction-cleaning", "/limpeza-pos-obra/", "/en/post-construction-cleaning/"],
  ["remodelacao-de-escritorios", "en/office-remodelling", "/remodelacao-de-escritorios/", "/en/office-remodelling/"],
  ["clean", "en/clean", "/clean/", "/en/clean/"],
  ["supply", "en/supply", "/supply/", "/en/supply/"],
  ["business-services", "en/business-services", "/business-services/", "/en/business-services/"],
  ["catalogo-obras", "en/works-catalogue", "/catalogo-obras/", "/en/works-catalogue/"],
  ["blog", "en/blog", "/blog/", "/en/blog/"],
  ["blog/como-preparar-um-pedido-de-cotacao", "en/blog/how-to-prepare-a-comparable-supply-quotation", "/blog/como-preparar-um-pedido-de-cotacao/", "/en/blog/how-to-prepare-a-comparable-supply-quotation/"],
  ["blog/avaliar-propostas-fornecimento-sem-comparar-apenas-preco", "en/blog/evaluating-supply-proposals-beyond-price", "/blog/avaliar-propostas-fornecimento-sem-comparar-apenas-preco/", "/en/blog/evaluating-supply-proposals-beyond-price/"],
  ["blog/substituicao-localizada-cobertura-metalica", "en/blog/localised-metal-roof-replacement", "/blog/substituicao-localizada-cobertura-metalica/", "/en/blog/localised-metal-roof-replacement/"],
  ["blog/plano-manutencao-preventiva-instalacoes", "en/blog/preventive-facilities-maintenance-plan", "/blog/plano-manutencao-preventiva-instalacoes/", "/en/blog/preventive-facilities-maintenance-plan/"],
  ["blog/recepcao-e-conferencia-de-fornecimentos", "en/blog/receiving-and-inspecting-supply-deliveries", "/blog/recepcao-e-conferencia-de-fornecimentos/", "/en/blog/receiving-and-inspecting-supply-deliveries/"],
  ["blog/comparar-propostas-perfis-metalicos-chapas-cobertura", "en/blog/comparing-metal-profiles-and-roofing-sheets", "/blog/comparar-propostas-perfis-metalicos-chapas-cobertura/", "/en/blog/comparing-metal-profiles-and-roofing-sheets/"],
  ["blog/registo-intervencao-cobertura-metalica", "en/blog/documented-metal-roof-intervention", "/blog/registo-intervencao-cobertura-metalica/", "/en/blog/documented-metal-roof-intervention/"],
  ["blog/registo-pavilhoes-cobertura-metalica", "en/blog/documented-metal-roof-pavilions", "/blog/registo-pavilhoes-cobertura-metalica/", "/en/blog/documented-metal-roof-pavilions/"],
  ["blog/registo-preparacao-movimentacao-terreno", "en/blog/documented-site-preparation-earthworks", "/blog/registo-preparacao-movimentacao-terreno/", "/en/blog/documented-site-preparation-earthworks/"],
  ["source-ao", "en/source-ao", "/source-ao/", "/en/source-ao/"],
  ["source-ao/radar", "en/source-ao/radar", "/source-ao/radar/", "/en/source-ao/radar/"],
  ["source-ao/smart-rfq", "en/source-ao/smart-rfq", "/source-ao/smart-rfq/", "/en/source-ao/smart-rfq/"],
  ["source-ao/track", "en/source-ao/track", "/source-ao/track/", "/en/source-ao/track/"],
  ["source-ao/operations", "en/source-ao/operations", "/source-ao/operations/", "/en/source-ao/operations/"],
  ["source-ao/parceiros", "en/source-ao/partners", "/source-ao/parceiros/", "/en/source-ao/partners/"],
  ["acessibilidade", "en/accessibility", "/acessibilidade/", "/en/accessibility/"],
  ["privacidade", "en/privacy", "/privacidade/", "/en/privacy/"],
  ["termos", "en/terms", "/termos/", "/en/terms/"],
  ["estaleiro", "en/integrated-yard", "/estaleiro/", "/en/integrated-yard/"],
];

function languageSwitchTarget(pageHtml, route) {
  const match = pageHtml.match(/<a\b[^>]*class="[^"]*\blanguage-switch\b[^"]*"[^>]*href="([^"]+)"/);
  assert.ok(match, `Language switch link is missing from /${route || ""}/`);
  return match[1];
}

assert.equal(languagePairs.length, 31, "All 31 active Portuguese/English page pairs must be verified");

for (const [ptRoute, enRoute, ptHref, enHref] of languagePairs) {
  const ptPath = join(outDir, ptRoute, "index.html");
  const enPath = join(outDir, enRoute, "index.html");
  assert.ok(existsSync(ptPath), `Portuguese route must exist: /${ptRoute}/`);
  assert.ok(existsSync(enPath), `English counterpart must exist: /${enRoute}/`);

  const ptHtml = readFileSync(ptPath, "utf8");
  const enHtml = readFileSync(enPath, "utf8");
  const expectedPtUrl = new URL(ptHref, configuredSite).toString();
  const expectedEnUrl = new URL(enHref, configuredSite).toString();
  const getCanonical = (pageHtml, route) => {
    const match = pageHtml.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(match, `Canonical link is missing from /${route}/`);
    return match[1];
  };
  const getAlternate = (pageHtml, language, route) => {
    const match = pageHtml.match(new RegExp(`<link rel="alternate" hreflang="${language}" href="([^"]+)"`));
    assert.ok(match, `hreflang=${language} is missing from /${route}/`);
    return match[1];
  };

  assert.equal(getCanonical(ptHtml, ptRoute), expectedPtUrl, `Portuguese canonical must use the resolved deployment host: /${ptRoute}/`);
  assert.equal(getCanonical(enHtml, enRoute), expectedEnUrl, `English canonical must use the resolved deployment host: /${enRoute}/`);
  assert.equal(getAlternate(ptHtml, "pt-AO", ptRoute), expectedPtUrl, `Portuguese hreflang must be self-referential: /${ptRoute}/`);
  assert.equal(getAlternate(ptHtml, "en", ptRoute), expectedEnUrl, `Portuguese hreflang must point to the English counterpart: /${ptRoute}/`);
  assert.equal(getAlternate(ptHtml, "x-default", ptRoute), expectedPtUrl, `x-default must point to the Portuguese counterpart: /${ptRoute}/`);
  assert.equal(getAlternate(enHtml, "pt-AO", enRoute), expectedPtUrl, `English hreflang must point to the Portuguese counterpart: /${enRoute}/`);
  assert.equal(getAlternate(enHtml, "en", enRoute), expectedEnUrl, `English hreflang must be self-referential: /${enRoute}/`);
  assert.equal(getAlternate(enHtml, "x-default", enRoute), expectedPtUrl, `English x-default must point to the Portuguese counterpart: /${enRoute}/`);
  if (ptRoute === "source-ao/smart-rfq") {
    assert.ok(ptHtml.includes('id="rfqLanguage"'), "Portuguese RFQ must expose its language control");
    assert.ok(enHtml.includes('id="rfqLanguage"'), "English RFQ must expose its language control");
    assert.match(sourceRfqScript, /\$\('#rfqLanguage'\)\.addEventListener\('click'/, "SOURCE AO RFQ language control must be interactive");
    assert.match(sourceRfqScript, /en=!en;staticLanguage\(\)/, "SOURCE AO RFQ language control must switch the form language");
  } else if (ptRoute === "source-ao") {
    assert.ok(ptHtml.includes('class="source-lang" href="/en/source-ao/"'), "Portuguese SOURCE AO landing page must link to the English landing page");
    assert.ok(enHtml.includes('class="source-lang" href="/source-ao/"'), "English SOURCE AO landing page must link to the Portuguese landing page");
  } else if (ptRoute === "source-ao/operations") {
    assert.ok(ptHtml.includes('class="hub-language" href="/en/source-ao/operations/"'), "Portuguese operations hub must link to its English counterpart");
    assert.ok(enHtml.includes('class="hub-language" href="/source-ao/operations/"'), "English operations hub must link to its Portuguese counterpart");
    assert.match(ptHtml, /<meta name="robots" content="noindex, nofollow, noarchive"/, "Portuguese operations hub must remain noindex");
    assert.match(enHtml, /<meta name="robots" content="noindex, nofollow, noarchive"/, "English operations hub must remain noindex");
  } else if (ptRoute === "source-ao/radar") {
    assert.ok(ptHtml.includes('id="langToggle"'), "Portuguese SOURCE AO Radar must expose its interactive language switch");
    assert.ok(enHtml.includes('id="langToggle"'), "English SOURCE AO Radar must expose its interactive language switch");
  } else {
    assert.equal(languageSwitchTarget(ptHtml, ptRoute), enHref,
      `Portuguese language switch must lead to /${enRoute}/`);
    assert.equal(languageSwitchTarget(enHtml, enRoute), ptHref,
      `English language switch must lead to /${ptRoute}/`);
  }
}

function collectGeneratedHtml(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...collectGeneratedHtml(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

const generatedPages = collectGeneratedHtml(outDir);
assert.ok(generatedPages.length >= 61, "The complete 61-page PT/EN route set must be generated before footer auditing");
if (!productionIndexingEnabled) {
  const liveContactDestinations = /href="https:\/\/comercialhmatiasps\.com\/(?:#contacto|en\.html#contact|servicos-administrativos\.html#contacto-business|agendamento\.html)/i;
  for (const pagePath of generatedPages) {
    const pageHtml = readFileSync(pagePath, "utf8");
    assert.doesNotMatch(
      pageHtml,
      liveContactDestinations,
      "Preview page must not send contact or booking actions to production: " + pagePath.slice(outDir.length),
    );
  }
}

for (const pagePath of generatedPages) {
  const pageHtml = readFileSync(pagePath, "utf8");
  const relativePagePath = pagePath.slice(outDir.length).replaceAll("\\", "/");
  const legacyRedirectDestinations = new Map([
    ["areas-de-negocio/index.html", "/#servicos"],
    ["en/business-areas/index.html", "/en/#services"],
    ["karta/index.html", "/source-ao/"],
    ["en/karta/index.html", "/en/source-ao/"],
  ]);
  if (legacyRedirectDestinations.has(relativePagePath)) {
    const destination = legacyRedirectDestinations.get(relativePagePath);
    assert.match(
      pageHtml,
      /<meta name="robots" content="noindex"/i,
      "Legacy redirect pages must remain excluded from indexing: " + relativePagePath,
    );
    assert.match(
      pageHtml,
      /<meta http-equiv=["']refresh["']/i,
      "Legacy route must retain its automatic redirect: " + relativePagePath,
    );
    assert.ok(
      pageHtml.includes(`href="${destination}"`),
      "Legacy route must link to its approved destination " + destination + ": " + relativePagePath,
    );
    const redirectCanonical = pageHtml.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    assert.equal(
      redirectCanonical,
      new URL(destination, configuredSite).toString(),
      "Legacy redirect canonical must identify its destination: " + relativePagePath,
    );
    continue;
  }
  const privateOperationsPagePaths = new Set([
    "source-ao/ops.html",
    "source-ao/requests.html",
    "source-ao/review.html",
    "source-ao/supplier-discovery.html",
    "source-ao/website-leads.html",
    "source-ao/confirm.html",
    "source-ao/track.html",
  ]);
  if (privateOperationsPagePaths.has(relativePagePath)) {
    // These private legacy interfaces are validated separately for noindex,
    // no-referrer and environment-safe runtime configuration. They are not
    // public SEO pages and must not be forced to expose social metadata.
    continue;
  }
  const redirectTarget = pageHtml.match(/<meta http-equiv="refresh" content="0;url=([^"]+)">/i)?.[1];
  if (redirectTarget) {
    // Astro also emits noindex redirect documents for legacy URLs. They are
    // navigation artifacts, not content pages, so validate their safety and
    // destination instead of requiring page-level social metadata.
    assert.match(pageHtml, /<meta name="robots" content="noindex"/i, "Generated legacy redirects must remain noindex: " + relativePagePath);
    assert.ok(pageHtml.includes(`href="${redirectTarget}"`), "Generated legacy redirects must link to their declared destination: " + relativePagePath);
    assert.match(pageHtml, /<link rel="canonical" href="https:\/\//, "Generated legacy redirects must retain an absolute canonical URL: " + relativePagePath);
    continue;
  }
  const isEnglishPage = relativePagePath.startsWith("en/");
  const imageTags = [...pageHtml.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
  for (const imageTag of imageTags) {
    assert.match(imageTag, /\balt(?:=|\s|>)/, "Every image must declare alternative text, including decorative empty alt: " + relativePagePath);
  }
  assert.match(pageHtml, /<title>[^<]+<\/title>/, "Every generated page must have a non-empty title: " + relativePagePath);
  assert.match(pageHtml, /<meta name="description" content="[^"]+"/, "Every generated page must have a meta description: " + relativePagePath);
  const canonicalMatch = pageHtml.match(/<link rel="canonical" href="([^"]+)"/);
  assert.ok(canonicalMatch, "Every generated page must have an absolute canonical URL: " + relativePagePath);
  assert.equal(new URL(canonicalMatch[1]).origin, configuredSite.origin, "Canonical must use the resolved site domain: " + relativePagePath);
  // Only anchors are navigation; canonical and social metadata legitimately use the preview origin during isolated QA.
  assert.doesNotMatch(pageHtml, /<a\b[^>]*\bhref=["']https?:\/\/[^"']*\.vercel\.app/i, "Published navigation must not link to a Vercel preview: " + relativePagePath);
  assert.doesNotMatch(pageHtml, /href=["'][^"']*[?&]utm_source=/i, "Published navigation must not retain campaign tracking parameters: " + relativePagePath);
  if (productionIndexingEnabled) {
    assert.doesNotMatch(pageHtml, /https?:\/\/[^"']*\.vercel\.app/i, "Official production pages must not expose Vercel preview URLs: " + relativePagePath);
  }
  assert.match(pageHtml, /<meta property="og:title" content="[^"]+"/, "Every generated page must have an Open Graph title: " + relativePagePath);
  assert.match(pageHtml, /<meta property="og:description" content="[^"]+"/, "Every generated page must have an Open Graph description: " + relativePagePath);
  assert.match(pageHtml, /<meta name="twitter:card" content="summary_large_image"/, "Every generated page must have a Twitter card: " + relativePagePath);
  // The digital business card is an intentional standalone, share-first corporate route.
  // Validate its specific contact and QR features instead of imposing the full site shell.
  if (relativePagePath === "cartao-digital/index.html") {
    assert.match(pageHtml, /<html lang="pt-AO"/, "Digital business card must default to Portuguese (Angola)");
    assert.match(pageHtml, /id="save-contact"/, "Digital business card must provide a save-contact action");
    assert.match(pageHtml, /id="share-card"/, "Digital business card must provide a share action");
    assert.match(pageHtml, /data-lang="en"/, "Digital business card must provide an English language option");
    assert.match(pageHtml, /href="https:\/\/wa\.me\/244948806673"/, "Digital business card must provide the approved WhatsApp contact");
    assert.match(pageHtml, /href="mailto:geral@comercialhmatiasps\.com"/, "Digital business card must provide the commercial email");
    assert.match(pageHtml, /hmatias-card-qr\.svg/, "Digital business card must include its QR asset");
    assert.match(pageHtml, /Viana/, "Digital business card must identify the operational base");
    assert.match(pageHtml, /Talatona/, "Digital business card must identify the meeting address");
    const digitalCardQrPath = join(outDir, "hmatias-card-qr.svg");
    assert.ok(existsSync(digitalCardQrPath), "Digital business card QR asset must be emitted to the public build");
    assert.match(readFileSync(digitalCardQrPath, "utf8"), /<svg[\s\S]*<path[\s\S]*<\/svg>/, "Digital business card QR asset must be a valid SVG");
    continue;
  }

  // SOURCE AO standalone product routes use dedicated footers, not the corporate footer.
  const isSourceAoLanding = relativePagePath === "source-ao/index.html" || relativePagePath === "en/source-ao/index.html";
  const isSourceAoPartner = relativePagePath === "source-ao/parceiros/index.html" || relativePagePath === "en/source-ao/partners/index.html";
  const isSourceAoRadar = relativePagePath === "source-ao/radar/index.html" || relativePagePath === "en/source-ao/radar/index.html";
  const isSourceAoRfq = relativePagePath === "source-ao/smart-rfq/index.html" || relativePagePath === "en/source-ao/smart-rfq/index.html";
  const isSourceAoTrack = relativePagePath === "source-ao/track/index.html" || relativePagePath === "en/source-ao/track/index.html";
  const isSourceAoOperationsHub = relativePagePath === "source-ao/operations/index.html" || relativePagePath === "en/source-ao/operations/index.html";
  if (isSourceAoRadar || isSourceAoRfq || isSourceAoTrack || isSourceAoOperationsHub) {
    const sourceFooterMatches = [...pageHtml.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];
    assert.equal(sourceFooterMatches.length, 1, "SOURCE AO application must render exactly one dedicated footer: " + relativePagePath);
    const sourceFooter = sourceFooterMatches[0][0];
    if (isSourceAoRadar) {
      const radarHeader = pageHtml.match(/<header\b[^>]*class="[^"]*\bop-topbar\b[^"]*"[^>]*>[\s\S]*?<\/header>/)?.[0];
      assert.ok(radarHeader, "Opportunity Radar must render its dedicated product header: " + relativePagePath);
      const radarHomeAnchor = (pageHtml.match(/<a\b[^>]*>/g) || []).find((anchor) => anchor.includes('id="radarHomeLink"'));
      assert.ok(radarHomeAnchor?.includes("source-ao/"), "Radar must provide a return link to SOURCE AO: " + relativePagePath);
      assert.match(radarHeader, /id="radarBackLink"/, "Radar header must provide a SOURCE AO back link: " + relativePagePath);
      assert.match(radarHeader, /id="langToggle"/, "Radar header must provide an accessible language switch: " + relativePagePath);
      assert.match(sourceFooter, /id="radarRfqLink"/, "Radar footer must link to Smart RFQ: " + relativePagePath);
      assert.match(sourceFooter, /id="radarPartnerLink"/, "Radar footer must link to partner applications: " + relativePagePath);
      assert.match(sourceFooter, /href="[^"]*(?:privacy|privacidade)[^"]*"/i, "Radar footer must provide a privacy link: " + relativePagePath);
      assert.match(sourceFooter, /href="[^"]*(?:terms|termos)[^"]*"/i, "Radar footer must provide a terms link: " + relativePagePath);
      assert.match(sourceFooter, /href="mailto:geral@comercialhmatiasps\.com"/, "Radar footer must provide a commercial contact route: " + relativePagePath);
    } else if (isSourceAoRfq) {
      const rfqHeader = pageHtml.match(/<header\b[^>]*class="[^"]*\brfq-header\b[^"]*"[^>]*>[\s\S]*?<\/header>/)?.[0];
      assert.ok(rfqHeader, "Smart RFQ must render its dedicated product header: " + relativePagePath);
      const rfqBackAnchor = (rfqHeader.match(/<a\b[^>]*>/g) || []).find((anchor) => anchor.includes('id="sourceAoBackLink"'));
      assert.ok(rfqBackAnchor?.includes("source-ao/"), "Smart RFQ must link back to SOURCE AO: " + relativePagePath);
      assert.match(rfqHeader, /mailto:geral@comercialhmatiasps\.com/, "Smart RFQ header must provide commercial contact: " + relativePagePath);
      assert.match(sourceFooter, /id="sourceAoSupplyLink"/, "Smart RFQ footer must link to HMATIAS Supply: " + relativePagePath);
      assert.match(sourceFooter, /id="sourceAoPrivacyLink"[^>]*data-en="Privacy"/, "Smart RFQ footer must provide a bilingual privacy link: " + relativePagePath);
      assert.match(sourceFooter, /id="sourceAoTermsLink"[^>]*data-en="Terms"/, "Smart RFQ footer must provide a bilingual terms link: " + relativePagePath);
      assert.match(sourceFooter, /href="mailto:geral@comercialhmatiasps\.com"/, "Smart RFQ footer must provide the institutional email: " + relativePagePath);
      assert.match(sourceFooter, /href="mailto:info@comercialhmatiasps\.com"/, "Smart RFQ footer must provide the institutional information email: " + relativePagePath);
    } else if (isSourceAoTrack) {
      const trackHeader = pageHtml.match(/<header\b[^>]*class="[^"]*\btrack-header\b[^"]*"[^>]*>[\s\S]*?<\/header>/)?.[0];
      assert.ok(trackHeader, "Private tracking must render its dedicated header: " + relativePagePath);
      assert.match(trackHeader, /class="brand"/, "Private tracking must retain the SOURCE AO brand: " + relativePagePath);
      assert.match(trackHeader, /class="language-switch"/, "Private tracking must provide a language switch: " + relativePagePath);
      assert.match(pageHtml, /<meta name="robots" content="noindex, nofollow, noarchive"/, "Private tracking must remain noindex: " + relativePagePath);
      assert.match(pageHtml, /<meta name="referrer" content="no-referrer"/, "Private tracking must suppress referrer data: " + relativePagePath);
      assert.match(sourceFooter, /privacy|privacidade/i, "Private tracking footer must provide a privacy link: " + relativePagePath);
      assert.match(sourceFooter, /terms|termos/i, "Private tracking footer must provide a terms link: " + relativePagePath);
      assert.match(sourceFooter, /href="mailto:geral@comercialhmatiasps\.com"/, "Private tracking footer must provide a commercial contact: " + relativePagePath);
    } else {
      assert.match(pageHtml, /<main class="hub-main"/, "Private operations hub must render its dedicated layout: " + relativePagePath);
      assert.equal((pageHtml.match(/class="hub-tool"/g) || []).length, 5, "Private operations hub must list five existing modules: " + relativePagePath);
      for (const href of ["/source-ao/requests.html", "/source-ao/ops.html", "/source-ao/review.html", "/source-ao/supplier-discovery.html", "/source-ao/website-leads.html"]) {
        assert.ok(pageHtml.includes('href="' + href + '"'), "Private operations hub is missing module link " + href + ": " + relativePagePath);
      }
      assert.match(pageHtml, /This directory does not grant access|Este diretório não concede acesso/, "Operations hub must clarify that it does not grant access: " + relativePagePath);
      assert.match(pageHtml, /noindex directive reduces search exposure|diretiva noindex reduz a exposição/, "Operations hub must explain that noindex is not access control: " + relativePagePath);
      assert.match(pageHtml, /noindex, nofollow, noarchive/, "Operations hub must remain noindex: " + relativePagePath);
      assert.match(pageHtml, /no-referrer/, "Operations hub must suppress referrer data: " + relativePagePath);
    }
    continue;
  }
  if (isSourceAoLanding || isSourceAoPartner) {
    const sourceFooterMatches = [...pageHtml.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];
    assert.equal(sourceFooterMatches.length, 1, "SOURCE AO standalone page must render exactly one product footer: " + relativePagePath);
    const sourceFooter = sourceFooterMatches[0][0];
    if (isSourceAoLanding) {
      assert.match(sourceFooter, isEnglishPage ? /A procurement intelligence, market research and quotation platform operated by HMATIAS/ : /Plataforma de aquisição, fornecimento, pesquisa de mercado e pedidos de cotação, operada pela HMATIAS/,
        "SOURCE AO footer description must match the page language: " + relativePagePath);
      assert.match(sourceFooter, /href="[^"]*(?:privacy|privacidade)[^"]*"/i, "SOURCE AO footer must provide a privacy link: " + relativePagePath);
      assert.match(sourceFooter, /href="[^"]*(?:terms|termos)[^"]*"/i, "SOURCE AO footer must provide a terms link: " + relativePagePath);
      assert.ok(sourceFooter.includes('href="https://wa.me/244948806673') || sourceFooter.includes('href="mailto:'),
        "SOURCE AO footer must provide a commercial contact route: " + relativePagePath);
    } else {
      assert.match(sourceFooter, /© 2026 SOURCE AO · HMATIAS/, "Partner application footer must identify SOURCE AO and HMATIAS: " + relativePagePath);
      assert.match(sourceFooter, /href="[^"]*privacy[^"]*"|href="[^"]*privacidade[^"]*"/i,
        "Partner application footer must provide a privacy link: " + relativePagePath);
      assert.match(sourceFooter, /href="mailto:geral@comercialhmatiasps\.com"/,
        "Partner application footer must provide the institutional contact email: " + relativePagePath);
    }
    continue;
  }

  const isSourceAoPrivacy = relativePagePath === "source-ao/privacy.html" || relativePagePath === "en/source-ao/privacy.html";
  const isSourceAoTerms = relativePagePath === "source-ao/terms.html" || relativePagePath === "en/source-ao/terms.html";
  if (isSourceAoPrivacy || isSourceAoTerms) {
    // Legal pages are standalone public product pages, not corporate-layout pages.
    // Validate their own single footer and the required cross-link instead of
    // incorrectly forcing the shared HMATIAS footer onto them.
    const legalFooterMatches = [...pageHtml.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];
    assert.equal(legalFooterMatches.length, 1,
      "SOURCE AO legal page must render exactly one product footer: " + relativePagePath);
    const legalFooter = legalFooterMatches[0][0];
    assert.match(legalFooter, /SOURCE AO/i,
      "SOURCE AO legal footer must identify the product: " + relativePagePath);
    assert.match(
      legalFooter,
      isSourceAoPrivacy
        ? /href="[^"]*(?:terms|termos)[^"]*"/i
        : /href="[^"]*(?:privacy|privacidade)[^"]*"/i,
      "SOURCE AO legal footer must link to its complementary legal page: " + relativePagePath,
    );
    assert.match(pageHtml, /href="\/(?:en\/)?source-ao\/"/i,
      "SOURCE AO legal page must provide a route back to the product: " + relativePagePath);
    continue;
  }

  const pageFooterMatches = [...pageHtml.matchAll(/<footer\b(?=[^>]*\bclass="site-footer")[^>]*>[\s\S]*?<\/footer>/g)];
  assert.equal(pageFooterMatches.length, 1, "Every generated corporate page must render exactly one shared footer: " + relativePagePath);

  const pageHeader = pageHtml.match(/<header class="site-header hm-site-header"[^>]*>[\s\S]*?<\/header>/)?.[0];
  assert.ok(pageHeader, "Every generated corporate page must render the shared HMATIAS header: " + relativePagePath);
  const pageNav = pageHtml.match(/<nav class="hm-navigation-tabs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(pageNav, "Every generated corporate page must render the stable contextual navigation: " + relativePagePath);
  const expectedNavigationLabels = isEnglishPage
    ? ["Company", "Solutions", "Supply", "Projects", "SOURCE AO"]
    : ["Empresa", "Soluções", "Fornecimento", "Projetos", "SOURCE AO"];
  for (const label of expectedNavigationLabels) {
    assert.ok(pageNav.includes(label), "Contextual navigation label " + label + " is missing: " + relativePagePath);
  }
  const expectedNavigationTargets = isEnglishPage
    ? ["/en/about/", "/en/credibility/", "/en/company-brochure/", "/en/construction/", "/en/facilities/", "/en/business-services/", "/en/supply/", "/en/supply/architectural-solutions/", "/en/source-ao/smart-rfq/", "/en/works-catalogue/", "/en/integrated-yard/", "/en/blog/", "/en/source-ao/", "/en/source-ao/radar/"]
    : ["/empresa/", "/credibilidade/", "/brochura-institucional/", "/construcao/", "/facilities/", "/business-services/", "/supply/", "/supply/solucoes-arquitetonicas/", "/source-ao/smart-rfq/", "/catalogo-obras/", "/estaleiro/", "/blog/", "/source-ao/", "/source-ao/radar/"];
  for (const href of expectedNavigationTargets) {
    assert.ok(pageHtml.includes('href="' + href + '"'), "Contextual navigation destination " + href + " is missing: " + relativePagePath);
  }
  assert.doesNotMatch(pageNav, new RegExp("instagram|wa\\.me", "i"), "Social channels must stay out of contextual navigation: " + relativePagePath);
  assert.match(pageNav, /data-menu-tab="supply"/, "Supply must remain directly accessible in contextual navigation: " + relativePagePath);
  assert.match(pageHeader, /class="hm-menu-trigger"/, "Every generated corporate page must expose the menu trigger: " + relativePagePath);
  assert.match(pageHeader, /class="header-cta hm-header-cta"/, "Every generated corporate page must expose a direct commercial contact CTA: " + relativePagePath);
  const expectedHeaderContactHref = isEnglishPage
    ? new RegExp('href="(?:#contact|/en/contact/)"')
    : new RegExp('href="(?:#contacto|/contacto/)"');
  assert.match(pageHeader, expectedHeaderContactHref,
    "The header contact CTA must point to the correct language contact destination: " + relativePagePath);

  const pageFooter = pageFooterMatches[0][0];
  const columnNames = ["identity", "explore", "operations", "contacts"];
  const columnPositions = columnNames.map((name) => pageFooter.indexOf('class="footer-column footer-' + name + '"'));
  assert.ok(columnPositions.every((position) => position >= 0), "All four footer columns must exist: " + relativePagePath);
  assert.ok(columnPositions.every((position, index) => index === 0 || position > columnPositions[index - 1]),
    "Footer column order must remain Identity, Explore, Operations, Contacts: " + relativePagePath);
  assert.equal((pageFooter.match(/class="footer-column footer-(?:explore|identity|operations|contacts)"/g) || []).length, 4,
    "Footer must contain exactly four main columns: " + relativePagePath);
  assert.equal((pageFooter.match(/class="footer-legal-links"/g) || []).length, 1,
    "Footer must contain one legal navigation: " + relativePagePath);
  assert.equal((pageFooter.match(/class="footer-socials"/g) || []).length, 1,
    "Footer must contain one social group: " + relativePagePath);
  assert.equal((pageFooter.match(/class="footer-icon-link/g) || []).length, 2,
    "Footer must contain the approved WhatsApp and Instagram links: " + relativePagePath);

  // The 404 page is a recovery route, not a quotation landing page. Keep
  // its shared footer structure/navigation checks, but do not require the
  // commercial form handoff on this system page.
  if (relativePagePath !== "404.html") {
    const expectedContactPath = isEnglishPage ? "/en/contact/" : "/contacto/";
    const contactLink = [...pageFooter.matchAll(/<a\b[^>]*>/g)]
      .map((match) => match[0])
      .find((anchor) => (anchor.match(/\bhref="([^"]+)"/)?.[1] ?? "") === expectedContactPath);
    assert.ok(contactLink, "Commercial contact CTA must lead to the dedicated contact page: " + relativePagePath);
    assert.doesNotMatch(contactLink, /target="_blank"/, "Internal contact navigation must stay in the same tab: " + relativePagePath);
  }
}
console.log("Shared footer structure and language verified on all " + generatedPages.length + " generated HTML pages.");

for (const [route, language] of [["contacto", "pt-AO"], ["en/contact", "en"]]) {
  const contactHtmlPath = join(outDir, route, "index.html");
  assert.ok(existsSync(contactHtmlPath), "Dedicated contact route must be generated: /" + route + "/");
  const contactHtml = readFileSync(contactHtmlPath, "utf8");
  assert.match(contactHtml, new RegExp('<html lang="' + language + '"'), "Contact route language must match: /" + route + "/");
  assert.match(contactHtml, /id="contactForm"/, "Contact route must contain the commercial form: /" + route + "/");
  assert.match(contactHtml, /name="privacy_consent"/, "Contact route must include explicit privacy consent: /" + route + "/");
  assert.match(contactHtml, /website-lead-client\.js/, "Contact route must load the protected lead-intake client: /" + route + "/");
}
const homepageHtml = readFileSync(join(outDir, "index.html"), "utf8");
assert.match(homepageHtml, /id="contactForm"/, "Homepage must expose the commercial contact form");
assert.match(homepageHtml, /name="privacy_consent"/, "Homepage form must request explicit privacy consent");
for (const asset of ["website-lead-client.js", "website-lead-intake.js"]) {
  assert.ok(existsSync(join(outDir, asset)), "Secure website lead asset must be emitted: " + asset);
}

const specialistRoutes = [
  ["limpeza-pos-obra", /Limpeza pós-obra para espaços empresariais/, "cleaning-facilities"],
  ["remodelacao-de-escritorios", /Remodelação de escritórios e espaços comerciais/, "construction"],
];
for (const [route, heading, category] of specialistRoutes) {
  const content = readFileSync(join(outDir, route, "index.html"), "utf8");
  assert.match(content, /<html lang="pt-AO"/, `Portuguese specialist route must use pt-AO: /${route}/`);
  assert.match(content, expectedRobotsPattern, `Robots policy mismatch: /${route}/`);
  assert.match(content, heading, `Specialist page heading is missing: /${route}/`);
  assert.match(content, new RegExp(`href="\\/source-ao\\/smart-rfq\\/\\?category=${category}(?:&amp;|&)request=`), `Specialist request must prefill the SOURCE AO RFQ category: /${route}/`);
}

const englishSpecialistRoutes = [
  ["en/post-construction-cleaning", /Post-construction cleaning for business premises/, "cleaning-facilities"],
  ["en/office-remodelling", /Office and commercial premises remodelling/, "construction"],
];
for (const [route, heading, category] of englishSpecialistRoutes) {
  const content = readFileSync(join(outDir, route, "index.html"), "utf8");
  assert.match(content, /<html lang="en"/, `English specialist route must use en: /${route}/`);
  assert.match(content, heading, `English specialist page heading is missing: /${route}/`);
  assert.match(content, new RegExp(`href="\\/en\\/source-ao\\/smart-rfq\\/\\?category=${category}(?:&amp;|&)request=`), `English specialist request must prefill the English SOURCE AO RFQ category: /${route}/`);
}

const cataloguePtPath = join(outDir, "catalogo-obras", "index.html");
const catalogueEnPath = join(outDir, "en", "works-catalogue", "index.html");
assert.ok(existsSync(cataloguePtPath), "Portuguese works catalogue must be generated");
assert.ok(existsSync(catalogueEnPath), "English works catalogue must be generated");
const cataloguePt = readFileSync(cataloguePtPath, "utf8");
const catalogueEn = readFileSync(catalogueEnPath, "utf8");
const parseItemList = (pageHtml, label) => {
  const scriptTags = [...pageHtml.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const entities = scriptTags.map((match) => JSON.parse(match[1]));
  const itemList = entities.find((entity) => entity["@type"] === "ItemList");
  assert.ok(itemList, label + " works catalogue must publish an ItemList JSON-LD entity");
  assert.equal(itemList.itemListElement.length, 8, label + " ItemList must describe all eight curated portfolio records");
  return itemList.itemListElement.map((entry) => entry.item);
};
const ptPortfolioItems = parseItemList(cataloguePt, "Portuguese");
const enPortfolioItems = parseItemList(catalogueEn, "English");
for (const [items, label] of [[ptPortfolioItems, "Portuguese"], [enPortfolioItems, "English"]]) {
  const photoCount = items.reduce((count, item) => count + (Array.isArray(item.image) ? item.image.length : 1), 0);
  assert.equal(photoCount, 11, label + " works catalogue must expose all eleven selected high-resolution photographs");
}
for (const [items, expectedPaths, label] of [
  [ptPortfolioItems, [
    "/blog/registo-intervencao-cobertura-metalica/",
    "/blog/registo-pavilhoes-cobertura-metalica/",
    "/blog/registo-preparacao-movimentacao-terreno/"
  ], "Portuguese"],
  [enPortfolioItems, [
    "/en/blog/documented-metal-roof-intervention/",
    "/en/blog/documented-metal-roof-pavilions/",
    "/en/blog/documented-site-preparation-earthworks/"
  ], "English"]
]) {
  for (const expectedPath of expectedPaths) {
    const path = expectedPath;
    assert.ok(items.some((item) => item.url.endsWith(path)), label + " portfolio must link to documented record " + path);
  }
}
const exposesPortfolioImage = (items, expectedPath) => items.some((item) => {
  const images = Array.isArray(item.image) ? item.image : [item.image];
  return images.some((image) => typeof image === "string" && image.endsWith(expectedPath));
});
for (const image of [
  "/images/hmatias/cobertura-metalica-substituicao.webp",
  "/images/hmatias/pavilhoes-rurais-concluidos.webp",
  "/images/hmatias/terraplanagem-preparacao-terreno.webp",
  "/images/hmatias/projeto-01.jpg",
  "/images/hmatias/projeto-03.jpg"
]) {
  assert.ok(exposesPortfolioImage(ptPortfolioItems, image), "Portuguese ItemList must expose original portfolio image " + image);
  assert.ok(exposesPortfolioImage(enPortfolioItems, image), "English ItemList must expose original portfolio image " + image);
}
assert.doesNotMatch(cataloguePt, /id="obra-privada-luanda"|obra-privada-luanda/i, "Portuguese catalogue must not reintroduce the retired private Luanda photo record");
assert.doesNotMatch(catalogueEn, /id="private-project-luanda"|obra-privada-luanda/i, "English catalogue must not reintroduce the retired private Luanda photo record");
for (const file of ["obra-privada-luanda-alvenaria-vista-geral.avif","obra-privada-luanda-cofragem-armadura-fundacao.avif","obra-privada-luanda-detalhe-alvenaria.avif"]) {
  assert.ok(existsSync(join(repoRoot, "images", "catalogue", file)), "Archived Luanda photograph must remain versioned but unpublished: " + file);
}

const genericImageHostPattern = /(?:images\.)?(?:unsplash\.com|pexels\.com|pixabay\.com|pixabayusercontent\.com|picsum\.photos|placehold\.co)/i;
for (const pagePath of generatedPages) {
  const relativePagePath = pagePath.slice(outDir.length).replaceAll("\\", "/");
  const isBlogPage = /^(?:en\/)?blog(?:\/|$)/.test(relativePagePath);
  if (!isBlogPage) {
    const pageHtml = readFileSync(pagePath, "utf8");
    assert.doesNotMatch(
      pageHtml,
      /PROTÓTIPO TECNOLÓGICO ASTRO|Independent technology preview|Protótipo tecnológico independente|preview-disclaimer/i,
      "Development-only notices must not appear in public page content: " + relativePagePath,
    );
    assert.doesNotMatch(
      pageHtml,
      genericImageHostPattern,
      "Generic editorial imagery is reserved for the Blog: " + relativePagePath,
    );
  }
}

const internationalPtPath = join(outDir, "supply", "parceiros-internacionais", "index.html");
const internationalEnPath = join(outDir, "en", "supply", "international-partners", "index.html");
assert.ok(existsSync(internationalPtPath), "Portuguese international manufacturers page must be generated");
assert.ok(existsSync(internationalEnPath), "English international manufacturers page must be generated");
const internationalPt = readFileSync(internationalPtPath, "utf8");
const internationalEn = readFileSync(internationalEnPath, "utf8");
assert.match(internationalPt, /<html lang="pt-AO"/, "Portuguese international network page must use pt-AO");
assert.match(internationalEn, /<html lang="en"/, "English international network page must use en");
for (const page of [internationalPt, internationalEn]) {
  assert.match(page, /China/i, "International network page must identify China as a priority sourcing market");
  assert.match(page, /(?:India|Índia)/i, "International network page must identify India as a priority sourcing market");
  assert.match(page, /non-circumvention|não contorno/i, "International network must explain commercial non-circumvention protection");
  assert.match(page, /commission|comissão/i, "International network must explain that commissions are contract-based");
  assert.match(page, /verification|verifica|valida/i, "International network must explain supplier verification");
}
assert.ok(internationalPt.includes('href="/source-ao/parceiros/"'), "Portuguese network page must link to the private partner application");
assert.ok(internationalPt.includes('href="/source-ao/smart-rfq/"'), "Portuguese network page must link to Smart RFQ");
assert.ok(internationalEn.includes('href="/en/source-ao/partners/"'), "English network page must link to the private partner application");
assert.ok(internationalEn.includes('href="/en/source-ao/smart-rfq/"'), "English network page must link to Smart RFQ");
for (const [page, label] of [[internationalPt, "Portuguese"], [internationalEn, "English"]]) {
  assert.ok(page.includes("data-approved-partner-directory"), label + " network page must render the approved partner directory");
  assert.ok(page.includes("data-api-base"), label + " network page must be connected to the configured SOURCE AO API");
  assert.ok(page.includes("data-partners-status"), label + " network page must expose an accessible directory status");
}
const internationalEnStructuredStart = internationalEn.indexOf('<script type="application/ld+json">');
const internationalEnStructuredEnd = internationalEn.indexOf("</script>", internationalEnStructuredStart);
assert.ok(internationalEnStructuredStart >= 0 && internationalEnStructuredEnd > internationalEnStructuredStart,
  "English international network page must include structured metadata");
const internationalEnStructuredJson = internationalEn.slice(
  internationalEnStructuredStart + '<script type="application/ld+json">'.length,
  internationalEnStructuredEnd
);
const internationalEnGraph = JSON.parse(internationalEnStructuredJson);
const internationalEnWebPage = internationalEnGraph["@graph"].find(item => item["@type"] === "WebPage");
assert.equal(internationalEnWebPage?.inLanguage, "en", "English structured metadata must identify the page as English");
assert.ok(html.includes('href="/supply/parceiros-internacionais/"'), "Portuguese main navigation must expose the international network");
assert.ok(englishHomeHtml.includes('href="/en/supply/international-partners/"'), "English main navigation must expose the international network");
const supplyPtInternational = readFileSync(join(outDir, "supply", "index.html"), "utf8");
const supplyEnInternational = readFileSync(join(outDir, "en", "supply", "index.html"), "utf8");
assert.ok(supplyPtInternational.includes('href="/supply/parceiros-internacionais/"'), "Portuguese Supply must link to the international network");
assert.ok(supplyEnInternational.includes('href="/en/supply/international-partners/"'), "English Supply must link to the international network");
const partnerApplicationPt = readFileSync(join(outDir, "source-ao", "parceiros", "index.html"), "utf8");
const partnerApplicationEn = readFileSync(join(outDir, "en", "source-ao", "partners", "index.html"), "utf8");
for (const [page, label] of [[partnerApplicationPt, "Portuguese"], [partnerApplicationEn, "English"]]) {
  assert.ok(page.includes('value="CN"'), label + " partner intake must support China");
  assert.ok(page.includes('value="IN"'), label + " partner intake must support India");
  assert.ok(page.includes("manufacturer-exporter"), label + " partner intake must classify manufacturers/exporters");
  assert.ok(page.includes("oem-odm"), label + " partner intake must classify OEM/ODM capability");
}
console.log(`Astro static output verified: homepage has ${htmlImgCount} accessible images; ${assets.length} processed assets emitted.`);
