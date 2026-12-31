import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const isEnglishRoute = (language: string) => language === "en";

const homepageRoutes = [
  { route: "/", language: "pt-AO", explore: "Explorar", contact: "Contacto e localização", sourceHref: "/source-ao/" },
  { route: "/en/", language: "en", explore: "Explore", contact: "Contact and location", sourceHref: "/en/source-ao/" },
] as const;

const articlePairs = [
  {
    pt: "/blog/como-preparar-um-pedido-de-cotacao/",
    en: "/en/blog/how-to-prepare-a-comparable-supply-quotation/",
    categoryPt: "Fornecimento e compras",
    categoryEn: "Procurement and Supply",
  },
  {
    pt: "/blog/avaliar-propostas-fornecimento-sem-comparar-apenas-preco/",
    en: "/en/blog/evaluating-supply-proposals-beyond-price/",
    categoryPt: "Fornecimento e compras",
    categoryEn: "Procurement and Supply",
  },
  {
    pt: "/blog/comparar-propostas-perfis-metalicos-chapas-cobertura/",
    en: "/en/blog/comparing-metal-profiles-and-roofing-sheets/",
    categoryPt: "Fornecimento e compras",
    categoryEn: "Procurement and Supply",
  },
  {
    pt: "/blog/substituicao-localizada-cobertura-metalica/",
    en: "/en/blog/localised-metal-roof-replacement/",
    categoryPt: "Obras e manutenção",
    categoryEn: "Construction and Maintenance",
  },
  {
    pt: "/blog/plano-manutencao-preventiva-instalacoes/",
    en: "/en/blog/preventive-facilities-maintenance-plan/",
    categoryPt: "Gestão operacional",
    categoryEn: "Operations Management",
  },
  {
    pt: "/blog/recepcao-e-conferencia-de-fornecimentos/",
    en: "/en/blog/receiving-and-inspecting-supply-deliveries/",
    categoryPt: "Fornecimento e compras",
    categoryEn: "Procurement and Supply",
  },
] as const;

