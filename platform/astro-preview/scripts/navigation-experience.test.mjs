import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const header = await readFile(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const navigationStyles = await readFile(new URL("../src/styles/navigation-stable.css", import.meta.url), "utf8");
const homeStyles = await readFile(new URL("../src/styles/homepage-experience.css", import.meta.url), "utf8");
const homePt = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const homeEn = await readFile(new URL("../src/pages/en/index.astro", import.meta.url), "utf8");
const services = await readFile(new URL("../src/components/ServiceSection.astro", import.meta.url), "utf8");
const projectsComponent = await readFile(new URL("../src/components/ProjectGallery.astro", import.meta.url), "utf8");
const projectData = await readFile(new URL("../src/data/projects.ts", import.meta.url), "utf8");
const contact = await readFile(new URL("../src/components/ContactSection.astro", import.meta.url), "utf8");
const footer = await readFile(new URL("../src/components/SiteFooter.astro", import.meta.url), "utf8");
const tailwindTheme = await readFile(new URL("../src/styles/tailwind.utilities.css", import.meta.url), "utf8");
const semanticTokens = await readFile(new URL("../src/styles/design-tokens.css", import.meta.url), "utf8");
const supplyChecklist = await readFile(new URL("../src/components/react/SupplyRequestChecklist.tsx", import.meta.url), "utf8");
const supplyCatalogueCards = await readFile(new URL("../src/components/SupplyCatalogueQrCards.astro", import.meta.url), "utf8");
const supplyPagePt = await readFile(new URL("../src/pages/supply/index.astro", import.meta.url), "utf8");
const supplyPageEn = await readFile(new URL("../src/pages/en/supply/index.astro", import.meta.url), "utf8");
const locales = await readFile(new URL("../src/data/locales.ts", import.meta.url), "utf8");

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
  assert.match(header, /Projetos/);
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
    '"/supply/parceiros-internacionais/"', '"/en/supply/international-partners/"',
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
    assert.match(home, /hero-photo-note/);
  }
  assert.match(homePt, /Construção, remodelação/);
  assert.match(homeEn, /Construction, refurbishment/);
  assert.match(homePt, /SOURCE AO/);
  assert.match(homeEn, /SOURCE AO/);
  assert.match(homeStyles, /\.hero\.hero-architectural\.hero-premium/);
  assert.match(homeStyles, /\.home-supply/);
  assert.match(homeStyles, /\.home-source/);
});

test("the approved real metal-structure photograph anchors both responsive homepages", () => {
  assert.match(homePt, /import heroPhoto from "\.\.\/\.\.\/\.\.\/\.\.\/projeto-2\.jpg"/);
  assert.match(homeEn, /import heroPhoto from "\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/projeto-2\.jpg"/);
  for (const home of [homePt, homeEn]) {
    assert.match(home, /<Picture/);
    assert.match(home, /src=\{heroPhoto\}/);
    assert.match(home, /quality=\{92\}/);
    assert.match(home, /fetchpriority="high"/);
    assert.match(home, /hero-photo-note/);
  }
  assert.match(homeStyles, /hero-image-wrap--background/);
  assert.match(homeStyles, /object-fit:cover/);
  assert.doesNotMatch(homeStyles, /hmatias-architectural-hero\.webp/);
});

test("homepage service cards are concise and compact on desktop and mobile", () => {
  assert.match(services, /Quatro áreas de serviço, com âmbito definido/);
  assert.match(services, /Materiais · Equipamentos · EPI · Fardamento/);
  assert.match(services, /Buildings · Refurbishment · Roofing/);
  assert.match(homeStyles, /min-height:\s*154px/);
  assert.match(homeStyles, /min-height:\s*124px/);
  assert.match(homeStyles, /\.service-list/);
  assert.match(homeStyles, /padding:45px 20px/);
  assert.doesNotMatch(homeStyles, /min-height:238px|min-height:205px/);
  assert.doesNotMatch(homeStyles, /Compact corporate homepage rhythm/);
});

