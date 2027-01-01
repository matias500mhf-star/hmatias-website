# Zoho Mail outgoing webhook — SOURCE AO staging

## Purpose
Receive incoming-mail events from the HMATIAS Zoho Mail mailbox and register a minimal event in the isolated SOURCE AO staging D1 database.

The endpoint is staging-only:
`POST https://source-ao-api-staging.matias500-mhf.workers.dev/api/webhooks/zoho/mail`

The receiver verifies Zoho's `X-Hook-Signature` as Base64(HMAC-SHA256(raw request body)) using `X-Hook-Secret`. On the first valid delivery only, it encrypts and stores that secret using the existing `PII_ENCRYPTION_KEY` binding. Later deliveries use the encrypted stored secret. The endpoint never logs or stores the raw payload, email HTML/body, or attachments.

Only the configured HMATIAS recipient `geral@comercialhmatiasps.com` is accepted. The message ID and minimal metadata (sender, recipient, subject, received timestamp) are stored encrypted. Duplicate message IDs are ignored. Event metadata is pruned after 30 days.

## Configure Zoho Mail manually
1. Sign in to Zoho Mail at `mail.zoho.com` using the HMATIAS mailbox.
2. Open **Settings → Integrations → Developer Space → Outgoing Webhooks**.
3. Add a configuration named **HMATIAS SOURCE AO — Incoming Mail (Staging)**.
4. Set the webhook URL to the staging endpoint above.
5. Choose **Mail** as the entity.
6. Filter the recipient/To field to `geral@comercialhmatiasps.com`.
7. Enable **Limited Data List** so Zoho sends only Subject, From, To and time fields.
8. Save the configuration. Zoho sends an initial POST to validate the endpoint. The first valid delivery supplies `X-Hook-Secret`; the receiver validates its signature and stores the secret encrypted in staging D1. If Zoho's initial validation payload is only a sample and is not addressed to the HMATIAS mailbox, the receiver acknowledges the handshake but does not register it as a mail event.
9. Send a controlled test email to `geral@comercialhmatiasps.com` and verify the receiver returns HTTP 200.

Do not paste webhook URLs, secrets, OAuth credentials, or captured headers into ChatGPT or issue trackers.

## Staging guardrails
- `SOURCE_AO_ENV` must equal `staging` and `ZOHO_MAIL_WEBHOOK_ENABLED` must equal `true`; otherwise the endpoint returns 404.
- The target mailbox is pinned to the HMATIAS general inbox.
- The event receiver is separate from website lead submission and does not create leads, reply to senders, or process attachments.
- The D1 migration is applied only by the protected staging deployment workflow.
- No production Worker, D1 database, DNS record, or production Zoho webhook is changed by this implementation.

## Operational note
Configure the outgoing webhook from the Zoho Mail UI. The repository provides the receiver and signature validation; the actual Zoho configuration and its first handshake remain a manual step.
