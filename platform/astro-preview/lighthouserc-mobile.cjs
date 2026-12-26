module.exports = {
  ci: {
    collect: {
      // Mobile performance baseline for the main conversion and credibility journeys.
      url: [
        "http://127.0.0.1:4321/",
        "http://127.0.0.1:4321/construcao/",
        "http://127.0.0.1:4321/facilities/",
        "http://127.0.0.1:4321/supply/",
        "http://127.0.0.1:4321/supply/solucoes-arquitetonicas/",
        "http://127.0.0.1:4321/contacto/",
        "http://127.0.0.1:4321/business-services/",
        "http://127.0.0.1:4321/credibilidade/",
        "http://127.0.0.1:4321/source-ao/",
        "http://127.0.0.1:4321/source-ao/smart-rfq/",
        "http://127.0.0.1:4321/en/",
        "http://127.0.0.1:4321/en/supply/",
        "http://127.0.0.1:4321/en/supply/architectural-solutions/",
        "http://127.0.0.1:4321/en/contact/",
        "http://127.0.0.1:4321/en/credibility/",
        "http://127.0.0.1:4321/en/source-ao/smart-rfq/",
      ],
      numberOfRuns: 1,
      startServerCommand: "npm run preview -- --host 127.0.0.1 --port 4321 --strictPort",
      startServerReadyPattern: "127\\.0\\.0\\.1:4321",
      startServerReadyTimeout: 30_000,
      settings: {
        formFactor: "mobile",
        chromeFlags: "--no-sandbox",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.75 }],
        "categories:accessibility": ["warn", { minScore: 0.9 }],
        "categories:best-practices": ["warn", { minScore: 0.9 }],
        // Preview is intentionally noindex; the crawlability penalty is expected until production.
        "categories:seo": ["warn", { minScore: 0.65 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 4000 }],
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.1 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci",
    },
  },
};
