import { expect, test } from "@playwright/test";

const routes = [
  { path: "/supply/", language: "pt-AO", quotationPath: "/source-ao/smart-rfq/" },
  { path: "/en/supply/", language: "en", quotationPath: "/en/source-ao/smart-rfq/" },
];

test.describe("HMATIAS Supply catalogue search", () => {
  for (const route of routes) {
    test(`multi-term product search works in ${route.language}`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", error => pageErrors.push(error.message));

      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator("#supplySearchInput")).toBeVisible();

      const featuredCards = page.locator("#supplyProductGrid article");
      await expect(featuredCards).toHaveCount(6);
      await expect(page.locator("#supplyResultsCount")).toHaveText(
        route.language === "en"
          ? "6 of 108 references · featured items first"
          : "6 de 108 referências · em destaque"
      );
      await expect(featuredCards.nth(0).locator(".supply-product-visual img"))
        .toHaveAttribute("alt", /Carbodiam PANTERA/);
      await expect(featuredCards.nth(1).locator(".supply-product-visual img"))
        .toHaveAttribute("alt", /Carbodiam INCISOR/);

      await page.locator("#supplySearchInput").fill("9193 PANTERA");
      const product = page.locator("#supplyProductGrid article").filter({ hasText: "9193" }).first();
      await expect(product).toBeVisible();
      await expect(product.getByRole("heading", { level: 3 })).toContainText("PANTERA");

      const quotationUrl = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", page.url());
      expect(quotationUrl.pathname).toBe(route.quotationPath);
      expect(quotationUrl.searchParams.get("item")).toBe("item-carbodiam-pantera-115");
      expect(quotationUrl.searchParams.get("quantity")).toBeNull();
      expect(pageErrors).toEqual([]);
    });

    test(`supply family opens a prefilled Smart RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      const firstFamily = page.locator(".supply-family-card").first();
      const familyHref = new URL(await firstFamily.getAttribute("href") || "", page.url());
      expect(familyHref.pathname).toBe(route.quotationPath);
      expect(familyHref.searchParams.get("category")).toBe("construction");

      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        firstFamily.click()
      ]);
      const destination = new URL(page.url());
      expect(destination.searchParams.get("from")).toBe("supply");
      expect(destination.searchParams.get("category")).toBe("construction");
      await expect(page.locator(".rfq-item .item-description").first())
        .toHaveValue(route.language === "en" ? /Construction materials and finishes/ : /Materiais de construção e acabamentos/);
      await expect(page.locator(".rfq-item .item-quantity").first()).toHaveValue("");
    });

    test(`Supply page exposes its WhatsApp information route in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page.locator(".supply-hero-actions .supply-text-link"))
        .toHaveAttribute("href", /^https:\/\/wa\.me\/244948806673/);
    });

    test(`catalogue selection creates a multi-item RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      await page.locator("#supplySearchInput").fill("9193 PANTERA");
      await page.locator('[data-supply-add-item="item-carbodiam-pantera-115"]').click();
      await expect(page.locator("#supplyQuoteCart")).toBeVisible();
      await expect(page.locator("#supplyQuoteCartCount")).toContainText("1 / 20");

      await page.locator("#supplySearchInput").fill("WEKA TS40");
      await page.locator('[data-supply-add-item="item-weka-ts40"]').click();
      await expect(page.locator("#supplyQuoteCartCount")).toContainText("2 / 20");

      const destinationHref = await page.locator("#supplyQuotePrepare").getAttribute("href");
      expect(destinationHref).toBeTruthy();
      const destination = new URL(destinationHref!, page.url());
      expect(destination.pathname).toBe(route.quotationPath);
      expect(destination.searchParams.get("from")).toBe("supply");
      expect(JSON.parse(destination.searchParams.get("items") || "[]")).toEqual([
        { catalog_item_id: "item-carbodiam-pantera-115", category: "diamond-tools" },
        { catalog_item_id: "item-weka-ts40", category: "tools-equipment" }
      ]);

      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        page.locator("#supplyQuotePrepare").click()
      ]);
      await expect(page.locator(".rfq-item")).toHaveCount(2);
      await expect(page.locator(".rfq-item").nth(0).locator(".item-category")).toHaveValue("diamond-tools");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-product")).toHaveValue("item-carbodiam-pantera-115");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-description")).toHaveValue(/PANTERA/);
      await expect(page.locator(".rfq-item").nth(0).locator(".item-quantity")).toHaveValue("");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-category")).toHaveValue("tools-equipment");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-product")).toHaveValue("item-weka-ts40");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-description")).toHaveValue(/WEKA TS40/);

      await page.locator(".rfq-item").nth(0).locator(".item-quantity").fill("20");
      await page.locator(".rfq-item").nth(0).locator(".item-unit").selectOption("un");
      await page.locator(".rfq-item").nth(1).locator(".item-quantity").fill("1");
      await page.locator(".rfq-item").nth(1).locator(".item-unit").selectOption("un");
      await page.locator("#rfqNext").click();
      await page.locator("#rfqLocation").fill("Viana, Luanda");
      await page.locator("#rfqSector").selectOption("industrial_mro");
      await page.locator("#rfqNext").click();
      await page.locator("#rfqName").fill("Contacto de teste HMATIAS");
      await page.locator("#rfqCompany").fill("Empresa de Teste HMATIAS");
      await page.locator("#rfqTaxId").fill("1234567890");
      await page.locator("#rfqContact").fill("+244 948 806 673");
      await page.locator("#rfqConsent").check();

      const registrationRequests: string[] = [];
      page.on("request", request => {
        const url = new URL(request.url());
        if (request.method() === "POST" && url.pathname === "/api/sourcing-requests") registrationRequests.push(request.url());
      });
      await page.locator("#rfqSubmit").click();

      const result = page.locator("#rfqResult");
      await expect(result).toBeVisible();
      await expect(result).toContainText(/não foi registado nem guardado|has not been registered or stored/i);
      const message = await result.locator("textarea").inputValue();
      expect(message).toContain("20 un");
      expect(message).toContain("1 un");
      expect(message).toContain("Viana, Luanda");
      expect(message).toContain("Contacto de teste HMATIAS");
      expect(registrationRequests).toEqual([]);
      const whatsappLink = result.getByRole("link", { name: /Abrir WhatsApp com o pedido|Open WhatsApp with the request/ });
      await expect(whatsappLink).toHaveAttribute("href", /^https:\/\/wa\.me\/244948806673\?text=/);
    });
  }

  test("product search ignores accents and punctuation", async ({ page }) => {
    await page.goto("/supply/");
    await page.locator("#supplySearchInput").fill("diametro 15454");
    const product = page.locator("#supplyProductGrid article").filter({ hasText: "15454" }).first();
    await expect(product).toBeVisible();
    await expect(product.locator(".supply-product-spec")).toContainText("Diâmetro: Ø350 mm.");
  });

  test("family search shortcuts filter the catalogue without leaving Supply", async ({ page }) => {
    await page.goto("/supply/");
    const diamondShortcut = page.locator('[data-supply-search="Carbodiam"]').first();
    await expect(diamondShortcut).toBeVisible();
    await diamondShortcut.click();
    await expect(page.locator("#supplySearchInput")).toHaveValue("Carbodiam");
    await expect(page.locator("#supplyEmptyResults")).toBeHidden();
    await expect(page.locator("#supplyProductGrid article").first()).toBeVisible();

    const wekaShortcut = page.locator('[data-supply-search="WEKA"]').first();
    await expect(wekaShortcut).toBeVisible();
    await wekaShortcut.click();
    await expect(page.locator("#supplySearchInput")).toHaveValue("WEKA");
    await expect(page.locator("#supplyEmptyResults")).toBeHidden();
  });

  test("category filters combine with product search", async ({ page }) => {
    await page.goto("/supply/");
    const diamondCategory = page.locator('[data-category-filter="diamond-tools"]');
    await expect(diamondCategory).toBeVisible();
    await diamondCategory.click();
    await page.locator("#supplySearchInput").fill("9193 PANTERA");
    const results = page.locator("#supplyProductGrid article");
    await expect(results).toHaveCount(1);
    await expect(results.first()).toContainText("9193");
    await expect(diamondCategory).toHaveAttribute("aria-pressed", "true");
  });

  test("technical equipment family filter returns WEKA references", async ({ page }) => {
    await page.goto("/supply/");
    const toolsCategory = page.locator('[data-category-filter="tools-equipment"]');
    await expect(toolsCategory).toBeVisible();
    await toolsCategory.click();
    await page.locator("#supplySearchInput").fill("WEKA TS40");
    const product = page.locator("#supplyProductGrid article").filter({ hasText: "WEKA TS40" }).first();
    await expect(product).toBeVisible();
    await expect(product).toContainText("3 700 W");
  });

  test("Portuguese Supply shows exact manufacturer data for reference 15454", async ({ page }) => {
    await page.goto("/supply/");
    await page.locator("#supplySearchInput").fill("15454");
    const product = page.locator("#supplyProductGrid article").filter({ hasText: "15454" }).first();
    await expect(product).toBeVisible();
    await expect(product.locator(".supply-product-spec")).toContainText("Referência do fabricante: 15454.");
    await expect(product.locator(".supply-product-spec")).toContainText("Diâmetro: Ø350 mm.");
    await expect(product.locator(".supply-product-spec")).toContainText("Furo: 25.4 mm.");
    const quotation = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", page.url());
    expect(quotation.searchParams.get("specification")).toContain("Furo: 25.4 mm.");
    await Promise.all([
      page.waitForURL(url => url.pathname === "/source-ao/smart-rfq/"),
      product.locator("a.supply-product-cta").click()
    ]);
    await expect(page.locator(".rfq-item .item-specification").first()).toHaveValue(/Furo: 25\.4 mm\./);
    await expect(page.locator(".rfq-item .item-description").first()).toHaveValue(/15454/);
  });
});
