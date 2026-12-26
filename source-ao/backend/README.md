# Source AO Backend

Cloudflare backend for Source AO. Server files are excluded from the public HMATIAS website artifact; API deployment is managed by the production release workflow.

## Architecture

- Edge API: Cloudflare Worker-compatible runtime.
- Persistent data: D1/SQLite-compatible schema.
- Public routes: catalogue search, anonymised procurement, active opportunities and customer RFQ intake/tracking.
- Supplier routes: signed, expiring confirmation links.
- HMATIAS routes: bearer-protected creation/review/approval.
- Trust model: supplier responses never become public facts until HMATIAS review creates an approved observation.

## Required secrets

Never commit these values.

- `ADMIN_API_TOKEN` — protects HMATIAS internal write/review routes.
- `CONFIRMATION_SECRET` — HMAC secret used to sign supplier confirmation links.

`PUBLIC_ORIGIN` is non-secret and may be configured in `wrangler.jsonc`.

## Database setup

1. Create a database named `source-ao` in the target environment.
2. Replace `REPLACE_AT_DEPLOY_TIME` locally with the actual database identifier or inject the binding through the deployment environment.
3. Apply `migrations/0001_init.sql`.
4. Export the existing verified static seed data:

```bash
node scripts/export-seed-sql.mjs > seed.sql
```

5. Review `seed.sql` before importing it. The seed contains supplier/service/opportunity discovery records only; it does not create fake stock observations.

## API zones

### Public

`GET /health`

`GET /api/search?q=<query>&location=Luanda`

`GET /api/opportunities`

Public search can return catalog/service matches and approved, unexpired observations. Expired availability is not presented as current.

`GET /api/procurement-mission?q=<query>&location=Luanda`

Both public search and procurement use explicit response projections. They retain product specifications, evidence status and dates, but do not return supplier/provider identities, contacts, shortlists or purchase prices. Service results describe categories, not named providers. The legacy core search entry point uses the same projection.

### Gemini free-tier search expansion (production)

`GET /api/search-intelligence` keeps a deterministic local search plan as fallback. When enabled, the Worker sends only the user search query to the Gemini Developer API; location, urgency, quantity, RFQ fields and contact details are excluded. Gemini may contribute up to eight query variants. The browser never receives the API key. The public page identifies whether Gemini or local fallback produced the plan.

Use only a Gemini API key from an AI Studio project explicitly on the Free tier, stored as the GitHub production environment secret `GEMINI_API_KEY`. Never put it in website runtime config, frontend scripts, or commits. Free-tier eligibility, model availability and quotas can change; a missing key, quota error or timeout leaves the local search active. Google may use free-tier prompts to improve its products, so never submit personal, confidential or commercially sensitive requirements.

Automated Google Search grounding is not enabled: Google's current Gemini API terms classify Search grounding through the API as a paid service. Source AO instead provides clearly labelled public Google search links and its local search/RFQ workflow. Do not activate grounding unless HMATIAS explicitly approves a paid Google project.

Only the public-safe `catalog.json`, `public-catalog.json`, `opportunities.json` and `source-registry.json` are copied into public production/staging assets. The RFQ static fallback uses `public-catalog.json`, which is a parity-checked projection excluding `item-formaldehyde`. Offline search uses catalogue families without asserting stock. Supplier, service, observation and verification queue data remain excluded from those artifacts.

Supplier contact data is not part of `source-ao/data/suppliers.json` in the current branch or of the SQL seed. The controlled migration sends legacy contact rows through the admin-only migration endpoint, encrypts them into `private_sourcing_suppliers` with AES-GCM using `PII_ENCRYPTION_KEY`, migrates legacy discovery-candidate contacts into `private_contact_encrypted`, and clears plaintext columns. The Ops Desk loads the supplier directory from the authenticated API; private contact details are returned only from admin-authorized endpoints.\n\n**Residual exposure:** the public Git history still contains legacy commit `2de50ecc5d02cce4d5f600ab59813431bda04a18`, which includes the earlier supplier file. Removing contacts from the current branch does not remove historical Git objects, raw commit links, forks or existing clones. The staging migration deliberately does not fetch or re-import data from Git history; it only encrypts and clears legacy contact fields already present in the isolated D1 database. Do not treat this as complete privacy remediation until the repository is made private or the affected history is rewritten, and forks/clones are reviewed. Keep this P0 limitation visible in every release review.

