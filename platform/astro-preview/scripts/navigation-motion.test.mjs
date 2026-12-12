import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const config = await readFile(new URL("../astro.config.mjs", import.meta.url), "utf8");
const globalStyles = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
const header = await readFile(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");

test("Astro prefetch is enabled selectively instead of fetching every route", () => {
  assert.match(config, /prefetch:\s*\{\s*prefetchAll:\s*false,\s*defaultStrategy:\s*"hover"\s*\}/);
  assert.ok((header.match(/data-astro-prefetch="hover"/g) || []).length >= 15,
    "primary internal navigation should opt in to intent-based prefetch");
  assert.doesNotMatch(header, /data-astro-prefetch="load"/,
    "navigation must not eagerly download every route on page load");
});

test("native cross-document transitions enhance the MPA without requiring client-side routing", () => {
  assert.match(globalStyles, /@view-transition\s*\{\s*navigation:\s*auto;\s*\}/);
  assert.match(globalStyles, /::view-transition-old\(root\)/);
  assert.match(globalStyles, /::view-transition-new\(root\)/);
  assert.match(globalStyles, /prefers-reduced-motion:\s*no-preference/);
});

test("scroll-linked content reveals are progressive and respect reduced motion", async () => {
  assert.match(globalStyles, /@supports\s*\(animation-timeline:\s*view\(\)\)/);
  assert.match(globalStyles, /animation-timeline:\s*view\(\)/);
  assert.match(globalStyles, /animation-range:\s*entry/);
  assert.match(globalStyles, /prefers-reduced-motion:\s*no-preference/);

  const pagePaths = [
    "../src/pages/empresa/index.astro",
    "../src/pages/credibilidade/index.astro",
    "../src/pages/en/about/index.astro",
    "../src/pages/en/credibility/index.astro"
  ];
  for (const path of pagePaths) {
    const page = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(page, /hm-scroll-reveal/,
      `${path} should include motion-enhanced content blocks`);
  }
});
