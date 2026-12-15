# PR #327 — Photo asset audit and homepage portfolio selection

Audit baseline: PR #327 branch `qa-base/hmatias-astro-20261111`, commit `8da0f6da009993bba070f3cfea7bd0652e07c7cc`.
Updated selection: commit `d0cb3780fd91e64281727f19392ee3b75e4d68d6`.

## Selected homepage photographs

The six homepage cards now use photographic source files already present in the repository. The replacements favour larger original files over compressed square derivatives.

| Homepage area | Source file | Source dimensions | Source size | Assessment |
|---|---|---:|---:|---|
| Metal structure | `projeto-2.jpg` | 1800 × 875 | 374,240 B | Real site photograph; wide original replaces a 1120 × 1120 compressed square image. |
| Earthworks | `images/catalogue/terraplanagem-preparacao-terreno.webp` | 1120 × 1120 | 171,238 B | Real equipment and earthworks photograph; retained. |
| Roofing intervention | `images/catalogue/cobertura-metalica-substituicao.webp` | 1120 × 474 | 60,590 B | Real roof intervention photograph; retained in its natural panoramic ratio. |
| Covered pavilion | `projeto-3.jpg` | 1800 × 875 | 343,908 B | Real site photograph; wider and more detailed than the square derivative. |
| Masonry | `projeto-01.jpg` | 1199 × 583 | 116,524 B | Real masonry/site photograph; replaces a compressed square close-up. |
| Glazing and frames | `images/catalogue/caixilharia-vidro-fumado.webp` | 1120 × 860 | 40,602 B | Clear installed façade/frames photograph; adds a distinct work category. |

The Astro gallery now requests responsive widths of 480, 720, 960, 1280 and 1600 pixels with quality 92. The browser receives the largest useful derivative supported by each source image. Original files remain unchanged.

## Quarantined — do not use as photographic proof of HMATIAS work

The following legacy files were inspected and are not included in the homepage gallery:

- `projeto-06.jpeg`: bathroom image with a strongly rendered/illustrative appearance; provenance not established.
- `projeto-07.png` and `projeto-07.webp`: architectural corridor/landscape image with a rendered appearance; not substantiated as a real HMATIAS work photograph.
- `projeto-08.jpg`: storefront image bearing the unrelated visible name “STYLE THREADS”; not acceptable as an HMATIAS work reference.

These assets are not deleted from the repository because they may be referenced by older material. They must not be presented as completed HMATIAS work unless their origin and permission are confirmed.

## Retained outside the homepage selection

- `images/catalogue/reservatorio-compartimentado-betao.webp` remains in the repository but is no longer on the homepage; its 1120 × 738 image is visibly softer than the selected photographs.
- `images/catalogue/galpao-estrutura-metalica.webp`, `pavilhoes-rurais-concluidos.webp` and `alvenaria-elementos-estruturais.webp` remain available as catalogue sources. The homepage now favours the larger original photographs where available.
- `images/catalogue/obra-privada-luanda-*.avif`, `avicultura-nave-03-vista-implantacao.webp` and `facilities-interior-stair-finishing.webp` were not promoted in this pass: their visual authenticity/quality could not be fully verified from the available image inspection.

## Image integrity policy

- No new scene, object, worker, building, logo or completion state was generated.
- No AI upscaling or generative retouching was applied.
- Captions and alt text describe only visible content.
- Where a source image is not visibly verifiable or has unconfirmed provenance, it is withheld from the public portfolio rather than presented as a real project.


## New HMATIAS originals received — 15 December 2026

The following original photographs were supplied for review in this cycle. They are **selection candidates**, not yet copied into the repository or promoted to the public gallery. The treatment package prepared separately applies only exposure, contrast, colour and light sharpening; it does not create or remove scene content.

| Original file | Recommended use | Editorial assessment |
|---|---|---|
| `20220903_104432.jpg` | Homepage candidate, subject to authorisation | Strong wide view of the industrial building and active site. Keep the building as the visual focus; describe it as a construction-stage record, not a completed project. |
| `20220903_105354.jpg` | Catalogue — metal structure | Useful technical view of the covered structure, supports and temporary access/scaffolding. |
| `20220811_101050.jpg` | Catalogue — internal floor works | Shows the interior work area and floor preparation under the metal roof. Do not describe the floor as completed. |
| `20220702_112022.jpg` | Catalogue — foundations | Shows workers and formwork at a foundation element. Do not infer dimensions or structural design. |
| `20240926_133047.jpg` | Catalogue archive / materials context | Portrait view of a red-clad industrial building behind aggregate piles. Not a homepage lead image; does not prove ownership, stock or supply. |
| `20220813_100517.jpg` | Archive only | The vehicle and foreground distractions dominate; weaker as an institutional portfolio image. |

## Gemini-assisted images — exclusion from project evidence

The new `Gemini_Generated_Image_*` files include composite “before / after” panels and individual scene reconstructions. Several “after” panels depict finishes or site conditions that are not established by the corresponding original photographs (including office fit-out, floor completion, roof appearance, exterior ground treatment and landscaping). They may be retained as internal experimentation or layout references, but **must not be published as photographic proof, project completion evidence or authentic before/after records**.

