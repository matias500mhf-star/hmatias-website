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

test("HMATIAS PT/EN navigation uses the contextual digital menu and localised panels", () => {
  assert.ok(header.includes('id="hm-navigation-overlay"'));
  assert.ok(header.includes('role="tablist"'));
  assert.ok(header.includes('data-menu-tab="company"'));
  assert.ok(header.includes('data-menu-tab="solutions"'));
  assert.ok(header.includes('data-menu-tab="supply"'));
  assert.ok(header.includes('data-menu-tab="projects"'));
  assert.ok(header.includes('data-menu-tab="source"'));
  assert.ok(header.includes('id="hm-panel-supply"'));
  assert.ok(header.includes('aria-controls="hm-panel-supply"'));
  assert.match(header, /data-menu-panel="supply"/);
  assert.match(header, /\{isEnglish \? "Supply" : "Fornecimento"\}/);
  assert.match(header, /\{isEnglish \? "Construction and remodelling" : "Construção e remodelação"\}/);
  assert.match(header, /\{isEnglish \? "Explore SOURCE AO" : "Conhecer SOURCE AO"\}/);
  assert.match(header, /aria-orientation/);
  assert.match(header, /ArrowDown/);
  assert.match(header, /Escape/);
});

test("Supply labels and commercial routes are localised across the new PT/EN experience", () => {
  assert.ok(footer.includes('isEnglish ? "Supply & Procurement" : "Aquisição e fornecimento"'));
  assert.ok(footer.includes("clientes particulares em Angola"));
  assert.ok(footer.includes("private clients in Angola"));

  assert.ok(homePt.includes('<h1 id="homepage-hero-heading">Construção, remodelação <em>e manutenção.</em></h1>'));
  assert.ok(homePt.includes("Ferramentas diamantadas, sistemas de bombagem"));
  assert.ok(homePt.includes("AQUISIÇÃO E FORNECIMENTO"));
  assert.ok(homePt.includes('id="home-supply-heading">Produtos técnicos.'));
  assert.ok(homePt.includes('href="/supply/">Explorar referências de fornecimento'));

  assert.ok(homeEn.includes('<h1 id="homepage-hero-heading">Construction, refurbishment <em>and maintenance.</em></h1>'));
  assert.ok(homeEn.includes("Diamond tools, pumping systems"));
  assert.ok(homeEn.includes("SUPPLY & PROCUREMENT"));
  assert.ok(homeEn.includes('id="home-supply-heading">Technical products.'));
  assert.ok(homeEn.includes('href="/en/supply/">Explore supply references'));

  assert.ok(supplyPt.includes('title="HMATIAS Supply | Ferramentas, bombagem, materiais e EPI"'));
  assert.ok(supplyPt.includes("HMATIAS · COMPRAS E FORNECIMENTO"));
  assert.ok(supplyPt.includes('<h1 id="supply-main-heading">Ferramentas, bombagem, corte e <em>protecção profissional.</em></h1>'));
  assert.ok(supplyEn.includes('title="HMATIAS Supply | Tools, pumping, materials and PPE"'));
  assert.ok(supplyEn.includes("HMATIAS · PROCUREMENT & SUPPLY"));
  assert.ok(supplyEn.includes('<h1 id="supply-main-heading">Tools, pumping, cutting and <em>professional protection.</em></h1>'));

  assert.ok(contactForm.includes('value={isEnglish ? "Supply & Procurement" : "Aquisição e fornecimento"}'));
  assert.ok(contactForm.includes('data-service-key="supply"'));
  assert.equal(contactForm.includes("Technical Procurement"), false);
});
