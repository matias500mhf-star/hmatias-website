import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { resolveSiteUrl } from "./scripts/site-url.mjs";

export default defineConfig({
  output: "static",
  integrations: [react()],
  site: resolveSiteUrl(process.env),
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  trailingSlash: "always",
  redirects: {
    "/areas-de-negocio": "/#servicos",
    "/en/business-areas": "/en/#services",
    "/karta/": "/source-ao/",
    "/en/karta/": "/en/source-ao/",
    "/rfq.html": "/source-ao/smart-rfq/",
    "/rfq-en.html": "/en/source-ao/smart-rfq/",
    "/source-ao/rfq.html": "/source-ao/smart-rfq/",
    "/source-ao/index.html": "/source-ao/",
    "/source-ao/partner-application.html": "/source-ao/parceiros/",
    "/en/source-ao/index.html": "/en/source-ao/",
    "/en/source-ao/partner-application.html": "/en/source-ao/partners/"
  },
  build: {
    format: "directory",
    assets: "_astro"
  },
  vite: {
    plugins: [tailwindcss()],
    server: {
      host: "127.0.0.1"
    }
  }
});