### Supplier confirmation

`GET /api/confirm/:requestId?token=<signed-token>`

`POST /api/confirm/:requestId?token=<signed-token>`

Supplier responses are stored with status `supplier_responded`; they are not published automatically.

### HMATIAS internal

Requires `Authorization: Bearer <ADMIN_API_TOKEN>`.

`GET /api/admin/procurement-mission?q=<query>&location=Luanda`

The authenticated procurement route retains supplier contact details, shortlists and purchase information for HMATIAS operations. Supplying an admin token to the public route does not expand its response.

`POST /api/admin/items`

`POST /api/admin/verification-requests`

`GET /api/admin/verification-requests?status=<status>`

`POST /api/admin/verification/:requestId/approve`

Approval creates an immutable market observation with an expiry window.

## Verification lifecycle

1. HMATIAS creates a verification request.
2. API creates a 48-hour signed confirmation link.
3. Supplier confirms availability/quantity/price or unavailability.
4. Response enters `supplier_responded` state.
5. HMATIAS reviews and normalizes the item.
6. Approval creates one of:
   - `in_stock_confirmed` — default freshness 24 hours;
   - `supplier_confirmed` — default freshness 72 hours;
   - `unavailable`.
7. Public search computes freshness from the observation expiry and downgrades expired records to `needs_reconfirmation`.

## Local quality checks

No external package is required for the trust tests:

```bash
node --check src/index.js
node --test test/*.test.mjs
```

The Source AO GitHub workflow runs these checks together with the static data validator.



## Official Angola public procurement notices (SNCP)