for (const homepage of homepageRoutes) {
  test("homepage " + homepage.language + " alinha rodapé, parceiros e acessibilidade", async ({ page }, testInfo) => {
    const response = await page.goto(homepage.route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", homepage.language);
    await expect(page.locator(".partner-section")).toBeVisible();
    await expect(page.locator(".ecosystem-block, .ecosystem-card, .ecosystem-grid")).toHaveCount(0);
    await expect(page.locator(".partner-section")).toContainText(homepage.language === "en" ? "REFERENCED COMPANIES" : "EMPRESAS REFERENCIADAS");
    await expect(page.locator("#partner-section-heading")).toContainText(homepage.language === "en" ? "Suppliers and specialist" : "Fornecedores e colaboradores");
    await expect(page.locator(".partner-section")).not.toContainText(/AfriNex Technologies|NEXORA|FORMICASA/i);
    await expect(page.locator(".header-actions .header-cta")).toHaveAttribute("href", homepage.language === "en" ? "#contact" : "#contacto");
    await expect(page.locator("a[href*='synvor-industrial.com']")).toHaveCount(0);
    const hero = page.locator(".hero");
    await expect(hero.locator("h1")).toContainText(homepage.language === "en" ? "Construction, refurbishment and maintenance" : "Construção, remodelação e manutenção");
    const heroExplore = hero.locator(".hero-actions .button");
    await expect(heroExplore).toContainText(homepage.language === "en" ? "Request a proposal" : "Solicitar proposta");
    await expect(heroExplore).toHaveAttribute("href", homepage.language === "en" ? "#contact" : "#contacto");
    await expect(hero.locator(".hero-actions .text-link")).toContainText(homepage.language === "en" ? "Explore our work" : "Conhecer os trabalhos");
    await expect(hero.locator(".hero-actions .text-link")).toHaveAttribute("href", homepage.language === "en" ? "#projects" : "#projetos");
    const serviceSection = page.locator(homepage.language === "en" ? "#services" : "#servicos");
    const workSection = page.locator(homepage.language === "en" ? "#projects" : "#projetos");
    await expect(serviceSection.locator(".service-row")).toHaveCount(4);
    await expect(workSection.locator(".project-card img")).toHaveCount(3);
    const workImageSources = await workSection.locator(".project-card img").evaluateAll((images) =>
      images.map((image) => image.getAttribute("src") || "")
    );
    for (const expectedPhoto of ["terraplanagem-preparacao-terreno", "pavilhoes-rurais-concluidos", "instalacoes-embutidas-construcao"]) {
      expect(workImageSources.some((source) => source.includes(expectedPhoto)), expectedPhoto).toBe(true);
    }
    expect(workImageSources.some((source) => /galpao-estrutura-metalica|cobertura-metalica-substituicao|projeto-2|projeto-06|projeto-07|projeto-08|reservatorio-compartimentado/i.test(source))).toBe(false);
    const highestPortfolioSrcset = await workSection.locator(".project-card img").first().getAttribute("srcset");
    expect(highestPortfolioSrcset).toContain("960w");
    await expect(workSection).toContainText(homepage.language === "en" ? "Documented work" : "Trabalhos documentados");
    await expect(page.locator(".hero-image-wrap img")).toHaveAttribute(
      "alt",
      homepage.language === "en" ? /Panoramic view of a metal structure under assembly on masonry supports/i : /Vista panorâmica de uma estrutura metálica em montagem sobre apoios de alvenaria/i
    );
    await expect(page.locator(".home-supply")).toBeVisible();
    await expect(page.locator(".home-supply")).toContainText(homepage.language === "en" ? "Diamond tools, pumping systems" : "Ferramentas diamantadas, sistemas de bombagem");
    await expect(page.locator(".home-supply")).toContainText(homepage.language === "en" ? "personal protective equipment and professional workwear" : "equipamentos de proteção individual e fardamento profissional");
    await expect(page.locator(".home-supply-aside a")).toHaveCount(3);
    await expect(page.locator(".home-supply-aside a").nth(2)).toHaveAttribute("href", homepage.language === "en" ? "/en/supply/#ppe-workwear" : "/supply/#epi-fardamento");
    await expect(page.locator(".home-delivery-model")).toHaveCount(0);
    const contactForm = page.locator("#contactForm");
    await expect(contactForm).toBeVisible();
    await expect(contactForm.locator("[name='nome']")).toBeVisible();
    await expect(contactForm.locator("[name='telefone']")).toBeVisible();
    await expect(contactForm.locator("[name='privacy_consent']")).toBeVisible();
    await expect(page.locator(".contact-rfq-note a")).toContainText(homepage.language === "en" ? "Open SOURCE AO Smart RFQ" : "Abrir o Smart RFQ do SOURCE AO");
    await expect(page.locator(".contact-rfq-note a")).toHaveAttribute("href", homepage.language === "en" ? "/en/source-ao/smart-rfq/" : "/source-ao/smart-rfq/");
    await expect(page.locator(".contact-details a[href^='mailto:geral@comercialhmatiasps.com']")).toBeVisible();
    await expect(page.locator(".contact-details a[href^='https://wa.me/']")).toBeVisible();
    const logoFits = await page.locator(".partner-logo img").evaluateAll((images) => images.every((image) => getComputedStyle(image).objectFit === "contain"));
    expect(logoFits).toBe(true);
    const partnerApplication = page.locator(".partner-section-foot a");
    await expect(partnerApplication).toHaveAttribute("href", isEnglishRoute(homepage.language) ? "/en/source-ao/partners/" : "/source-ao/parceiros/");
    const partnerExternalLinks = await page.locator(".partner-logo[href]").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    expect(partnerExternalLinks).toEqual([
      "https://www.miliart-angola.com/",
      "https://www.lolaeng.pt/",
    ]);
    // Validate the current accessible five-panel navigation on desktop and mobile.
    await page.setViewportSize({ width: 1280, height: 900 });
    const isEnglish = homepage.language === "en";
    const menuToggle = page.locator(".hm-menu-trigger");
    const overlay = page.locator("#hm-navigation-overlay");
    await expect(menuToggle).toHaveAttribute("aria-controls", "hm-navigation-overlay");
    await menuToggle.click();
    await expect(overlay).toHaveAttribute("aria-hidden", "false");
    await expect(overlay.locator("[data-menu-tab]")).toHaveCount(5);
    await expect(overlay.locator('[data-menu-tab="company"]')).toContainText(isEnglish ? "Company" : "Empresa");
    await expect(overlay.locator('[data-menu-tab="solutions"]')).toContainText(isEnglish ? "Solutions" : "Soluções");
    await expect(overlay.locator('[data-menu-tab="supply"]')).toContainText(isEnglish ? "Supply" : "Fornecimento");
    await expect(overlay.locator('[data-menu-tab="projects"]')).toContainText(isEnglish ? "Projects" : "Projetos");
    await expect(overlay.locator('[data-menu-tab="source"]')).toContainText("SOURCE AO");
    await overlay.locator('[data-menu-tab="supply"]').click();
    await expect(overlay.locator('[data-menu-panel="supply"]')).toBeVisible();
    await expect(overlay.locator('[data-menu-panel="supply"] a').first()).toHaveAttribute("href", isEnglish ? "/en/supply/" : "/supply/");
    await page.keyboard.press("Escape");
    await expect(menuToggle).toHaveAttribute("aria-expanded", "false");
    await expect(overlay).toHaveAttribute("aria-hidden", "true");

    const footerColumns = page.locator(".footer-main > .footer-column");
    await expect(footerColumns).toHaveCount(4);
    const footerColumnOrder = await footerColumns.evaluateAll((columns) =>
      columns.map((column) => [...column.classList].find((className) => /^footer-(?:explore|identity|operations|contacts)$/.test(className)))
    );
    expect(footerColumnOrder).toEqual(["footer-identity", "footer-explore", "footer-operations", "footer-contacts"]);
    await expect(page.locator(".footer-operations h2")).toContainText(homepage.language === "en" ? "Areas and services" : "Áreas e serviços");
    await expect(page.locator(".footer-explore h2")).toHaveText(homepage.explore);
    await expect(page.locator(".footer-contacts h2")).toHaveText(homepage.contact);

    const quotationLink = page.locator(".footer-contacts a[data-analytics-event='quote_cta_click']");
    await expect(quotationLink).toBeVisible();
    await expect(quotationLink).toContainText(homepage.language === "en" ? "Request a commercial quotation" : "Solicitar proposta comercial");
    await expect(quotationLink).toHaveAttribute("href", homepage.language === "en" ? "/en/contact/" : "/contacto/");
    await expect(quotationLink).not.toHaveAttribute("target");
    await expect(quotationLink).not.toHaveAttribute("rel", /noopener noreferrer/);

    const footerTypography = await page.evaluate(() => ({
      heading: parseFloat(getComputedStyle(document.querySelector(".footer-column h2")!).fontSize),
      links: parseFloat(getComputedStyle(document.querySelector(".footer-explore a")!).fontSize),
      legal: parseFloat(getComputedStyle(document.querySelector(".footer-legal-id")!).fontSize),
    }));
    expect(footerTypography.heading).toBeGreaterThanOrEqual(10);
    expect(footerTypography.links).toBeGreaterThanOrEqual(11);
    expect(footerTypography.legal).toBeGreaterThanOrEqual(9);

    await expect(page.locator(".footer-operations .footer-area-link")).toHaveCount(4);
    await expect(page.locator(".footer-operations .footer-subnav a")).toHaveCount(2);
    await expect(page.locator(".karta-feature")).toHaveCount(0);
    await expect(page.locator(".source-ao-highlight")).toHaveCount(0);
    await expect(page.locator(".footer-source-link")).toBeVisible();
    await expect(page.locator(".footer-source-link")).toHaveAttribute("href", homepage.sourceHref);
    await expect(page.locator("main a[href='/karta/'], main a[href='/en/karta/']")).toHaveCount(0);
    await expect(page.locator("main img[src*='images.unsplash.com']")).toHaveCount(0);
    await expect(page.locator(".footer-explore a")).toHaveCount(3);
    await expect(page.locator(".footer-explore")).not.toContainText(/KARTA|Wallet/i);

    await page.locator(".partner-logos").scrollIntoViewIfNeeded();

    const partners = page.locator(".partner-logo");
    await expect(partners).toHaveCount(6);
    await expect(partners.nth(0).locator("img")).toHaveAttribute("alt", "Miliart");
    const lola = partners.nth(1);
    await expect(lola).toContainText("LOLA");
    await expect(lola).toContainText(homepage.language === "en" ? "Civil Engineering & Hydraulics, Lda." : "Engenharia Civil & Hidráulica, Lda.");
    await expect(lola).toHaveAttribute("href", "https://www.lolaeng.pt/");
    await expect(lola.locator("svg[aria-label*='Portugal']")).toHaveCount(1);
    await expect(partners.nth(2).locator("img")).toHaveAttribute("alt", "D&WOOD");
    await expect(partners.nth(3)).toHaveText("Telewise");
    await expect(partners.nth(3).locator("img")).toHaveCount(0);
    await expect(partners.nth(4).locator("img")).toHaveAttribute("alt", "SYNVOR Industrial");
    await expect(partners.nth(4)).not.toHaveAttribute("href");
    await expect(partners.nth(4).locator(".partner-country-badge, .partner-portugal-flag")).toHaveCount(0);
    await expect(partners.nth(5).locator("img")).toHaveAttribute("alt", "Kent Offshore");
    await expect(page.locator(".partner-section")).not.toContainText(/FRANSGA|FORMICASA/i);
    await expect(page.locator(".partner-logo img")).toHaveCount(4);

    await expect.poll(() => page.locator(".partner-logo img").evaluateAll((images) =>
      images.every((image) => image.complete && image.naturalWidth > 0)
    )).toBe(true);

    const whatsapp = page.locator(".footer-socials .footer-whatsapp");
    const instagram = page.locator(".footer-socials a[aria-label^=\"Instagram\"]");
    await expect(page.locator(".footer-socials a")).toHaveCount(2);
    const responsiveWidths = [
      { width: 1280, footerColumns: 4, partnerColumns: 3 },
      { width: 768, footerColumns: 2, partnerColumns: 2 },
      { width: 390, footerColumns: 1, partnerColumns: 2 },
    ];
    for (const layout of responsiveWidths) {
      await page.setViewportSize({ width: layout.width, height: 900 });
      const gridColumns = await page.locator(".footer-main").evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length
      );
      const partnerGridColumns = await page.locator(".partner-logos").evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length
      );
      expect(gridColumns, "Footer columns at " + layout.width + "px").toBe(layout.footerColumns);
      expect(partnerGridColumns, "Partner columns at " + layout.width + "px").toBe(layout.partnerColumns);

      const contactRight = await page.locator(".footer-contacts").evaluate((element) => element.getBoundingClientRect().right);
      const socials = page.locator(".footer-socials");
      const socialsRight = await socials.evaluate((element) => element.getBoundingClientRect().right);
      const whatsappBounds = await whatsapp.evaluate((element) => { const { left, right, top } = element.getBoundingClientRect(); return { left, right, top }; });
      const instagramBounds = await instagram.evaluate((element) => { const { left, right, top } = element.getBoundingClientRect(); return { left, right, top }; });
      const whatsappTop = whatsappBounds.top;
      const instagramTop = instagramBounds.top;
      const addressBottom = await page.locator(".footer-contacts address").evaluate((element) => element.getBoundingClientRect().bottom);
      const socialsTop = await socials.evaluate((element) => element.getBoundingClientRect().top);
      expect(Math.abs(contactRight - socialsRight), "Social icon group alignment at " + layout.width + "px").toBeLessThanOrEqual(1);
      expect(Math.abs(contactRight - instagramBounds.right), "Instagram closes the social group at " + layout.width + "px").toBeLessThanOrEqual(1);
      expect(Math.abs(instagramBounds.left - whatsappBounds.right - 10), "Social icon spacing at " + layout.width + "px").toBeLessThanOrEqual(1);
      expect(Math.abs(whatsappTop - instagramTop), "Social icon row at " + layout.width + "px").toBeLessThanOrEqual(1);
      expect(socialsTop).toBeGreaterThan(addressBottom);

      const overflow = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(overflow.document, "Horizontal overflow at " + layout.width + "px").toBeLessThanOrEqual(overflow.viewport + 1);
    }

    const projectViewport = testInfo.project.use.viewport ?? { width: 1280, height: 900 };
    await page.setViewportSize(projectViewport);

    const operations = page.locator(".footer-operations");
    await expect(operations.getByRole("link", { name: /Construction|Construção/ })).toBeVisible();
    await expect(operations.getByRole("link", { name: /Facilities|Manutenção de instalações/ })).toBeVisible();
    const supplyLabel = homepage.language === "en" ? "Supply & Procurement" : "Aquisição e fornecimento";
    const supplyLink = operations.getByRole("link", { name: supplyLabel, exact: true });
    await expect(supplyLink).toBeVisible();
    await expect(supplyLink).toHaveAttribute("href", homepage.language === "en" ? "/en/supply/" : "/supply/");
    const businessLabel = homepage.language === "en" ? "Business Services" : "Serviços empresariais";
    await expect(operations.getByRole("link", { name: businessLabel, exact: true })).toBeVisible();
    await expect(operations.locator(".footer-subnav").getByRole("link", { name: /Works catalogue|Catálogo de obras/ }))
      .toHaveAttribute("href", homepage.language === "en" ? "/en/works-catalogue/" : "/catalogo-obras/");
    await expect(operations.locator(".footer-subnav").getByRole("link", { name: /Projects in development|Projetos em desenvolvimento/ }))
      .toHaveAttribute("href", homepage.language === "en" ? "/en/integrated-yard/" : "/estaleiro/");
    const submenuTargets = await operations.locator(".footer-subnav a").evaluateAll((links) =>
      links.map((link) => link.getBoundingClientRect().height)
    );
    expect(submenuTargets.every((height) => height >= 24)).toBe(true);
    const explore = page.locator(".footer-explore");
    await expect(explore.locator("a")).toHaveCount(3);
    await expect(explore.getByRole("link", { name: /About HMATIAS|Sobre a HMATIAS/ })).toBeVisible();
    await expect(explore.getByRole("link", { name: "SOURCE AO" })).toBeVisible();
    await expect(explore.getByRole("link", { name: /Blog/ })).toBeVisible();
    await expect(explore).not.toContainText(/KARTA|Wallet/i);
    await expect(explore.getByRole("link", { name: "Smart RFQ" })).toHaveCount(0);

    await expect(whatsapp).toHaveAttribute("aria-label", /WhatsApp/);
    await expect(whatsapp.locator("img")).toHaveAttribute("src", /social-whatsapp\.[^.]+\.svg$/);
    await expect(instagram).toHaveAttribute("aria-label", "Instagram HMATIAS");
    await expect(instagram.locator("img")).toHaveAttribute("src", /social-instagram\.[^.]+\.svg$/);


    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const seriousViolations = axe.violations
      .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
      .map((violation) => ({ id: violation.id, help: violation.help, nodes: violation.nodes.map((node) => node.target) }));
    expect(seriousViolations).toEqual([]);
  });
}

