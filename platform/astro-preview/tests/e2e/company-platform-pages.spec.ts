import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("HMATIAS company and platform pages", () => {

  test("floating WhatsApp contact remains accessible across company and SOURCE AO pages", async ({ page }) => {
    for (const route of ["/", "/empresa/", "/source-ao/", "/en/source-ao/"]) {
      await page.goto(route);
      const whatsapp = page.locator("a.hm-floating-whatsapp");
      await expect(whatsapp).toBeVisible();
      await expect(whatsapp).toHaveAttribute("aria-label", /WhatsApp/);
      await expect(whatsapp).toHaveAttribute("href", "https://wa.me/244948806673");
      await expect(whatsapp).toHaveAttribute("target", "_blank");
      await expect(whatsapp).toHaveAttribute("rel", /noopener noreferrer/);
      const box = await whatsapp.boundingBox();
      expect(box?.width || 0).toBeGreaterThanOrEqual(48);
      expect(box?.height || 0).toBeGreaterThanOrEqual(48);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/source-ao/");
    const whatsapp = page.locator("a.hm-floating-whatsapp");
    await expect(whatsapp).toBeVisible();
    await expect(whatsapp).toHaveAttribute("aria-label", /WhatsApp/);
    await expect(whatsapp).toHaveCSS("border-radius", "50%");
  });

  test("homepage preserves the operational Resend contact form in both languages", async ({ page }) => {
    await page.goto("/");
    const portugueseForm = page.getByRole("link", { name: "Abrir formulário oficial de contacto" });
    await expect(portugueseForm).toHaveAttribute("href", "https://comercialhmatiasps.com/#contacto");
    await expect(portugueseForm).toHaveAttribute("target", "_blank");
    await expect(portugueseForm).toHaveAttribute("rel", /noopener noreferrer/);

    await page.goto("/en/");
    const englishForm = page.getByRole("link", { name: "Open official contact form" });
    await expect(englishForm).toHaveAttribute("href", "https://comercialhmatiasps.com/en.html#contact");
    await expect(englishForm).toHaveAttribute("target", "_blank");
    await expect(englishForm).toHaveAttribute("rel", /noopener noreferrer/);
  });

  test("homepage preserves the approved four-area service sequence and routes Business Services internally", async ({ page }) => {
    await page.goto("/");
    const serviceRows = page.locator(".service-row");
    await expect(serviceRows).toHaveCount(4);
    const serviceHrefs = await serviceRows.evaluateAll((rows) => rows.map((row) => row.getAttribute("href")));
    expect(serviceHrefs).toEqual(["/construcao/", "/facilities/", "/supply/", "/business-services/"]);
    const serviceTitles = await serviceRows.locator("strong").allTextContents();
    expect(serviceTitles).toEqual([
      "Construção e remodelação",
      "Facilities e manutenção",
      "Fornecimento e procurement",
      "Serviços empresariais",
    ]);
    const businessLink = page.locator('.service-row[href="/business-services/"]');
    await expect(businessLink).toContainText("Serviços empresariais");
    await expect(businessLink).toHaveAttribute("href", "/business-services/");
    await businessLink.click();
    await expect(page).toHaveURL(/\/business-services\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Apoio administrativo/);
  });

  test("Business Services preserves the six published service areas and direct enquiry channels", async ({ page }) => {
    await page.goto("/business-services/");
    for (const name of [
      "Expediente Administrativo e Redação Institucional",
      "Estruturação de CV Profissional",
      "Gestão e Organização Documental",
      "Propostas Comerciais e Apoio Empresarial",
      "Apresentações Empresariais",
      "Apoio Administrativo Recorrente para PME",
    ]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.locator(".business-contact-cta a[href^='https://wa.me/244948806673']")).toBeVisible();
    await expect(page.locator(".business-contact-cta a[href^='mailto:geral@comercialhmatiasps.com']")).toBeVisible();
    await expect(page.getByRole("link", { name: "Consultar Política de Privacidade" }))
      .toHaveAttribute("href", "/privacidade/");
  });

  test("English Business Services uses the English official contact route", async ({ page }) => {
    await page.goto("/en/business-services/");
    const contact = page.getByRole("link", { name: "Open English contact form" });
    await expect(contact).toHaveAttribute("href", "https://comercialhmatiasps.com/en.html#contact");
    await expect(contact).toHaveAttribute("target", "_blank");
    await expect(contact).toHaveAttribute("rel", /noopener noreferrer/);
  });

  test("works catalogue preserves the Luanda project, twelve archive records and image descriptions", async ({ page }) => {
    await page.goto("/catalogo-obras/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Obras, intervenções/);
    await expect(page.locator("#obra-privada-luanda .works-catalogue-featured-grid img[alt]")).toHaveCount(3);
    await expect(page.locator("#obras .works-catalogue-card")).toHaveCount(9);
    await expect(page.locator("#fornecimentos .works-catalogue-card")).toHaveCount(3);
    await expect(page.locator(".works-catalogue-card img[alt]")).toHaveCount(12);
    await expect(page.locator(".works-catalogue-case-note").filter({ hasText: /não constituem, isoladamente, um auto de medição ou certificado técnico/i })).toContainText(/não constituem, isoladamente, um auto de medição ou certificado técnico/i);
    await expect(page.locator(".works-catalogue-case-note").filter({ hasText: /confidencialidade do cliente/i })).toContainText("confidencialidade do cliente");
    await expect(page.locator("#terceira-nave-avicultura img[alt]")).toHaveCount(1);
    await expect(page.locator("#terceira-nave-avicultura figcaption")).toContainText(/Implantação e cofragem/i);
    const officialFormLinks = page.locator(".works-catalogue-hero a[href], .works-catalogue-cta a[href]").filter({ hasText: "Solicitar avaliação" });
    await expect(officialFormLinks).toHaveCount(2);
    for (const link of [officialFormLinks.nth(0), officialFormLinks.nth(1)]) {
      await expect(link).toHaveAttribute("href", "https://comercialhmatiasps.com/#contacto");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener noreferrer/);
    }
  });

  test("company page presents its registered identity and four service areas", async ({ page }) => {
    await page.goto("/empresa/");
    await expect(page.locator(".about-intro h1")).toContainText(/Construção, manutenção/);
    await expect(page.locator(".about-lead").first()).toContainText("HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA");
    await expect(page.getByRole("heading", { name: "Identidade e enquadramento." })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 1000 });
    const profileHeadingLayout = await page.locator(".company-profile .section-heading").evaluate((element) => {
      const label = element.querySelector(".section-kicker")!;
      const title = element.querySelector("h2")!;
      const labelRect = label.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      return {
        display: getComputedStyle(element).display,
        leftDelta: Math.abs(labelRect.left - titleRect.left),
        verticalGap: titleRect.top - labelRect.bottom,
      };
    });
    expect(profileHeadingLayout.display).toBe("block");
    expect(profileHeadingLayout.leftDelta).toBeLessThanOrEqual(1);
    expect(profileHeadingLayout.verticalGap).toBeGreaterThanOrEqual(8);
    await expect(page.locator(".profile-list > div")).toHaveCount(6);
    const registeredProfile = page.locator(".profile-list");
    for (const fact of [
      "Denominação",
      "HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA",
      "Constituição",
      "2023",
      "NIF",
      "5001578065",
      "Registo Comercial",
      "24.094-23",
      "Sede",
      "Viana, Bairro 1 de Maio",
      "Áreas de actividade",
      "Construção e Remodelação",
      "Business Services",
    ]) {
      await expect(registeredProfile).toContainText(fact);
    }
    await expect(page.locator(".about-purpose")).toBeVisible();
    await expect(page.locator(".ceo-message")).toBeVisible();
    await expect(page.locator(".purpose-card")).toHaveCount(2);
    await expect(page.locator(".purpose-card").filter({ hasText: "MISSÃO" }))
      .toContainText("Compreender cada solicitação, definir o seu âmbito e organizar uma resposta adequada");
    await expect(page.locator(".purpose-card").filter({ hasText: "VISÃO" }))
      .toContainText("Consolidar a presença no mercado angolano");
    await expect(page.locator(".values-list li")).toHaveCount(4);
    for (const value of ["Integridade", "Responsabilidade", "Rigor", "Cooperação"]) {
      await expect(page.locator(".values-list")).toContainText(value);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const aboutTitleSize = await page.locator(".about-intro h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(aboutTitleSize).toBeLessThanOrEqual(43);
    const purposeColumns = await page.locator(".purpose-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns);
    expect(purposeColumns.trim().split(/\s+/)).toHaveLength(1);
    const aboutColumns = await page.locator(".company-profile").evaluate((element) => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length);
    expect(aboutColumns).toBe(1);
    const pageWidth = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.client + 1);
  });

  test("English homepage preserves the same four-area service sequence", async ({ page }) => {
    await page.goto("/en/");
    const serviceRows = page.locator(".service-row");
    await expect(serviceRows).toHaveCount(4);
    const serviceHrefs = await serviceRows.evaluateAll((rows) => rows.map((row) => row.getAttribute("href")));
    expect(serviceHrefs).toEqual([
      "/en/construction/",
      "/en/facilities/",
      "/en/supply/",
      "/en/business-services/",
    ]);
    const serviceTitles = await serviceRows.locator("strong").allTextContents();
    expect(serviceTitles).toEqual([
      "Construction and remodelling",
      "Facilities and maintenance",
      "Supply and procurement",
      "Business Services",
    ]);
  });

  test("English About page presents the current company profile, mission, vision and values", async ({ page }) => {
    await page.goto("/en/about/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".about-intro h1")).toContainText(/Construction, maintenance/);
    await expect(page.locator(".about-lead").first()).toContainText("HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA");
    await expect(page.getByRole("heading", { name: "Identity and profile." })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 1000 });
    const profileHeadingLayout = await page.locator(".company-profile .section-heading").evaluate((element) => {
      const label = element.querySelector(".section-kicker")!;
      const title = element.querySelector("h2")!;
      const labelRect = label.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      return {
        display: getComputedStyle(element).display,
        leftDelta: Math.abs(labelRect.left - titleRect.left),
        verticalGap: titleRect.top - labelRect.bottom,
      };
    });
    expect(profileHeadingLayout.display).toBe("block");
    expect(profileHeadingLayout.leftDelta).toBeLessThanOrEqual(1);
    expect(profileHeadingLayout.verticalGap).toBeGreaterThanOrEqual(8);
    await expect(page.locator(".profile-list > div")).toHaveCount(6);
    const registeredProfile = page.locator(".profile-list");
    for (const fact of [
      "Legal name",
      "HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA",
      "Established",
      "2023",
      "Tax ID",
      "5001578065",
      "Commercial registration",
      "24.094-23",
      "Registered address",
      "Viana, Bairro 1 de Maio",
      "Business areas",
      "Supply and Procurement",
      "Business Services",
    ]) {
      await expect(registeredProfile).toContainText(fact);
    }
    await expect(page.locator(".about-purpose")).toBeVisible();
    await expect(page.locator(".purpose-card")).toHaveCount(2);
    await expect(page.locator(".purpose-card").filter({ hasText: "MISSION" }))
      .toContainText("Understand each request, define its scope and organise an appropriate response");
    await expect(page.locator(".purpose-card").filter({ hasText: "VISION" }))
      .toContainText("Strengthen our position in the Angolan market");
    await expect(page.locator(".values-list li")).toHaveCount(4);
    for (const value of ["Integrity", "Responsibility", "Rigour", "Cooperation"]) {
      await expect(page.locator(".values-list")).toContainText(value);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const aboutTitleSize = await page.locator(".about-intro h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(aboutTitleSize).toBeLessThanOrEqual(43);
    const purposeColumns = await page.locator(".purpose-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns);
    expect(purposeColumns.trim().split(/\s+/)).toHaveLength(1);
    const pageWidth = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.client + 1);
  });

  test("English Credibility page uses verifiable information without publishing document scans", async ({ page }) => {
    await page.goto("/en/credibility/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByText("5001578065", { exact: true })).toBeVisible();
    await expect(page.getByText("24.094-23", { exact: true })).toBeVisible();
    await expect(page.locator(".credibility-principle")).toHaveCount(4);
    await expect(page.locator(".identity-certifications")).toContainText("3451/2026");
    await expect(page.locator(".identity-certifications")).toContainText("implementation in progress");
    await expect(page.locator(".credibility-mpme")).toHaveCount(0);
    await expect(page.locator("main img")).toHaveCount(0);
  });


  test("Credibilidade PT apresenta certificação de forma discreta e qualidade em implementação", async ({ page }) => {
    await page.goto("/credibilidade/");
    await expect(page.locator(".identity-certifications")).toContainText("3451/2026");
    await expect(page.locator(".identity-certifications")).toContainText("em fase de implementação");
    await expect(page.locator(".credibility-mpme")).toHaveCount(0);
    await expect(page.locator(".credibility-limits-text p")).toHaveCount(3);
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
  });

  test("Integrated Yard preserves preliminary-study status, alternatives and dimensioned plans", async ({ page }) => {
    await page.goto("/estaleiro/");
    await expect(page).toHaveTitle(/Estaleiro Integrado HMATIAS/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Estaleiro Integrado HMATIAS");
    await expect(page.locator(".yard-facts")).toContainText("378,53 m²");
    await expect(page.locator(".yard-facts")).toContainText("15,141 × 25 m");
    await expect(page.locator(".yard-plan-card")).toHaveCount(2);
    await expect(page.locator(".yard-plan-image img[alt]")).toHaveCount(2);
    await expect(page.getByRole("heading", { name: "Estudo preliminar de implantação." })).toBeVisible();
    await expect(page.locator(".yard-disclaimer")).toContainText("não substituem os projetos de arquitetura");
    await expect(page.getByRole("link", { name: "Consultar planta integral" })).toHaveCount(2);
    await expect(page.locator(".yard-disclaimer")).not.toContainText(/obra concluída|instalação concluída/i);
  });

  test("credibility page displays the registered company identifiers", async ({ page }) => {
    await page.goto("/credibilidade/");
    await expect(page.getByText("5001578065", { exact: true })).toBeVisible();
    await expect(page.getByText("24.094-23", { exact: true })).toBeVisible();
    await expect(page.getByText("NIF", { exact: true })).toBeVisible();
    await expect(page.getByText("Registo Comercial", { exact: true })).toBeVisible();
    await expect(page.locator(".credibility-principle")).toHaveCount(4);
    await expect(page.locator(".credibility-principle").nth(0)).toContainText("Identidade empresarial");
    await expect(page.locator(".credibility-principle").nth(2)).toContainText("Condições confirmadas");
    await expect(page.getByRole("link", { name: "Portal institucional do INAPEM" })).toHaveAttribute("href", "https://inapem.gov.ao/");
  });


  test("privacy, terms and accessibility pages are reachable from the shared footer", async ({ page }) => {
    await page.goto("/privacidade/");
    await expect(page.getByRole("heading", { level: 1, name: "Política de Privacidade" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Cookies, consentimento/ })).toBeVisible();

    await page.goto("/termos/");
    await expect(page.getByRole("heading", { level: 1, name: "Termos & Condições" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Propriedade intelectual/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Devoluções, cancelamentos e reembolsos/ })).toBeVisible();
    await expect(page.getByText(/não disponibiliza checkout nem recebe pagamentos online/i)).toBeVisible();
    await page.goto("/cookies/");
    await expect(page.getByRole("heading", { level: 1, name: "Política de Cookies" })).toBeVisible();

    await page.goto("/acessibilidade/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/acessível a todos/i);
  });

  test("HMATIAS Clean exposes the full 100-reference catalogue and prepares a multi-item request", async ({ page }) => {
    await page.goto("/clean/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Produtos de limpeza e higiene/);
    await expect(page.locator("#clean-catalog-count")).toHaveText("100 produtos");
    await expect(page.locator(".clean-catalog-item")).toHaveCount(100);
    await page.locator("#clean-catalog-search").fill("T563P");
    await expect(page.locator(".clean-catalog-item")).toHaveCount(1);
    await expect(page.locator(".clean-catalog-item")).toContainText("Pine Gel");
    await page.locator("#clean-catalog-search").fill("");
    await page.locator('[data-clean-product="Bundu Lodge T215"]').click();
    await expect(page.locator(".clean-cart-section")).toBeVisible();
    await expect(page.locator("#cleanCartCount")).toHaveText("1");
    await page.locator("#clean-name").fill("Cliente de teste");
    await page.locator("#clean-client-type").selectOption({ label: "Empresa" });
    await page.locator("#clean-request").selectOption({ label: "Pedir cotação" });
    await page.locator("#clean-location").fill("Viana, Luanda");
    await page.locator("#clean-phone").fill("+244900000000");
    await page.locator("#clean-privacy-consent").check();
    await page.getByRole("button", { name: /Preparar pedido de cotação/ }).click();
    await expect(page.locator("[data-hmatias-clean-handoff]")).toBeVisible();
    await expect(page.locator("[data-clean-request-preview]")).toContainText("Bundu Lodge T215");
    await expect(page.locator("[data-clean-send-whatsapp]")).toHaveAttribute("href", /^https:\/\/wa\.me\/244948806673\?text=/);
    await expect(page.locator("[data-clean-send-email]")).toHaveAttribute("href", /^mailto:geral@comercialhmatiasps\.com/);
    await expect(page.locator("#clean-form-status")).toContainText("não foi registado automaticamente");
    await expect(page.locator("[data-hmatias-clean-handoff]")).toContainText("não foi submetido automaticamente");
  });

  test("HMATIAS Clean English page keeps language and product catalogue", async ({ page }) => {
    await page.goto("/en/clean/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Cleaning and hygiene products/);
    await expect(page.locator("#clean-catalog-count")).toHaveText("100 products");
    await expect(page.locator(".clean-catalog-item")).toHaveCount(100);
    await expect(page.locator(".language-switch")).toHaveAttribute("href", "/clean/");
    await expect(page.getByText(/does not submit a server request or register an order/)).toBeVisible();
  });

  test("specialist service pages prefill the SOURCE AO request category and description", async ({ page }) => {
    const pages = [
      ["/coberturas-industriais/", /Coberturas industriais: avaliação/, "construction", "Coberturas industriais: avaliação, reparação e manutenção."],
      ["/limpeza-pos-obra/", /Limpeza pós-obra para espaços empresariais/, "cleaning-facilities", "Limpeza pós-obra para espaços empresariais."],
      ["/fornecimento-de-epi-e-fardamento/", /Fornecimento de EPI e fardamento/, "industrial-supply", "Fornecimento de EPI e fardamento para empresas."],
      ["/remodelacao-de-escritorios/", /Remodelação de escritórios e espaços comerciais/, "construction", "Remodelação de escritórios e espaços comerciais."],
    ] as const;
    for (const [route, heading, category, description] of pages) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
      await expect(page.locator(".specialist-condition")).toBeVisible();
      await page.locator(".specialist-actions .button").click();
      await expect(page).toHaveURL(/\/source-ao\/smart-rfq\//);
      await expect(page.locator(".rfq-item .item-category")).toHaveValue(category);
      await expect(page.locator(".rfq-item .item-description")).toHaveValue(description);
    }
  });

  test("specialist English pages prefill the English SOURCE AO request", async ({ page }) => {
    const pages = [
      ["/en/industrial-roofing/", /Industrial roofing/, "/coberturas-industriais/", "construction", "Industrial roofing: assessment, repair and maintenance."],
      ["/en/post-construction-cleaning/", /Post-construction cleaning/, "/limpeza-pos-obra/", "cleaning-facilities", "Post-construction cleaning for business premises."],
      ["/en/ppe-workwear/", /PPE and workwear supply/, "/fornecimento-de-epi-e-fardamento/", "industrial-supply", "PPE and workwear supply for businesses."],
      ["/en/office-remodelling/", /Office and commercial premises remodelling/, "/remodelacao-de-escritorios/", "construction", "Office and commercial premises remodelling."],
    ] as const;
    for (const [route, heading, portugueseRoute, category, description] of pages) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
      await expect(page.locator(".language-switch")).toHaveAttribute("href", portugueseRoute);
      await page.locator(".specialist-actions .button").click();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator(".rfq-item .item-category")).toHaveValue(category);
      await expect(page.locator(".rfq-item .item-description")).toHaveValue(description);
    }
  });

  test("parent service pages link to their specialist service routes", async ({ page }) => {
    await page.goto("/construcao/");
    await expect(page.locator('a[href="/coberturas-industriais/"]')).toBeVisible();
    await expect(page.locator('a[href="/remodelacao-de-escritorios/"]')).toBeVisible();
    await page.goto("/facilities/");
    await expect(page.locator('a[href="/limpeza-pos-obra/"]')).toBeVisible();
    await page.goto("/supply/");
    await expect(page.locator('a[href="/fornecimento-de-epi-e-fardamento/"]')).toBeVisible();
    await page.goto("/en/supply/");
    await expect(page.locator('a[href="/en/ppe-workwear/"]')).toBeVisible();
    await page.goto("/en/facilities/");
    await expect(page.locator('a[href="/en/clean/"]')).toBeVisible();
    await expect(page.locator('a[href="/en/post-construction-cleaning/"]')).toBeVisible();
    await page.goto("/en/construction/");
    await expect(page.locator('a[href="/en/industrial-roofing/"]')).toBeVisible();
    await expect(page.locator('a[href="/en/office-remodelling/"]')).toBeVisible();
    await page.goto("/en/supply/");
    await expect(page.locator('a[href="/en/ppe-workwear/"]')).toBeVisible();
  });

  test("company and platform pages do not introduce horizontal overflow", async ({ page }) => {
    for (const route of [
      "/business-services/", "/en/business-services/",
      "/empresa/", "/en/about/",
      "/construcao/", "/en/construction/",
      "/facilities/", "/en/facilities/",
      "/supply/", "/en/supply/",
      "/privacidade/", "/termos/", "/catalogo-obras/",
      "/clean/", "/en/clean/",
      "/coberturas-industriais/", "/limpeza-pos-obra/",
      "/fornecimento-de-epi-e-fardamento/", "/remodelacao-de-escritorios/",
      "/en/industrial-roofing/", "/en/post-construction-cleaning/",
      "/en/ppe-workwear/", "/en/office-remodelling/"
    ]) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, route).toBe(false);
    }
  });

  test("company and platform pages have no critical or serious axe violations", async ({ page }) => {
    for (const route of [
      "/business-services/",
      "/empresa/",
      "/privacidade/",
      "/termos/",
      "/catalogo-obras/",
      "/clean/",
      "/en/clean/",
      "/coberturas-industriais/",
      "/limpeza-pos-obra/",
      "/fornecimento-de-epi-e-fardamento/",
      "/remodelacao-de-escritorios/",
      "/en/industrial-roofing/",
      "/en/post-construction-cleaning/",
      "/en/ppe-workwear/",
      "/en/office-remodelling/",
    ]) {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(item => ["critical", "serious"].includes(item.impact || ""));
      expect(blocking, route).toEqual([]);
    }
  });

  test("HMATIAS Clean dynamic cart is accessible in Portuguese and English", async ({ page }) => {
    for (const route of ["/clean/", "/en/clean/"]) {
      await page.goto(route);
      await page.locator('[data-clean-product="Taurus Pine Gel T563P"]').click();
      await expect(page.locator("#cleanCartCount")).toHaveText("1");
      await expect(page.locator(".clean-cart-section")).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(item => ["critical", "serious"].includes(item.impact || ""));
      expect(blocking, `${route} dynamic cart state`).toEqual([]);
    }
  });

  test("Supply presents supplier-neutral references and quotation paths in Portuguese and English", async ({ page }) => {
    const cases = [
      {
        route: "/supply/",
        productName: /Ferramentas diamantadas para corte, perfuração e desbaste/,
        diamondPdf: "/catalogos/hmatias-ferramentas-diamantadas-2026.pdf",
        diamondLabel: "Ferramentas diamantadas",
        categoryLabel: "Estruturas e logística",
        ppeLabel: /EPI e fardamento/,
        specialistRoute: "/fornecimento-de-epi-e-fardamento/",
      },
      {
        route: "/en/supply/",
        productName: /Diamond cutting, drilling and grinding tools/,
        diamondPdf: "/catalogos/hmatias-diamond-tools-2026.pdf",
        diamondLabel: "Diamond tools",
        categoryLabel: "Structures and logistics",
        ppeLabel: /PPE and workwear/,
        specialistRoute: "/en/ppe-workwear/",
      },
    ];
    for (const item of cases) {
      await page.goto(item.route);
      await expect(page.locator("#supplyQuoteCart")).toBeHidden();
      await expect(page.locator(".supply-demand-shortcuts a")).toHaveCount(7);
      await expect(page.locator(".supply-demand-shortcuts a").filter({ hasText: item.route === "/supply/" ? "Produtos de limpeza e higiene" : "Cleaning and hygiene products" })).toHaveAttribute("href", item.route === "/supply/" ? "/clean/" : "/en/clean/");
      await expect(page.locator(".supply-product-add").first()).toBeVisible();
      const productGrid = page.locator(".supply-product-grid");
      const diamondProduct = productGrid.locator(".supply-product-card").filter({ hasText: item.productName }).first();
      await expect(diamondProduct).toBeVisible();
      await expect(diamondProduct.getByRole("heading", { level: 3 })).toContainText(item.productName);
      const productQuote = diamondProduct.getByRole("link", { name: /Pedir cotação|Request a quote/ });
      await expect(productQuote).toHaveAttribute("href", /smart-rfq\/\?from=supply&item=item-diamond-tools/);
      await expect(page.locator(".supply-category-tile")).toHaveCount(4);
      const roofingTile = page.locator(".supply-category-tile").filter({ hasText: item.route === "/supply/" ? "Chapas metálicas perfiladas" : "Profiled metal roofing sheets" });
      expect(await roofingTile.getAttribute("href")).toContain("smart-rfq/?from=supply&category=construction&request=");
      await expect(page.locator(".supply-category-tile").filter({ hasText: item.categoryLabel })).toBeVisible();
      await expect(page.locator(".supply-source-bridge, .supply-process-section")).toHaveCount(0);
      await expect(page.locator(".supply-product-visual")).toHaveCount(4);
      await expect(page.locator(".supply-product-visual img")).toHaveCount(4);
      const featuredImageAlts = await page.locator(".supply-product-visual img").evaluateAll((images) => images.map((image) => image.getAttribute("alt") || ""));
      expect(featuredImageAlts.every((alt) => alt.trim().length > 0)).toBe(true);
      expect(featuredImageAlts.some((alt) => /Carbodiam PANTERA/i.test(alt))).toBe(true);
      expect(featuredImageAlts.some((alt) => /Carbodiam INCISOR/i.test(alt))).toBe(true);
      await expect(page.locator(".supply-document-card")).toHaveCount(2);
      const industrialFilter = page.locator('[data-category-filter="industrial-supply"]');
      await expect(industrialFilter).toBeVisible();
      await industrialFilter.click();
      const textOnlyProduct = productGrid.locator(".supply-product-card--text").first();
      await expect(textOnlyProduct).toBeVisible();
      await expect(textOnlyProduct.locator(".supply-product-visual")).toHaveCount(0);
      await page.locator('[data-category-filter="all"]').click();
      const diamondDocument = page.locator(".supply-document-card").filter({ hasText: item.diamondLabel });
      await expect(diamondDocument).toHaveCount(1);
      await expect(diamondDocument.locator('a[href$=".pdf"]')).toHaveAttribute("href", item.diamondPdf);
      const ppeDocument = page.locator(".supply-document-card").filter({ hasText: item.ppeLabel });
      await expect(ppeDocument).toHaveCount(1);
      await expect(ppeDocument).toContainText(/parceiro|partner/i);
      await expect(ppeDocument.getByRole("link", { name: /Consultar PDF|View PDF/ }))
        .toHaveAttribute("href", "/catalogos/ady-ferraz-catalogo-epi.pdf");
      await expect(page.locator(".supply-document-route")).toHaveAttribute("href", item.specialistRoute);
      await expect(page.locator(".supply-partner")).toHaveCount(0);
      const visibleText = await page.locator("main").innerText();
      expect(visibleText).not.toMatch(/General product family|Exact brand, measure and stock require confirmation/i);
      await expect(page.locator(".supply-product-spec")).toHaveCount(6);
      expect(visibleText).not.toMatch(/\b(?:MAT|ELE|EQP|IND)\b/i);
      expect(visibleText).not.toContain("HMATIAS Supply");
      const pdfLinks = page.locator(".supply-document-card a[href$='.pdf']");
      await expect(pdfLinks).toHaveCount(2);
      const pdfPaths = await pdfLinks.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      for (const pdfPath of pdfPaths) {
        const response = await page.request.get(new URL(pdfPath, page.url()).toString());
        expect(response.ok()).toBeTruthy();
        expect(response.headers()["content-type"]).toContain("application/pdf");
        const bytes = await response.body();
        expect(bytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
      }
    }
  });
});
