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

      expect(pageErrors).toEqual([]);
    });
  }

  for (const route of routes) {
    test(`quick quotation bar passes request details to Smart RFQ in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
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
      expect(destination.searchParams.get("request")).toBe("Perfis IPE 200");
      expect(destination.searchParams.get("quantity")).toBe("20");
      expect(destination.searchParams.get("unit")).toBe("un");
      expect(destination.searchParams.get("location")).toBe("Viana, Luanda");

      await expect(page.locator(".item-description").first()).toHaveValue("Perfis IPE 200");
      await expect(page.locator(".item-quantity").first()).toHaveValue("20");
      await expect(page.locator(".item-unit").first()).toHaveValue("un");
      await expect(page.locator("#rfqLocation")).toHaveValue("Viana, Luanda");
    });

    test(`WhatsApp handoff includes the completed request in ${route.language}`, async ({ page }) => {
      await page.goto(route.path);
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
      expect(message).toContain("Chapas perfiladas");
      expect(message).toContain("50 m²");
      expect(message).toContain("Benguela, Lobito");
      await popup.close();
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