In particular:
- Do not use the generated “after” halves as completed-work claims.
- Do not use the catalogue-page composites as finished catalogue pages; their text, phase descriptions and completion claims require editorial verification.
- Do not use the generated grass/landscaping or altered red-cladding scenes as actual HMATIAS project photographs.
- When a genuine before/after pair is available, use the two original photographs, captured at the relevant stages, with matched angles where possible and a clear date or phase label.

## Current integration status

- Responsive delivery has been improved for existing PT/EN featured catalogue images. Luanda case-study images now request up to 1120 px rather than stopping at 480 px; the poultry-house image no longer has a 360 px source cap.
- Catalogue cards use consistent 4:3 image frames with `object-fit: contain`, so the full photograph remains visible rather than being cropped to fill a tile.
- Homepage portfolio images request up to 1800 px at quality 94, with a common 16:10 presentation frame and no crop.
- The five new original photographs listed above remain pending asset ingestion into the Git branch. They are not yet live on the homepage or catalogue.
- All new photos still require confirmation of project association, publication rights and any visible personal/client identifiers before public release.


## Gemini proposal review — 15 December 2026

### Visual evidence review

The following Gemini-generated JPEGs were supplied for consideration:

- `Gemini_Generated_Image_kqnlunkqnlunkqnl (6).jpeg`
- `Gemini_Generated_Image_kqnlunkqnlunkqnl (5).jpeg`
- `Gemini_Generated_Image_qmznelqmznelqmzn.jpeg`

They are not approved as photographic evidence. The square red-cladding view and the steel-frame view have altered/composed viewpoints when compared with the supplied originals. The interior concrete-pour image depicts a substantially more advanced floor state than the original `20220811_101050.jpg`, which shows a prepared earth floor and concrete trucks in the background, not the concrete surface shown in the generated version. The generated pour must not be represented as a real completed or in-progress HMATIAS operation without its matching original photograph.

### Original records relevant to this review

- `20220702_112022.jpg`: visible foundation formwork/reinforcement work with workers on site.
- `20220811_101050.jpg`: interior of a covered structure with earth floor, marked work lanes and concrete trucks in the background; does not evidence a completed concrete slab or a pour.
- `20220903_104432.jpg`: wide exterior view of a covered pavilion, supporting masonry, block stacks and site activity.
- `20220903_105354.jpg`: interior/front view of metal roof structure, supporting masonry and temporary access/scaffolding.
- `20240926_133047.jpg`: portrait exterior photograph of a red-clad building with aggregate piles in the foreground. Keep as an independent catalogue candidate until the project relationship with the 2022 records is confirmed.

The date-like original filenames suggest separate photographic dates in 2022 and 2024. They do not, by themselves, prove that all photographs belong to one contract or one project. Do not merge the 2024 exterior image into the 2022 case study without confirmation.

### Gemini code and data review

The supplied files `gemini-code-1797300401510.txt` and `gemini-code-1797300377424.txt` are useful as layout references, but should not be copied verbatim into the Astro application.

- The catalogue-index component is truncated at its empty-results message; no completed client-side filtering implementation is present.
- The detail template uses `getStaticPaths()`, but the supplied set does not include a completed route path or a site-level layout/SEO wrapper.
- The proposed links use `/obras/{slug}`; these routes are not present in the current PR branch.
- The JSON image paths under `/images/obras/` are not present in the current repository tree.
- The two supplied JSON files are identical copies.
- The CTA query string uses `servico`; the current contact form reads `service` and supports the preset `service=construction&request=project`.
- The utility classes are broadly compatible with the project's Tailwind 4 setup, but the current site uses shared HMATIAS design tokens and Astro image components; the page should be adapted to these existing conventions.

### Claims requiring project documentation before publication

The JSON draft states year 2026 and current execution status, whereas the visible date-like original filenames point to records from 2022 and 2024. It also claims topographic control, exact pillar alignment, rigid levelling guides, uniform slab thickness, high concrete strength, continuous supply and avoidance of cold joints. These are not independently established by the supplied photographs.

The page must not publish those technical claims as facts until supported by drawings, method statements, inspection records, delivery tickets, concrete specifications, measurement records or confirmation from the project manager. Likewise, area, dimensions, municipality, client/sector and current completion status must remain unpublished or explicitly marked for confirmation until verified.

### Recommended public wording pending confirmation

**Suggested neutral title:** `Pavilhão com estrutura metálica e trabalhos de construção`

**Suggested summary:** `Registo fotográfico de fases de construção de um pavilhão, incluindo trabalhos de fundação/cofragem, estrutura e cobertura metálica, alvenaria de apoio e preparação da área interior.`

Use the original photographs only. Keep the concrete-pour image, red-cladding reinterpretation and generated steel-frame reinterpretation out of the public project gallery. The project can be promoted to a full case study after its project association, period, location, scope, area, status and technical records have been confirmed.

### Implementation decision

The Gemini prototype is retained as a reference, not imported into runtime. The current PR's Astro page structure, shared contact form, SEO handling and responsive `Picture` components remain the source of truth. Any project case-study route should reuse these components, validate its slug at build time, use real files already committed to the repository and add E2E checks for all PT/EN links, image loading, metadata, category filters and CTA preselection.
