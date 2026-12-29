import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const header = await readFile(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const styles = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");

test("navigation is a bilingual, full-screen information architecture", () => {
  assert.match(header, /id="hm-navigation-overlay"/);
  assert.match(header, /aria-hidden="true" inert/);
  assert.match(header, /class="hm-navigation-groups"/);
  for (const label of ["EMPRESA", "SOLUÇÕES", "FORNECIMENTO", "PROJECTOS", "DIGITAL PROCUREMENT"]) {
    assert.ok(header.includes(label), `navigation should include the ${label} category`);
  }
  assert.match(header, /About HMATIAS/);
  assert.match(header, /Construction & remodelling/);
  assert.match(header, /Materials & equipment/);
  assert.match(header, /Projects & works/);
  assert.match(header, /SOURCE AO/);
});

test("navigation preserves the key institutional destinations in Portuguese and English", () => {
  for (const href of [
    '"/empresa/"', '"/en/about/"',
    '"/construcao/"', '"/en/construction/"',
    '"/facilities/"', '"/en/facilities/"',
    '"/supply/"', '"/en/supply/"',
    '"/catalogo-obras/"', '"/en/works-catalogue/"',
    '"/source-ao/"', '"/en/source-ao/"',
    '"/source-ao/smart-rfq/"', '"/en/source-ao/smart-rfq/"'
  ]) assert.ok(header.includes(href), `missing navigation destination ${href}`);
  assert.match(header, /getLanguageSwitchPath/);
  assert.match(header, /getContactHref/);
});

test("menu state is accessible and supports Escape, focus trapping and scroll locking", () => {
  assert.match(header, /aria-expanded="false"/);
  assert.match(header, /overlay\.inert = false/);
  assert.match(header, /overlay\.inert = true/);
  assert.match(header, /event\.key === "Escape"/);
  assert.match(header, /event\.key !== "Tab"/);
  assert.match(header, /document\.body\.classList\.add\("hm-navigation-open"\)/);
  assert.match(header, /document\.body\.classList\.remove\("hm-navigation-open"\)/);
  assert.match(header, /closeButton\?\.focus\(\)/);
});

test("navigation adapts to tablets and mobile without relying on hover", () => {
  assert.match(styles, /\.hm-navigation-overlay\[data-open="true"\]/);
  assert.match(styles, /@media \(max-width: 1120px\)/);
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /@media \(max-width: 470px\)/);
  assert.match(styles, /\.hm-navigation-groups \{ grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});
