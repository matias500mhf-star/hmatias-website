import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

test("preview robots blocks crawling and does not advertise a sitemap", async () => {
  const robots = await readFile(join(dist, "robots.txt"), "utf8");
  assert.match(robots, /^User-agent: \*\s+Disallow: \/\s*$/);
  await assert.rejects(readFile(join(dist, "sitemap.xml"), "utf8"), { code: "ENOENT" });
});

test("Cloudflare Pages preview publishes route-wide noindex and security headers", async () => {
  const headers = await readFile(join(dist, "_headers"), "utf8");
  assert.match(headers, /^\/\*\s*$/m, "Cloudflare Pages header rule must cover every preview path");
  assert.match(headers, /^\s*X-Robots-Tag:\s*noindex,\s*nofollow\s*$/im);
  assert.match(headers, /^\s*X-Content-Type-Options:\s*nosniff\s*$/im);
  assert.match(headers, /^\s*X-Frame-Options:\s*DENY\s*$/im);
  assert.match(headers, /^\s*Referrer-Policy:\s*strict-origin-when-cross-origin\s*$/im);
});

test("every generated HTML page is explicitly non-indexable", async () => {
  const files = await htmlFiles(dist);
  assert.ok(files.length >= 40, "Expected the complete bilingual preview, found " + files.length + " HTML files");
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const robotsTags = [...html.matchAll(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi)];
    assert.equal(robotsTags.length, 1, "Expected exactly one robots directive: " + file);
    const robotsContent = robotsTags[0][0].match(/\bcontent=["']([^"']+)["']/i)?.[1] ?? "";
    const isRedirect = /<meta[^>]+http-equiv=["']refresh["']/i.test(html);
    assert.match(robotsContent, /\bnoindex\b/i, file);
    if (!isRedirect) assert.match(robotsContent, /\bnofollow\b/i, file);
  }
});

test("preview pages do not publish production canonicals", async () => {
  const files = await htmlFiles(dist);
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (canonical) assert.doesNotMatch(canonical[1], /^https:\/\/comercialhmatiasps\.com(?:\/|$)/i, file);
  }
});

test("preview publishes the authoritative HMATIAS AI and company profile files", async () => {
  const llms = await readFile(join(dist, "llms.txt"), "utf8");
  const profileText = await readFile(join(dist, "company-profile.json"), "utf8");
  const profile = JSON.parse(profileText);

  assert.match(llms, /HMATIAS operates through four service areas:/);
  assert.match(llms, /technical procurement and supply/i);
  assert.match(llms, /SOURCE AO is a supplier-market research and quotation-intake platform/);
  assert.doesNotMatch(llms, /KARTA Wallet/i);

  assert.equal(profile.brandName, "HMATIAS");
  assert.equal(profile.schemaVersion, "1.5");
  assert.equal(profile.marketReach.registeredOperatingBase, "Viana, Luanda, Angola");
  assert.equal(profile.marketReach.overseasOfficesClaimed, false);
  assert.equal(profile.supplyModel.ownedStock, false);
  assert.equal(profile.commercialTools.some((tool) => tool.name === "SOURCE AO"), true);
  assert.equal(profile.commercialTools.some((tool) => /KARTA/i.test(tool.name)), false);
});


test("preview company profile publishes verified MPME and quality status", async () => {
  const llms = await readFile(join(dist, "llms.txt"), "utf8");
  const profile = JSON.parse(await readFile(join(dist, "company-profile.json"), "utf8"));
  assert.match(llms, /MPME microenterprise certificate: 3451\/2026/i);
  assert.match(llms, /ISO 9001:2015 quality-management system: implementation in progress; HMATIAS does not claim to hold ISO 9001 certification/i);
  assert.match(llms, /Do not infer exclusive representation, undisclosed partnerships, live stock, fixed prices, guaranteed lead times or certifications not explicitly listed here/i);
  assert.equal(profile.founded, "2023-07-12");
  assert.equal(profile.address.street, "Rua A, Casa n.º 31, Bairro 1.º de Maio");
  assert.equal(profile.credentials.mpme.certificateNumber, "3451/2026");
  assert.equal(profile.credentials.mpme.issuedOn, "2026-11-16");
  assert.equal(profile.credentials.qualityManagement.certified, false);
  assert.equal(profile.supplierQualification.generalPrequalificationClaimed, false);
});

test("homepage structured data exposes the verified HMATIAS management contact", async () => {
  const html = await readFile(join(dist, "index.html"), "utf8");
  const structuredDataTag = html.match(/<script\\s+type=["']application\\/ld\\+json["'][^>]*>([\\s\\S]*?)<\\/script>/i);
  assert.ok(structuredDataTag, "Homepage must publish JSON-LD structured data");

  const structuredData = JSON.parse(structuredDataTag[1]);
  const organisation = structuredData["@graph"].find((entity) => entity["@type"] === "Organization");
  assert.ok(organisation, "Structured data must include the HMATIAS Organization entity");

  const managementContact = organisation.contactPoint.find(
    (contact) => contact.contactType === "Contacto da gerência"
  );
  assert.ok(managementContact, "Structured data must identify the management contact");
  assert.equal(managementContact.telephone, "+244 974 429 090");
  assert.equal(managementContact.url, "https://wa.me/244974429090");
});
