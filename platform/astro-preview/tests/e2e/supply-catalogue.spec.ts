import { expect, test } from "@playwright/test";

const routes = [
  {
    landing: "/supply/",
    technicalCatalogue: "/supply/catalogos/ferramentas-tecnicas/",
    language: "pt-AO",
    quotationPath: "/source-ao/smart-rfq/"
  },
  {
    landing: "/en/supply/",
    technicalCatalogue: "/en/supply/catalogues/technical-tools/",
    language: "en",
    quotationPath: "/en/source-ao/smart-rfq/"
  }
];

const expectedCatalogues = (route: typeof routes[number]) => [
  { id: "technical-tools", href: route.technicalCatalogue },
  { id: "shakti-pumps", href: "https://shaktipumps.com/all-products/" },
  { id: "synvor-industrial", href: "https://synvor-industrial.com/" },
  { id: "ppe", href: "/catalogos/ady-ferraz-catalogo-epi.pdf" }
];

test.describe("HMATIAS Supply QR catalogue access", () => {
  for (const route of routes) {
    test(`shows four direct, clickable catalogue QR codes in ${route.language}`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", error => pageErrors.push(error.message));

      const response = await page.goto(route.landing);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator(".supply-catalogue-qr-card")).toHaveCount(4);
      await expect(page.locator(".supply-catalogue-brand")).toHaveCount(4);
      for (const catalogue of expectedCatalogues(route)) {
        const brand = page.locator(`[data-catalogue-id="${catalogue.id}"] .supply-catalogue-brand`);
        await expect(brand).toContainText("HMATIAS");
        await expect(brand.locator("svg")).toBeVisible();
      }
      await expect(page.locator('[data-catalogue-id="shakti-pumps"] .supply-catalogue-qr-copy > p')).toContainText("SHAKTI PUMPS");
      await expect(page.locator('[data-catalogue-id="synvor-industrial"] .supply-catalogue-qr-copy > p')).toContainText("SYNVOR INDUSTRIAL");
      await expect(page.locator('[data-catalogue-id="ppe"] .supply-catalogue-qr-copy > h3')).toContainText("ADY-FERRAZ");
      await expect(page.locator(".supply-catalogue-qr-grid")).toHaveCount(1);
      await expect(page.locator(".supply-catalogue-qr-card")).toHaveCount(4);
      await expect(page.locator("#supplyProductGrid")).toHaveCount(0);

      for (const catalogue of expectedCatalogues(route)) {
        const card = page.locator(`[data-catalogue-id="${catalogue.id}"]`);
        await expect(card).toBeVisible();
        const qrLink = card.locator("a.supply-catalogue-qr-code");
        const actionLink = card.locator(".supply-catalogue-qr-copy > a:not(.supply-catalogue-quote)");
        const expectedHref = catalogue.href;
        await expect(qrLink).toHaveAttribute("href", expectedHref);
        await expect(actionLink).toHaveAttribute("href", expectedHref);
        await expect(qrLink).toHaveAttribute("target", "_blank");
        await expect(actionLink).toHaveAttribute("target", "_blank");
        await expect(qrLink.locator("img")).toBeVisible();
        await expect(qrLink.locator("img")).not.toHaveAttribute("alt", "");
        const imageSrc = await qrLink.locator("img").getAttribute("src");
        expect(imageSrc).toBeTruthy();
        const svgResponse = await page.request.get(new URL(imageSrc!, page.url()).href);
        expect(svgResponse.ok()).toBeTruthy();
        const svg = await svgResponse.text();
        const metadataStart = svg.indexOf("<metadata>") + "<metadata>".length;
        const metadataEnd = svg.indexOf("</metadata>");
        expect(metadataStart).toBeGreaterThan("<metadata>".length - 1);
        expect(metadataEnd).toBeGreaterThan(metadataStart);
        const scanTarget = new URL(svg.slice(metadataStart, metadataEnd));
        const clickTarget = new URL(expectedHref, page.url());
        if (expectedHref.startsWith("http")) {
          expect(scanTarget.href).toBe(expectedHref);
        } else {
          expect(scanTarget.pathname).toBe(clickTarget.pathname);
        }
        await expect(qrLink).toHaveAttribute("data-analytics-event", "catalogue_open");
        await expect(qrLink).toHaveAttribute("data-analytics-catalogue", /.+/);
      }

      await expect(page.locator(".supply-hero-actions a[href*='smart-rfq']")).toBeVisible();
      await expect(page.locator(".supply-other-needs")).toBeVisible();
      expect(pageErrors).toEqual([]);
    });

    test(`catalogue QR opens its destination in a new tab in ${route.language}`, async ({ page }) => {
      await page.goto(route.landing);
      const technicalQr = page.locator('[data-catalogue-id="technical-tools"] .supply-catalogue-qr-code');
      const popupPromise = page.waitForEvent("popup");
      await technicalQr.click();
      const popup = await popupPromise;
      await expect(popup).toHaveURL(new URL(route.technicalCatalogue, page.url()).href);
      await popup.close();
    });

    test(`technical catalogue search and RFQ handoff work in ${route.language}`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", error => pageErrors.push(error.message));

      const response = await page.goto(route.technicalCatalogue);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.language);
      await expect(page.locator("#supplySearchInput")).toBeVisible();

      const productGrid = page.locator("#supplyProductGrid");
      await page.locator("#supplySearchInput").fill("9193 PANTERA");
      const product = productGrid.locator("article").filter({ hasText: "9193" }).first();
      await expect(product).toBeVisible();
      await expect(product.getByRole("heading", { level: 3 })).toContainText("PANTERA");

      const quotationUrl = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", page.url());
      expect(quotationUrl.pathname).toBe(route.quotationPath);
      expect(quotationUrl.searchParams.get("item")).toBe("item-carbodiam-pantera-115");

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
      expect(pageErrors).toEqual([]);
    });

    test(`WhatsApp contact remains available on the ${route.language} landing page`, async ({ page }) => {
      await page.goto(route.landing);
      await expect(page.locator(".supply-hero-actions .supply-text-link"))
        .toHaveAttribute("href", /^https:\/\/wa\.me\/244948806673/);
    });
  }

  test("Supply landing remains usable on a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/supply/");
    await expect(page.locator(".supply-catalogue-qr-card")).toHaveCount(4);
    const widths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  });

  test("Portuguese technical catalogue exposes exact manufacturer data for reference 15454", async ({ page }) => {
    await page.goto("/supply/catalogos/ferramentas-tecnicas/");
    await page.locator("#supplySearchInput").fill("15454");
    const product = page.locator("#supplyProductGrid article").filter({ hasText: "15454" }).first();
    await expect(product).toBeVisible();
    await expect(product.locator(".supply-product-spec")).toContainText("Referência do fabricante: 15454.");
    await expect(product.locator(".supply-product-spec")).toContainText("Diâmetro: Ø350 mm.");
    await expect(product.locator(".supply-product-spec")).toContainText("Furo: 25.4 mm.");
    const quotation = new URL(await product.locator("a.supply-product-cta").getAttribute("href") || "", page.url());
    expect(quotation.searchParams.get("specification")).toContain("Furo: 25.4 mm.");
  });
});
