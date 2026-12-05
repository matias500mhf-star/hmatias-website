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
      await page.goto(route.path);
      await page.locator("#quick-rfq-category").selectOption("construction");
      await page.locator("#quick-rfq-item").fill("Chapas perfiladas");
      await page.locator("#quick-rfq-quantity").fill("50");
      await page.locator("#quick-rfq-unit").selectOption("m²");
      await page.locator("#quick-rfq-location").fill("Benguela, Lobito");

      const popupPromise = page.waitForEvent("popup");
      await page.locator("[data-quick-rfq-whatsapp]").click();
      const popup = await popupPromise;
      const whatsappUrl = new URL(popup.url());
      expect(whatsappUrl.hostname).toBe("wa.me");
      const message = whatsappUrl.searchParams.get("text") || "";
      expect(message).toContain(route.language === "en" ? "Construction materials" : "Materiais de construção");
      expect(message).toContain("Chapas perfiladas");
      expect(message).toContain("50 m²");
      expect(message).toContain("Benguela, Lobito");
      await popup.close();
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
      expect(items[0].description).toContain("PANTERA");
      expect(items[1].description).toMatch(/EPI|PPE/);

      await Promise.all([
        page.waitForURL(url => url.pathname === route.quotationPath),
        page.locator("#supplyQuotePrepare").click()
      ]);
      await expect(page.locator(".rfq-item")).toHaveCount(2);
      await expect(page.locator(".rfq-item").nth(0).locator(".item-category")).toHaveValue("diamond-tools");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-product")).toHaveValue("item-carbodiam-pantera-115");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-description")).toContainText("PANTERA");
      await expect(page.locator(".rfq-item").nth(0).locator(".item-quantity")).toHaveValue("");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-category")).toHaveValue("industrial-supply");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-product")).toHaveValue("item-ppe-workplace-safety");
      await expect(page.locator(".rfq-item").nth(1).locator(".item-description")).toContainText(/EPI|PPE/);
      await expect(page.locator(".rfq-item").nth(1).locator(".item-quantity")).toHaveValue("");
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
      await expect(tile).toHaveAttribute("href", /smart-rfq\/\?from=supply&category=construction&request=/);
      await tile.click();
      await expect(page).toHaveURL(new RegExp(route.quotationPath.replace(/[.*+?^${}()|[\]\\]/g, "\\  test("category filters and search can be combined", async ({ page }) => {")));
      await expect(page.locator(".rfq-item .item-category")).toHaveValue("construction");
      await expect(page.locator(".rfq-item .item-description")).toContainText(
        route.language === "en" ? "Profiled metal roofing sheets" : "Chapas metálicas perfiladas"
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
});
