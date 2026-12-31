import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const analytics = await readFile(new URL("../src/scripts/analytics.ts", import.meta.url), "utf8");
const layout = await readFile(new URL("../src/layouts/BaseLayout.astro", import.meta.url), "utf8");

test("Astro analytics is disabled unless explicitly enabled for the indexed production host", () => {
  assert.match(analytics, /PUBLIC_ANALYTICS_ENABLED === "true"/);
  assert.match(analytics, /comercialhmatiasps\.com/);
  assert.match(analytics, /noindex/i);
  assert.match(layout, /PUBLIC_ANALYTICS_ENABLED === "true" && indexingEnabled/);
});

test("GTM and all analytics events require Cookiebot statistics consent", () => {
  assert.match(analytics, /Cookiebot\?\.consent\?\.statistics/);
  assert.match(analytics, /if \(!statisticsAllowed\(\) \|\| gtmLoaded/);
  assert.match(analytics, /if \(!statisticsAllowed\(\)\) return/);
  assert.match(analytics, /CookiebotOnConsentReady/);
  assert.match(analytics, /CookiebotOnDecline/);
});

test("GTM is the only tag loader and advertising consent remains denied", () => {
  assert.match(analytics, /PUBLIC_GTM_CONTAINER_ID/);
  assert.match(analytics, /GTM-\[A-Z0-9\]/);
  assert.match(analytics, /ad_storage: "denied"/);
  assert.doesNotMatch(analytics, /googletagmanager\.com\/gtag\/js/);
  assert.doesNotMatch(analytics, /G-JNJDL6LZFY/);
});

test("analytics source contains no form-field extraction or raw query/referrer transmission", () => {
  assert.doesNotMatch(analytics, /FormData\(/);
  assert.doesNotMatch(analytics, /\.value\b/);
  assert.doesNotMatch(analytics, /page_location\s*:/);
  assert.doesNotMatch(analytics, /searchParams\.toString\(/);
  assert.match(analytics, /page_path: path/);
  assert.match(analytics, /ai_provider/);
  assert.ok(analytics.includes('emit("contact_click"'), "contact clicks must retain the shared event");
  assert.match(analytics, /contactMethod === "phone" \? "phone_click" : contactMethod === "email" \? "email_click" : "whatsapp_click"/);
  for (const eventName of ["service_click", "trust_center_click", "smart_route_click", "project_engagement", "catalogue_open", "file_download"]) {
    assert.ok(analytics.includes(`emit("${eventName}"`), `missing legacy-compatible event: ${eventName}`);
  }
});

test("confirmed lead event is separate from form submission", () => {
  assert.match(analytics, /emit\("form_submit"/);
  assert.match(analytics, /hmatias:lead-confirmed/);
  assert.match(analytics, /"generate_lead"/);
});

test("existing SOURCE AO and Smart RFQ scripts are connected to the privacy-safe analytics bridge", async () => {
  const sourceRfq = await readFile(new URL("../../../source-ao/rfq.js", import.meta.url), "utf8");
  const partnerApplication = await readFile(new URL("../../../source-ao/partner-application.js", import.meta.url), "utf8");
  const smartRfq = await readFile(new URL("../src/scripts/smart-rfq.js", import.meta.url), "utf8");
  assert.match(analytics, /hmatiasAnalytics =/);
  assert.match(analytics, /trackableEvents/);
  assert.match(analytics, /allowedParameterKeys/);
  assert.match(sourceRfq, /hmatiasAnalytics\?\.confirmLead\?\./);
  assert.match(partnerApplication, /confirmLead\?\.\('partner_application'/);
  assert.match(smartRfq, /hmatiasAnalytics\?\.track/);
});

test("commercial service pages expose measurable, service-specific quotation actions", async () => {
  const pages = [
    ["../src/pages/construcao/index.astro", "construction", "whatsapp", "email"],
    ["../src/pages/facilities/index.astro", "facilities", "whatsapp", "email"],
    ["../src/pages/supply/index.astro", "supply", "smart_rfq", "whatsapp"]
  ];
  for (const [path, service, ...methods] of pages) {
    const content = await readFile(new URL(path, import.meta.url), "utf8");
    for (const method of methods) {
      assert.ok(content.includes(`data-analytics-service="${service}" data-analytics-method="${method}"`),
        `${path} must expose a measurable ${service} ${method} quote action`);
    }
  }

  const business = await readFile(new URL("../src/pages/business-services/index.astro", import.meta.url), "utf8");
  const englishBusiness = await readFile(new URL("../src/pages/en/business-services/index.astro", import.meta.url), "utf8");
  assert.ok(englishBusiness.includes('getBusinessServicesContactHref(true, siteHostname)'),
    "English Business Services must use the approved production form or safe preview email route");
  assert.ok(business.includes('getBusinessServicesContactHref(false, siteHostname)'),
    "Business Services must report the correct production or preview enquiry method");
  assert.ok(business.includes('data-analytics-service="business_services" data-analytics-method="whatsapp"'),
    "Business Services must expose a measurable WhatsApp action");
  assert.ok(business.includes('data-analytics-service="business_services" data-analytics-method="email"'),
    "Business Services must expose a measurable email action");
  assert.ok(business.includes('data-analytics-method="website_form" href={bookingHref}'),
    "Business Services assessment CTA must be tracked as the website enquiry form used in preview and production");
});

test("Supply catalogue search, three published QR destinations and PPE quotation expose privacy-safe measurement hooks", async () => {
  const supply = await readFile(new URL("../src/pages/supply/index.astro", import.meta.url), "utf8");
  const englishSupply = await readFile(new URL("../src/pages/en/supply/index.astro", import.meta.url), "utf8");
  const technicalCatalogue = await readFile(new URL("../src/components/SupplyTechnicalCatalogue.astro", import.meta.url), "utf8");
  const catalogueCards = await readFile(new URL("../src/components/SupplyCatalogueQrCards.astro", import.meta.url), "utf8");
  assert.doesNotMatch(supply, /supplySearchInput|supplyProductGrid|supplyQuoteCart/,
    "The main Supply page must stay free of the detailed product catalogue.");
  assert.match(technicalCatalogue, /data-analytics-form="supply_catalogue_search"/,
    "The dedicated technical catalogue must retain measurable catalogue search.");
  assert.match(catalogueCards, /analyticsCatalogue: "diamond_tools"/);
  assert.equal((catalogueCards.match(/id: "(?:technical-tools|shakti-pumps|synvor-industrial)"/g) || []).length, 6,
    "The bilingual QR component must contain exactly three catalogue families in each language.");
  assert.doesNotMatch(catalogueCards, /ADY-FERRAZ|ady-ferraz|ppe_workwear/i,
    "The removed partner catalogue must not remain in the published QR component.");
  assert.match(supply, /id="epi-fardamento"[\\s\\S]*?data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="smart_rfq"/,
    "The Portuguese PPE enquiry must retain privacy-safe quotation measurement.");
  assert.match(englishSupply, /id="ppe-workwear"[\\s\\S]*?data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="smart_rfq"/,
    "The English PPE enquiry must retain privacy-safe quotation measurement.");
  assert.match(catalogueCards, /data-analytics-event="catalogue_open" data-analytics-catalogue=\{item\.analyticsCatalogue\}/);
  assert.match(catalogueCards, /target="_blank" rel="noopener noreferrer"/,
    "Each QR and direct catalogue link must open separately.");
  assert.match(supply, /data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="smart_rfq"/);
  assert.match(analytics, /form_id: formId/);
  assert.doesNotMatch(analytics, /form\.elements|FormData\(/);
});


test("Business Services quotation CTAs have unique analytics attributes", async () => {
  const business = await readFile(new URL("../src/pages/business-services/index.astro", import.meta.url), "utf8");
  assert.doesNotMatch(business, /data-analytics-event="quote_cta_click"[^>]*data-analytics-event=/);
  assert.doesNotMatch(business, /data-analytics-service="business_services"[^>]*data-analytics-service=/);
  assert.doesNotMatch(business, /data-analytics-method="whatsapp"[^>]*data-analytics-method=/);
});

test("all Supply subroutes, including Architectural Solutions, are attributed to Supply", () => {
  assert.ok(analytics.includes("if (/^\\/(?:en\\/)?supply(?:\\/|$)/.test(p)) return \"supply\";"));
});

test("Architectural Solutions quotations and manufacturer catalogue clicks carry safe analytics labels in PT and EN", async () => {
  const pages = [
    "../src/pages/supply/solucoes-arquitetonicas/index.astro",
    "../src/pages/en/supply/architectural-solutions/index.astro",
  ];
  for (const path of pages) {
    const content = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(content, /data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="smart_rfq"/);
    assert.match(content, /data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="contact_form"/);
    assert.match(content, /data-analytics-event="catalogue_open" data-analytics-catalogue="xiao_heng_product"/);
    assert.equal((content.match(/data-analytics-method="smart_rfq"/g) || []).length, 19,
      "Each page must measure the two RFQ CTAs and all 17 product quotation actions.");
    assert.equal((content.match(/data-analytics-catalogue="xiao_heng_product"/g) || []).length, 17);
  }
});



test("Meta Pixel is production-only and loaded only after Cookiebot marketing consent", async () => {
  const metaPixel = await readFile(new URL("../src/scripts/meta-pixel.ts", import.meta.url), "utf8");
  for (const expected of [
    'PUBLIC_META_PIXEL_ENABLED === "true"',
    "1492867486297672",
    "comercialhmatiasps.com",
    "Cookiebot?.consent?.marketing",
    'fbq("consent", "revoke")',
    'fbq("consent", "grant")',
    'fbq("set", "autoConfig", false, pixelId)',
    "https://connect.facebook.net/en_US/fbevents.js",
    'fbq("track", eventName, params)',
    '"PageView" | "ViewContent" | "Contact" | "Lead"',
    "hmatias:lead-confirmed"
  ]) assert.ok(metaPixel.includes(expected), "Meta Pixel integration missing: " + expected);
  assert.match(metaPixel, /noindex/i);
  assert.doesNotMatch(metaPixel, /FormData\(|\.value\b|document\.referrer|searchParams|<noscript>/);
});

test("Astro layout loads Cookiebot for either consent-gated integration and keeps previews disabled", () => {
  assert.ok(layout.includes('PUBLIC_META_PIXEL_ENABLED === "true" && indexingEnabled'));
  assert.ok(layout.includes("const consentManagerEnabled = analyticsEnabled || metaPixelEnabled"));
  assert.ok(layout.includes('consentManagerEnabled && <script is:inline id="Cookiebot"'));
  assert.ok(layout.includes('metaPixelEnabled && <script data-cookieconsent="ignore">import "../scripts/meta-pixel";</script>'));
});

test("privacy and cookie policies disclose Meta Pixel marketing consent in Portuguese and English", async () => {
  const ptPrivacy = await readFile(new URL("../src/pages/privacidade/index.astro", import.meta.url), "utf8");
  const enPrivacy = await readFile(new URL("../src/pages/en/privacy/index.astro", import.meta.url), "utf8");
  const ptCookies = await readFile(new URL("../src/pages/cookies/index.astro", import.meta.url), "utf8");
  const enCookies = await readFile(new URL("../src/pages/en/cookies/index.astro", import.meta.url), "utf8");
  for (const content of [ptPrivacy, enPrivacy, ptCookies, enCookies]) {
    assert.match(content, /Meta Pixel/);
    assert.match(content, /marketing/i);
  }
  assert.match(ptCookies, /PUBLIC_META_PIXEL_ENABLED/);
});
