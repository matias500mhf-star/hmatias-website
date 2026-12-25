import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const routes = [
  {
    path: "/supply/solucoes-arquitetonicas/",
    language: "pt-AO",
    title: "Soluções arquitectónicas",
    supplyPath: "/supply/",
    quotationPath: "/source-ao/smart-rfq/",
    manufacturerLink: "Consultar catálogo público XIAO HENG",
  },
  {
    path: "/en/supply/architectural-solutions/",
    language: "en",
    title: "Architectural solutions",
    supplyPath: "/en/supply/",
    quotationPath: "/en/source-ao/smart-rfq/",
    manufacturerLink: "View XIAO HENG public catalogue",
  },
] as const;

test.describe("HMATIAS Architectural Solutions", () => {
  for (const route of routes) {
    test(`${route.language} page presents the product families and verified enquiry routes`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator("h1")).toContainText(route.title);
      await expect(page.locator("[data-product-family]")).toHaveCount(6);
      await expect(page.locator(".architectural-button-light").first()).toHaveAttribute("href", new RegExp(`^${route.quotationPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\?category=construction&request=`));
      await expect(page.locator(".architectural-reference a")).toHaveAttribute("href", "https://tzxh-material.com/products/");
      await expect(page.locator(".architectural-reference a")).toContainText(route.manufacturerLink);
      await expect(page.locator(".architectural-disclaimer")).toContainText(/stock|preço|prices|lead times/i);
      await expect(page.locator(".architectural-breadcrumb a").last()).toHaveAttribute("href", route.supplyPath);
      await expect(page.locator(".language-switch")).toHaveAttribute(
        "href",
        route.language === "en" ? "/supply/solucoes-arquitetonicas/" : "/en/supply/architectural-solutions/",
      );
    });
  }

  test("Supply pages promote Architectural Solutions in both languages", async ({ page }) => {
    await page.goto("/supply/");
    await expect(page.getByRole("heading", { name: /Tetos, acústica e revestimentos/ })).toBeVisible();
    await expect(page.locator(".supply-architectural-promo-link")).toHaveAttribute("href", routes[0].path);

    await page.goto("/en/supply/");
    await expect(page.getByRole("heading", { name: /Ceilings, acoustics and finishes/ })).toBeVisible();
    await expect(page.locator(".supply-architectural-promo-link")).toHaveAttribute("href", routes[1].path);
  });

  test("architectural pages do not overflow on mobile and have no serious axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of routes) {
      await page.goto(route.path);
      const dimensions = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter((item) => ["critical", "serious"].includes(item.impact || ""));
      expect(blocking, route.path).toEqual([]);
    }
  });
});
