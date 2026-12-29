import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const header = await readFile(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const styles = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
const homePt = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const homeEn = await readFile(new URL("../src/pages/en/index.astro", import.meta.url), "utf8");
const heroPayload = await readFile(new URL("../src/data/hmatias-architectural-hero.webp.b64", import.meta.url), "utf8");
const heroBuilder = await readFile(new URL("./prepare-hero-image.mjs", import.meta.url), "utf8");

test("navigation is a bilingual, full-screen contextual mega menu", () => {
  assert.match(header, /id="hm-navigation-overlay"/);
  assert.match(header, /aria-hidden="true" inert/);
  assert.match(header, /role="tablist"/);
  for (const key of ["construction", "maintenance", "supply", "projects", "source"]) {
    assert.match(header, new RegExp(`data-menu-tab="${key}"`));
    assert.match(header, new RegExp(`data-menu-panel="${key}"`));
  }
  assert.match(header, /role="tabpanel"/);
  assert.match(header, /aria-selected="true"/);
  assert.match(header, /activateMenuTab/);
  assert.match(header, /pointerenter/);
  assert.match(header, /ArrowDown/);
  assert.match(header, /ArrowUp/);
  assert.match(header, /Build or remodel/);
  assert.match(header, /Maintain facilities/);
  assert.match(header, /Adquirir materiais/);
  assert.match(header, /O que precisa de resolver/);
  assert.match(header, /hm-overlay-profile/);
  assert.match(header, /Construction & remodelling/);
  assert.match(header, /Supply catalogue/);
  assert.match(header, /Works catalogue/);
  assert.match(header, /SOURCE AO/);
});

test("contextual navigation preserves the key institutional destinations in Portuguese and English", () => {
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

test("intelligent navigation adapts to desktop, tablet and mobile", () => {
  assert.match(styles, /\.hm-navigation-overlay\[data-open="true"\]/);
  assert.match(styles, /\.hm-navigation-explorer/);
  assert.match(styles, /perspective: 1500px/);
  assert.match(styles, /translateZ\(34px\)/);
  assert.match(styles, /backdrop-filter: blur\(22px\)/);
  assert.match(header, /pointermove/);
  assert.match(header, /prefers-reduced-motion/);
  assert.match(styles, /\.hm-navigation-tab\[aria-selected="true"\]/);
  assert.match(styles, /@media \(max-width: 1120px\)/);
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /@media \(max-width: 470px\)/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});

test("both homepages use the conceptual architectural background, not the old metal-structure hero", () => {
  for (const home of [homePt, homeEn]) {
    assert.match(home, /class="hero hero-architectural"/);
    assert.doesNotMatch(home, /hero-image-wrap/);
    assert.match(home, /IMAGEM ILUSTRATIVA|ILLUSTRATIVE BACKGROUND/);
  }
  assert.match(styles, /url\("\/images\/hmatias-architectural-hero\.webp"\)/);
  assert.match(heroBuilder, /RIFF/);
  assert.match(heroBuilder, /WEBP/);
  assert.ok(heroBuilder.includes('.replace(/\\s+/g, "")'), "whitespace is removed before base64 decoding");
  assert.ok(heroPayload.trim().length > 15_000, "hero payload should be complete and not a truncated upload");
});
