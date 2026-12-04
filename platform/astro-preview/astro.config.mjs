import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { resolveSiteUrl } from "./scripts/site-url.mjs";

export default defineConfig({
  output: "static",
  integrations: [react()],
  site: resolveSiteUrl(process.env),
  trailingSlash: "always",
  redirects: {
    "/areas-de-negocio": "/#servicos",
    "/en/business-areas": "/en/#services",
    "/karta/": "/source-ao/",
    "/en/karta/": "/en/source-ao/"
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