test("homepage copy, contact punctuation and footer spelling follow the HMATIAS editorial standard", () => {
  assert.match(homePt, /Pesquisa orientada/);
  assert.doesNotMatch(homePt, /Posouisa orientada/);
  assert.match(contact, /Atendemos empresas, instituições e clientes particulares\. Descreva a obra, o serviço ou o fornecimento pretendido, a localização e o prazo\. Para materiais, indique a referência, quantidade e especificação técnica\./);
  assert.match(contact, /\{company\.institutionalEmail\} · \{isEnglish/);
  assert.doesNotMatch(contact, /\{company\.institutionalEmail\}\.\s*·/);
  assert.match(footer, /Projects in development/);
  assert.match(footer, /Projetos em desenvolvimento/);
  assert.match(footer, /© \{new Date\(\)\.getFullYear\(\)\} \{company\.legalName\}/);
  assert.match(footer, /company\.legalName/);
});

test("homepage work gallery includes all three verified authentic photographs", () => {
  assert.match(projectsComponent, /projects\.map/);
  assert.match(projectData, /terraplanagem-preparacao-terreno\.webp/);
  assert.match(projectData, /pavilhoes-rurais-concluidos\.webp/);
  assert.match(projectData, /instalacoes-embutidas-construcao\.webp/);
  assert.match(projectData, /title: "Instalações Técnicas Embutidas"/);
  assert.match(projectData, /alt: "Interior em construção com alvenaria, tubagens e caixas técnicas embutidas"/);
  assert.match(projectsComponent, /quality=\{92\}/);
});

test("Tailwind v4 and React use the shared HMATIAS design tokens", () => {
  assert.match(tailwindTheme, /@theme prefix\(hmtw\)/);
  for (const token of ["--color-hm-navy", "--color-hm-blue", "--color-hm-gold", "--color-hm-muted", "--radius-hm-panel", "--shadow-hm-panel"]) {
    assert.ok(tailwindTheme.includes(token), "Missing Tailwind design token: " + token);
  }
  for (const token of ["--hm-surface-page", "--hm-border-subtle", "--hm-text-primary", "--hm-accent", "--hm-ease-premium"]) {
    assert.ok(semanticTokens.includes(token), "Missing semantic design token: " + token);
  }
  assert.match(supplyChecklist, /hmtw:bg-hm-navy/);
  assert.match(supplyChecklist, /hmtw:border-hm-line/);
  assert.match(supplyChecklist, /hmtw:text-hm-muted/);
  assert.doesNotMatch(supplyChecklist, /hmtw:[^" ]*#[0-9a-fA-F]{3,8}/, "React components should not duplicate arbitrary brand colours");
});

test("homepage copy stays factual and SOURCE AO is not repeated inside the supply block", () => {
  assert.match(homePt, /Construção civil, remodelação, manutenção de instalações e fornecimento técnico para empresas e instituições/);
  assert.match(homePt, /Consulte oportunidades de contratação, identifique fornecedores/);
  assert.match(homeEn, /Civil construction, refurbishment, facilities maintenance and technical supply for businesses and institutions/);
  assert.match(homeEn, /Review procurement opportunities, identify suppliers/);
  const ptSupplyAside = homePt.match(/<div class="home-supply-aside"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
  const enSupplyAside = homeEn.match(/<div class="home-supply-aside"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
  assert.doesNotMatch(ptSupplyAside, /href="\/source-ao\/"/);
  assert.doesNotMatch(enSupplyAside, /href="\/en\/source-ao\/"/);
  assert.match(homePt, /class="home-source"/);
  assert.match(homeEn, /class="home-source"/);
});

test("EPI/PPE remains a quotation category without publishing the ADY-FERRAZ catalogue", () => {
  assert.match(supplyPagePt, /id="epi-fardamento"/);
  assert.match(supplyPagePt, /href="\/source-ao\/smart-rfq\/\?category=industrial-supply&request=EPI%20e%20fardamento%20profissional"/);
  assert.match(supplyPagePt, /Equipamentos de proteção individual e fardamento profissional/);
  assert.doesNotMatch(supplyPagePt, /ADY-FERRAZ|ady-ferraz/);

  assert.match(supplyPageEn, /id="ppe-workwear"/);
  assert.match(supplyPageEn, /href="\/en\/source-ao\/smart-rfq\/\?category=industrial-supply&request=PPE%20and%20professional%20workwear"/);
  assert.match(supplyPageEn, /Personal protective equipment and professional workwear/);
  assert.doesNotMatch(supplyPageEn, /ADY-FERRAZ|ady-ferraz/);

  assert.doesNotMatch(supplyCatalogueCards, /ADY-FERRAZ|ady-ferraz|quoteHref/);
  assert.equal((supplyCatalogueCards.match(/id: "(?:technical-tools|shakti-pumps|synvor-industrial)"/g) || []).length, 6);
});

test("international supply pages have a direct Portuguese and English language pair", () => {
  assert.match(locales, /"\/supply\/parceiros-internacionais\/": "\/en\/supply\/international-partners\//);
  assert.match(locales, /"\/en\/supply\/international-partners\/": "\/supply\/parceiros-internacionais\//);
});
