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

test("HMATIAS PT/EN navigation uses the same Supply & Procurement label without literal quotation marks", () => {
  assert.match(header, /isEnglish \? "Supply & Procurement" : "Supply & Procurement"/);
  assert.equal(header.includes('>"Supply & Procurement"</a>'), false);
});

test("Supply & Procurement is the consistent PT/EN service label across site navigation, home, footer and catalogue", () => {
  assert.match(header, /isEnglish \? "Supply & Procurement" : "Supply & Procurement"/);
  assert.match(footer, /isEnglish \? "Supply & Procurement" : "Supply & Procurement"/);
  assert.match(homePt, /Construção civil, manutenção e Supply & Procurement/);
  assert.ok(homePt.includes('id="supply-home-heading">Supply & Procurement'));
  assert.ok(homePt.includes("Consultar catálogo Supply & Procurement"));
  assert.equal(homePt.includes("AQUISIÇÃO E FORNECIMENTO"), false);
  assert.match(homeEn, /Civil construction, maintenance and Supply & Procurement/);
  assert.ok(homeEn.includes('id="supply-home-heading">Supply & Procurement'));
  assert.ok(homeEn.includes("Explore the Supply & Procurement catalogue"));
  assert.ok(supplyPt.includes('title="Supply & Procurement em Angola | HMATIAS"'));
  assert.ok(supplyPt.includes("<span>Supply & Procurement</span>"));
  assert.ok(supplyPt.includes("HMATIAS · SUPPLY & PROCUREMENT"));
  assert.ok(supplyPt.includes("<h1 id=\"supply-main-heading\">Supply & Procurement"));
  assert.equal(supplyPt.includes("AQUISIÇÃO E FORNECIMENTO"), false);
  assert.ok(contactForm.includes('<option data-service-key="supply" value="Supply & Procurement">Supply & Procurement</option>'));
  assert.ok(contactForm.includes('supply: "Supply & Procurement"'));
  assert.equal(contactForm.includes("Technical Procurement"), false);
});
