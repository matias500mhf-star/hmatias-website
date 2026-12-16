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

  test("isolated preview enquiry CTAs never redirect to the live production website", async ({ page }) => {
    for (const route of ["/empresa/", "/credibilidade/", "/en/about/", "/en/credibility/"]) {
      await page.goto(route);
      const contactPath = route.startsWith("/en/") ? "/en/contact/" : "/contacto/";
      await expect(page.locator(".header-cta")).toHaveAttribute("href", contactPath);
      await expect(page.locator(".nav-quote")).toHaveAttribute("href", contactPath);
      await expect(page.locator(".footer-contacts a[href^='mailto:geral@comercialhmatiasps.com']").last()).toHaveAttribute("href", /^mailto:geral@comercialhmatiasps\.com$/);
      await expect(page.locator('.header-cta[href^="https://comercialhmatiasps.com"], .nav-quote[href^="https://comercialhmatiasps.com"], .footer-contacts a[href^="https://comercialhmatiasps.com"]')).toHaveCount(0);
      if (route === "/empresa/" || route === "/en/about/") {
        const aboutContactPath = route.startsWith("/en/") ? "/en/contact/" : "/contacto/";
        await expect(page.locator(`.about-hero-actions a[href="${aboutContactPath}"]`)).toHaveCount(1);
        await expect(page.locator(`.about-contact-actions a[href="${aboutContactPath}"]`)).toHaveCount(1);
        const commercialEmail = page.locator(".about-contact-actions a[href^='mailto:geral@comercialhmatiasps.com']");
        await expect(commercialEmail).toHaveCount(1);
        const commercialEmailHref = await commercialEmail.getAttribute("href");
        expect(commercialEmailHref?.startsWith("mailto:geral@comercialhmatiasps.com?subject=")).toBe(true);
        await expect(commercialEmail).toBeVisible();
      }
    }
  });

  test("homepage keeps enquiry CTAs inside the isolated preview in both languages", async ({ page }) => {
    await page.goto("/");
    await page.goto("/");
    await expect(page.locator("#contactForm")).toBeVisible();
    await expect(page.locator(".header-cta")).toHaveAttribute("href", "/contacto/");

    await page.goto("/en/");
    await expect(page.locator("#contactForm")).toBeVisible();
    await expect(page.locator(".header-cta")).toHaveAttribute("href", "/en/contact/");
  });

  test("homepage preserves the approved four-area service sequence and routes Business Services internally", async ({ page }) => {
    await page.goto("/");
    const serviceRows = page.locator(".service-row");
    await expect(serviceRows).toHaveCount(4);
    const serviceHrefs = await serviceRows.evaluateAll((rows) => rows.map((row) => row.getAttribute("href")));
    expect(serviceHrefs).toEqual(["/construcao/", "/facilities/", "/supply/", "/business-services/"]);
    const serviceTitles = await serviceRows.locator("strong").allTextContents();
    expect(serviceTitles).toEqual([
      "Construção civil e remodelação",
      "Manutenção técnica de instalações",
      "Aquisição e fornecimento técnico",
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
    const businessEmail = page.locator(".business-contact-cta a[href^='mailto:geral@comercialhmatiasps.com']");
    await expect(businessEmail).toHaveCount(1);
    await expect(businessEmail).toBeVisible();
    await expect(businessEmail).toHaveAttribute("href", /^mailto:geral@comercialhmatiasps\.com\?subject=/);
    await expect(page.locator(".business-contact-cta .business-booking-link")).toHaveAttribute("href", "/contacto/?service=business&request=appointment");
    await expect(page.getByRole("link", { name: "Consultar Política de Privacidade" }))
      .toHaveAttribute("href", "/privacidade/");
  });

  test("Supply keeps Smart RFQ as the primary route and offers a general contact form", async ({ page }) => {
    await page.goto("/supply/");
    await expect(page.getByRole("link", { name: "Enviar pedido de cotação" })).toHaveAttribute("href", "/source-ao/smart-rfq/?from=supply");
    const ptEnquiryLinks = page.getByRole("link", { name: "Enviar consulta comercial" });
    await expect(ptEnquiryLinks).toHaveCount(2);
    await expect(ptEnquiryLinks.nth(0)).toHaveAttribute("href", "/contacto/?service=supply&request=supply");
    await expect(ptEnquiryLinks.nth(1)).toHaveAttribute("href", "/contacto/?service=supply&request=supply");

    await page.goto("/en/supply/");
    const enPrimaryRfqLinks = page.locator(".supply-hero-quote, .supply-request-strip .supply-request-primary");
    await expect(enPrimaryRfqLinks).toHaveCount(2);
    await expect(enPrimaryRfqLinks.nth(0)).toHaveAttribute("href", "/en/source-ao/smart-rfq/?from=supply");
    await expect(enPrimaryRfqLinks.nth(1)).toHaveAttribute("href", "/en/source-ao/smart-rfq/?from=supply");
    const enEnquiryLinks = page.getByRole("link", { name: "Send a commercial enquiry" });
    await expect(enEnquiryLinks).toHaveCount(2);
    await expect(enEnquiryLinks.nth(0)).toHaveAttribute("href", "/en/contact/?service=supply&request=supply");
    await expect(enEnquiryLinks.nth(1)).toHaveAttribute("href", "/en/contact/?service=supply&request=supply");
  });

  test("construction and facilities service pages route to the shared contact form", async ({ page }) => {
    const cases = [
      { route: "/construcao/", href: "/contacto/?service=construction&request=project", label: "Pedir avaliação comercial" },
      { route: "/facilities/", href: "/contacto/?service=facilities&request=maintenance", label: "Pedir avaliação de manutenção" },
      { route: "/en/construction/", href: "/en/contact/?service=construction&request=project", label: "Request a commercial assessment" },
      { route: "/en/facilities/", href: "/en/contact/?service=facilities&request=maintenance", label: "Request a maintenance assessment" },
    ];
    for (const item of cases) {
      await page.goto(item.route);
      const link = page.getByRole("link", { name: item.label });
      await expect(link).toHaveAttribute("href", item.href);
    }
  });

  test("specialist service pages route to the shared contact form", async ({ page }) => {
    const cases = [
      { route: "/coberturas-industriais/", href: "/contacto/?service=construction&request=project" },
      { route: "/limpeza-pos-obra/", href: "/contacto/?service=facilities&request=maintenance" },
      { route: "/fornecimento-de-epi-e-fardamento/", href: "/contacto/?service=supply&request=supply" },
      { route: "/remodelacao-de-escritorios/", href: "/contacto/?service=construction&request=project" },
      { route: "/en/industrial-roofing/", href: "/en/contact/?service=construction&request=project" },
      { route: "/en/post-construction-cleaning/", href: "/en/contact/?service=facilities&request=maintenance" },
      { route: "/en/ppe-workwear/", href: "/en/contact/?service=supply&request=supply" },
      { route: "/en/office-remodelling/", href: "/en/contact/?service=construction&request=project" },
    ];
    for (const item of cases) {
      await page.goto(item.route);
      await expect(page.getByRole("link", { name: /Preencher formulário de contacto|Use the contact form/ })).toHaveAttribute("href", item.href);
    }
  });

  test("contact form preselects construction, facilities and supply requests in both languages", async ({ page }) => {
    const cases = [
      { route: "/contacto/?service=construction&request=project", service: "Construção civil e remodelação", placeholder: /Descreva a obra/ },
      { route: "/contacto/?service=facilities&request=maintenance", service: "Manutenção de instalações", placeholder: /Descreva a instalação/ },
      { route: "/contacto/?service=supply&request=supply", service: "Aquisição e fornecimento técnico", placeholder: /Indique condições de entrega, aplicação e enquadramento do pedido/ },
      { route: "/en/contact/?service=construction&request=project", service: "Civil construction and remodelling", placeholder: /Describe the work/ },
      { route: "/en/contact/?service=facilities&request=maintenance", service: "Facilities maintenance", placeholder: /Describe the facility/ },
      { route: "/en/contact/?service=supply&request=supply", service: "Technical procurement and supply", placeholder: /Add delivery, application and commercial context/ },
    ];
    for (const item of cases) {
      await page.goto(item.route);
      await expect(page.locator("#hm-contact-service")).toHaveValue(item.service);
      await expect(page.locator("#hm-contact-details")).toHaveAttribute("placeholder", item.placeholder);
    }
  });

  test("Business Services routes commercial and appointment requests through the shared form", async ({ page }) => {
    await page.goto("/business-services/");
    const ptContact = page.locator(".business-hero .button");
    await expect(ptContact).toContainText("Solicitar proposta comercial");
    await expect(ptContact).toHaveAttribute("href", "/contacto/?service=business");
    await expect(page.locator(".business-booking-link")).toHaveAttribute("href", "/contacto/?service=business&request=appointment");

    await page.goto("/en/business-services/");
    const enContact = page.locator(".business-hero .button");
    await expect(enContact).toContainText("Request a commercial proposal");
    await expect(enContact).toHaveAttribute("href", "/en/contact/?service=business");
    await expect(page.locator(".business-booking-link")).toHaveAttribute("href", "/en/contact/?service=business&request=appointment");
    await expect(page.getByRole("link", { name: "Contact by email" })).toHaveAttribute("href", /^mailto:geral@comercialhmatiasps\.com\?subject=/);

    await page.goto("/contacto/?service=business&request=appointment");
    await expect(page.locator("#hm-contact-service")).toHaveValue("Serviços empresariais");
    await expect(page.locator("#hm-contact-details")).toHaveAttribute("placeholder", /data e o período preferidos/);

    await page.goto("/en/contact/?service=business&request=appointment");
    await expect(page.locator("#hm-contact-service")).toHaveValue("Business support services");
    await expect(page.locator("#hm-contact-details")).toHaveAttribute("placeholder", /preferred date and time window/);
  });;

  test("works catalogue keeps verified project photographs and sixteen archive records", async ({ page }) => {
    await page.goto("/catalogo-obras/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Catálogo de obras");
    await expect(page.locator("#pavilhao-industrial")).toHaveCount(0);
    await expect(page.locator("#obra-privada-luanda .works-catalogue-featured-grid img[alt]")).toHaveCount(3);
    await expect(page.locator("#obras .works-catalogue-card")).toHaveCount(13);
    await expect(page.locator("#fornecimentos .works-catalogue-card")).toHaveCount(3);
    await expect(page.locator(".works-catalogue-card img[alt]")).toHaveCount(16);
    await expect(page.locator(".works-catalogue-case-note").filter({ hasText: /não constituem, isoladamente, um auto de medição ou certificado técnico/i })).toContainText(/não constituem, isoladamente, um auto de medição ou certificado técnico/i);
    await expect(page.locator(".works-catalogue-case-note").filter({ hasText: /confidencialidade do cliente/i })).toContainText("confidencialidade do cliente");
    await expect(page.locator("#terceira-nave-avicultura img[alt]")).toHaveCount(0);
    await expect(page.locator("#terceira-nave-avicultura .poultry-image-validation-note")).toBeVisible();
    await expect(page.locator("#terceira-nave-avicultura .poultry-image-validation-note")).toContainText(/ficheiro original não puder ser descodificado/i);
    const heroEnquiry = page.locator(".works-catalogue-hero .button");
    await expect(heroEnquiry).toHaveCount(1);
    await expect(heroEnquiry).toContainText("Solicitar avaliação técnica");
    await expect(heroEnquiry).toHaveAttribute("href", "/contacto/");
    await expect(heroEnquiry).not.toHaveAttribute("target");
    const finalEnquiry = page.locator(".works-catalogue-cta .button");
    await expect(finalEnquiry).toHaveCount(1);
    await expect(finalEnquiry).toContainText("Abrir formulário de contacto");
    await expect(finalEnquiry).toHaveAttribute("href", "/contacto/");
    await expect(finalEnquiry).not.toHaveAttribute("target");
  });

  test("company page presents the new institutional profile, working method and registered identity", async ({ page }) => {
    await page.goto("/empresa/");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-AO");
    await expect(page.locator(".about-hero h1")).toContainText(/Construção civil, manutenção de instalações/);
    await expect(page.locator(".about-lead").first()).toContainText(/A HMATIAS presta serviços de construção e remodelação/i);
    await expect(page.getByRole("heading", { name: "Antes de cotar, confirmamos o que será feito." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "O que confirmamos antes de avançar." })).toBeVisible();
    await expect(page.locator(".about-purpose-card")).toHaveCount(3);
    await expect(page.locator(".about-purpose-dark")).toContainText("ÂMBITO");
    await expect(page.locator(".about-purpose-card").nth(1)).toContainText("RECURSOS E PRAZO");
    await expect(page.locator(".about-values-card li")).toHaveCount(4);

    const processCards = page.locator(".about-process-list article");
    await expect(processCards).toHaveCount(4);
    await expect(processCards).toContainText([
      "Descrever",
      "Avaliar",
      "Apresentar proposta",
      "Executar ou entregar",
    ]);

    await expect(page.getByRole("heading", { name: "Uma empresa identificada e contactável." })).toBeVisible();
    const registeredProfile = page.locator(".about-profile-data");
    await expect(registeredProfile).toContainText("HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA");
    for (const fact of ["12 de julho de 2023", "5001578065", "24.094-23", "Rua A, Casa n.º 31, Bairro 1.º de Maio"]) {
      await expect(registeredProfile).toContainText(fact);
    }
    const institutionalContact = registeredProfile.locator('a[href^="mailto:"]');
    await expect(institutionalContact).toHaveCount(1);
    await expect(institutionalContact).toBeVisible();
    await expect(registeredProfile.locator(":scope > div")).toHaveCount(6);
    await expect(page.locator(".about-service-card")).toHaveCount(4);
    await expect(page.locator(".about-story-visual img[alt]")).toHaveCount(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const aboutTitleSize = await page.locator(".about-hero h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(aboutTitleSize).toBeLessThanOrEqual(43);
    await expect(page.locator(".about-purpose-grid")).toBeVisible();
    await expect(page.locator(".about-process-list")).toBeVisible();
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
      "Civil construction and remodelling",
      "Facilities maintenance",
      "Technical procurement and supply",
      "Business support services",
    ]);
  });

  test("English About page presents the institutional profile, working method and registered identity", async ({ page }) => {
    await page.goto("/en/about/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".about-hero h1")).toContainText(/Civil construction, facilities maintenance and procurement/);
    await expect(page.locator(".about-lead").first()).toContainText(/HMATIAS is an Angolan service company delivering civil construction and remodelling/i);
    await expect(page.getByRole("heading", { name: "Before quoting, we confirm what the work includes." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What we confirm before proceeding." })).toBeVisible();
    await expect(page.locator(".about-purpose-card")).toHaveCount(3);
    await expect(page.locator(".about-purpose-dark")).toContainText("SCOPE");
    await expect(page.locator(".about-purpose-card").nth(1)).toContainText("RESOURCES AND TIMING");
    await expect(page.locator(".about-values-card li")).toHaveCount(4);

    const processCards = page.locator(".about-process-list article");
    await expect(processCards).toHaveCount(4);
    await expect(processCards).toContainText([
      "Describe",
      "Check availability",
      "Send a quotation",
      "Complete the work or delivery",
    ]);

    await expect(page.getByRole("heading", { name: "A registered and contactable company." })).toBeVisible();
    const registeredProfile = page.locator(".about-profile-data");
    await expect(registeredProfile).toContainText("HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA");
    for (const fact of ["12 July 2023", "5001578065", "24.094-23", "Rua A, Casa n.º 31, Bairro 1.º de Maio"]) {
      await expect(registeredProfile).toContainText(fact);
    }
    const institutionalContact = registeredProfile.locator('a[href^="mailto:"]');
    await expect(institutionalContact).toHaveCount(1);
    await expect(institutionalContact).toBeVisible();
    await expect(registeredProfile.locator(":scope > div")).toHaveCount(6);
    await expect(page.locator(".about-service-card")).toHaveCount(4);
    await expect(page.locator(".about-story-visual img[alt]")).toHaveCount(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const aboutTitleSize = await page.locator(".about-hero h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(aboutTitleSize).toBeLessThanOrEqual(43);
    await expect(page.locator(".about-purpose-grid")).toBeVisible();
    await expect(page.locator(".about-process-list")).toBeVisible();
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
    await expect(page.locator(".identity-certifications")).toContainText("implementation is in progress");
    await expect(page.locator(".credibility-mpme")).toHaveCount(0);
    await expect(page.locator("main img")).toHaveCount(0);
  });


  test("Credibilidade PT apresenta evidência empresarial, dossier e qualidade em implementação", async ({ page }) => {
    await page.goto("/credibilidade/");
    await expect(page.locator(".identity-certifications")).toContainText("3451/2026");
    await expect(page.locator(".identity-certifications")).toContainText("em curso");
    await expect(page.locator(".credibility-mpme")).toHaveCount(0);
    await expect(page.locator(".credibility-limits-text p")).toHaveCount(3);

    await expect(page.locator(".credibility-hero-actions")).toBeVisible();
    const dossierLink = page.locator(".credibility-hero-actions").getByRole("link", { name: "Solicitar dossier institucional", exact: true });
    await expect(dossierLink).toHaveCount(1);
    await expect(dossierLink).toHaveAttribute("href", /^mailto:/);
    const evidenceCards = page.locator(".credibility-proof-strip article");
    await expect(evidenceCards).toHaveCount(4);
    await expect(evidenceCards.nth(0)).toContainText("NIF e registo comercial");
    await expect(evidenceCards.nth(1)).toContainText("3451/2026");
    await expect(evidenceCards.nth(2)).toContainText("certificação ainda não emitida");
    await expect(evidenceCards.nth(3)).toContainText("requisitos de cada comprador");

    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
  });

  test("Integrated Yard preserves preliminary-study status and does not present unapproved plans as final", async ({ page }) => {
    await page.goto("/estaleiro/");
    await expect(page).toHaveTitle(/Estaleiro Integrado HMATIAS/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Estaleiro Integrado HMATIAS");
    await expect(page.locator(".yard-facts")).toContainText("1.200 m²");
    await expect(page.locator(".yard-facts")).toContainText("40 × 30 m");
    await expect(page.locator(".yard-facts")).toContainText("Em revisão");
    await expect(page.getByRole("heading", { name: "Estudo preliminar de implantação." })).toBeVisible();
    await expect(page.locator(".yard-disclaimer")).toContainText("não são apresentados desenhos anteriores como plantas definitivas de execução");
    await expect(page.locator(".yard-plan-card, .yard-plan-image, a[href*='planta-integral']")).toHaveCount(0);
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

  test("HMATIAS Clean exposes its catalogue and preserves a preview-safe manual handoff", async ({ page }) => {
    const leadPosts: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/website-leads")) leadPosts.push(request.method() + " " + request.url());
    });
    await page.goto("/clean/");
    await expect(page.locator('script[src^="/website-lead-client.js"]')).toHaveCount(1);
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
    expect(leadPosts, "Preview must never write real customer details to the lead API").toEqual([]);
  });

  test("HMATIAS Clean English page keeps language and product catalogue", async ({ page }) => {
    await page.goto("/en/clean/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Cleaning and hygiene products/);
    await expect(page.locator("#clean-catalog-count")).toHaveText("100 products");
    await expect(page.locator(".clean-catalog-item")).toHaveCount(100);
    await expect(page.locator(".language-switch")).toHaveAttribute("href", "/clean/");
    await expect(page.getByText(/Automatic registration is confirmed only when the platform returns a reference/)).toBeVisible();
  });

  test("specialist service pages prefill the SOURCE AO request category and description", async ({ page }) => {
    const pages = [
      ["/coberturas-industriais/", /Coberturas industriais: avaliação/, "construction", "Coberturas industriais: avaliação, reparação e manutenção."],
      ["/limpeza-pos-obra/", /Limpeza pós-obra para espaços empresariais/, "cleaning-facilities", "Limpeza pós-obra para espaços empresariais."],
      ["/fornecimento-de-epi-e-fardamento/", /Fornecimento de equipamento de proteção individual \(EPI\) e fardamento/, "industrial-supply", "Fornecimento de equipamento de proteção individual (EPI) e fardamento para empresas."],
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
      ["/en/ppe-workwear/", /Personal protective equipment \(PPE\) and workwear supply/, "/fornecimento-de-epi-e-fardamento/", "industrial-supply", "Personal protective equipment (PPE) and workwear supply for businesses."],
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

  test("institutional brochure discloses MPME status and ISO implementation accurately in both languages", async ({ page }) => {
    const routes = [
      {
        path: "/brochura-institucional/",
        language: "pt-AO",
        certificate: /Certificado n\.º 3451\/2026, emitido em 16 de Novembro de 2026/i,
        quality: /Implementação do Sistema de Gestão da Qualidade em curso\. A certificação ainda não foi emitida/i
      },
      {
        path: "/en/company-brochure/",
        language: "en",
        certificate: /Certificate No\. 3451\/2026, issued on 16 November 2026/i,
        quality: /Quality Management System implementation is in progress\. Certification has not been issued/i
      }
    ] as const;

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator(".brochure-sheet")).toHaveCount(4);
      const disclosures = page.locator(".brochure-note");
      await expect(disclosures).toHaveCount(2);
      await expect(disclosures.nth(0)).toContainText(route.certificate);
      await expect(disclosures.nth(1)).toContainText(route.quality);
    }
  });

  test("Facilities visual evidence is equivalent in Portuguese and English and links to the full archive", async ({ page }) => {
    const routes = [
      {
        path: "/facilities/",
        language: "pt-AO",
        titles: ["Intervenção em cobertura metálica", "Circulação e acabamento interior", "Instalações técnicas embutidas"],
        archiveHref: "/catalogo-obras/#obras",
        archiveName: /Consultar o catálogo de obras e intervenções/
      },
      {
        path: "/en/facilities/",
        language: "en",
        titles: ["Profiled roof sheets", "Circulation and interior finishes", "Embedded service points"],
        archiveHref: "/en/works-catalogue/#works",
        archiveName: /View the works and interventions catalogue/
      }
    ] as const;

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      const cards = page.locator(".construction-work-grid .construction-work-card");
      await expect(cards).toHaveCount(3);
      for (const title of route.titles) {
        await expect(cards.filter({ hasText: title })).toBeVisible();
      }
      const archiveLink = page.getByRole("link", { name: route.archiveName });
      await expect(archiveLink).toHaveAttribute("href", route.archiveHref);
    }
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
    // This test runs 15 full-page axe scans in one browser project; keep its aggregate timeout separate from the default per-test budget.
    test.setTimeout(120_000);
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
        categoryLabels: ["Ferramentas diamantadas", "Tubos e perfis metálicos", "Chapas metálicas perfiladas para cobertura", "Perfis metálicos e logística", "Equipamento de proteção individual (EPI) e vestuário profissional", "Climatização e material elétrico", "Fornecimento industrial"],
        ppeLabel: /EPI e fardamento/,
        specialistRoute: "/fornecimento-de-epi-e-fardamento/",
      },
      {
        route: "/en/supply/",
        productName: /Diamond cutting, drilling and grinding tools/,
        diamondPdf: "/catalogos/hmatias-diamond-tools-2026.pdf",
        diamondLabel: "Diamond tools",
        categoryLabels: ["Diamond tools", "Pipes and metal profiles", "Profiled metal roofing sheets", "Metal profiles and logistics", "Personal protective equipment (PPE) and workwear", "Air conditioning and electrical components", "Industrial supply"],
        ppeLabel: /PPE and workwear/,
        specialistRoute: "/en/ppe-workwear/",
      },
    ];
    for (const item of cases) {
      await page.goto(item.route);
      await expect(page.locator("#supplyQuoteCart")).toBeHidden();
      await expect(page.locator("[data-quick-rfq-form]")).toBeVisible();
      await expect(page.locator("#quick-rfq-category option[value='construction']")).toHaveCount(1);
      await expect(page.locator("[data-quick-rfq-whatsapp]")).toBeVisible();
      await expect(page.locator(".supply-product-add").first()).toBeVisible();
      const productGrid = page.locator(".supply-product-grid");
      const diamondProduct = productGrid.locator(".supply-product-card").filter({ hasText: item.productName }).first();
      await expect(diamondProduct).toBeVisible();
      await expect(diamondProduct.getByRole("heading", { level: 3 })).toContainText(item.productName);
      const productQuote = diamondProduct.getByRole("link", { name: /Pedir cotação|Request a quote/ });
      await expect(productQuote).toHaveAttribute("href", /smart-rfq\/\?from=supply&item=item-diamond-tools/);
      await expect(page.locator(".supply-category-tile")).toHaveCount(7);
      const roofingTile = page.locator(".supply-category-tile").filter({ hasText: item.route === "/supply/" ? "Chapas metálicas perfiladas para cobertura" : "Profiled metal roofing sheets" });
      expect(await roofingTile.getAttribute("href")).toContain("smart-rfq/?from=supply&category=construction&request=");
      for (const label of item.categoryLabels) {
        await expect(page.locator(".supply-category-tile").filter({ hasText: label })).toBeVisible();
      }
      await expect(page.locator(".supply-source-bridge, .supply-process-section")).toHaveCount(0);
      await expect(page.locator(".supply-product-visual")).toHaveCount(3);
      await expect(page.locator(".supply-product-visual img")).toHaveCount(3);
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
      expect(visibleText).not.toMatch(/(^|[^\p{L}\p{N}_])(?:MAT|ELE|EQP|IND)(?=$|[^\p{L}\p{N}_])/iu);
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
