import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const routes = [
  {
    path: "/supply/solucoes-arquitetonicas/",
    language: "pt-AO",
    title: "Soluções arquitetónicas",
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
      await expect(page.locator("[data-product-card]")).toHaveCount(17);
      await expect(page.locator(".architectural-product-placeholder")).toHaveCount(17);
      await expect(page.locator(".architectural-product-card img")).toHaveCount(0);
      const placeholderAudit = await page.locator(".architectural-product-placeholder").evaluateAll((items) =>
        items.every((item) => item.getAttribute("role") === "img" && item.getAttribute("aria-label")?.trim()),
      );
      expect(placeholderAudit).toBe(true);
      
      await expect(page.locator(".architectural-button-light").first()).toHaveAttribute("href", new RegExp(`^${route.quotationPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\?category=construction&request=`));
      await expect(page.locator(".architectural-reference a")).toHaveAttribute("href", "https://tzxh-material.com/products/");
      await expect(page.locator(".architectural-reference a")).toContainText(route.manufacturerLink);
      await expect(page.locator(".architectural-tech-doc-list a")).toHaveCount(2);
      const share = page.locator(".architectural-share nav a");
      await expect(share).toHaveCount(3);
      await expect(share.nth(0)).toHaveAttribute("href", /^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\//);
      await expect(share.nth(1)).toHaveAttribute("href", /^https:\/\/www\.facebook\.com\/sharer\/sharer\.php/);
      await expect(share.nth(2)).toHaveAttribute("href", /^https:\/\/wa\.me\/\?/);
      await expect(page.locator(".architectural-tech-doc-list a").nth(0)).toHaveAttribute(
        "href",
        "https://tzxh-material.com/wp-content/uploads/2026/08/XIAO_HENG_Custom_Fiberglass_Acoustic_Panels_Technical_Guide.pdf",
      );
      await expect(page.locator(".architectural-tech-doc-list a").nth(1)).toHaveAttribute(
        "href",
        "https://tzxh-material.com/wp-content/uploads/2026/10/XIAOHENG_Solid_Aluminum_Panels_Technical_Installation_Guide_Updated.pdf",
      );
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
