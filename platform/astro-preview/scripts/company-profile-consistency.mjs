import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd(), "../..");
const readRoot = (path) => readFileSync(resolve(root, path), "utf8");
const profile = JSON.parse(readRoot("company-profile.json"));
const siteData = readFileSync(resolve(process.cwd(), "src/data/site.ts"), "utf8");
assert.equal(profile.founded, "2023", "Use the verified operating year until the exact incorporation date is document-verified.");
assert.ok(siteData.includes(`legalName: "${profile.legalName}"`), "Astro legal name must match the company profile.");
const alternatePhone = profile.contacts?.alternatePhone;
const alternateDigits = String(alternatePhone ?? "").replace(/\D/g, "");

assert.equal(alternatePhone, "+244 974 429 090", "Company profile must contain the approved management contact.");
assert.ok(siteData.includes(`alternatePhone: "${alternatePhone}"`), "Astro contact data must match the company profile.");
assert.ok(siteData.includes(`alternateTelephoneUri: "tel:+${alternateDigits}"`), "Telephone URI must match the company profile.");
assert.ok(siteData.includes(`alternateWhatsappUri: "https://wa.me/${alternateDigits}"`), "WhatsApp URI must match the company profile.");
assert.doesNotMatch(siteData, /972\s?429\s?090|244972429090/, "Outdated management contact must not remain in Astro company data.");

for (const path of [
  "index.html", "en.html", "credibilidade.html", "credibility.html",
  "business-services.html", "catalogo-obras.html", "construcao.html", "construction.html",
  "estaleiro-integrado.html", "facilities-en.html", "facilities.html",
  "fornecimento-de-epi-e-fardamento.html", "coberturas-industriais.html", "integrated-yard.html",
  "limpeza-pos-obra.html", "remodelacao-de-escritorios.html",
  "servicos-administrativos.html", "supply-en.html", "supply.html", "work-catalogue.html",
]) {
  const html = readRoot(path);
  assert.ok(html.includes("+244 974 429 090"), `${path} must show the approved management contact.`);
  assert.doesNotMatch(html, /972\s?429\s?090|244972429090/, `${path} must not retain the outdated management contact.`);
  assert.ok(!html.includes('"foundingDate":"2023-07-14"') && !html.includes('"foundingDate":"2023-07-12"'), `${path} must not publish an unverified exact incorporation date.`);
}

for (const path of ["src/pages/index.astro", "src/pages/en/index.astro"]) {
  const page = readFileSync(resolve(process.cwd(), path), "utf8");
  assert.match(page, /projeto-2\.jpg/, `${path} must use the approved real metal-structure hero photograph.`);
  assert.doesNotMatch(page, /<p class="hero-slogan">/, `${path} must not reintroduce the generic homepage slogan.`);
  assert.doesNotMatch(page, /home-delivery-model/, `${path} must not reintroduce the duplicated homepage delivery section.`);
}

for (const path of ["src/pages/facilities/index.astro", "src/pages/en/facilities/index.astro"]) {
  const page = readFileSync(resolve(process.cwd(), path), "utf8");
  assert.doesNotMatch(page, /facilities-photo-validation|under validation|em validação|original image will not be published|imagem original não será publicada/i, `${path} must not expose internal photo-validation notes.`);
}

for (const path of ["src/pages/empresa/index.astro", "src/pages/en/about/index.astro"]) {
  const page = readFileSync(resolve(process.cwd(), path), "utf8");
  assert.doesNotMatch(page, /<section class="about-purpose/, `${path} must not reintroduce the retired purpose-card section.`);
  assert.equal((page.match(/<section class="about-process\b/g) || []).length, 1, `${path} must contain exactly one concise company-process section.`);
}

const footer = readFileSync(resolve(process.cwd(), "src/components/SiteFooter.astro"), "utf8");
assert.doesNotMatch(footer, /footer-slogan|We build trust\\. We deliver solutions\\.|Construímos confiança\\. Entregamos soluções\\./, "The institutional footer must remain factual rather than repeat a generic slogan.");

const navigation = readFileSync(resolve(process.cwd(), "src/components/SiteHeader.astro"), "utf8");
assert.ok(navigation.includes('data-menu-tab="supply"'), "Supply must remain a dedicated top-level digital navigation category.");
assert.ok(navigation.includes('data-menu-panel="supply"'), "The Supply navigation category must expose its own content panel.");
assert.match(navigation, /href=\{isEnglish \? "\/en\/supply\/" : "\/supply\/"\}/, "Supply must retain its localised PT/EN destination.");
assert.doesNotMatch(navigation, /data-menu-tab="blog"/, "The Blog must not become a separate top-level navigation category.");

console.log("Company profile consistency PASS: official management contact, homepage hero, concise company profile, Facilities public copy and primary navigation.");
