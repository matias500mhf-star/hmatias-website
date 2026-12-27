# HMATIAS — Meta Pixel integration

Date: 27 December 2026  
Branch: `qa-base/hmatias-astro-20261111`  
Pull request: #327  
Pixel ID supplied by HMATIAS: `1492867486297672`

## Implementation

- Add the Meta Pixel only when `PUBLIC_META_PIXEL_ENABLED=true` is explicitly set in a production build.
- The default Pixel ID is `1492867486297672`; `PUBLIC_META_PIXEL_ID` can override it. The ID is public configuration, not a secret.
- Load Cookiebot when either statistics analytics or the Meta Pixel is enabled. The Pixel has a separate consent requirement: Cookiebot `consent.marketing`.
- Do not request `connect.facebook.net` before marketing consent. On consent withdrawal, call Meta's `fbq('consent', 'revoke')`; on consent, grant permission.
- Disable Pixel automatic configuration and do not send advanced matching fields.
- Do not add a `noscript` image beacon, because it would bypass the visitor's consent choice.
- Exclude preview hosts, noindex pages and private SOURCE AO/admin routes.
- Avoid initialization when another `fbq` instance is already present, preventing duplicate PageView/Lead events if another integration exists.

## Events

| Meta event | HMATIAS trigger | Notes |
|---|---|---|
| `PageView` | Public page load, after marketing consent | One initial page view per page load |
| `ViewContent` | Main service, Supply, works-catalogue and contact pages | Uses fixed page labels only |
| `Contact` | WhatsApp, phone, email or quotation CTA click | Does not send destination URLs or message content |
| `Lead` | Existing trusted `hmatias:lead-confirmed` event | Only after server-confirmed request receipt |

No visitor-entered field values, names, email addresses, telephone numbers, messages, RFQ descriptions, supplier details or assistant conversations are passed as custom event data.

## Release and validation

- Preview builds remain disabled because `PUBLIC_INDEXING_ENABLED=false` and `PUBLIC_META_PIXEL_ENABLED` is unset/false.
- Production enablement requires a deliberate production environment setting: `PUBLIC_META_PIXEL_ENABLED=true`.
- Before release, confirm in Meta Events Manager that this Pixel belongs to HMATIAS, the correct business owns it, the website domain is permitted, and the same Pixel is not also configured in Google Tag Manager or another script.
- After the production flag is set, test consent declined, consent accepted, withdrawal and re-consent. Verify PageView, ViewContent, Contact and Lead in Events Manager / Test Events and Meta Pixel Helper.
- GitHub regression tests cover environment gating, Cookiebot marketing consent, consent revoke/grant, event names, no form-value extraction, and policy disclosures.

This change does not enable the Pixel in production, change DNS, merge PR #327 or publish the website.
