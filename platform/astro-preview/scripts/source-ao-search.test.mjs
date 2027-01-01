import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const component = readFileSync(new URL("../src/components/SourceAoSearch.astro", import.meta.url), "utf8");
const search = readFileSync(new URL("../../../source-ao/astro-search.js", import.meta.url), "utf8");
const rfq = readFileSync(new URL("../../../source-ao/rfq.js", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const contactForm = readFileSync(new URL("../src/components/ContactForm.astro", import.meta.url), "utf8");
const homePt = readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const homeEn = readFileSync(new URL("../src/pages/en/index.astro", import.meta.url), "utf8");
const footer = readFileSync(new URL("../src/components/SiteFooter.astro", import.meta.url), "utf8");
const supplyPt = readFileSync(new URL("../src/pages/supply/index.astro", import.meta.url), "utf8");
const supplyEn = readFileSync(new URL("../src/pages/en/supply/index.astro", import.meta.url), "utf8");

test("SOURCE AO public search captures quantity and priority in PT/EN", () => {
  assert.match(component, /id="sourceAoSearchQuantity"/);
  assert.match(component, /id="sourceAoSearchPriority"/);
  assert.match(component, /This week/);
  assert.match(component, /Esta semana/);
});

test("SOURCE AO carries structured context into the existing Smart RFQ route", () => {
  assert.match(search, /searchParams.set\('quantity'/);
  assert.match(search, /searchParams.set\('urgency','urgent'/);
  assert.match(search, /searchParams.set\('needed_by'/);
  assert.match(rfq, /params.get\('quantity'\)/);
  assert.match(rfq, /params.get\('needed_by'\)/);
  assert.match(rfq, /params.get\('urgency'\)/);
});

test("configured SOURCE AO search uses the public procurement mission endpoint", () => {
  assert.match(search, /SourceAOAPI.procurementMission/);
  assert.match(search, /manual_compliance_review_required/);
  assert.match(search, /does not register a request/i);
  assert.ok(search.indexOf("SourceAOAPI.procurementMission") < search.indexOf("SourceAOAPI.search("), "structured review must run before public catalogue search");
});

test("HMATIAS PT/EN navigation keeps Supply inside the Services submenu with localised labels", () => {
  assert.ok(header.includes('id="nav-services-submenu"'));
  assert.match(header, /<a class="nav-link nav-supply"[^>]*href=\{isEnglish \? "\/en\/supply\/" : "\/supply\/"\}>\{isEnglish \? "Supply" : "Fornecimento"\}<\/a>/);
  assert.match(header, /<a class="nav-link nav-blog"[^>]*href=\{isEnglish \? "\/en\/blog\/" : "\/blog\/"\}>/);
  assert.match(header, /<a href=\{isEnglish \? "\/en\/business-services\/" : "\/business-services\/"\}[^>]*>\{isEnglish \? "Business Services" : "Serviços empresariais"\}<\/a>/);
});

test("Supply labels are localised in Portuguese and retained in English across home, footer, catalogue and contact form", () => {
  assert.ok(footer.includes('isEnglish ? "Supply & Procurement" : "Aquisição e fornecimento"'));
  assert.ok(homePt.includes("Construção, remodelação, manutenção"));
  assert.ok(homePt.includes("clientes particulares em Angola"));
  assert.ok(homePt.includes("AQUISIÇÃO E FORNECIMENTO"));
  assert.ok(homePt.includes('id="home-supply-heading">Ferramentas, bombagem,'));
  assert.ok(homePt.includes('href="/supply/">Ver referências e pedir cotação'));
  assert.ok(homeEn.includes("Construction, remodelling, maintenance and technical supply"));
  assert.ok(homeEn.includes("private clients in Angola"));
  assert.ok(homeEn.includes('id="home-supply-heading">Tools, pumping,'));
  assert.ok(homeEn.includes('href="/en/supply/">View references and request a quote'));
  assert.ok(supplyPt.includes('title="HMATIAS Supply | Ferramentas, bombagem, materiais e EPI"'));
  assert.ok(supplyPt.includes("HMATIAS · COMPRAS E FORNECIMENTO"));
  assert.ok(supplyPt.includes('<h1 id="supply-main-heading">Ferramentas, bombagem, corte e <em>protecção profissional.</em></h1>'));
  assert.ok(supplyEn.includes('title="HMATIAS Supply | Tools, pumping, materials and PPE"'));
  assert.ok(supplyEn.includes("HMATIAS · PROCUREMENT & SUPPLY"));
  assert.ok(supplyEn.includes('<h1 id="supply-main-heading">Tools, pumping, cutting and <em>professional protection.</em></h1>'))
  assert.ok(contactForm.includes('value={isEnglish ? "Supply & Procurement" : "Aquisição e fornecimento"}'));
  assert.ok(contactForm.includes('supply: isEnglish ? "Supply & Procurement" : "Aquisição e fornecimento"'));
  assert.equal(contactForm.includes("Technical Procurement"), false);
});