The Radar includes a read-only adapter for the public listing service used by the official [Portal de Compras Públicas](https://compraspublicas.minfin.gov.ao/ComprasPublicas/).

- Public endpoint: `POST https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar`.
- The request is a public search/list operation with bounded pagination; it does not authenticate a supplier, submit a bid, register a supplier, or change a procurement record.
- Every scan queries the most recent 90 days, ordered by publication date descending. It refreshes page 1 on every scan and uses a persisted D1 cursor to rotate through up to two additional pages (50 records each), so older notices in the 90-day window are not permanently starved by repeated reads of the first page.
- The adapter accepts only the exact official SNCP host and listing path. It validates the response envelope, reads the public reference, contracting entity, procedure type, contract object, publication date, deadline, execution location and status, and drops expired/cancelled notices.
- Original notice evidence is linked to the public SNCP announcement mirror: `AnuncioPdfServlet` for SNCP-origin notices and `EspelhoProcedimentoEletronicoServlet` for electronic-procedure notices. Both link patterns have been checked against public notices.
- Public procurement contact emails and telephone numbers are deliberately not copied into the Source AO candidate summary or public opportunity projection.
- Candidates remain private and unverified until HMATIAS reviews the original notice and approves publication. A published notice is not evidence that HMATIAS is eligible, shortlisted, or has won the procedure.
- The source is registered by migration `0032_sncp_angola_official_source.sql` at a 15-minute interval. A source scan records the result and last-success/last-error state; operational readiness still depends on successful Worker deployment, scheduled execution and persisted candidate checks.

The Portal page is a JavaScript application; scraping its rendered HTML alone is not a reliable integration. Source AO calls the public listing service and validates the JSON result instead of treating the page shell as a notice feed.

## External supplier discovery — Brave Search pilot (staging only)

The administrative endpoint `POST /api/admin/supplier-discovery` can query Brave Search for public supplier leads in Angola (AO), Namibia (NA) and South Africa (ZA). It is deliberately restricted to `SOURCE_AO_ENV=staging`; production returns `404` even if the feature flag is accidentally enabled.

Before a staging deployment, configure the following in Cloudflare Workers & Pages → `source-ao-api-staging` → Settings → Variables and Secrets:

- Secret `BRAVE_SEARCH_API_KEY`: the Brave Search API subscription token. The value must remain a Worker secret and must never enter source files, GitHub variables, client JavaScript or Action logs.
- Variable `SOURCE_AO_AI_PILOT_ENABLED=true`: generated by the protected staging Wrangler config.
- Variable `SOURCE_AO_DISCOVERY_DAILY_LIMIT=5`: generated staging default; allowed range is 1–10.

The staging preflight checks the **name** of `BRAVE_SEARCH_API_KEY` without reading its value. If the secret name is absent, preflight stops before API acceptance tests, migration, or deployment. A successful name check does not prove the key is valid; a controlled staging query is still required to validate the provider response.

The staging deploy migrates only supplier and collector contact fields already present in the isolated `source-ao-staging` D1 database. The migration reads legacy D1 contact columns, encrypts each record with `PII_ENCRYPTION_KEY`, writes the encrypted contact to the private supplier record, and clears the plaintext columns in the same D1 batch. The workflow sends an empty import payload: it does not re-import supplier contacts from public Git history, scrape Git objects, or require a second contact-export secret. This avoids recreating exposure from historical public commits. The migration must confirm `remaining_legacy_contacts=0` before seeding continues.

The optional staging rollback rehearsal restores the API and web Worker versions only. It does **not** reverse D1 schema migrations, encrypted supplier-contact imports, or curated/synthetic seed records. The workflow therefore treats the staging database as a persistent QA environment after the run; this is not a full database rollback or a production recovery procedure. D1 changes must be reviewed separately, and any staging reset must be planned as a distinct operation.

If a staging deployment step fails after an API Worker deployment was attempted, the workflow restores the previously verified API and web Worker versions, runs both staging smoke checks, and verifies that the temporary pilot credential is rejected. This recovery is enabled only with rollback rehearsal and is a Worker-version recovery, not a D1 rollback; if Cloudflare rejects the recovery request or the smoke checks fail, the workflow reports staging recovery as incomplete and must not be treated as healthy.

Each market search consumes one internal daily request unit. The quota is reserved atomically before external calls; an over-limit multi-market request is rejected before Brave is called. This internal cap does not set a spending/request limit in the Brave account. Configure and review a separate provider-side usage or spend limit in the Brave dashboard before enabling ongoing use.

Successful Brave results are persisted in the same D1 collector tables as other sourcing runs: `search_runs`, `search_candidates` and `search_gaps`. Candidates use `source_type='search_result'`; the record retains the search market and source URL/snippet, but supplier location stays unset unless independently evidenced. Search results are leads, not verified suppliers. Product fit, stock, price, certificates, and delivery still require direct supplier confirmation and human review.

Every controlled staging deployment runs one live Angola query through `POST /api/admin/supplier-discovery` after the temporary validation credential is ready. The `brave:staging` check verifies the response, the run reference, and the matching candidate rows read back through the admin Collector API; it fails the release if Brave is unavailable, returns no usable source candidates, or the D1 projection does not match. This consumes exactly one unit from the staging discovery quota. The check logs only the run reference and counts, never the API key, response snippets or supplier contact details.

Materials that the deterministic search plan identifies as requiring compliance review are rejected before quota consumption or external search. Do not enable this pilot in production or use it to source regulated or hazardous materials without the required technical/legal review.

The internal discovery page displays the D1 search-run reference and persisted-candidate count after successful registration. Retrieve an individual run through the existing admin-only `GET /api/admin/collector/runs/:id` route. Admin endpoints continue to use the current shared bearer token; this pilot does not implement individual admin accounts or RBAC.

## Deployment gate

Do not deploy until all of the following are true:

- CI passes on the branch;
- dispatch the staging workflow with the synthetic E2E pilot enabled and Worker-version rollback rehearsal enabled (both are now the protected defaults);
- secrets are configured outside GitHub source files;
- database migrations are reviewed;
- confirmation flow is tested with a non-production supplier/test account;
- CORS origin is correct;
- frontend API base URL is configured only after backend health checks pass;
- rollback is prepared.

## Rollback

The public HMATIAS website does not depend on this backend. If the backend deployment fails, remove/disable the Source AO API endpoint or frontend API configuration; the HMATIAS main site remains unaffected.


## Public partner applications and privacy consent

The public `POST /api/partner-applications` intake requires `privacy_consent: true`. The API records the consent timestamp and notice version (`source-ao-partner-privacy-2026-11`) alongside each new application through migration `0027_partner_application_privacy_consent.sql`. Historical rows remain nullable; prior consent must not be inferred or backfilled.

Company identity and application classification are used for the private review queue. Registration number, contact name, email, WhatsApp, portfolio URL and commercial note remain inside the encrypted private profile. The public submission response contains only the application reference and review status. Listing, reading and reviewing applications continue to require administrator authorization.

The Astro preview partner form is intentionally disabled unless `PUBLIC_SOURCE_AO_API_BASE` points to an HTTPS staging Worker. For browser submissions to work, configure the staging environment's `SOURCE_AO_STAGING_PUBLIC_ORIGIN` to the exact HTTPS hostname assigned to the Astro preview and set the Astro preview's `PUBLIC_SOURCE_AO_API_BASE` to the deployed staging API URL. Apply migration 0027 to staging before enabling this form. Never point the preview at the production API.

## Commercial RFQ and partner notifications (production)

The Source AO API stores sourcing requests and partner applications in private D1 tables. Migration `0023_intake_alert_queue.sql` creates a durable notification outbox from both tables. **A stored SAO reference is not proof that the HMATIAS commercial inbox was notified.**

To activate email notification from the production deployment workflow, set the following in the GitHub repository/environment used by the production release:
- Repository/environment **secret** `SOURCE_AO_RESEND_API_KEY`: valid Resend API key with permission to send mail from a verified domain.
- Repository/environment **variable** `SOURCE_AO_ALERT_FROM` (optional override): by default `HMATIAS Source AO <geral@comercialhmatiasps.com>` from the verified domain.
- Repository/environment **variable** `SOURCE_AO_ALERT_TO` (optional override): by default `geral@comercialhmatiasps.com`.

Do **not** put the Resend API key into code, public forms, documentation or ChatGPT conversation content. GitHub Actions transfers the values to Cloudflare Worker secrets only when the restricted Resend API secret is present; sender and recipient have verified-domain defaults. If the key is missing, previously configured Worker secrets are preserved and outbound email remains unconfirmed.

After a controlled production deployment, verify the **admin-only** endpoint `GET /api/admin/intake-alerts/status` with the existing secret `ADMIN_API_TOKEN`. It exposes only `configured`, `pending` and `sent` counts, never client contact details. Then submit two labelled **test** records (one sourcing RFQ and one partner application), validate the references and D1 rows, and check the email inbox and D1 transition from pending to sent. Verify duplicate protection and retry on simulated provider failure. A provider-accepted email is not evidence of inbox delivery; review Resend delivery logs and the actual mailbox.

The production deploy job also runs read-only health, private-outbox and search verification after the migration. New notification rows are created only for **new** requests; no backfill is run against historical customers. The existing workbench uses an entirely separate `lead-intake/` Worker for non-SourceAO HMATIAS website forms; that integration remains disabled until independently tested with HubSpot and Turnstile.


### Secure setup for Source AO alerts
1. In Resend, create a **sending-only**, domain-restricted key for the verified sending domain; copy it once at creation.
2. In GitHub repository Settings → Secrets and variables → Actions, add a new repository secret named `SOURCE_AO_RESEND_API_KEY`. Never paste the secret into commits, issues, chats or Action logs.
3. With the secret configured, run the existing **Source AO Production Deploy** workflow using its approval gate or bump `.source-ao-production-release`. This transfers the token to the Worker through `wrangler secret put` and retains the verified-domain defaults.
4. Verify the admin endpoint returns `configured:true`. Then confirm one labelled test email and provider delivery status before treating the commercial inbox as alerted. Backlogged D1 alerts remain pending until processed by the scheduled job.


## Autonomous website updates and monitoring

See [AUTOMATION.md](./AUTOMATION.md) for the scheduled Worker jobs, five-minute Radar refresh, public automation-health endpoint, and the boundaries between automated data refresh and human-approved publication.


## Live public catalog

- `GET /api/catalog` returns only D1 catalog entries whose `public_visible` flag is enabled. The response is a safe projection with bilingual names, category, specification, unit, aliases and keywords; it excludes prices, supplier data, availability and internal notes.
- `GET /api/admin/catalog/items` and `PATCH /api/admin/catalog/items/:id` require `ADMIN_API_TOKEN`. The SOURCE AO Ops page provides the editor after the admin session is established.
- `POST /api/admin/items` creates an admin-managed catalog item. New items are private unless `public_visible: true` is explicitly supplied.
- RFQ form and server validation use the same public catalog. The form keeps a static fallback if the API is unavailable; the backend fails closed if it cannot load the published catalog.
- Admin-managed catalog values and visibility survive subsequent seed deployments. Seed-managed values continue to receive reviewed updates from the versioned catalogue.
- The excluded `item-formaldehyde` item cannot be published. No pricing, stock, supplier identity, contacts, delivery promises or margins are part of the public catalog contract.

See [AUTOMATION.md](./AUTOMATION.md) for the update model and publication boundaries.

## Structured RFQ, purchase orders and 3-Way Matching

The public Smart RFQ continues to use the existing `POST /api/sourcing-requests`
contract and the encrypted `sourcing_requests.rfq_details_encrypted` payload.
The extended RFQ contract also accepts the buyer's sector, NIF, delivery
Incoterm and requested compliance documents. These values are encrypted with
the rest of the commercial qualification; they are not added as plaintext
columns and are not included in the public RFQ tracking projection. The
administrator review endpoint is the authorised view of the complete
qualification.

Purchase orders are child records of `sourcing_requests`, introduced by
`0030_purchase_orders_compliance.sql`. This deliberately does not create a
second `rfqs` table or a second intake path. A sourcing request can have
multiple POs. Each PO has its own private tracking token, currency, exact
minor-unit amount, internal supplier reference, delivery status and logistics
notes. Public PO tracking requires the token and returns only the PO code,
logistics status, estimated delivery and 3-Way Matching state. Amount, currency,
supplier references, document references, reviewer identity and logistics
notes remain admin-only.

The private Sourcing Desk at `/source-ao/requests.html` lists the POs
under each RFQ. It requires an in-memory admin session; the token is not written
to browser storage. PO creation is permitted only while the sourcing request is
in `awarded` or `purchased`. The operator receives the private tracking link
at creation time; the bearer token is not returned by the subsequent PO list
endpoint. Admin API preflight is limited to `PUBLIC_ORIGIN`, methods
`GET/POST/PATCH` and the `authorization` / `content-type` headers.

The administrator records the three document references (PO, delivery note
and invoice) and the reviewer when changing 3-Way Matching to `APROVADO`.
This is a manual administrative attestation: the current Worker does not
inspect file contents or verify an R2 object. Document-reference values are
identifiers only, not proof of an upload.

### R2 upload is a separate release gate

The current Worker configuration has a D1 binding but no R2 bucket binding or
authenticated upload endpoint. Therefore the portal and Flutter adapter do
not claim to upload attachments. Do not treat a local file path or a manually
entered document reference as an R2 object key. Before enabling uploads, create
separate staging and production buckets, configure the corresponding Worker
bindings and access controls, and implement a size/type-checked upload flow
that verifies the object before attaching its key to a PO or RFQ. Do not point
staging at a production bucket.

The supplied legacy SQL that creates a new `rfqs` table and the sample
`/api/rfq` and `/api/track` endpoints are not deployed: they duplicate the
existing RFQ intake and would expose private request data through enumerable
codes. Likewise, the sample Wrangler file contains a placeholder D1 database
ID and is not a deployment configuration. The current Worker `wrangler.jsonc`
and migrations remain authoritative.

The reusable Flutter API adapter is in `source-ao/mobile/lib/`. It uses the
same JSON intake endpoint and tokenised tracking paths as the web RFQ, avoids
`dart:io` and custom CORS headers, and intentionally has no fake attachment
upload behaviour. The repository does not yet contain a complete Flutter
application; integrate this adapter into the mobile app's own project and
supply the staging Worker origin through build-time configuration.
