import { expect, test } from "@playwright/test";

const contactRoutes = [
  { route: "/", language: "pt", service: "Aquisição e fornecimento", previewMessage: "Ambiente de pré-visualização" },
  { route: "/contacto/", language: "pt", service: "Aquisição e fornecimento", previewMessage: "Ambiente de pré-visualização" },
  { route: "/en/", language: "en", service: "Supply & Procurement", previewMessage: "Preview environment" },
  { route: "/en/contact/", language: "en", service: "Supply & Procurement", previewMessage: "Preview environment" },
];

test.describe("HMATIAS general contact intake", () => {
  test("homepage quotation CTA scrolls to the contact form in the same page", async ({ page }) => {
    await page.goto("/");
    const portugueseCta = page.locator(".header-cta");
    await expect(portugueseCta).toHaveAttribute("href", "#contacto");
    await portugueseCta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/#contacto$/);
    await expect(page.locator("#contactForm")).toBeVisible();

    await page.goto("/en/");
    const englishCta = page.locator(".header-cta");
    await expect(englishCta).toHaveAttribute("href", "#contact");
    await englishCta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contactForm")).toBeVisible();
  });
  for (const entry of contactRoutes) {
    test(entry.route + " exposes a complete, preview-safe contact form", async ({ page }) => {
      const intakeRequests: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("/api/website-leads")) intakeRequests.push(request.method() + " " + request.url());
      });

      await page.goto(entry.route);
      const form = page.locator("#contactForm");
      await expect(form).toBeVisible();
      const expectedFormHeading = entry.route === "/contacto/" || entry.route === "/en/contact/" ? "h2" : "h3";
      const otherFormHeading = expectedFormHeading === "h2" ? "h3" : "h2";
      const contactPanel = page.locator("[data-hm-contact-panel]");
      await expect(contactPanel.locator(".hm-contact-panel-heading " + expectedFormHeading)).toHaveCount(1);
      await expect(contactPanel.locator(".hm-contact-panel-heading " + otherFormHeading)).toHaveCount(0);
      await expect(form.locator("#hm-contact-name")).toBeVisible();
      await expect(form.locator("#hm-contact-phone")).toBeVisible();
      await expect(form.locator("#hm-contact-service")).toBeVisible();
      await expect(form.locator("#hm-contact-location")).toBeVisible();
      await expect(form.locator("#hm-contact-details")).toBeVisible();
      await expect(form.locator("#hm-contact-consent")).toHaveCount(1);
      await expect(form.locator("#hm-contact-consent")).toHaveAttribute("required", "");
      await expect(form.locator('button[type="submit"]')).toBeEnabled();

      await form.locator("#hm-contact-name").fill("Teste Auditoria");
      await form.locator("#hm-contact-company").fill("Empresa de Teste");
      await form.locator("#hm-contact-email").fill("teste@example.com");
      await form.locator("#hm-contact-phone").fill("+244900000000");
      await form.locator("#hm-contact-service").selectOption({ label: entry.service });
      // Supply is the selected service on these routes, so complete its conditional mandatory fields.
      await form.locator("#hm-contact-supply-item").fill("Material de teste para validação");
      await form.locator("#hm-contact-supply-quantity").fill("2");
      await form.locator("#hm-contact-supply-unit").selectOption("unit");
      await form.locator("#hm-contact-supply-specification").fill("Especificação de teste; não enviar para produção.");
      await form.locator("#hm-contact-location").fill("Viana, Luanda");
      await form.locator("#hm-contact-details").fill("Teste técnico — não enviar. Validar formulário e percurso de contacto.");
      await form.locator("#hm-contact-consent").check();
      await form.locator('button[type="submit"]').click();

      await expect(form.locator("[data-hmatias-fallback-status]")).toBeVisible();
      await expect(form.locator("[data-hmatias-fallback-status]")).toContainText(entry.previewMessage);
      expect(intakeRequests, "Preview builds must never call the production lead API").toEqual([]);
    });
  }

  test("Business Services CTA preselects the correct service on the contact page", async ({ page }) => {
    await page.goto("/business-services/");
    const cta = page.locator(".business-hero .button");
    await expect(cta).toHaveAttribute("href", "/contacto/?service=business");
    await cta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/\/contacto\/\?service=business/);
    await expect(page.locator("#hm-contact-service")).toHaveValue("Serviços empresariais");

    await page.goto("/en/business-services/");
    const englishCta = page.locator(".business-hero .button");
    await expect(englishCta).toHaveAttribute("href", "/en/contact/?service=business");
    await englishCta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/\/en\/contact\/\?service=business/);
    await expect(page.locator("#hm-contact-service")).toHaveValue("Business support services");
  });
  test("header quotation CTA opens the local contact page in the same tab", async ({ page }) => {
    await page.goto("/supply/");
    const portugueseCta = page.locator(".header-cta");
    await expect(portugueseCta).toHaveAttribute("href", "/contacto/");
    await expect(portugueseCta).not.toHaveAttribute("target", "_blank");
    await portugueseCta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/\/contacto\/$/);
    await expect(page.locator("#contactForm")).toBeVisible();
    await expect(page.locator(".header-cta")).toHaveAttribute("href", "#contacto");

    await page.goto("/en/supply/");
    const englishCta = page.locator(".header-cta");
    await expect(englishCta).toHaveAttribute("href", "/en/contact/");
    await expect(englishCta).not.toHaveAttribute("target", "_blank");
    await englishCta.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page).toHaveURL(/\/en\/contact\/$/);
    await expect(page.locator("#contactForm")).toBeVisible();
    await expect(page.locator(".header-cta")).toHaveAttribute("href", "#contact");
  });
  test("manual fallback routes supply and general requests to the correct inbox", async ({ page }) => {
    await page.route("**/website-lead-intake.js*", (route) => route.abort());
    await page.goto("/");
    const panel = page.locator("[data-hm-contact-panel]");
    await panel.evaluate((node) => { (node as HTMLElement).dataset.preview = "false"; });
    const form = page.locator("#contactForm");

    await form.locator("#hm-contact-name").fill("Teste de encaminhamento");
    await form.locator("#hm-contact-company").fill("Empresa de Teste");
    await form.locator("#hm-contact-email").fill("teste@example.com");
    await form.locator("#hm-contact-phone").fill("+244900000000");
    await form.locator("#hm-contact-service").selectOption({ label: "Aquisição e fornecimento" });
    await form.locator("#hm-contact-supply-item").fill("Perfil tubular de aço");
    await form.locator("#hm-contact-supply-quantity").fill("12");
    await form.locator("#hm-contact-supply-unit").selectOption("unit");
    await form.locator("#hm-contact-supply-specification").fill("Aço S235JR, secção 40 × 40 mm.");
    await form.locator("#hm-contact-location").fill("Viana, Luanda");
    await form.locator("#hm-contact-details").fill("Pedido de cotação para material de construção.");
    await form.locator("#hm-contact-consent").check();
    await form.locator('button[type="submit"]').click();
    const supplyEmail = page.locator('[data-hm-contact-fallback-actions] a[href^="mailto:"]');
    await expect(supplyEmail).toHaveAttribute("href", /^mailto:info@comercialhmatiasps\.com/);

    await page.goto("/");
    const generalPanel = page.locator("[data-hm-contact-panel]");
    await generalPanel.evaluate((node) => { (node as HTMLElement).dataset.preview = "false"; });
    const generalForm = page.locator("#contactForm");
    await generalForm.locator("#hm-contact-name").fill("Teste de encaminhamento");
    await generalForm.locator("#hm-contact-phone").fill("+244900000000");
    await generalForm.locator("#hm-contact-service").selectOption({ label: "Construção civil e remodelação" });
    await generalForm.locator("#hm-contact-location").fill("Viana, Luanda");
    await generalForm.locator("#hm-contact-details").fill("Pedido geral de avaliação de obra.");
    await generalForm.locator("#hm-contact-consent").check();
    await generalForm.locator('button[type="submit"]').click();
    const generalEmail = page.locator('[data-hm-contact-fallback-actions] a[href^="mailto:"]');
    await expect(generalEmail).toHaveAttribute("href", /^mailto:geral@comercialhmatiasps\.com/);
  });

  test("homepage reveals structured supply fields only for technical supply requests", async ({ page }) => {
    const languages = [
      {
        route: "/",
        service: "Aquisição e fornecimento",
        otherService: "Construção civil e remodelação"
      },
      {
        route: "/en/",
        service: "Supply & Procurement",
        otherService: "Civil construction and remodelling"
      }
    ];

    for (const entry of languages) {
      await page.goto(entry.route);
      const form = page.locator("#contactForm");
      const supplyFields = form.locator("[data-hm-supply-fields]");
      const item = form.locator("#hm-contact-supply-item");
      const quantity = form.locator("#hm-contact-supply-quantity");
      const unit = form.locator("#hm-contact-supply-unit");
      const specification = form.locator("#hm-contact-supply-specification");

      await expect(supplyFields).toBeHidden();
      await expect(item).toBeDisabled();

      await form.locator("#hm-contact-service").selectOption({ label: entry.service });
      await expect(supplyFields).toBeVisible();
      await expect(item).toHaveAttribute("required", "");
      await expect(quantity).toHaveAttribute("required", "");
      await expect(unit).toHaveAttribute("required", "");
      await expect(specification).toHaveAttribute("required", "");
      await expect(item).toBeEnabled();

      await item.fill("Perfil tubular de aço");
      await form.locator("#hm-contact-supply-reference").fill("S235JR · 40 × 40 mm");
      await quantity.fill("120");
      await unit.selectOption("unit");
      await specification.fill("Aço estrutural S235JR, secção 40 × 40 mm.");

      await form.locator("#hm-contact-service").selectOption({ label: entry.otherService });
      await expect(supplyFields).toBeHidden();
      await expect(item).toBeDisabled();
    }
  });


});
