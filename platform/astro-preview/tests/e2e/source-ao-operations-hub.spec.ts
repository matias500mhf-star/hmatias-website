import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const legacyTools = [
  "/source-ao/requests.html",
  "/source-ao/ops.html",
  "/source-ao/review.html",
  "/source-ao/supplier-discovery.html",
  "/source-ao/website-leads.html",
];

test.describe("SOURCE AO — private Procurement Operations directory", () => {
  test("Portuguese and English hubs list the existing operational modules without collecting credentials", async ({ page }) => {
    for (const [route, language, homeHref, radarHref, titles] of [
      [
        "/source-ao/operations/",
        "pt-AO",
        "/source-ao/",
        "/source-ao/radar/",
        ["Sourcing Desk e Cockpit Comercial", "Verification Desk", "Human Review Desk", "Pesquisa de Fornecedores", "Pedidos do Website"],
      ],
      [
        "/en/source-ao/operations/",
        "en",
        "/en/source-ao/",
        "/en/source-ao/radar/",
        ["Sourcing Desk & Commercial Cockpit", "Verification Desk", "Human Review Desk", "Supplier Discovery", "Website Leads"],
      ],
    ] as const) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow, noarchive");
      await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
      await expect(page.locator(".hub-tools .hub-tool")).toHaveCount(5);
      for (const title of titles) await expect(page.locator(".hub-tools")).toContainText(title);
      await expect(page.locator(".hub-topbar > a")).toHaveAttribute("href", homeHref);
      await expect(page.locator(".hub-radar > a")).toHaveAttribute("href", radarHref);
      const adminLink = page.locator(".hub-admin-access");
      await expect(adminLink).toHaveAttribute("href", "https://admin.comercialhmatiasps.com/");
      await expect(adminLink).toHaveAttribute("target", "_blank");
      await expect(adminLink).toHaveAttribute("rel", "noopener noreferrer");
      await expect(adminLink).toHaveAttribute("referrerpolicy", "no-referrer");
      await expect(page.locator(".hub-tools input, .hub-tools form, input[type=password]")).toHaveCount(0);
      await expect(page.locator(".hub-control-note")).toContainText(/noindex|noindex/i);
    }
  });

  test("Portuguese and English public SOURCE AO pages expose the protected admin sign-in entry", async ({ page }) => {
    for (const route of ["/source-ao/", "/en/source-ao/"]) {
      await page.goto(route);
      const adminLink = page.locator(".source-admin-link");
      await expect(adminLink).toBeVisible();
      await expect(adminLink).toHaveAttribute("href", "https://admin.comercialhmatiasps.com/");
      await expect(adminLink).toHaveAttribute("target", "_blank");
      await expect(adminLink).toHaveAttribute("rel", "noopener noreferrer");
      await expect(adminLink).toHaveAttribute("referrerpolicy", "no-referrer");
    }
  });

  test("each legacy operations tool is preserved, noindex, token-in-session and linked back to the hub", async ({ page }) => {
    for (const route of legacyTools) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow, noarchive");
      await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
      await expect(page.locator("#Cookiebot")).toHaveCount(0);
      await expect(page.locator('script[src*="tag-manager.js"]')).toHaveCount(0);
      await expect(page.locator('script[src="runtime-config.js"]')).toHaveCount(1);
      const hubHref = route === "/source-ao/ops.html" ? "/en/source-ao/operations/" : "/source-ao/operations/";
      await expect(page.locator('a[href="' + hubHref + '"]')).toBeVisible();
      const runtime = await page.evaluate(() => (window as Window & { SOURCE_AO_RUNTIME?: { environment?: string; apiBase?: string } }).SOURCE_AO_RUNTIME);
      expect(runtime?.environment).toBe("preview");
      expect(runtime?.apiBase).toBe("");
    }
  });

  test("the operations hub and private legacy tools do not overflow a mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/source-ao/operations/", "/en/source-ao/operations/"]) {
      await page.goto(route);
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      }));
      expect(dimensions.documentWidth, route).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
    }
  });

  test("the SOURCE AO operations hub has no critical or serious accessibility violations", async ({ page }) => {
    for (const route of ["/source-ao/operations/", "/en/source-ao/operations/"]) {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(item => ["critical", "serious"].includes(item.impact || ""));
      expect(blocking, route).toEqual([]);
    }
  });
});
