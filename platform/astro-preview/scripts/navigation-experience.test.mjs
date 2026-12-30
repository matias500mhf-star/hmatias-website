import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const header = await readFile(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const navigationStyles = await readFile(new URL("../src/styles/navigation-stable.css", import.meta.url), "utf8");
const homeStyles = await readFile(new URL("../src/styles/homepage-experience.css", import.meta.url), "utf8");
const homePt = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const homeEn = await readFile(new URL("../src/pages/en/index.astro", import.meta.url), "utf8");
const heroPayload = await readFile(new URL("../src/data/hmatias-architectural-hero.webp.b64", import.meta.url), "utf8");
const heroBuilder = await readFile(new URL("./prepare-hero-image.mjs", import.meta.url), "utf8");

test("navigation is a clear bilingual institutional mega menu with five stable categories", () => {
  assert.match(header, /id="hm-navigation-overlay"/);
  assert.match(header, /aria-hidden="true" inert/);
  assert.match(header, /role="tablist"/);
  for (const key of ["company", "solutions", "supply", "projects", "source"]) {
    assert.match(header, new RegExp(`data-menu-tab="${key}"`));
    assert.match(header, new RegExp(`data-menu-panel="${key}"`));
  }
  assert.match(header, /role="tabpanel"/);
  assert.match(header, /aria-selected="true"/);
  assert.match(header, /Empresa/);
  assert.match(header, /Soluções/);
  assert.match(header, /Fornecimento/);
  assert.match(header, /Projectos/);
  assert.match(header, /SOURCE AO/);
  assert.match(header, /Company/);
  assert.match(header, /Solutions/);
  assert.match(header, /Supply/);
  assert.match(header, /Projects/);
  assert.match(header, /activateMenuTab/);
});

test("menu preserves the main PT/EN destinations", () => {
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

test("menu supports keyboard access, Escape, focus trapping and reduced-motion-safe behaviour", () => {
  assert.match(header, /aria-expanded="false"/);
  assert.match(header, /overlay\.inert = false/);
  assert.match(header, /overlay\.inert = true/);
  assert.match(header, /event\.key === "Escape"/);
  assert.match(header, /event\.key !== "Tab"/);
  assert.match(header, /ArrowDown/);
  assert.match(header, /ArrowUp/);
  assert.match(header, /document\.body\.classList\.add\("hm-navigation-open"\)/);
  assert.match(header, /document\.body\.classList\.remove\("hm-navigation-open"\)/);
  assert.match(navigationStyles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.doesNotMatch(header, /pointermove/);
  assert.doesNotMatch(header, /rotateX/);
  assert.doesNotMatch(navigationStyles, /perspective: 1500px/);
});

test("navigation remains readable and responsive on desktop, tablet and mobile", () => {
  assert.match(navigationStyles, /\.hm-navigation-explorer--stable/);
  assert.match(navigationStyles, /\.hm-navigation-content/);
  assert.match(navigationStyles, /\.hm-menu-simple-links/);
  assert.match(navigationStyles, /@media \(max-width: 1120px\)/);
  assert.match(navigationStyles, /@media \(max-width: 760px\)/);
  assert.match(navigationStyles, /@media \(max-width: 420px\)/);
  assert.match(navigationStyles, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("Portuguese and English homepages share the complete corporate information architecture", () => {
  for (const home of [homePt, homeEn]) {
    assert.match(home, /class="homepage-redesign"/);
    assert.match(home, /class="hero hero-architectural hero-premium"/);
    assert.match(home, /home-intro/);
    assert.match(home, /ServiceSection/);
    assert.match(home, /ProjectGallery/);
    assert.match(home, /home-supply/);
    assert.match(home, /home-source/);
    assert.match(home, /PartnerSection/);
    assert.match(home, /ContactSection/);
    assert.match(home, /hero-concept-note/);
  }
  assert.match(homePt, /Construção, remodelação/);
  assert.match(homeEn, /Construction, refurbishment/);
  assert.match(homePt, /SOURCE AO/);
  assert.match(homeEn, /SOURCE AO/);
  assert.match(homeStyles, /\.hero\.hero-architectural\.hero-premium/);
  assert.match(homeStyles, /\.home-supply/);
  assert.match(homeStyles, /\.home-source/);
});

test("architectural hero asset is prepared as a valid WebP before Astro compilation", () => {
  assert.match(heroBuilder, /RIFF/);
  assert.match(heroBuilder, /WEBP/);
  assert.ok(heroBuilder.includes('.replace(/\\s+/g, "")'), "whitespace is removed before base64 decoding");
  assert.ok(heroPayload.trim().length > 15_000, "hero payload should be complete and not a truncated upload");
  assert.match(homeStyles, /url\("\/images\/hmatias-architectural-hero\.webp"\)/);
});
