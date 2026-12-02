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
      await expect(featuredCards).toHaveCount(2);
      await expect(featuredCards.nth(0).locator(".supply-product-visual img")).toHaveAttribute(
        "alt",
        /Diamond discs|Discos diamantados/
      );
      await expect(featuredCards.nth(1).locator(".supply-product-visual img")).toHaveAttribute(
        "alt",
        /Metal profiles|Perfis metálicos/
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
