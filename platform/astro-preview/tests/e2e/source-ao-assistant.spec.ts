import { expect, test } from "@playwright/test";

const sourceAoRoutes = [
  { path: "/source-ao/", lang: "pt-AO", toggle: "Perguntar ao SOURCE AO", input: "Mensagem", response: "Resposta simulada SOURCE AO." },
  { path: "/en/source-ao/", lang: "en", toggle: "Ask SOURCE AO", input: "Message", response: "Simulated SOURCE AO answer." },
  { path: "/source-ao/radar/", lang: "pt-AO", toggle: "Perguntar ao SOURCE AO", input: "Mensagem", response: "Resposta simulada SOURCE AO." },
  { path: "/en/source-ao/radar/", lang: "en", toggle: "Ask SOURCE AO", input: "Message", response: "Simulated SOURCE AO answer." },
  { path: "/source-ao/smart-rfq/", lang: "pt-AO", toggle: "Perguntar ao SOURCE AO", input: "Mensagem", response: "Resposta simulada SOURCE AO." },
  { path: "/en/source-ao/smart-rfq/", lang: "en", toggle: "Ask SOURCE AO", input: "Message", response: "Simulated SOURCE AO answer." },
];

const assistantApi = "https://hmatias-ai-assistant.matias500-mhf.workers.dev/api/ai";

