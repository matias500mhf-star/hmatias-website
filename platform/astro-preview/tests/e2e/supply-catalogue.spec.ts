import { expect, test } from "@playwright/test";

const routes = [
  {
    path: "/supply/",
    language: "pt-AO",
    quotationPath: "/source-ao/smart-rfq/",
  },
  {
    path: "/en/supply/",
    language: "en",
    quotationPath: "/en/source-ao/smart-rfq/",
  },
];

test.describe("HMATIAS Supply catalogue search", () => {
  for (const route of routes) {
    test(`multi-term product search works in ${route.language}`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));

      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator("#supplySearchInput")).toBeVisible();

      const featuredCards = page.locator("#supplyProductGrid article");
      await expect(featuredCards).toHaveCount(6);
      await expect(featuredCards.nth(0).locator(".supply-product-visual img")).toHaveAttribute(
        "alt",
        /Carbodiam PANTERA/
      );
      await expect(featuredCards.nth(1).locator(".supply-product-visual img")).toHaveAttribute(
        "alt",
        /Carbodiam INCISOR/
      );

      // The terms are deliberately separated in the source catalogue.
      // Search must match both the factory reference and product family.
      await page.locator("#supplySearchInput").fill("9193 PANTERA");

      const product = page
        .locator("#supplyProductGrid article")
        .filter({ hasText: "9193" })
        .filter({ hasText: "PANTERA" })
        .first();

      await expect(product).toBeVisible();
      await expect(product).toContainText("PANTERA");
      const quotationLink = product.locator("a.supply-product-cta");
      await expect(quotationLink).toBeVisible();

      const href = await quotationLink.getAttribute("href");
      expect(href).toBeTruthy();
      const quotationUrl = new URL(href!, "https://preview.example");
      expect(quotationUrl.pathname).toBe(route.quotationPath);
      expect(quotationUrl.searchParams.get("item")).toBe("item-carbodiam-pantera-115");
      expect(quotationUrl.searchParams.get("quantity")).toBeNull();

      expect(pageErrors).toEqual([]);
    });
  }

  for (const route of routes) {
    test(`quick quotation bar passes request details to Smart RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      await page.locator("#quick-rfq-category").selectOption("construction");
      await page.locator("#quick-rfq-item").fill("Perfis IPE 200");
      await page.locator("#quick-rfq-quantity").fill("20");
      await page.locator("#quick-rfq-unit").selectOption("un");
      await page.locator("#quick-rfq-location").fill("Viana, Luanda");

      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        page.locator("[data-quick-rfq-form] button[type=submit]").click()
      ]);

      const destination = new URL(page.url());
      expect(destination.searchParams.get("from")).toBe("supply");
      expect(destination.searchParams.get("category")).toBe("construction");
      expect(destination.searchParams.get("request")).toBe("Perfis IPE 200");
      expect(destination.searchParams.get("quantity")).toBe("20");
      expect(destination.searchParams.get("unit")).toBe("un");
      expect(destination.searchParams.get("location")).toBe("Viana, Luanda");

      await expect(page.locator(".item-category").first()).toHaveValue("construction");
      await expect(page.locator(".item-description").first()).toHaveValue("Perfis IPE 200");
      await expect(page.locator(".item-quantity").first()).toHaveValue("20");
      await expect(page.locator(".item-unit").first()).toHaveValue("un");
      await expect(page.locator("#rfqLocation")).toHaveValue("Viana, Luanda");
    });

    test(`WhatsApp handoff includes the completed request in ${route.language}`, async ({ page }) => {
      await page.addInitScript(() => {
        const openedUrls: string[] = [];
        Object.defineProperty(window, "__hmatiasOpenedUrls", { value: openedUrls });
        window.open = ((url?: string | URL) => {
          openedUrls.push(String(url ?? ""));
          return null;
        }) as typeof window.open;
      });
      await page.goto(route.path);
      await page.locator("#quick-rfq-category").selectOption("construction");
      await page.locator("#quick-rfq-item").fill("Chapas perfiladas");
      await page.locator("#quick-rfq-quantity").fill("50");
      await page.locator("#quick-rfq-unit").selectOption("m²");
      await page.locator("#quick-rfq-location").fill("Benguela, Lobito");

      await page.locator("[data-quick-rfq-whatsapp]").click();
      const openedUrls = await page.evaluate(() =>
        (window as Window & { __hmatiasOpenedUrls?: string[] }).__hmatiasOpenedUrls || []
      );
      expect(openedUrls).toHaveLength(1);
      const whatsappUrl = new URL(openedUrls[0]);
      expect(["wa.me", "api.whatsapp.com"].includes(whatsappUrl.hostname)).toBe(true);
      const message = whatsappUrl.searchParams.get("text") || "";
      expect(message).toContain(route.language === "en" ? "Construction materials" : "Materiais de construção");
      expect(message).toContain("Chapas perfiladas");
      expect(message).toContain("50 m²");
      expect(message).toContain("Benguela, Lobito");
    });
  }

  for (const route of routes) {
    test(`catalogue selection creates a real multi-item RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      await page.locator("#supplySearchInput").fill("9193 PANTERA");
      await page.locator('[data-supply-add-item="item-carbodiam-pantera-115"]').click();
      await expect(page.locator("#supplyQuoteCart")).toBeVisible();
      await expect(page.locator("#supplyQuoteCartCount")).toContainText("1 / 20");

      await page.locator("#supplySearchInput").fill(route.language === "en" ? "PPE workplace safety" : "EPI segurança profissional");
      await page.locator('[data-supply-add-item="item-ppe-workplace-safety"]').click();
      await expect(page.locator("#supplyQuoteCartCount")).toContainText("2 / 20");

      const destinationHref = await page.locator("#supplyQuotePrepare").getAttribute("href");
      expect(destinationHref).toBeTruthy();
      const destination = new URL(destinationHref!, "https://preview.example");
      expect(destination.pathname).toBe(route.quotationPath);
      expect(destination.searchParams.get("from")).toBe("supply");
      const items = JSON.parse(destination.searchParams.get("items") || "[]");
      expect(items.map((item: { catalog_item_id: string; category: string }) => ({
        catalog_item_id: item.catalog_item_id,
        category: item.category
      }))).toEqual([
        { catalog_item_id: "item-carbodiam-pantera-115", category: "diamond-tools" },
        { catalog_item_id: "item-ppe-workplace-safety", category: "industrial-supply" }
      ]);
      expect(items).toHaveLength(2);
      expect(items.every((item: Record<string, unknown>) => Object.keys(item).sort().join(",") === "catalog_item_id,category")).toBe(true);

      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        page.locator("#supplyQuotePrepare").click()
      ]);
      await expect(page.locator(".rfq-item")).toHaveCount(2);
      await expect(page.locator(".rfq-item").nth(0).locator(".item-category")).toHaveValue("diamond-tools");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-product")).toHaveValue("item-carbodiam-pantera-115");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-description")).toHaveValue(/PANTERA/);
      await expect(page.locator(".rfq-item").nth(0).locator(".item-quantity")).toHaveValue("");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-category")).toHaveValue("industrial-supply");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-product")).toHaveValue("item-ppe-workplace-safety");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-description")).toHaveValue(/EPI|PPE/);
      await expect(page.locator(".rfq-item").nth(1).locator(".item-quantity")).toHaveValue("");

      // The multi-item request is completed with customer-confirmed values.
      await page.locator(".rfq-item").nth(0).locator(".item-quantity").fill("20");
      await page.locator(".rfq-item").nth(0).locator(".item-unit").selectOption("un");
      await page.locator(".rfq-item").nth(0).locator(".item-specification").fill("Ø115 mm; confirmar furo e aplicação.");
      await page.locator(".rfq-item").nth(1).locator(".item-quantity").fill("250");
      await page.locator(".rfq-item").nth(1).locator(".item-unit").selectOption("par");
      await page.locator(".rfq-item").nth(1).locator(".item-specification").fill("Tamanhos e classe de protecção a confirmar.");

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
      expect(message).toContain("250 par");
      expect(message).toContain("Viana, Luanda");
      expect(message).toContain("Contacto de teste HMATIAS");
      expect(registrationRequests).toEqual([]);
      const whatsappLink = result.getByRole("link", { name: /Abrir WhatsApp com o pedido|Open WhatsApp with the request/ });
      await expect(whatsappLink).toHaveAttribute("href", /^https:\/\/wa\.me\/244948806673\?text=/);
    });
  }

  test("product search ignores accents and punctuation", async ({ page }) => {
    await page.goto("/supply/");
    await page.locator("#supplySearchInput").fill("ferramentas perfuracao");
    await expect(
      page.locator("#supplyProductGrid article").filter({
        hasText: "Ferramentas diamantadas para corte, perfuração e desbaste",
      }).first()
    ).toBeVisible();
  });

  for (const route of routes) {
    test(`roofing sheets shortcut prepares a categorised RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      const tile = page.locator(".supply-category-tile").filter({
        hasText: route.language === "en" ? "Profiled metal roofing sheets" : "Chapas metálicas perfiladas"
      });
      const tileHref = await tile.getAttribute("href");
      expect(tileHref).toContain("smart-rfq/?from=supply&category=construction&request=");
      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        tile.click()
      ]);
      await expect(page.locator(".rfq-item .item-category")).toHaveValue("construction");
      await expect(page.locator(".rfq-item .item-description")).toHaveValue(
        route.language === "en" ? /Profiled metal roofing sheets/ : /Chapas metálicas perfiladas/
      );
      await expect(page.locator(".rfq-item .item-quantity")).toHaveValue("");
    });
  }

  test("category filters and search can be combined", async ({ page }) => {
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
  for (const route of routes) {
    test(`industrial supply shortcuts return catalogue results in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
      const query = route.language === "en" ? "industrial supplies" : "fornecimento industrial";
      const shortcut = page.locator(`[data-supply-search="${query}"]`).first();
      await expect(shortcut).toBeVisible();
      await shortcut.click();
      await expect(page.locator("#supplySearchInput")).toHaveValue(query);
      await expect(page.locator("#supplyEmptyResults")).toBeHidden();
      await expect(page.locator("#supplyProductGrid article").first()).toBeVisible();
    });
  }
  test("Portuguese HVAC category uses the canonical catalogue identifier", async ({ page }) => {
    await page.goto("/supply/");
    const category = page.locator('[data-category-filter="hvac-electrical"]');
    await expect(category).toBeVisible();
    await expect(category).toContainText("Climatização e material elétrico");
    await page.locator("#quick-rfq-category").selectOption("hvac-electrical");
    await page.locator("#quick-rfq-item").fill("Unidade de ar condicionado 24.000 BTU");
    await page.locator("#quick-rfq-quantity").fill("4");
    await page.locator("#quick-rfq-unit").selectOption("un");
    await page.locator("#quick-rfq-location").fill("Viana, Luanda");
    await Promise.all([
      page.waitForURL(url => url.pathname === "/source-ao/smart-rfq/"),
      page.locator("[data-quick-rfq-form] button[type=submit]").click()
    ]);
    const destination = new URL(page.url());
    expect(destination.searchParams.get("category")).toBe("hvac-electrical");
    await expect(page.locator(".rfq-item .item-category").first()).toHaveValue("hvac-electrical");
  });

  test("Portuguese Supply shows technical data parsed from exact manufacturer references", async ({ page }) => {
    await page.goto("/supply/");
    await page.locator("#supplySearchInput").fill("15454");
    const product = page.locator("#supplyProductGrid article").filter({ hasText: "15454" }).first();
    await expect(product).toBeVisible();
    await expect(product.locator(".supply-product-spec")).toContainText("Referência do fabricante: 15454.");
    await expect(product.locator(".supply-product-spec")).toContainText("Diâmetro: Ø350 mm.");
    await expect(product.locator(".supply-product-spec")).toContainText("Furo: 25.4 mm.");
    const quotation = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", "https://preview.example");
    expect(quotation.searchParams.get("specification")).toContain("Furo: 25.4 mm.");
    await Promise.all([
      page.waitForURL(url => url.pathname === "/source-ao/smart-rfq/"),
      product.locator("a.supply-product-cta").click()
    ]);
    await expect(page.locator(".rfq-item .item-specification").first()).toHaveValue(/Furo: 25\.4 mm\./);
    await expect(page.locator(".rfq-item .item-description").first()).toHaveValue(/15454/);
  });

});