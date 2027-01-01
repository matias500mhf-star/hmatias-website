import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const scriptPath = fileURLToPath(new URL("./noindex-legacy-pages.mjs", import.meta.url));

test("preserved legacy pages stay noindex while consolidated service routes become redirect stubs", () => {
  const temp = mkdtempSync(join(tmpdir(), "hmatias-legacy-noindex-"));
  try {
    const outputRoot = join(temp, "dist");
    mkdirSync(join(outputRoot, "source-ao"), { recursive: true });
    mkdirSync(join(outputRoot, "coberturas-industriais"), { recursive: true });
    writeFileSync(join(outputRoot, "construcao.html"), '<!doctype html><html><head><title>Legacy construction</title><meta name="robots" content="index,follow"><link rel="canonical" href="https://comercialhmatiasps.com/construcao.html"></head><body>Legacy</body></html>');
    writeFileSync(join(outputRoot, "rfq.html"), '<!doctype html><html><head><title>Legacy RFQ</title></head><body>Legacy form</body></html>');
    writeFileSync(join(outputRoot, "index.html"), '<!doctype html><html><head><title>New homepage</title></head><body>New</body></html>');
    writeFileSync(join(outputRoot, "coberturas-industriais/index.html"), '<!doctype html><html><head><title>Retired industrial roofing</title></head><body>Retired industrial roofing content</body></html>');
    writeFileSync(join(outputRoot, "coberturas-industriais.html"), '<!doctype html><html><head><title>Legacy roofing page</title></head><body>Full old roofing page</body></html>');
    writeFileSync(join(outputRoot, "fornecimento-de-epi-e-fardamento.html"), '<!doctype html><html><head><title>Legacy PPE page</title></head><body>Full old PPE page</body></html>');
    writeFileSync(join(outputRoot, "source-ao/privacy.html"), '<!doctype html><html><head><title>Current privacy page</title></head><body>Privacy</body></html>');

    const manifestPath = join(temp, "manifest.json");
    writeFileSync(manifestPath, JSON.stringify({
      routes: [
        { source_url: "https://comercialhmatiasps.com/construcao.html", preview_target: "/construcao/", treatment: "preview_route_pending_redirect_approval" },
        { source_url: "https://comercialhmatiasps.com/coberturas-industriais/", preview_target: "/construcao/#coberturas-industriais", treatment: "preview_route_consolidated" },
        { source_url: "https://comercialhmatiasps.com/coberturas-industriais.html", preview_target: "/construcao/#coberturas-industriais", treatment: "preview_route_consolidated" },
        { source_url: "https://comercialhmatiasps.com/fornecimento-de-epi-e-fardamento.html", preview_target: "/supply/#epi-fardamento", treatment: "preview_route_consolidated" },
        { source_url: "https://comercialhmatiasps.com/rfq.html", preview_target: null, treatment: "preserve_official" },
        { source_url: "https://comercialhmatiasps.com/index.html", preview_target: "/", treatment: "preview_route_pending_redirect_approval" },
        { source_url: "https://comercialhmatiasps.com/source-ao/privacy.html", preview_target: null, treatment: "preserve_official" },
        { source_url: "https://comercialhmatiasps.com/source-ao/ops.html", preview_target: null, treatment: "preserve_official" },
        { source_url: "https://comercialhmatiasps.com/missing.html", preview_target: null, treatment: "unverified_repository_page" }
      ]
    }));

    const output = execFileSync(process.execPath, [scriptPath, outputRoot, manifestPath], { encoding: "utf8" });
    const construction = readFileSync(join(outputRoot, "construcao.html"), "utf8");
    const rfq = readFileSync(join(outputRoot, "rfq.html"), "utf8");
    const homepage = readFileSync(join(outputRoot, "index.html"), "utf8");
    const privacy = readFileSync(join(outputRoot, "source-ao/privacy.html"), "utf8");
    const roofingRedirect = readFileSync(join(outputRoot, "coberturas-industriais/index.html"), "utf8");
    const roofingHtmlRedirect = readFileSync(join(outputRoot, "coberturas-industriais.html"), "utf8");
    const ppeHtmlRedirect = readFileSync(join(outputRoot, "fornecimento-de-epi-e-fardamento.html"), "utf8");

    assert.match(output, /3 consolidated redirects/);
    assert.match(output, /5 noindex pages/);
    assert.match(construction, /name="robots" content="noindex, follow"/);
    assert.match(construction, /rel="canonical" href="https:\/\/comercialhmatiasps\.com\/construcao\//);
    assert.doesNotMatch(construction, /canonical" href="https:\/\/comercialhmatiasps\.com\/construcao\.html/);
    assert.match(rfq, /name="robots" content="noindex, follow"/);
    assert.doesNotMatch(rfq, /rel="canonical"/);
    assert.doesNotMatch(homepage, /noindex, follow/);
    assert.doesNotMatch(privacy, /noindex, follow/);
    assert.match(roofingRedirect, /http-equiv="refresh" content="0;url=\/construcao\/#coberturas-industriais"/);
    assert.match(roofingRedirect, /name="robots" content="noindex, follow"/);
    assert.match(roofingRedirect, /rel="canonical" href="https:\/\/comercialhmatiasps\.com\/construcao\/"/);
    assert.doesNotMatch(roofingRedirect, /Retired industrial roofing content/);
    assert.match(roofingHtmlRedirect, /http-equiv="refresh" content="0;url=\/construcao\/#coberturas-industriais"/);
    assert.match(roofingHtmlRedirect, /rel="canonical" href="https:\/\/comercialhmatiasps\.com\/construcao\/"/);
    assert.doesNotMatch(roofingHtmlRedirect, /Full old roofing page/);
    assert.match(ppeHtmlRedirect, /http-equiv="refresh" content="0;url=\/supply\/#epi-fardamento"/);
    assert.match(ppeHtmlRedirect, /rel="canonical" href="https:\/\/comercialhmatiasps\.com\/supply\/"/);
    assert.doesNotMatch(ppeHtmlRedirect, /Full old PPE page/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("missing legacy routes marked for preservation stop the production artifact", () => {
  const temp = mkdtempSync(join(tmpdir(), "hmatias-legacy-missing-"));
  try {
    const outputRoot = join(temp, "dist");
    mkdirSync(outputRoot, { recursive: true });
    const manifestPath = join(temp, "manifest.json");
    writeFileSync(manifestPath, JSON.stringify({
      routes: [
        { source_url: "https://comercialhmatiasps.com/required-legacy-form.html", preview_target: null, treatment: "preserve_official" }
      ]
    }));
    const result = spawnSync(process.execPath, [scriptPath, outputRoot, manifestPath], { encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /marked for preservation is missing/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
