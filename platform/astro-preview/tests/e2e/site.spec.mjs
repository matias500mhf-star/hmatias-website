import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/contacto/", "/en/contact/", "/blog/", "/acessibilidade/", "/construcao/", "/facilities/", "/supply/", "/source-ao/smart-rfq/", "/termos/", "/privacidade/", "/cookies/", "/empresa/", "/business-services/", "/catalogo-obras/", "/estaleiro/"];

test.describe("HMATIAS — navegação e conteúdo", () => {
  test("homepage apresenta identidade, proposta e contactos", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/HMATIAS/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Construção, remodelação, manutenção");
    await expect(page.locator("#main-nav")).toBeAttached();
    await expect(page.locator(".contact-details a[href^='https://wa.me/']")).toBeVisible();
    await expect(page.getByText("geral@comercialhmatiasps.com").first()).toBeAttached();
    await expect(page.locator("#servicos .service-row")).toHaveCount(4);
    await expect(page.locator("#projetos")).toContainText("Trabalhos selecionados");
    await expect(page.locator("#projetos")).toContainText("TRABALHOS SELECIONADOS");
    await expect(page.locator("#projetos")).toContainText("As legendas descrevem apenas os elementos visíveis.");
    await expect(page.locator("#projetos")).not.toContainText("Luanda, Angola");
    await expect(page.locator("#projetos .project-card img")).toHaveCount(3);
    await expect(page.locator("#projetos")).toContainText("Preparação de Terreno");
    await expect(page.locator("#projetos")).toContainText("Pavilhões com Cobertura Metálica");
    await expect(page.locator("#projetos")).toContainText("Instalações Técnicas Embutidas");
    await expect(page.locator("#projetos")).not.toContainText("Estrutura de betão compartimentada");
    await expect(page.locator(".partner-logo-synvor img")).toBeVisible();
    await expect(page.locator('a[href*="synvor-industrial.com"]')).toHaveCount(0);
    await expect(page.locator(".hero-image-wrap img")).toHaveAttribute("alt", /instalações técnicas|tubagens|caixas técnicas embutidas/i);
    await expect(page.locator(".supply-home-points > div")).toHaveCount(4);
    await expect(page.locator(".intro, .statement")).toHaveCount(0);
  });
  test("formulário comercial está disponível na homepage e nas páginas de contacto PT/EN", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#contactForm")).toBeVisible();
    await expect(page.locator("#contactForm [name='nome']")).toBeVisible();
    await expect(page.locator("#contactForm [name='telefone']")).toHaveAttribute("required", "");
    await expect(page.locator("#contactForm [name='privacy_consent']")).toBeVisible();
    await expect(page.locator(".header-cta")).toHaveAttribute("href", "#contacto");

    await page.goto("/contacto/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Contacto");
    await expect(page.locator("#contactForm")).toBeVisible();

    await page.goto("/en/contact/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Contact");
    await expect(page.locator("#contactForm")).toBeVisible();
  });

  test("fallback do formulário em pré-visualização não envia nem expõe dados na URL", async ({ page }) => {
    const posts = [];
    await page.route("https://source-ao-api.matias500-mhf.workers.dev/api/website-leads/config", route =>
      route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ ok: false, enabled: false }) })
    );
    page.on("request", request => {
      if (request.method() === "POST") posts.push(request.url());
    });

    await page.goto("/");
    await page.locator("#hm-contact-name").fill("Teste de auditoria");
    await page.locator("#hm-contact-company").fill("Empresa de teste");
    await page.locator("#hm-contact-phone").fill("+244900000000");
    await page.locator("#hm-contact-service").selectOption({ label: "Construção civil e remodelação" });
    await page.locator("#hm-contact-location").fill("Viana, Luanda");
    await page.locator("#hm-contact-details").fill("Pedido fictício para validação do formulário. Não enviar.");
    await page.locator("#hm-contact-consent").check();
    await page.getByRole("button", { name: /Preparar pedido/ }).click();

    await expect(page.locator("[data-hmatias-fallback-status]")).toContainText("Ambiente de pré-visualização");
    expect(posts).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });

  test("página de construção apresenta serviços e referências visuais", async ({ page }) => {
    const response = await page.goto("/construcao/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Construção e Remodelação/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Construção e");
    await expect(page.getByRole("heading", { name: "Construção civil" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Movimentação e regularização de terreno" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pavilhões com cobertura metálica" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Paredes, vãos e elementos estruturais" })).toBeVisible();
    await expect(page.locator(".construction-work-card img")).toHaveCount(6);
    await expect(page.locator("#trabalhos")).toContainText(/arquivo visual/i);
    await expect(page.locator("#trabalhos")).not.toContainText(/registos de trabalhos HMATIAS/i);
    const constructionWhatsApp = new URL(await page.locator(".construction-request-actions a[href^='https://wa.me/']").getAttribute("href"));
    expect(constructionWhatsApp.searchParams.get("text")?.toLowerCase()).toContain("localização da obra");
    await expect(page.locator('.main-nav a[href="/#servicos"]')).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Voltar ao topo" })).toHaveAttribute("href", "/#inicio");
    await page.goto("/en/facilities/");
    await expect(page.locator(".construction-work-card img")).toHaveCount(2);
    await expect(page.locator(".facilities-photo-validation")).toContainText("original image will not be published");
  });

  test("página de manutenção de instalações apresenta serviços e referências visuais", async ({ page }) => {
    const response = await page.goto("/facilities/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Manutenção de Instalações/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAttribute("aria-label", "Manutenção de instalações.");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Manutenção de");
    await expect(page.getByRole("heading", { name: "Limpeza e conservação" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Apoio operacional", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Coberturas e estruturas" })).toBeVisible();
    await expect(page.locator(".facilities-work-card")).toHaveCount(3);
    await expect(page.locator(".facilities-work-card img")).toHaveCount(2);
    await expect(page.locator(".facilities-photo-validation")).toBeVisible();
    await expect(page.locator("#intervencoes")).toContainText(/arquivo fotográfico/i);
    await expect(page.locator("#intervencoes")).not.toContainText(/realizados pela HMATIAS|registos de trabalhos HMATIAS/i);
    await expect(page.locator(".facilities-photo-validation")).toContainText("A imagem original não será publicada");
    const facilitiesWhatsApp = new URL(await page.locator(".construction-request-actions a[href^='https://wa.me/']").getAttribute("href"));
    expect(facilitiesWhatsApp.searchParams.get("text")?.toLowerCase()).toContain("localização do edifício");
    await expect(page.getByRole("link", { name: "Voltar ao topo" })).toHaveAttribute("href", "/#inicio");
  });

  test("catalogue EPI opens as a public PDF in Portuguese and English", async ({ page }) => {
    for (const route of ["/supply/", "/en/supply/"]) {
      await page.goto(route);
      const catalogueLinks = page.locator('a[href="/catalogos/ady-ferraz-catalogo-epi.pdf"]');
      await expect(catalogueLinks).toHaveCount(3);
      for (let index = 0; index < 3; index += 1) {
        await expect(catalogueLinks.nth(index)).toHaveAttribute("target", "_blank");
        await expect(catalogueLinks.nth(index)).toHaveAttribute("rel", "noopener noreferrer");
      }
      const response = await page.request.get(new URL("/catalogos/ady-ferraz-catalogo-epi.pdf", page.url()).href);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("application/pdf");
      const pdf = await response.body();
      expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    }
  });

  test("página Supply apresenta quatro famílias, catálogos QR e encaminhamento para cotação", async ({ page }) => {
    const routes = [
      {
        landing: "/supply/",
        catalogue: "/supply/catalogos/ferramentas-tecnicas/",
        language: "pt-AO",
        heading: /Catálogos técnicos/,
        families: [
          "Materiais e estruturas",
          "Ferramentas e equipamento técnico",
          "Sistemas de bombagem e água",
          "EPI e fardamento profissional"
        ],
        truth: /não confirma stock, preço ou prazo/,
        quotePath: "/source-ao/smart-rfq/?from=supply"
      },
      {
        landing: "/en/supply/",
        catalogue: "/en/supply/catalogues/technical-tools/",
        language: "en",
        heading: /Technical catalogues/,
        families: [
          "Materials and structures",
          "Technical tools and equipment",
          "Pumping and water systems",
          "PPE and professional workwear"
        ],
        truth: /does not confirm stock, price or lead time/,
        quotePath: "/en/source-ao/smart-rfq/?from=supply"
      }
    ];

    for (const route of routes) {
      const response = await page.goto(route.landing);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page).toHaveTitle(/HMATIAS Supply/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(route.heading);
      await expect(page.locator(".supply-family-card")).toHaveCount(4);
      for (const label of route.families) {
        await expect(page.locator(".supply-family-card").filter({ hasText: label })).toBeVisible();
      }
      await expect(page.locator(".supply-commercial-truth")).toContainText(route.truth);
      await expect(page.locator(".supply-catalogue-qr-card")).toHaveCount(4);
      await expect(page.locator(".supply-hero-actions .supply-button-primary"))
        .toHaveAttribute("href", route.quotePath);
      await expect(page.locator("#supplySearchInput, #supplyProductGrid")).toHaveCount(0);

      const pdfLinks = page.locator('a[href="/catalogos/ady-ferraz-catalogo-epi.pdf"]');
      await expect(pdfLinks).toHaveCount(3);
      const technicalCatalogueLink = page.locator(
        '[data-catalogue-id="technical-tools"] a.supply-catalogue-qr-code'
      );
      await expect(technicalCatalogueLink).toHaveAttribute("href", route.catalogue);
      await expect(technicalCatalogueLink).toHaveAttribute("target", "_blank");

      await page.goto(route.catalogue);
      await expect(page.locator("#supplySearchInput")).toBeVisible();
      await page.locator("#supplySearchInput").fill("9193 PANTERA");
      const product = page.locator("#supplyProductGrid article").filter({ hasText: "9193" }).first();
      await expect(product).toBeVisible();
      await expect(product.locator("h3")).toContainText("PANTERA");
      const quotationUrl = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", page.url());
      expect(quotationUrl.pathname).toBe(route.language === "en" ? "/en/source-ao/smart-rfq/" : "/source-ao/smart-rfq/");
      expect(quotationUrl.searchParams.get("item")).toBe("item-carbodiam-pantera-115");
    }
  });

  test("Política de Cookies apresenta informação de consentimento e liga à Política de Privacidade", async ({ page }) => {
    const response = await page.goto("/cookies/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Política de Cookies");
    await expect(page.locator(".legal-content p").filter({ hasText: "Cookiebot" }).first()).toBeVisible();
    await expect(page.locator(".legal-content").getByRole("link", { name: "Política de Privacidade" })).toHaveAttribute("href", "/privacidade/");
    await expect(page.locator(".footer-legal-links").getByRole("link", { name: "Política de Cookies" })).toHaveAttribute("href", "/cookies/");
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
  });

  test("catálogo documenta a obra privada de Luanda e separa execução de materiais", async ({ page }) => {
    await page.goto("/catalogo-obras/");
    const privateWork = page.locator("#obra-privada-luanda");
    await expect(privateWork.getByRole("heading", { level: 2 })).toContainText("Fundações e alvenaria");
    await expect(privateWork).toContainText("Luanda, Angola");
    await expect(privateWork).toContainText("A identificação do cliente é omitida a seu pedido.");
    await expect(privateWork.locator("img")).toHaveCount(3);
    const portugueseAlts = await privateWork.locator("img").evaluateAll(images => images.map(image => image.alt));
    expect(portugueseAlts.join(" ").toLowerCase()).toContain("cofragem");
    expect(portugueseAlts.join(" ")).toContain("blocos de betão");
    expect(portugueseAlts.join(" ")).toContain("vão de acesso");
    await expect(page.locator("#obras .works-catalogue-card")).toHaveCount(13);
    for (const title of ["Cofragem e preparação de fundações", "Movimentação e preparação de terreno", "Pavilhões com cobertura metálica", "Alvenaria com vão de acesso"]) {
      await expect(page.locator("#obras .works-catalogue-card").filter({ hasText: title })).toHaveCount(1);
    }
    await expect(page.locator("#obras")).toContainText("Estrutura de betão compartimentada");
    await expect(page.locator("#fornecimentos .works-catalogue-card")).toHaveCount(3);
    const visualReferencesPt = page.locator("#referencias-visuais .works-catalogue-reference-card");
    await expect(visualReferencesPt).toHaveCount(10);
    await expect(page.locator("#referencias-visuais")).toContainText("COMPARATIVO VISUAL");
    await expect(page.locator("#referencias-visuais")).toContainText("REFERÊNCIA VISUAL");
    await expect(visualReferencesPt.locator("img[alt]")).toHaveCount(10);
    await expect(page.locator("#terceira-nave-avicultura .poultry-image-validation-note")).toBeVisible();
    await expect(page.locator("#terceira-nave-avicultura img")).toHaveCount(0);
    await expect(privateWork.locator('img[src*="images.unsplash.com"]')).toHaveCount(0);

    await expect(page.locator("#pavilhao-industrial")).toHaveCount(0);
    const pavilion = page.locator("#obras .works-catalogue-card").filter({ hasText: "Pavilhões com cobertura metálica" });
    await expect(pavilion).toHaveCount(1);
    await expect(pavilion.locator("img[alt]")).toHaveCount(1);
    await expect(pavilion.locator("img[alt]")).toHaveAttribute("alt", /Dois pavilhões alongados com cobertura metálica/);
    await expect(pavilion.locator('img[src*="images.unsplash.com"]')).toHaveCount(0);

    await page.goto("/en/works-catalogue/");
    const englishWork = page.locator("#private-project-luanda");
    await expect(englishWork.getByRole("heading", { level: 2 })).toContainText("Foundations and masonry");
    await expect(englishWork).toContainText("Luanda, Angola");
    await expect(englishWork).toContainText("identity confidential");
    await expect(englishWork.locator("img")).toHaveCount(3);
    const englishAlts = await englishWork.locator("img").evaluateAll(images => images.map(image => image.alt));
    expect(englishAlts.join(" ")).toContain("Formwork");
    expect(englishAlts.join(" ")).toContain("concrete-block");
    expect(englishAlts.join(" ")).toContain("access opening");
    await expect(page.locator("#works .works-catalogue-card")).toHaveCount(13);
    for (const title of ["Foundation formwork and preparation", "Ground preparation and earthmoving", "Pavilions with metal roofing", "Masonry and wall openings"]) {
      await expect(page.locator("#works .works-catalogue-card").filter({ hasText: title })).toHaveCount(1);
    }
    await expect(page.locator("#works")).toContainText("Compartmented concrete structure");
    await expect(page.locator("#supply-records .works-catalogue-card")).toHaveCount(3);
    const visualReferencesEn = page.locator("#visual-references .works-catalogue-reference-card");
    await expect(visualReferencesEn).toHaveCount(10);
    await expect(page.locator("#visual-references")).toContainText("VISUAL COMPARISON");
    await expect(page.locator("#visual-references")).toContainText("VISUAL REFERENCE");
    await expect(visualReferencesEn.locator("img[alt]")).toHaveCount(10);
    await expect(page.locator("#third-poultry-house .poultry-image-validation-note")).toBeVisible();
    await expect(page.locator("#third-poultry-house img")).toHaveCount(0);
    await expect(englishWork.locator('img[src*="images.unsplash.com"]')).toHaveCount(0);

    await expect(page.locator("#industrial-pavilion")).toHaveCount(0);
    const industrialPavilion = page.locator("#works .works-catalogue-card").filter({ hasText: "Pavilions with metal roofing" });
    await expect(industrialPavilion).toHaveCount(1);
    await expect(industrialPavilion.locator("img[alt]")).toHaveCount(1);
    await expect(industrialPavilion.locator("img[alt]")).toHaveAttribute("alt", /Two elongated pavilions with metal roofing/);
    await expect(industrialPavilion.locator('img[src*="images.unsplash.com"]')).toHaveCount(0);

    await page.goto("/construcao/");
    await expect(page.getByRole("link", { name: /registo fotográfico de fundações e alvenaria em Luanda/i }))
      .toHaveAttribute("href", "/catalogo-obras/#obra-privada-luanda");
    await page.goto("/en/construction/");
    await expect(page.getByRole("link", { name: /foundations and masonry record for Luanda/i }))
      .toHaveAttribute("href", "/en/works-catalogue/#private-project-luanda");
  });

  test("âncoras internas apontam para secções existentes", async ({ page }) => {
    await page.goto("/");
    const missingTargets = await page.locator('a[href^="#"]').evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") || "")
        .filter((href) => href.length > 1)
        .filter((href) => !document.getElementById(decodeURIComponent(href.slice(1))))
    );
    expect(missingTargets).toEqual([]);
  });

  test("todas as imagens possuem texto alternativo", async ({ page }) => {
    await page.goto("/");
    const missingAlt = await page.locator("img").evaluateAll((images) =>
      images
        .filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
        .map((image) => image.getAttribute("src") || "(imagem sem src)")
    );
    expect(missingAlt).toEqual([]);
  });

  test("imagens da página de construção possuem texto alternativo", async ({ page }) => {
    await page.goto("/construcao/");
    const missingAlt = await page.locator("img").evaluateAll((images) =>
      images
        .filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
        .map((image) => image.getAttribute("src") || "(imagem sem src)")
    );
    expect(missingAlt).toEqual([]);
  });

  test("imagens da página de Facilities possuem texto alternativo", async ({ page }) => {
    await page.goto("/facilities/");
    const missingAlt = await page.locator("img").evaluateAll((images) =>
      images
        .filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
        .map((image) => image.getAttribute("src") || "(imagem sem src)")
    );
    expect(missingAlt).toEqual([]);
  });

  test("imagens da página Supply possuem texto alternativo", async ({ page }) => {
    await page.goto("/supply/");
    const missingAlt = await page.locator("img").evaluateAll((images) =>
      images
        .filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
        .map((image) => image.getAttribute("src") || "(imagem sem src)")
    );
    expect(missingAlt).toEqual([]);
  });

  test("layout não cria deslocamento horizontal", async ({ page }) => {
    await page.goto("/");
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(
      dimensions.documentWidth,
      `Deslocamento horizontal: documento ${dimensions.documentWidth}px; viewport ${dimensions.viewportWidth}px`
    ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
  });

  test("página de construção não cria deslocamento horizontal", async ({ page }) => {
    await page.goto("/construcao/");
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(
      dimensions.documentWidth,
      `Deslocamento horizontal: documento ${dimensions.documentWidth}px; viewport ${dimensions.viewportWidth}px`
    ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
  });

  test("página de Facilities não cria deslocamento horizontal", async ({ page }) => {
    await page.goto("/facilities/");
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(
      dimensions.documentWidth,
      `Deslocamento horizontal: documento ${dimensions.documentWidth}px; viewport ${dimensions.viewportWidth}px`
    ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
  });

  test("página Supply não cria deslocamento horizontal", async ({ page }) => {
    await page.goto("/supply/");
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(
      dimensions.documentWidth,
      `Deslocamento horizontal: documento ${dimensions.documentWidth}px; viewport ${dimensions.viewportWidth}px`
    ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
  });

  for (const route of routes.filter(route => route !== "/source-ao/smart-rfq/")) {
    test(`menu móvel abre e fecha em ${route}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "mobile-webkit", "Teste exclusivo do viewport móvel.");
      await page.goto(route);
      const toggle = page.locator(".menu-toggle");
      const nav = page.locator("#main-nav");
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const englishRoute = route.startsWith("/en/");
      await expect(toggle).toHaveAttribute("aria-label", englishRoute ? "Close menu" : "Fechar menu");
      await expect(nav).toHaveClass(/is-open/);
      await nav.locator(".nav-services").click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAttribute("aria-label", englishRoute ? "Open menu" : "Abrir menu");
      await expect(nav).not.toHaveClass(/is-open/);
    });
  }

  for (const route of routes) {
    test(`rota ${route} responde, apresenta conteúdo e não tem erros estruturais`, async ({ page }) => {
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("main")).toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page).toHaveTitle(/HMATIAS|SOURCE AO|Supply/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", await page.title());
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /.+/);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

      if (route === "/supply/") {
        await expect(page.locator(".supply-hero-actions .supply-button-primary"))
          .toHaveAttribute("href", "/source-ao/smart-rfq/?from=supply");
        await expect(page.locator(".supply-source-panel .supply-button-light"))
          .toHaveAttribute("href", "/source-ao/smart-rfq/?from=supply");
      }
      if (route === "/source-ao/smart-rfq/") {
        await expect(page.locator("#rfqForm")).toBeVisible();
        await expect(page.getByRole("heading", { name: "Que materiais ou serviços pretende cotar?" })).toBeVisible();
        await expect(page.locator("#rfqNext")).toBeVisible();
        await expect(page.locator("#rfqSubmit")).toBeHidden();
        await expect(page.locator(".rfq-item")).toHaveCount(1);
        await expect(page.locator(".source-rfq-stage-note")).toContainText("Pré-visualização isolada");
      }
      if (route === "/business-services/") {
        await expect(page.locator(".business-contact-cta a[href^='https://wa.me/244948806673']")).toBeVisible();
        const businessEmails = page.locator(".business-contact-cta a[href^='mailto:geral@comercialhmatiasps.com']");
        await expect(businessEmails).toHaveCount(1);
        await expect(businessEmails.nth(0)).toBeVisible();
        await expect(page.getByRole("link", { name: "Consultar Política de Privacidade" }))
          .toHaveAttribute("href", "/privacidade/");
      }

      const missingAlt = await page.locator("img").evaluateAll((images) =>
        images.filter((image) => !image.hasAttribute("alt") || (!(image.getAttribute("alt") || "").trim() && image.getAttribute("aria-hidden") !== "true"))
          .map((image) => image.getAttribute("src") || "(imagem sem src)")
      );
      expect(missingAlt, `Imagens sem texto alternativo em ${route}`).toEqual([]);

      const brokenImages = await page.locator("img").evaluateAll(async (images) => {
        const results = [];
        for (const image of images) {
          const source = () => image.currentSrc || image.src || "(imagem sem origem)";
          image.loading = "eager";
          image.scrollIntoView({ block: "center", inline: "nearest" });

          // WebKit can report a lazy image as incomplete for a short period
          // after loading="eager" is applied. Wait for its actual load/error
          // event before treating decode() as a definitive failure.
          if (!image.complete) {
            await new Promise((resolve) => {
              const finish = () => resolve();
              image.addEventListener("load", finish, { once: true });
              image.addEventListener("error", finish, { once: true });
              window.setTimeout(finish, 10000);
            });
          }

          try {
            await image.decode();
            if (image.naturalWidth === 0) results.push(source());
          } catch {
            if (!image.complete || image.naturalWidth === 0) results.push(source());
          }
        }
        return results;
      });
      expect(brokenImages, `Imagens que não carregam em ${route}`).toEqual([]);

      const missingTargets = await page.locator('a[href^="#"]').evaluateAll((links) =>
        links.map((link) => link.getAttribute("href") || "")
          .filter((href) => href.length > 1)
          .filter((href) => !document.getElementById(decodeURIComponent(href.slice(1))))
      );
      expect(missingTargets, `Âncoras sem destino em ${route}`).toEqual([]);

      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      }));
      expect(
        dimensions.documentWidth,
        `Deslocamento horizontal em ${route}: documento ${dimensions.documentWidth}px; viewport ${dimensions.viewportWidth}px`
      ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);

      const internalPaths = await page.locator("a[href]").evaluateAll((links) => {
        const paths = links.flatMap((link) => {
          const href = link.getAttribute("href");
          if (!href) return [];
          const url = new URL(href, location.href);
          return url.origin === location.origin ? [url.pathname + url.search] : [];
        });
        return [...new Set(paths)];
      });
      for (const target of internalPaths) {
        const targetResponse = await page.request.get(new URL(target, page.url()).href);
        expect(targetResponse.status(), `Ligação interna ${target} em ${route}`).toBe(200);
      }
      expect(pageErrors, `Erros JavaScript em ${route}`).toEqual([]);
    });
  }
});

test.describe("Acessibilidade automatizada — axe-core", () => {
  for (const route of routes) {
    test(`sem falhas críticas ou graves em ${route}`, async ({ page }) => {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const severeViolations = results.violations.filter((violation) =>
        ["critical", "serious"].includes(violation.impact || "")
      );
      const moderateViolations = results.violations.filter((violation) =>
        ["moderate", "minor"].includes(violation.impact || "")
      );

      if (moderateViolations.length) {
        console.warn(
          `Axe findings (moderate/minor) em ${route}: ${moderateViolations
            .map((violation) => `${violation.id} (${violation.impact})`)
            .join(", ")}`
        );
      }

      const severeEvidence = severeViolations.flatMap((violation) =>
        violation.nodes.map((node) => ({
          rule: violation.id,
          impact: violation.impact,
          target: node.target,
          failureSummary: node.failureSummary,
          checks: node.any.map((check) => ({ id: check.id, message: check.message, data: check.data })),
        }))
      );

      if (severeEvidence.length) {
        console.error("[axe-core] Critical/serious accessibility findings:", JSON.stringify(severeEvidence, null, 2));
      }
      expect(severeEvidence).toEqual([]);
    });
  }
});
