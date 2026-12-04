# VedaShield anatomy enhancements — 17 November 2026

## Scope and repository

Enhanced the existing workspace application and its `/anatomy` route. The existing healthcare workspace, APIs, report associations, bilingual controls and alternate exploded studio were retained. No dependencies were added or upgraded.

Connected to `https://github.com/sheevu/human-anatomy-3d` through GitHub and fetched its existing local checkout. Remote main was `379bddf`; the local checkout was `02f41f8` and contained pre-existing modifications. Those changes were preserved. This workspace root is not itself a Git checkout. No push, merge or public deployment was performed. The finer-grained local atlas was retained rather than replacing it with the nested application.

## Actual changes

- `src/AnatomyAtlas.tsx`: holographic mode, real registered outer-body context, radial display-space explosion, axial/sagittal/coronal clipping, camera/pin coordinates for displaced structures, opacity controls for all eight systems, searchable source IDs and TA2 identifiers, lazy structure-tree contents, device-aware defaults, adaptive performance handling and context-loss fallback. Fixed detailed-source labeling and prevented loading atlas detail meshes in OBJ mode.
- `src/atlas-rendering.js`: reusable clipping and material helpers, subtle cyan Fresnel rim shader, tissue-dependent roughness, zero metallic tissue, display-space displacement and constrained-device classification. Shader changes are limited to a small addition to the existing standard PBR material.
- `src/AtlasPerformance.tsx`: active-frame sampling with an efficient-quality downgrade, context-loss cleanup and render statistics attached to the canvas for profiling.
- `src/atlas-view-state.js`: reversible hologram, exploded and clipping-axis state; reset clears the added modes.
- `src/ObjLayer.tsx`: consistent per-system opacity, ghost and wireframe rendering, three-plane clipping, and exclusion of clipped geometry from picking.
- `src/AnatomyInsights.tsx`: source identifier and explicit distinction between source system membership and a complete anatomical hierarchy; detailed-mesh status reflects actual loading.
- `src/anatomy-atlas.css`: scrollable touch rendering controls, section-plane selector, displaced-position notice, visible keyboard focus, safe-area spacing and renderer notices.
- `tests/atlas-rendering.test.js`: clipping/raycast-side agreement, displacement reversibility, source-coordinate preservation, material invalidation behavior, device defaults and state reset.
- `scripts/audit-atlas-assets.mjs`: repeatable local GLB/manifest audit; result in `output/anatomy-upgrade/asset-audit.json`.
- `output/playwright/verify-upgrade.js`: repeatable browser interaction and responsive-layout checks.

Source GLB topology, proportions, anatomy names and registration were not altered. No new anatomical subdivisions were invented. The exploded view deliberately changes display positions and is explicitly marked as an educational illustration.

## Asset analysis

The supplied assets directory contains 2,234 OBJ files, two Blender source files, two CSV files, and associated scripts/configuration. It includes BodyParts3D OBJ source, Z-Anatomy and Z-Biomechanics source collections, TA2 terminology, source license files, screenshots, video material and medical-knowledge archives. Source model provenance and existing registration were used; concept documents and screenshots are not anatomical validation.

Current shipped atlas coverage is 3,013 unique IDs: skeleton 271, joints 309, muscles 669, vessels 676, lymphatic 158, nervous 553, internal structures 124 and surface 253. The label file supplies 2,002 source-matched Latin/TA2 entries. Unmatched names remain source names.

All eight base web GLBs already use EXT_meshopt_compression and KHR_mesh_quantization. They total 9,461,616 bytes and contain no texture maps. The base manifest records 30 excluded source structures. Supplemental and curve bundles are additional downloads, so 9.46 MB is not the total scene payload.

The registered `outer-body` supplemental mesh is BodyParts3D FJ2810, labeled Skin, with 203,382 triangles and a 4,900,804-byte GLB. Holographic mode loads this real mesh lazily as cyan context. It does not intercept organ selection and is omitted during isolation. Its existing attribution/license remains unchanged.

## All 17 Drive references reviewed

Folder: https://drive.google.com/drive/folders/1BcWk98q6aKyESu2RiOS5r_9RC-93m4Qi

