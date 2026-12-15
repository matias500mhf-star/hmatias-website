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