test.describe("SOURCE AO public AI assistant", () => {
  for (const route of sourceAoRoutes) {
    test("assistant is available on " + route.path, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
      await expect(page.locator(".source-ao-assistant")).toHaveCount(1);
      await expect(page.locator(".source-ao-assistant-toggle")).toBeVisible();
      await expect(page.locator(".source-ao-assistant-toggle")).toHaveText(route.toggle);

      await page.locator(".source-ao-assistant-toggle").click();
      await expect(page.locator(".source-ao-assistant-panel")).toBeVisible();
      await expect(page.locator(".source-ao-assistant-head strong")).toContainText("SOURCE AO");
      await expect(page.locator(".source-ao-assistant-messages")).toHaveAttribute("data-clarity-mask", "true");
      await expect(page.locator(".source-ao-assistant-form input")).toHaveAttribute("aria-label", route.input);
      await expect(page.locator(".source-ao-assistant-form input")).toBeEnabled();
      expect(errors).toEqual([]);
    });
  }

  for (const route of [sourceAoRoutes[0], sourceAoRoutes[1]]) {
    test("assistant sends only public SOURCE AO context and renders the API answer on " + route.path, async ({ page }) => {
      let requests = 0;
      await page.route(assistantApi, async intercepted => {
        if (intercepted.request().method() === "OPTIONS") {
          await intercepted.fulfill({
            status: 204,
            headers: {
              "access-control-allow-origin": "*",
              "access-control-allow-methods": "POST, OPTIONS",
              "access-control-allow-headers": "Content-Type",
            },
          });
          return;
        }
        requests += 1;
        const payload = intercepted.request().postDataJSON() as {
          message?: string;
          history?: Array<{ role: string; content: string }>;
          pageContext?: string;
          pageUrl?: string;
          language?: string;
        };
        expect(payload.message).toContain("bomba centrífuga");
        expect(payload.pageContext).toContain("SOURCE AO");
        expect(payload.pageUrl).toContain("/source-ao/");
        expect(payload.language).toBe(route.lang === "en" ? "en" : "pt");
        expect(JSON.stringify(payload)).not.toMatch(/adminToken|supplier_contact|purchase_price|stock_quantity|private partner/i);
        await intercepted.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify({ answer: route.response }),
        });
      });

      await page.goto(route.path);
      await page.locator(".source-ao-assistant-toggle").click();
      await page.locator(".source-ao-assistant-form input").fill("Preciso de orientação para especificar uma bomba centrífuga de 25 m3/h.");
      await page.locator(".source-ao-assistant-form button[type='submit']").click();
      await expect(page.locator(".source-ao-assistant-messages")).toContainText(route.response);
      expect(requests).toBe(1);
    });
  }

  test("public assistant is absent from the institutional site, general services and partner applications", async ({ page }) => {
    for (const path of [
      "/",
      "/en/",
      "/construcao/",
      "/supply/",
      "/business-services/",
      "/source-ao/parceiros/",
      "/en/source-ao/partners/",
      "/source-ao/privacy.html",
      "/en/source-ao/privacy.html",
    ]) {
      await page.goto(path);
      await expect(page.locator(".source-ao-assistant"), path).toHaveCount(0);
      await expect(page.locator(".source-ao-assistant-toggle"), path).toHaveCount(0);
    }
  });

  test("public assistant safely distinguishes unverified stock and price from confirmation", async ({ page }) => {
    let apiRequests = 0;
    await page.route(assistantApi, async intercepted => {
      apiRequests += 1;
      await intercepted.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ answer: "A resposta do modelo não deve substituir a verificação comercial." }),
      });
    });

    await page.goto("/source-ao/");
    await page.locator(".source-ao-assistant-toggle").click();
    await page.locator(".source-ao-assistant-form input").fill("Existe stock confirmado e qual é o preço?");
    await page.locator(".source-ao-assistant-form button[type='submit']").click();
    await expect(page.locator(".source-ao-assistant-messages")).toContainText("não confirma disponibilidade, preço ou prazo de entrega atuais");
    expect(apiRequests).toBe(0);
  });

  test("assistant uses the current SOURCE AO page language for evidence questions", async ({ page }) => {
    const cases = [
      {
        path: "/source-ao/",
        question: "Existe stock confirmado e qual é o preço?",
        answer: "não confirma disponibilidade, preço ou prazo de entrega atuais",
        notExpected: "does not confirm current stock, price or delivery",
      },
      {
        path: "/en/source-ao/",
        question: "Is stock confirmed and what is the price?",
        answer: "does not confirm current stock, price or delivery",
        notExpected: "não confirma disponibilidade, preço ou prazo de entrega atuais",
      },
    ];

    for (const item of cases) {
      await page.goto(item.path);
      await page.locator(".source-ao-assistant-toggle").click();
      await page.locator(".source-ao-assistant-form input").fill(item.question);
      await page.locator(".source-ao-assistant-form button[type='submit']").click();
      const messages = page.locator(".source-ao-assistant-messages");
      await expect(messages).toContainText(item.answer);
      await expect(messages).not.toContainText(item.notExpected);
    }
  });

  test("SOURCE AO privacy notices explain the public AI assistant without exposing a global widget", async ({ page }) => {
    for (const item of [
      { path: "/source-ao/privacy.html", lang: "pt-AO", phrase: "Cloudflare Workers AI" },
      { path: "/en/source-ao/privacy.html", lang: "en", phrase: "Cloudflare Workers AI" },
    ]) {
      const response = await page.goto(item.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", item.lang);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(/privacidade|privacy/i);
      await expect(page.locator("main, .content")).toContainText(item.phrase);
      await expect(page.locator(".source-ao-assistant")).toHaveCount(0);
    }
  });


  test("Astro preview publishes a minimal SOURCE AO-only knowledge bundle", async ({ page }) => {
    const response = await page.request.get("/source-ao-assistant-knowledge.js");
    expect(response.status()).toBe(200);
    const bundle = await response.text();
    expect(bundle).toContain("window.SOURCE_AO_KNOWLEDGE");
    expect(bundle).toContain("SOURCE AO is the sourcing and procurement platform");
    expect(bundle).not.toMatch(/KARTA|HMATIAS Clean|Business Services|Integrated Yard|supplier_contact|purchase_price|adminToken|commercial margins/i);
    expect(bundle).not.toContain("window.HMATIAS_KNOWLEDGE");
  });

});