| Filename | Visual content and usable direction |
|---|---|
| 1793158385285.jpg | Full-body cyan silhouette, system navigation and natural organ colors |
| 1793158391858.png | Heart close-up with restrained callouts and tissue depth |
| 1793158395829.png | Brain/lung/liver/stomach study panels |
| 1793158483579.png | Kidney/intestine/pancreas/spine study panels |
| 1793158487978.png | Brain section concept; retain focus framing, omit ischemia claims |
| 1793158492973.png | Lymphatic context; retain green convention, omit diagnostic alerts |
| 1793158496945.png | Esophageal pathway; retain spatial context, omit reflux findings |
| 1793158501736.png | Pelvic organs and inspection-panel composition |
| 1793158506545.png | Abdominal organs; natural color and depth relationships |
| 1793158573293.png | Thorax with translucent contextual body |
| 1793158578106.png | Repeated pelvic-organ composition |
| 1793158582117.png | Thyroid close-up and compact inspection layout |
| 1793158586070.png | Skeleton/spine focus; omit fracture and density assertions |
| 1793158590606.png | Diagnostic dashboard concept; no clinical charts/results copied |
| 1793158595654.png | Pelvic/thyroid/eye/lymph study panels |
| 1793158599715.png | Repeated kidney/intestine/pancreas/spine panels |
| 1793158604091.png | Repeated brain/lung/liver/stomach panels |

Adopted visual principles: navy/teal context, cyan edges, natural tissues, green lymphatic convention, amber selection cues, readable inspection panels. Disease percentages, lesion highlights, fabricated imaging and diagnostic measurements were not transferred.

## Performance and limitations

Demand rendering, Meshopt bundles and lazy detailed selection remain in place. Small screens, <=4 hardware threads or <=4 GB reported memory default to efficient rendering. Constrained devices initially load skeleton and internal organs; selecting a nerve or enabling another system loads that system on demand. Efficient mode uses DPR 1; high mode caps DPR at 1.5. A 90-active-frame sample can request efficient mode when average time exceeds 1/28 second. This heuristic is not thermal management or physical-device certification.

Collapsed system folders no longer mount their 3,013 structure buttons. Material updates no longer unconditionally set `needsUpdate`; changes to transparency, clipping enablement and wireframe still request the required material update. Moving an existing clipping plane or changing hover uses existing programs. Geometry and shared GLTF buffers remain cached; only cloned materials are disposed on unmount.

No physical Android/iOS FPS, temperature or memory certification has been performed. Software WebGL browser results must not be presented as achieving the 30–60 FPS mobile or 60 FPS desktop targets. A trustworthy before/after FPS comparison requires the same real device, scene, browser and interaction trace.

No licensed tissue texture maps, microscopic anatomy or fully modeled tissue interiors are available in these web exports. Clipping reveals mesh surfaces, not validated histological sections or filled organ interiors. The supplied hierarchy is system membership and existing region associations, not a complete verified anatomical part-of ontology. Some vessel branches remain grouped. Detailed descriptions are not authored for every structure.

No heavy bloom pipeline, physical subsurface scattering, dispersion, synthetic tissue textures or new HDR assets were added. KTX2 has no texture payload to compress here. These effects require additional assets and device profiling to justify their cost. No fabricated clinical statistics were added; existing report displays retain their provenance and synthetic-example labeling.

## Validation artifacts

Browser checks passed all five rendering-mode toggle/reset flows, all three section orientations, femur search/isolation and 390px no-overflow layout. Settled screenshots are saved in `output/playwright/`. The full multi-system scene recorded 2,624 draw calls and 1,566,216 triangles on this software renderer; this is a heavy scene and is not a mobile FPS certification. A controlled 100-update material check reduced invalidation requests from 100 to 0; these are not measured GPU shader compilations.

Automated suite: 20 passing tests. TypeScript validation passes. Browser checks and final production-build output are recorded alongside this report in `output/anatomy-upgrade/` and screenshots in `output/playwright/`.

Run locally: `npm run build`, then `npx vite preview --host 127.0.0.1 --port 4174`; open `/anatomy`. The public anatomy viewer does not require account authentication. Workspace account/report operations still need the existing API service.

## Final measured result

Final production build passed in 1m 46s; all 20 tests passed. Fresh 390px mobile startup selected efficient quality at DPR 1 and retained a document width of 390px. The reduced startup scene reported 1,259 draw calls and 617,226 triangles, compared with 2,624 calls and 1,566,216 triangles for the full multi-system scene. This is approximately 52% fewer calls and 61% fewer triangles, achieved by loading fewer systems initially, not by removing anatomical data or simplifying source geometry. These are different scene presets on the same software renderer, not a like-for-like FPS benchmark.

A simulated graphics-context-loss event successfully removed the canvas and retained searchable list navigation. Browser console reported zero errors and four software-WebGL ReadPixels warnings during the checks. Final mobile screenshot: `output/playwright/upgrade-mobile-final.png`. Detailed results: `output/anatomy-upgrade/verification.json`; build and test logs are in the same folder.