for (const route of [
  { path: "/blog/", language: "pt-AO" },
  { path: "/en/blog/", language: "en" },
]) {
  test("Blog " + route.language + " keeps illustrative photographs inside the editorial section", async ({ page }, testInfo) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", route.language);
    const covers = page.locator(".editorial-feature-visual img, .editorial-card-cover img");
    await expect(covers).toHaveCount(11);
    const missingCredits = await page.locator(".editorial-feature-visual, .editorial-card-cover").evaluateAll((figures) =>
      figures.filter((figure) => !figure.querySelector("img[alt]")?.getAttribute("alt")?.trim() ||
        !figure.querySelector("figcaption a[href^='https://unsplash.com/']"))
        .map((figure) => figure.textContent?.trim() || "Uncredited editorial image")
    );
    expect(missingCredits).toEqual([]);
    if (!testInfo.project.use.isMobile) {
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    const expectedEditorialAspectRatio = testInfo.project.use.isMobile ? "16 / 9" : "4 / 3";
    const featuredFrame = await page.locator(".editorial-feature-visual img").evaluate((element) => ({
      aspectRatio: getComputedStyle(element).aspectRatio,
      objectFit: getComputedStyle(element).objectFit,
    }));
    expect(featuredFrame.aspectRatio).toBe(expectedEditorialAspectRatio);
    expect(featuredFrame.objectFit).toBe("cover");

    const archiveFrame = await page.locator(".editorial-card-cover img").first().evaluate((element) => ({
      aspectRatio: getComputedStyle(element).aspectRatio,
      objectFit: getComputedStyle(element).objectFit,
    }));
    expect(archiveFrame.aspectRatio).toBe(expectedEditorialAspectRatio);
    expect(archiveFrame.objectFit).toBe("cover");

    await expect(page.locator(".editorial-archive-note")).toContainText(
      route.language === "en" ? "do not represent HMATIAS projects" : "Não representam obras"
    );

    await page.setViewportSize({ width: 390, height: 844 });
    const blogTitleSize = await page.locator(".editorial-hero h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(blogTitleSize).toBeLessThanOrEqual(40);
    const featuredImage = await page.locator(".editorial-feature-visual img").boundingBox();
    expect(featuredImage?.height || 0).toBeLessThanOrEqual(215);
    const featuredSrcSet = await page.locator(".editorial-feature-visual img").getAttribute("srcset");
    expect(featuredSrcSet).toContain("w=480");
    const archiveImage = await page.locator(".editorial-card-cover img").first().boundingBox();
    expect(archiveImage?.height || 0).toBeLessThanOrEqual(185);
    const archiveSrcSet = await page.locator(".editorial-card-cover img").first().getAttribute("srcset");
    expect(archiveSrcSet).toContain("w=480");
    const archiveOverflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(archiveOverflow.scroll).toBeLessThanOrEqual(archiveOverflow.client + 1);

    const articleUrl = await page.locator(".editorial-feature h2 a").getAttribute("href");
    expect(articleUrl).toBeTruthy();
    await page.goto(articleUrl!);
    const articleTitleSize = await page.locator(".article-hero h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(articleTitleSize).toBeLessThanOrEqual(38);
    const articleImage = await page.locator(".article-cover-figure img").boundingBox();
    expect(articleImage?.height || 0).toBeLessThanOrEqual(225);
    const articleSrcSet = await page.locator(".article-cover-figure img").getAttribute("srcset");
    expect(articleSrcSet).toContain("w=480");
    const articleOverflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(articleOverflow.scroll).toBeLessThanOrEqual(articleOverflow.client + 1);
  });
}

for (const pair of articlePairs) {
  test("artigos PT/EN mantêm categoria e ligação recíproca: " + pair.pt, async ({ page }) => {
    for (const variant of [
      { route: pair.pt, counterpart: pair.en, language: "pt-AO", category: pair.categoryPt, switchLanguage: "en" },
      { route: pair.en, counterpart: pair.pt, language: "en", category: pair.categoryEn, switchLanguage: "pt-AO" },
    ]) {
      const response = await page.goto(variant.route);
      expect(response?.status(), variant.route).toBe(200);
      await expect(page.locator("html"), variant.route).toHaveAttribute("lang", variant.language);
      await expect(page.locator("main h1"), variant.route).toBeVisible();
      await expect(page.locator("main h1"), variant.route).not.toHaveText("");
      await expect(page.locator(".preview-bar > span").nth(1), variant.route).toHaveText(variant.category.toUpperCase());
      await expect(page.locator(".language-switch"), variant.route).toHaveAttribute("href", variant.counterpart);
      await expect(page.locator(".language-switch"), variant.route).toHaveAttribute("lang", variant.switchLanguage);
      await expect(page.locator(".article-content")).toBeVisible();
      const articleCover = page.locator(".article-cover-figure");
      await expect(articleCover).toBeVisible();
      await expect(articleCover.locator("img")).toHaveAttribute("alt", /.+/);
      await expect(articleCover.locator("figcaption")).toContainText(variant.language === "en" ? "Illustrative image" : "Imagem ilustrativa");
      await expect(articleCover.locator("figcaption a").first()).toHaveAttribute("href", /https:\/\/unsplash.com\/photos\//);
      await expect(page.locator(".article-content h2").first()).toBeVisible();
      await expect(page.locator(".article-cta a.button-light")).toHaveAttribute(
        "href",
        variant.language === "en" ? "/en/source-ao/smart-rfq/" : "/source-ao/smart-rfq/",
      );

      const missingAlt = await page.locator("img").evaluateAll((images) =>
        images.filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
          .map((image) => image.getAttribute("src") || "(imagem sem texto alternativo)")
      );
      expect(missingAlt, variant.route).toEqual([]);
    }
  });
}
