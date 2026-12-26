import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const radarRoutes = [
  { path: "/source-ao/radar/", lang: "pt-AO", unavailable: "API de staging não configurada" },
  { path: "/en/source-ao/radar/", lang: "en", unavailable: "Staging API not configured" },
];
const partnerRoutes = [
  { path: "/source-ao/parceiros/", lang: "pt-AO", privacy: "/source-ao/privacy.html", title: "Apresente a sua empresa para avaliação." },
  { path: "/en/source-ao/partners/", lang: "en", privacy: "/en/source-ao/privacy.html", title: "Submit your company for assessment." },
];

test.describe("SOURCE AO — Radar e candidaturas de parceiros", () => {

  test("staging catalogue remains searchable from the public snapshot when the staging API is temporarily unavailable", async ({ page }) => {
    const apiBase = "https://source-ao-api-staging.matias500-mhf.workers.dev";
    await page.addInitScript((base) => {
      Object.defineProperty(window, "SOURCE_AO_RUNTIME", {
        configurable: false,
        writable: false,
        value: Object.freeze({
          environment: "staging",
          apiBase: base,
          catalogUrl: "/api/source-ao/catalog.json",
          language: "pt-AO",
        }),
      });
    }, apiBase);
    await page.route(apiBase + "/**", route => route.fulfill({
      status: 503,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ ok: false, error: { code: "temporarily_unavailable" } }),
    }));

    const response = await page.goto("/source-ao/");
    expect(response?.status()).toBe(200);
    const categories = page.locator("#sourceAoSearchCategories");
    await expect(categories).toHaveAttribute("aria-busy", "false");
    await expect(categories.getByRole("button", { name: /Ferramentas diamantadas/i })).toBeVisible();
    await expect(page.locator("#sourceAoSearchStatus")).toContainText(/snapshot estático de staging/i);

    await page.locator("#sourceAoSearchQuery").fill("discos diamantados 115 mm");
    await page.locator("#sourceAoSearchForm button[type='submit']").click();
    const results = page.locator("#sourceAoSearchResults");
    await expect(results.locator("article").first()).toBeVisible();
    await expect(results).toContainText("Carbodiam");
    await expect(results.locator(".source-search-result-status").first()).toContainText("Requer verificação");
    await expect(page.locator("#sourceAoMissionSummary")).toContainText(/não regista o pedido nem confirma fornecedor, stock, preço ou entrega/i);
  });

  test("Radar shows a connected but empty feed and flags overdue source checks", async ({ page }) => {
    const apiBase = "https://source-ao-api-staging.matias500-mhf.workers.dev";
    await page.addInitScript((base) => {
      Object.defineProperty(window, "SOURCE_AO_RUNTIME", {
        configurable: false,
        writable: false,
        value: Object.freeze({
          environment: "staging",
          apiBase: base,
          language: "pt-AO",
        }),
      });
    }, apiBase);
    await page.route(apiBase + "/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/opportunities") {
        await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ok: true, results: [] }) });
        return;
      }
      if (url.pathname === "/api/automation/status") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify({
            ok: true,
            status: "attention",
            sources: { active_sources: 4, overdue_sources: 4, sources_with_last_error: 0, last_checked_at: null, last_success_at: null },
            public_opportunities: { active_angola: 0, last_source_checked_at: null },
          }),
        });
        return;
      }
      await route.fulfill({ status: 503, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ok: false }) });
    });

    const response = await page.goto("/source-ao/radar/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("#syncStatus")).not.toContainText(/indisponível|unavailable/i);
    await expect(page.locator("#opList")).toContainText("Nenhuma oportunidade ativa neste filtro.");
    await expect(page.locator("#syncMeta")).toContainText("4 fontes com verificação em atraso");
    await expect(page.locator("#syncMeta")).toContainText("sem oportunidades activas no feed");
  });
  test("SOURCE AO landing page exposes the real Radar, RFQ and partner routes", async ({ page }) => {
    await page.goto("/source-ao/");
    await expect(page.locator(".source-rfq .source-button")).toHaveAttribute("href", "/source-ao/smart-rfq/");
    await expect(page.getByRole("link", { name: "Consultar Radar de Oportunidades" })).toHaveAttribute("href", "/source-ao/radar/");
    await expect(page.getByRole("link", { name: "Candidatura de parceiros" })).toHaveAttribute("href", "/source-ao/parceiros/");
    await page.goto("/en/source-ao/");
    await expect(page.getByRole("link", { name: "View Opportunity Radar" })).toHaveAttribute("href", "/en/source-ao/radar/");
    await expect(page.getByRole("link", { name: "Partner application" })).toHaveAttribute("href", "/en/source-ao/partners/");
  });

  test("public catalogue search uses the sanitised static preview catalogue when staging API is absent", async ({ page }) => {
    let liveSearchRequests = 0;
    let staticCatalogueRequests = 0;
    page.on("request", request => {
      const pathname = new URL(request.url()).pathname;
      if (pathname.endsWith("/api/search") || pathname.endsWith("/api/sourcing-requests")) liveSearchRequests += 1;
      if (pathname === "/api/source-ao/catalog.json") staticCatalogueRequests += 1;
    });

    const routes = [
      {
        path: "/source-ao/",
        lang: "pt-AO",
        query: "discos diamantados 115 mm",
        result: "Carbodiam",
        notice: "catálogo estático de pré-visualização (não consulta a D1)",
        rfq: "/source-ao/smart-rfq/",
      },
      {
        path: "/en/source-ao/",
        lang: "en",
        query: "diamond discs 115 mm",
        result: "Carbodiam",
        notice: /static preview catalogue/i,
        rfq: "/en/source-ao/smart-rfq/",
      },
    ];

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
      await expect(page.locator("#sourceAoSearchForm")).toBeVisible();
      await expect(page.locator("#sourceAoSearchQuery")).toBeEnabled();
      await expect(page.locator("#sourceAoSearchForm button[type='submit']")).toBeEnabled();
      await expect(page.locator("#sourceAoSearchStatus")).toContainText(route.notice);
      await page.locator("#sourceAoSearchQuery").fill(route.query);
      await page.locator("#sourceAoSearchForm button[type='submit']").click();

      const results = page.locator("#sourceAoSearchResults");
      await expect(results.locator("article").first()).toBeVisible();
      await expect(results).toContainText(route.result);
      await expect(results).toContainText(route.lang === "en" ? "Verification required" : "Requer verificação");
      await expect(page.locator("#sourceAoSearchStatus")).toContainText(route.notice);
      const quoteHref = await results.locator(".source-search-result-action").first().getAttribute("href");
      expect(quoteHref).toContain(route.rfq);
      expect(quoteHref).toContain("item=");
      await expect(page.locator(".source-live-search-footnote a")).toHaveAttribute("href", route.rfq);
    }

    expect(staticCatalogueRequests).toBeGreaterThanOrEqual(2);
    expect(liveSearchRequests).toBe(0);
  });

  test("keyword search paginates all matching public references instead of truncating at twelve", async ({ page }) => {
    for (const route of [
      { path: "/source-ao/", lang: "pt-AO", total: "98 referências" },
      { path: "/en/source-ao/", lang: "en", total: "98 public references" },
    ] as const) {
      await page.goto(route.path);
      await page.locator("#sourceAoSearchQuery").fill("diamond");
      await page.locator("#sourceAoSearchForm button[type='submit']").click();

      const results = page.locator("#sourceAoSearchResults");
      await expect(results.locator("article")).toHaveCount(12);
      await expect(page.locator("#sourceAoSearchStatus")).toContainText(route.total);
      const more = page.locator("#sourceAoSearchMore");
      await expect(more).toBeVisible();
      await more.click();
      await expect(results.locator("article")).toHaveCount(24);
      await expect(more).toBeVisible();
    }
  });

  test("public catalogue families filter D1-safe references and prefill Smart RFQ", async ({ page }) => {
    for (const route of [
      { path: "/source-ao/", lang: "pt-AO", chip: "Ferramentas diamantadas", status: "Requer verificação", rfq: "/source-ao/smart-rfq/" },
      { path: "/en/source-ao/", lang: "en", chip: "Diamond tools", status: "Verification required", rfq: "/en/source-ao/smart-rfq/" },
    ] as const) {
      await page.goto(route.path);
      const categories = page.locator("#sourceAoSearchCategories");
      await expect(categories).toBeVisible();
      await expect(categories).toHaveAttribute("aria-busy", "false");
      const categoryButton = categories.getByRole("button", { name: new RegExp(route.chip, "i") });
      await expect(categoryButton).toBeVisible();
      await categoryButton.click();
      await expect(categoryButton).toHaveAttribute("aria-pressed", "true");

      const results = page.locator("#sourceAoSearchResults");
      await expect(results.locator("article")).toHaveCount(12);
      await expect(results.locator(".source-search-result-status").first()).toHaveText(route.status);
      const more = page.locator("#sourceAoSearchMore");
      await expect(more).toBeVisible();
      await more.click();
      await expect(results.locator("article")).toHaveCount(24);
      const href = await results.locator(".source-search-result-action").first().getAttribute("href");
      expect(href).toContain(route.rfq);
      expect(href).toContain("item=");
      expect(href).toContain("category=diamond-tools");
      await expect(page.locator("#sourceAoSearchStatus")).toContainText(/references|referências/i);
      const itemId = new URL(href || "", "https://preview.example").searchParams.get("item");
      expect(itemId).toBeTruthy();
      await page.locator(".source-search-result-action").first().click();
      await expect(page.locator(".item-product").first()).toHaveValue(itemId!);
      await expect(page.locator(".item-description").first()).not.toHaveValue("");
    }
  });

  for (const route of radarRoutes) {
    test(`Radar ${route.lang} is isolated, honest about live status and operational`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
      await expect(page.locator("main[data-radar-preview]")).toBeVisible();
      await expect(page.locator(".source-radar-stage-note")).toBeVisible();
      await expect(page.locator(".source-radar-stage-note")).toContainText(/staging/i);
      await expect(page.locator("#refreshRadar")).toBeVisible();
      await expect(page.locator("#opportunitySearch")).toBeVisible();
      await expect(page.locator("#opList")).toContainText(
        route.lang === "en" ? "No active opportunity in this filter." : "Nenhuma oportunidade ativa neste filtro."
      );
      await expect(page.locator("#syncStatus")).toContainText(route.unavailable);
      await expect(page.locator("#activeCount")).toHaveText("—");
      await expect(page.locator("#highFitCount")).toHaveText("—");
      await expect(page.locator("#urgentCount")).toHaveText("—");
      await expect(page.locator("#highFitNote")).not.toContainText(/80\s*\/\s*100/);
      await expect(page.locator("#urgentNote")).not.toContainText(/5 days|5 dias/i);
      await expect(page.locator("#highFitNote")).toContainText(/feed/i);
      await page.locator("#refreshRadar").click();
      await expect(page.locator("#syncStatus")).toContainText(route.unavailable);
      await page.locator("#langToggle").click();
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang === "en" ? "pt-AO" : "en");
      await expect(page.locator("#highFitNote")).toContainText(/feed|feed de oportunidades/i);
      await expect(page.locator("#urgentCount")).toHaveText("—");
      await expect(page.locator("#radarHomeLink")).toHaveAttribute("href", route.lang === "en" ? "/source-ao/" : "/en/source-ao/");
      await expect(page.locator("#radarRfqLink")).toHaveAttribute("href", route.lang === "en" ? "/source-ao/smart-rfq/" : "/en/source-ao/smart-rfq/");
      await expect(page.locator("#radarPartnerLink")).toHaveAttribute("href", route.lang === "en" ? "/source-ao/parceiros/" : "/en/source-ao/partners/");
      expect(errors).toEqual([]);
    });
  }

  for (const route of partnerRoutes) {
    test(`partner application ${route.lang} has required privacy consent and safe preview mode`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.title);
      await expect(page.locator("#partnerForm")).toBeVisible();
      await expect(page.locator("#confirmAccuracy")).toHaveAttribute("required", "");
      await expect(page.locator("#confirmAccuracy")).not.toBeChecked();
      await expect(page.locator("#partnerForm button[type='submit']")).toBeDisabled();
      await expect(page.locator(".partner-stage-note")).toContainText(/staging/i);
      await expect(page.locator(".consent a")).toHaveAttribute("href", route.privacy);
      await expect(page.locator(".consent")).toContainText(/eventual relação comercial|potential commercial relationship/i);
      await expect(page.locator(".language-switch")).toHaveAttribute(
        "href",
        route.lang === "en" ? "/source-ao/parceiros/" : "/en/source-ao/partners/"
      );
      expect(errors).toEqual([]);
    });
  }

  test("Radar and partner routes do not overflow a mobile viewport", async ({ page }) => {
    for (const route of [...radarRoutes, ...partnerRoutes]) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route.path);
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      }));
      expect(dimensions.documentWidth, route.path).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
    }
  });

  test("Radar and partner pages have no critical or serious accessibility violations", async ({ page }) => {
    for (const route of [...radarRoutes, ...partnerRoutes]) {
      await page.goto(route.path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(item => ["critical", "serious"].includes(item.impact || ""));
      expect(blocking, route.path).toEqual([]);
    }
  });
});


