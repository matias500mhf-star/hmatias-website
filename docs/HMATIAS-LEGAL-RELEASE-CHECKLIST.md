# HMATIAS — Legal release checklist

**Status: review required before production publication.** This document is an internal release gate, not public website copy.

## 1. Terms and Conditions

- [ ] Legal reviewer approves section 11, **Returns, cancellations and refunds**, in the Portuguese and English Terms pages.
- [ ] Confirm the treatment of cancellation, return, defect, warranty and refund requests for construction works, services and supply contracts. Do not publish a blanket promise that conflicts with individual quotations or signed contracts.
- [ ] Confirm that the website's no-checkout/no-online-payment statement remains accurate.
- [ ] Confirm that a quotation request, an appointment request and a SOURCE AO RFQ are not represented as an accepted order or award.
- [ ] Review the wording on third-party brands, supplier references and absence of implied representation or exclusivity.
- [ ] Verify that the English page is a faithful translation of the approved Portuguese terms.

## 2. Privacy Policy

The current draft describes the website lead intake and SOURCE AO processing more precisely than the legacy public policy. Confirm that each statement reflects the deployed configuration:

- [ ] Controller identity, legal name, registered address, NIF and privacy contact.
- [ ] Data fields collected by the homepage contact form, Business Services requests, appointment requests and SOURCE AO partner/RFQ forms.
- [ ] Purpose and lawful basis for each processing activity, including consent wording and withdrawal.
- [ ] Cloudflare D1 storage, encryption of personal fields, role-based access and operational retention.
- [ ] The stated maximum 180-day operational retention period and any separate statutory retention obligations.
- [ ] Resend use for internal notifications, sender identity, recipients, delivery status and any international processing.
- [ ] Cloudflare Workers AI processing for the public SOURCE AO assistant and the separate SOURCE AO Privacy Notice.
- [ ] Google Tag Manager, Google Analytics 4, Microsoft Clarity and Cookiebot: confirm that non-essential analytics remain blocked until consent and that no form content or personal data is sent as analytics parameters.
- [ ] UTM and referral metadata collection is limited to the fields described in the policy.
- [ ] Data-subject rights, complaint route, retention and cross-border processor disclosures are complete.
- [ ] The English Privacy Policy is consistent with the approved Portuguese text.

## 3. Release controls

- [ ] Remove all development-only prototype notices from public page content; the current Astro pages have been cleaned of these notices.
- [ ] Keep legal pages in the release candidate, but do not promote the release until the review items above are approved.
- [ ] Re-test all privacy and terms links in Portuguese and English.
- [ ] Confirm the final legal copy in the exact production build, not only in the preview source.

**Release rule:** no production promotion while any legal review item remains unresolved.
