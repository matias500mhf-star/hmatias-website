# SOURCE AO Flutter API adapter

This directory contains a reusable Dart API client for an existing Flutter
application. It is not a complete Flutter project.

## API origin

Configure the HTTPS origin of the deployed SOURCE AO Worker at build time.
The origin is the Worker host only; the client appends the `/api` routes.

Do not use the production domain for development or staging builds. Use the
separate staging Worker origin and its staging D1 database.

## Dependency

Add the Dart package `http` to the Flutter application's dependencies.

## Smart RFQ contract

`SourceAoApiService.submitRfq` calls `POST /api/sourcing-requests` with
JSON. A request payload includes:

- `rfq_version: 1`
- `items` (up to 20 catalogue or described items)
- `requester_name`, `buyer_type`, `requester_contact`, `contact_channel`
- `company` and `tax_id` for company or institutional buyers
- `sector`, `incoterm`, and `required_certifications`
- `location`, `needed_by`, `urgency`, `intent`, `alternatives`
- `consent: true`, `website: ''`, `origin`, and `language`

The client supplies a 64-character hexadecimal `clientToken`. Generate it
using a secure random source and persist it securely until that submission is
confirmed. Reuse the same token if the same payload must be retried. Generate
a new token only when the user changes the payload.

Example:

```dart
final service = SourceAoApiService(
  apiOrigin: Uri.parse(const String.fromEnvironment('SOURCE_AO_API_BASE')),
);

final receipt = await service.submitRfq(
  clientToken: persistedClientToken,
  fields: {
    'items': [
      {
        'catalog_item_id': 'item-ppe-workplace-safety',
        'category': 'industrial-supply',
        'description': 'Luvas de protecção',
        'specification': 'EN 388, tamanho L',
        'quantity': 25,
        'unit': 'par',
      },
    ],
    'requester_name': 'Responsável de compras',
    'company': 'Empresa de teste, Lda.',
    'tax_id': '5000000000',
    'buyer_type': 'company',
    'requester_contact': '+244 900 000 000',
    'contact_channel': 'whatsapp',
    'sector': 'construction_infrastructure',
    'incoterm': 'DDP',
    'required_certifications': ['quality_mtr', 'three_way_matching'],
    'location': 'Viana, Luanda',
    'needed_by': null,
    'urgency': 'normal',
    'intent': 'ready',
    'alternatives': 'discuss',
    'budget': null,
    'notes': '',
    'consent': true,
    'website': '',
    'origin': 'source-ao',
    'language': 'pt',
  },
);

// Store receipt.statusPath securely; it contains the private tracking token.
final status = await service.trackRfq(statusPath: receipt.statusPath);

// A private PO tracking path can be used with trackPurchaseOrder in the same way.
service.close();
```

## Data protection and current limits

- The Worker encrypts the full qualification payload before storing it in D1.
  The public RFQ tracking endpoint returns a restricted projection and does not
  disclose the company NIF, supplier identity, budget, or internal notes.
- The private tracking path is a bearer secret. Do not log it, place it in
  analytics, or share it in public channels.
- The Dart client intentionally has no `dart:io` dependency and does not send
  a custom `X-Client-Platform` header. Native Flutter mobile requests do not
  use browser CORS. Flutter Web must be served from the exact origin configured
  as `PUBLIC_ORIGIN` on the Worker; the current Worker does not allow arbitrary
  browser origins. Configure a separate staging Worker with the staging app
  origin before testing Flutter Web.
- Attachment upload is not implemented. The deployed Worker does not yet have
  a confirmed R2 binding or an authenticated upload endpoint. A local file path
  is not an R2 object key and must never be presented as an uploaded document.
- The PO tracking route is token-gated. Supplier references, document
  references and logistics notes remain restricted to authenticated admin
  endpoints.
- A 3-Way Matching approval records a named admin review and the three
  document references. It does not claim that the system has inspected the
  contents of files or verified R2 objects.