test("the public SOURCE AO catalogue contains reviewed SYNVOR families without private commercial fields", async ({ page }) => {
  const response = await page.request.get("/api/source-ao/catalog.json");
  expect(response.status()).toBe(200);
  const catalogue = await response.json();

  expect(catalogue.version).toBe("1.0");
  expect(catalogue.items).toHaveLength(135);
  expect(catalogue.items.filter((item: { id: string }) => item.id.startsWith("item-disc-family-"))).toHaveLength(8);
  expect(catalogue.items.filter((item: { id: string }) => item.id.startsWith("item-crown-family-"))).toHaveLength(33);
  expect(catalogue.items.filter((item: { id: string }) => item.id.startsWith("item-carbodiam-sku-"))).toHaveLength(43);

  const items = new Map(catalogue.items.map((item: { id: string }) => [item.id, item]));
  for (const id of [
    "item-carbodiam-pantera-115",
    "item-carbodiam-pantera-neutre-115",
    "item-carbodiam-crack-chaser-115",
    "item-carbodiam-sku-pantera-pantera-125-ref-9194",
    "item-carbodiam-sku-neutre-pantera-neutre-125-ref-15449",
    "item-carbodiam-sku-crack-crack-chaser-125-ref-11603",
    "item-carbodiam-sku-acier-acier-300-h20-ref-14491",
    "item-carbodiam-sku-beton-beton-400-ref-19722",
    "item-carbodiam-sku-betonsol-beton-sol-600-1-ref-13745",
    "item-carbodiam-sku-incisor-incisor-125-ref-5182",
    "item-crown-family-carbodiam-profor",
    "item-crown-family-samedia-master-dbk",
    "item-diamond-grinding-cups",
    "item-metal-grinding-segments",
    "item-diamond-polishing-resins",
    "item-carbodiam-multicut-400p",
    "item-weka-dk17",
  ]) {
    expect(items.has(id), "missing public catalogue item " + id).toBe(true);
  }

  expect(items.has("item-formaldehyde")).toBe(false);
  const allowed = new Set(["id", "name", "aliases", "category", "subcategory", "specification", "specification_pt", "keywords", "name_pt"]);
  for (const item of catalogue.items) {
    for (const key of Object.keys(item)) expect(allowed.has(key), "unapproved public field " + key).toBe(true);
  }
  expect(catalogue.public_rule).toContain("Supplier identities, sourcing channels, prices, stock, availability and internal commercial data are not included");
});
