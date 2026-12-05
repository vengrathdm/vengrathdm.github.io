# VNovel Maker — Implementation Status

The complete roadmap, architecture rules, acceptance criteria, agent handoff, and commit protocol are in [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md). Read it before contributing and update it in the same commit as every application, test, workflow, or documentation change.

## Current implementation focus: Independent Player foundation, Storyboard & Branching, Visual Presentation

M1 is **functionally sufficient to proceed**, but is not formally closed. The core project workflows have passing Chromium acceptance coverage; legacy migration, quota/write-failure, storage-eviction, and broader cross-browser tests are deferred until release hardening.

The owner's active priorities, in order, are: **(1) Visual Presentation, (2) Storyboard and Branching, (3) Characters Manager**. Asset Management is supporting infrastructure and should be built where needed without displacing those priorities.

## Implemented

- Browser-first React, TypeScript, Vite application with PWA metadata and same-origin service-worker caching.
- IndexedDB Project Library with create, open, rename, duplicate, delete, legacy active-project migration, explicit last-opened tracking, and autosave.
- One previous-version recovery checkpoint per project, best-effort page lifecycle flush, storage usage estimate, and surfaced quota/security errors.
- Recovery checkpoints compare project content independently of volatile `updatedAt`; accepting a recovery saves the restored snapshot and clears the consumed checkpoint.
- Project-owned imported media Blobs; deleting a project removes owned media, and duplication copies retrievable media into new IDs.
- JSON text-only import/export for compatibility.
- Complete `.vnovel.zip` export/import: project JSON, manifest, and every referenced media Blob. Import creates fresh project/asset IDs and remaps supported asset references.
- Dialogue authoring now supports per-Sub-scene character staging records, sprite references, expressions, positions, CG, voiceover, music, ambience, SFX, transition selections, and multiple overlay image references.
- The Scene Builder preview loads the background, all staged character sprites, CG illustration, and selected overlay image Blobs from project-owned IndexedDB storage. Sprites are composed at left/center/right positions; CG and overlay images render in ordered visual layers.
- The authoring preview applies CSS Fade, Dissolve, and Slide entrance effects when those transitions are selected. These are preview-only effects, not yet the independent player's runtime transition system.
- Character profiles now support descriptions, notes, portrait assets, reusable sprite asset lists, default expressions, persistent disposition values, and an optional named expression/mood library with expression-specific sprite overrides. Sub-scene staging can select those named expressions, and the preview resolves their sprite overrides before the general sprite fallback.
- Storyboard connections can be created by dragging between graph nodes, selected, edited, prioritized, marked as fallback/disabled, redirected, or deleted; explicit End Game routes can be added and rendered as a dedicated terminal node.
- Shared narrative runtime engine now starts Game Scenes, applies Sub-scene entry effects, advances ordered Sub-scenes, applies and records Choice effects, resolves conditional routes, and returns explicit terminal/error outcomes. The editor preview delegates story progression to this React-independent module.
- Duplicate and ZIP import asset remapping now includes character portraits/sprites and all new Sub-scene presentation references, including staged sprites.
- ZIP parser validates path safety, duplicate names, UTF-8 names, CRC-32, local/central header consistency, directory bounds, overlap, supported storage method, multi-disk/ZIP64 rejection, and a 512 MB limit.
- Automated Node ZIP tests and a Playwright/Chromium production-preview acceptance suite are part of GitHub Actions.

## M1 limitations and remaining acceptance work

- ZIP format currently uses stored (uncompressed) entries; compressed, encrypted, ZIP64, and multi-disk archives are intentionally unsupported.
- Recovery is a single prior snapshot, not version history. Page-hide flush is best-effort and must not be treated as guaranteed by browsers.
- Storage quota reporting is informational; there is no proactive quota threshold warning.
- Legacy ownerless media may remain shared when the Blob cannot be retrieved for duplication.
- Automated coverage does not yet exercise legacy IndexedDB migration, quota exhaustion/write failure, or browser storage eviction. Cross-browser and physical-device offline behavior also remain unverified.
- The current Chromium offline check validates service-worker-controlled reload after disabling network in a clean headless browser profile; it does not prove offline behavior on every browser/device or after a deployed Pages cache upgrade.

## Current limitations and remaining product work

- Storyboard conditions, priorities, and fallback metadata are editable and persisted. A shared condition parser, deterministic route resolver, and React-independent runtime progression engine evaluate routes at Game Scene completion. The preview delegates story start, Sub-scene entry, Choice selection, state effects, and Game Scene transitions to the shared engine. Runtime state is in-memory during play, with three project-scoped manual preview save slots that persist validated snapshots in IndexedDB; standalone-player saves, autosave, and audio/visual effect persistence remain outstanding. Structural project validation now checks nested schemaVersion 1 records and reports actionable field paths on JSON/ZIP import.
- Character staging, background, CG, overlay image references, and transition metadata are editable; the authoring preview renders multiple staged sprites, CG, and static overlays. It is not yet a full runtime renderer.
- CSS Fade, Dissolve, and Slide entrance effects are implemented in the authoring preview only. Runtime transition state, animated particles, persistent overlay/effect channels, and full CG composition in the standalone player remain unimplemented.
- Runtime preview audio now supports persistent music and ambience channels plus one-shot SFX and voiceover, with Keep/Replace/Stop semantics. The independent player now renders project visuals and narrative state and runs separate music/ambience looping channels plus SFX/voiceover one-shots with Keep/Replace/Stop semantics. Audio fades, authoring volume controls, autoplay/device verification, and portable media delivery remain outstanding.
- The Character Manager supports reusable sprite references and named expression presets with expression-specific sprite overrides. Broader sprite catalog tooling, tagging, and batch asset workflows remain outstanding. Disposition state effects are available in Sub-scene authoring.
- The independent player now has a separate query-based entry route, loads a locally stored validated project, runs the shared narrative engine, renders project-owned visual assets, and uses the versioned runtime snapshot contract for three save slots. It remains same-origin and same-browser-profile only; portable game packaging, independent asset delivery, standalone audio, UIScenes, autosaves, runtime effect persistence, debugger, readable XML export, onboarding, accessibility, and release hardening remain outstanding.

## Validation evidence

- Project-safety implementation commit `eb43a527cf93bdc4dc7b05c15e6322441db3da03` passed CI run `47379755718` (`npm ci`, typecheck, production build).
- ZIP bundle and last-opened marker implementation passed CI run `47381120653` (`npm ci`, typecheck, production build).
- Final automated acceptance revision `e2cb42cb962c7c50bd5daebcf0082c1011f0d79c` passed GitHub Actions run `47385201290`: `npm ci`, `npm run typecheck`, `npm run build`, all 8 ZIP unit tests, Chromium installation, and `npm run test:browser`.
- Chromium acceptance covered project creation/rename, media import, ZIP export, ZIP import into a separate browser profile, binary Blob persistence, recovery restoration and checkpoint clearing, project duplication, source deletion, duplicate media survival, last-opened restoration, and an offline reload with the network disabled.
- GitHub Pages build/deployment run `47385199764` completed successfully; VNovel Maker Pages deployment run `47385201419` completed successfully.
- These are automated headless Chromium results, not manual testing on the owner's browser/device. Quota exhaustion, IndexedDB legacy migration, and multi-browser compatibility remain untested.

## Next implementation step

Continue M3 from the shared runtime foundation: add project/schema validation and robust runtime snapshot serialization before introducing the standalone player. In parallel, complete M4 routing diagnostics (conditional reachability, route ambiguity, and actionable graph errors) and M5 Choice authoring. Keep M1 legacy migration, quota/write-failure, storage-eviction, and cross-browser checks explicitly deferred for release hardening.


## Latest implementation slice — Layered visual preview (2026-12-04)

The Scene Builder now previews all staged character sprites instead of only the first one, using their left/center/right stage positions and character default sprite/expression fallbacks. It also renders an optional CG illustration and multiple selected overlay images as separate layers. Fade, Dissolve, and Slide selections trigger lightweight CSS entrance effects in this editor preview.

The project model adds optional `overlayAssetIds` without changing the current schema version, and duplicate/ZIP-import asset remapping preserves those references. This remains an authoring/runtime preview rather than a standalone player: static overlays are not animated, visual/audio channels do not yet support fades or persistent authored effect timelines, and transitions are not yet shared with an exportable runtime.


## Layered visual preview — validation update (2026-12-04)

The first implementation commit `126f65a456787a42d2875501c28185b4f24ff6b2` passed GitHub Actions run `47393569598`: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:zip`, Chromium installation, and the existing `npm run test:browser` suite. The Pages build/deployment completed in run `47393568570`.

The browser suite is now being extended to exercise two staged sprites, CG, overlay images, Fade selection, and visual-reference survival through ZIP import and project duplication. That expanded run has not yet been validated. The separate site publication smoke workflow failed again; it is not the VNovel Maker application test workflow.


## Storyboard routing engine — initial implementation (2026-12-04)

A shared, UI-independent condition parser and deterministic Game Scene route resolver are now included. Conditions support variable names, numbers, quoted strings, Boolean literals, parentheses, comparisons, `!`, `&&`, `||`, and `disposition("character-id")`. Boolean variables represent flags. Routes use ascending priority (lower first), preserve insertion order for ties, evaluate regular routes before a single fallback, and support explicit End Game destinations. Invalid conditions are surfaced as routing errors; fallback conditions must be blank.

The Storyboard workspace now provides a Route Evaluator using variable initial values and character profile dispositions, plus project routing diagnostics. The runtime preview resolves a destination when a Game Scene finishes. State effects, choice effects, and live mutable game state are not yet implemented, so this first evaluator/preview uses the current project defaults.

Seven condition/routing unit tests were added. The visual preview browser test now selects the Position control at index 2, matching the actual three-select staging row.


Condition-engine unit tests are now wired into the VNovel Maker GitHub Actions workflow via `npm run test:conditions`. The current run for the initial routing commit predates that workflow edit; the next run will exercise the dedicated suite.


## Runtime state effects and stateful branching preview (2026-12-04)

Sub-scenes now support ordered state effects on entry, and each Choice option can carry its own effects. Effects can set/add/subtract numeric variables and character dispositions; Boolean, Text, and Enumeration variables support Set. Character dispositions are clamped to 0–100. The state engine is independent of React, records selected choice IDs, and exposes updated variable names/dispositions to the condition evaluator.

The runtime preview applies entry effects once when entering each Sub-scene, applies option effects when an option is selected, requires a selection before continuing a Choice Sub-scene, and resolves the next Game Scene against the live preview state. Choice selection itself does not cause a direct scene jump. Re-entering a Sub-scene reapplies its effects to current state; no rollback is performed.

The state engine has six unit tests, included in the CI workflow. Preview state is currently in-memory only; save/load persistence, full player execution, and production-browser coverage of effect editing remain outstanding.


## Runtime state acceptance and deployment update (2026-12-04)

Commit `66b5e9a73b0300dc0d691a5b4e8a6c4e38f942a2` passed the full VNovel Maker CI run `47395950180`, including typecheck, production build, ZIP tests, condition/routing tests, state-engine tests, and Chromium acceptance. The GitHub Pages build/deployment and dedicated VNovel Maker deployment both succeeded.

The preview modal now includes a live runtime-state inspector for variables and character dispositions. Chromium acceptance now adds a Sub-scene entry effect, verifies that preview applies it, and checks that the effect persists through ZIP import and project duplication. This expanded browser coverage is pending validation.


## Latest validation — runtime state effects (2026-12-04)

Commit `36facaa1a086e4d9b58c8e2e53286a590f4a5de4` passed GitHub Actions run `47396300150`: dependency installation, typecheck, production build, ZIP unit tests, condition/routing unit tests, state-engine unit tests, Chromium installation, and expanded browser acceptance. The browser test verified Sub-scene entry effects execute in preview and survive ZIP import and project duplication. GitHub Pages build/deployment run `47396298952` and dedicated VNovel Maker deployment run `47396300184` both succeeded.


## GitHub Pages pipeline correction (2026-12-04)

The VNovel Maker's own workflow passed on commit e82d764 (`npm ci`, typecheck, and production build). The repository-wide Pages workflow failed in its Chromium smoke check because it treated intentionally hidden campaign routes as though their `<main>` element had to be visible. The VNovel Maker-specific Pages workflow was also being cancelled by the repository-wide workflow because both deployed under the same Pages concurrency group.

The deployment pipeline is consolidated: the repository-wide Pages workflow now installs dependencies and builds VNovel Maker before assembling the site; the assembly script excludes the VNovel Maker source/dependency tree and copies only `VVNovelMaker/dist` into the published `/VVNovelMaker/` folder after the legacy cursor injector runs. Hidden campaign smoke checks now verify the route body loads without requiring hidden content to become visible. The redundant competing VNovel Maker Pages deployment workflow is removed; the VNovel Maker CI workflow remains responsible for its dedicated unit and browser tests.

The fix is committed directly to `main`. Validation is pending the Actions runs triggered by this commit.


## Site smoke-test follow-up (2026-12-04)

The first Pages pipeline correction exposed genuine route defects in addition to harmless Chromium request cancellations. The smoke test now ignores only `net::ERR_ABORTED` request failures caused by navigation away from pages; HTTP error responses and other failed local requests remain fatal. Fixed three campaign defects found by the test: Rime of the Frostmaiden's party image pointed to a nonexistent local JPG and now reuses its existing campaign WebP artwork; Descent into Avernus lacked the `heroImage` theme field, which produced a request to `/descent-into-avernus/undefined`, and now points to its existing Voronoi artwork; Dragon of Icespire Peak JavaScript queried outdated kicker/lead classes and now safely updates the classes actually present in its HTML. Fresh Pages smoke validation is pending.


## Published editor route smoke coverage (2026-12-04)

The repository-wide Pages Chromium smoke test previously did not navigate to `/VVNovelMaker/`; consequently, its success did not verify that the React editor mounted at its GitHub Pages subpath. Added the editor route and require its visible `.app-shell` root, while retaining page-error, console-error, failed-request, and HTTP-status checks. The user-reported white screen remains open until the updated Pages workflow passes and the live route is verified.


## Character expression and mood library (2026-12-04)

Added optional named expressions to character profiles. Each expression can reference an expression-specific sprite; staging uses a datalist populated from the selected character library, and the preview resolves the selected expression sprite before the character-wide sprite fallback. Projects without expression records remain valid. ZIP import and project duplication remap expression sprite references. Browser acceptance now covers authoring the expression and checking its name and media reference after both portability workflows. Validated successfully. VNovel Maker browser build run `47410464462` passed typecheck, production build, ZIP/condition/state unit tests, and Chromium browser acceptance. The acceptance test verified expression authoring and staging plus expression/sprite-reference preservation through ZIP import and project duplication. GitHub Pages build, Chromium smoke test (including `/VVNovelMaker/`), and deployment passed in run `47410920172`.


## Published route validation follow-up (2026-12-04)

The Pages Chromium smoke test and deployment passed in run `47410920172`. During that run, the smoke test also exposed an unrelated missing party-image URL on Dragon of Icespire Peak; the content reference was corrected in site commit `f5422044613cad20e90673e3aee891e90d5e1383`, after which the complete smoke test and deployment succeeded. The VNovel Maker route is included in that smoke check and its `.app-shell` mount is required.


## Latest implementation slice — Runtime preview audio (2026-12-04)

The runtime preview now plays project-owned audio references when entering Sub-scenes. Music and ambience have independent persistent channels and honor Keep, Replace, and Stop behavior; SFX and voiceover are triggered as one-shots on Sub-scene entry. Audio object URLs are cached for the preview session and revoked when the preview closes, while audio elements are paused during teardown. This is preview functionality only: it does not yet establish the exported player's audio runtime, fades, volume authoring, or cross-device playback guarantees.

The audio implementation passed the VNovel Maker GitHub Actions workflow for commit `7510fa1dc33726ac49fe155f55ad5592d4f667b9` (run `47413459850`), and the Pages deployment workflow also succeeded (run `47413458828`). Browser/device audio playback has not been manually verified; browser autoplay policy may prevent playback until the user interacts with the page.


## Latest implementation slice — Runtime visual composition (2026-12-04)

The runtime preview now renders the active Sub-scene's background, all staged character sprites, optional CG illustration, and overlay layers instead of a placeholder graphic. Advancing within a Game Scene updates the active Sub-scene selection so its media and audio references are refreshed together. The runtime stage applies the Sub-scene's Fade, Dissolve, or Slide entrance treatment. Chromium acceptance now asserts the runtime composition and transition in addition to the editor preview. Validation is pending the workflow run for this commit; this remains a preview renderer, not a separately exportable player.


## Latest implementation slice — Repeatable Sub-scene transitions (2026-12-04)

The editor preview and runtime preview now key their visual stage by Sub-scene ID. This guarantees Fade, Dissolve, and Slide entrance animations restart when entering a new Sub-scene, including consecutive Sub-scenes that use the same transition. Chromium acceptance now creates two consecutive Fade Sub-scenes, enters the second during runtime preview, and asserts that the prior visual stage is replaced.


## Character staging layer and visibility controls (2026-12-04)

Character staging now exposes an explicit layer-order value and a visibility toggle. Higher layer values render in front of lower values in both the editor preview and runtime preview. Hiding a staged character removes its sprite from preview without deleting its staging record or changing its character, sprite, expression, or position settings. Both fields are optional in the project model, preserving compatibility with existing projects; omitted layer values use the stage order and omitted visibility defaults to visible. Chromium acceptance now checks visibility toggling and the applied z-index. Validation is pending the workflow for this commit.


## Explicit End Game graph terminal (2026-12-04)

The Storyboard now renders a dedicated END GAME terminal node. Connections targeting the project terminal point to that node instead of being drawn as misleading self-loops on their source Game Scene; the terminal cannot originate new connections. Chromium acceptance now creates an End Game route, verifies the visible terminal and connecting edge, and confirms the runtime preview reports the terminal outcome when the parent Game Scene finishes. Validation is pending the workflow for this commit.


## Follow-up correctness adjustment — staging identity and terminal selectors (2026-12-04)

Visibility is now filtered by each stage record before sprite loading, rather than looking records up by character ID. This preserves independent visibility when the same character is staged more than once. The staging grid now explicitly allocates columns for the added layer and visibility controls. The End Game browser acceptance selectors now target React Flow node data IDs and the editor save-state notice. Validation passed on commit `54d1c58f2e67aebcc0326019faa4174c6f18a6a7`: VNovel Maker workflow run `47428874216` passed typecheck, production build, all six unit suites, and Chromium browser acceptance. GitHub Pages deployment run `47428872121` and site publish run `47428874191` also succeeded.


## End Game browser acceptance lifecycle correction (2026-12-04)

The runtime closes the preview modal when an End Game route is reached. The browser acceptance now waits for the terminal notice and continues without attempting to close an already-dismissed modal. The preceding run confirmed all typecheck, build, and unit suites passed; browser acceptance reached the terminal route and exposed only this stale close-button action. Validation is pending.


## Shared narrative runtime engine (2026-12-04)

Extracted story progression from the React preview into `src/runtime-engine.ts`. The shared engine now owns starting a Game Scene, applying first-entry Sub-scene effects, advancing ordered Sub-scenes, validating and applying Choice effects exactly once, recording selected options, resolving outgoing conditional routes, entering destination scenes, and returning explicit End Game / no-route / route-error / missing-destination outcomes. The editor preview delegates these operations to the engine instead of duplicating progression logic in component handlers. Added deterministic unit coverage for normal progression, choice-driven branching, invalid/repeated choices, endings, empty scenes, and failure outcomes. The previous commit's complete VNovel Maker workflow passed, including Chromium acceptance (run `47419769766`) and GitHub Pages deployment (run `47419767744`). Validation of this engine extraction is pending.


## Shared narrative runtime engine implementation (2026-12-04)

Implemented `src/runtime-engine.ts` and integrated it into the editor preview. Story start and Sub-scene entry now apply entry effects through one shared domain API; Choice selection validates the selected option, applies its effects, and records the choice; advancing moves through ordered Sub-scenes or resolves the completed Game Scene's outgoing route. The engine returns explicit End Game, no-route, route-error, and missing-scene/destination outcomes and handles empty Game Scenes without inventing a Sub-scene. Added `tests/runtime-engine.test.mjs` and the `test:runtime` package script. Validation is pending for the current commits.


## Runtime test CI integration (2026-12-04)

Added the new `npm run test:runtime` suite to the VNovel Maker GitHub Actions workflow so the shared narrative engine's tests execute on every relevant push and pull request. The first run after engine integration is still in progress; the workflow change will trigger a fresh run that includes the new suite.


## Shared runtime engine validation (2026-12-04)

The shared runtime engine integration and its dedicated test suite passed the complete VNovel Maker workflow on commit `60512038a6d8215643db29d817f2d0bc4f066290`, run `47422877840`: `npm ci`, TypeScript typecheck, production build, ZIP tests, condition tests, state tests, runtime-engine tests, Chromium installation, and browser acceptance all succeeded. GitHub Pages build/deployment run `47422877024` and site publish run `47422877873` also completed successfully. The runtime engine remains a partial M3 foundation; project schema validation, runtime save/load, full debugger, and independent player remain outstanding.


## Structural project validation (2026-12-04)

Replaced the previous shallow root-only project check with a structural validator for the full schemaVersion 1 document: Game Scenes and Sub-scenes, dialogue/choice fields, state effects, character profiles/expressions, typed variable defaults, assets, staging, presentation references, and routing metadata. Optional fields introduced by later implementation slices remain optional so existing schemaVersion 1 projects continue to import. JSON and ZIP import now surface the first actionable field path when validation fails. This validates document shape and field types; referential-integrity diagnostics and formal schema migration remain separate work. The shared runtime engine passed VNovel Maker workflow `47422877840` and Pages deployment `47422877024` on commit `60512038a6d8215643db29d817f2d0bc4f066290`.


## Project validator type-safety correction (2026-12-04)

The first CI run for structural validation exposed TypeScript narrowing gaps: validated array properties remained typed as `unknown`, and import callers continued spreading the original `unknown` JSON value instead of the validated project. The validator now stores narrowed array references after checking them, and JSON/ZIP import use `validation.project` after the discriminated result succeeds. The failed run stopped at typecheck; no tests or deployment were reported as passing for that revision. Revalidation is pending.


## Project validator local-array binding correction (2026-12-04)

Corrected a follow-up edit error in the narrowing fix: the local validated array bindings now explicitly read from `value.scenes`, `value.characters`, `value.variables`, `value.assets`, and `value.connections`. The previous revision accidentally self-referenced those local variables. The new revision is awaiting typecheck and the full CI suite.


## ZIP import validated-data reference correction (2026-12-04)

A source review after the first TypeScript correction found two remaining ZIP import remapping expressions that still read `parsed.characters` and `parsed.scenes`. They now use `projectData`, the typed result of successful structural validation, consistently with the asset remapping and spread operations. This is a correctness/type-safety follow-up; validation of the corrected revision is pending.


## Final ZIP import narrowing cleanup (2026-12-04)

The follow-up typecheck identified remaining `parsed.characters` and `parsed.scenes` accesses in ZIP remapping after `projectData` had been introduced. All post-validation ZIP remapping now reads from `projectData`; the pre-validation JSON parse and `validateProject(parsed)` call remain unchanged. The prior run failed only at typecheck and skipped all tests. The corrected revision is pending validation.


## Structural project validation — CI and deployment passed (2026-12-04)

The structural validator and import integration passed VNovel Maker workflow `47423923926` on commit `3a0db91314622e730926e3971e09915d0aa8ba56`. Confirmed steps: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:zip`, `npm run test:conditions`, `npm run test:state`, `npm run test:runtime`, `npm run test:project`, Chromium installation, and `npm run test:browser`. GitHub Pages build/deployment run `47423922838` and site publish run `47423923998` also succeeded. The validator covers document structure and field types; duplicate-ID checks, cross-reference integrity, semantic graph diagnostics, and schema migration remain separate work.


## Runtime snapshot serialization foundation (2026-12-04)

Added a versioned, JSON-serializable runtime snapshot contract independent of React or browser storage. Snapshot creation records project identity, save timestamp, current Game Scene/Sub-scene position, variables, dispositions, and selected Choice IDs. Restore validates format/version, project identity, current position, exact project variable/disposition sets and types, and that recorded choices still refer to valid options. This is a serialization/validation foundation only; no save-slot UI, IndexedDB persistence, autosave, migration, audio/effect persistence, or standalone-player integration is claimed. Validation is pending.


## Persistent runtime preview save slots (2026-12-04)

Added a project-scoped IndexedDB runtime-save store and three manual save slots in the authoring runtime preview. Authors can save the current scene/Sub-scene position, variables, dispositions, and recorded Choice selections, then restore a slot after closing/reopening the preview or reloading the editor. Deleting a project also deletes its runtime saves. The save data is validated by `runtime-snapshot.ts` on restore. This is a preview/testing workflow; the independent player still needs its own save/load menu, autosave checkpoints, migration policy, thumbnails, and persistence for audio/visual effect channels. Chromium acceptance now saves a slot, advances, reloads the editor, restores the slot, and resumes the story. Validation is pending.


## Runtime save-slot acceptance timing correction (2026-12-04)

The first browser acceptance run reached successful save-slot restoration after a full editor reload, including the saved dialogue and variable value, but the next Continue control was absent because the project autosave of the newly authored second Sub-scene had not been explicitly awaited before reloading. The acceptance now waits for the project autosave and the restored-project notice, then asserts the restored position is Sub-scene 1 of 2 before advancing. The prior run passed typecheck, build, and all unit suites; browser acceptance failed at that final Continue action. Revalidation is pending.


## Save-slot browser acceptance IndexedDB version correction (2026-12-04)

The save-slot browser test now progresses through save, editor reload, restore, and story continuation. Its next ZIP-media assertion still opened IndexedDB explicitly at version 2, which correctly fails after the application database was upgraded to version 3 for the runtime-save store. Updated the test's direct IndexedDB inspection to open version 3. The preceding run passed typecheck, production build, all six unit suites, and the save-slot portion of Chromium acceptance; it failed only at that stale test-side database version. Revalidation is pending.


## Persistent runtime preview save slots — validation passed (2026-12-04)

The runtime preview's three project-scoped manual save slots passed the complete VNovel Maker workflow on commit `0df296ac66b315b21ffd15d9945de91506a1a82a`, run `47425821942`. Validation included dependency installation, typecheck, production build, ZIP/condition/state/runtime/project/snapshot unit suites, Chromium installation, and browser acceptance. The browser test saved Slot 1, advanced to a second Sub-scene, closed the preview, reloaded the editor, restored the slot, verified the restored dialogue and `trust` value, and continued the story. It also continued through ZIP media import/export and the remaining project portability checks after the test-side IndexedDB inspection was updated to database version 3. GitHub Pages build/deployment run `47425821070` and site publish run `47425822004` succeeded. The save-slot implementation remains preview-only; it does not complete M9's standalone-player acceptance criteria.


## Independent player — first executable slice (2026-12-04)

Added a distinct player entry route at `?player=<projectId>`, launched from the editor's Player action in a new tab. The player loads and validates the selected project from the same browser's IndexedDB, starts the first Game Scene through the shared runtime engine, renders the current Sub-scene's background, staged character sprites, CG, overlays, and transition, and handles dialogue progression, Choice selection/effects, conditional Game Scene routing, and End Game outcomes without mounting the authoring editor. It reuses the versioned runtime snapshot contract and the project's three persistent save slots.

This is an independent player surface, not yet a portable exported game: it requires the project and media to exist in the same browser profile and origin. Standalone audio playback, UI scenes/menus, portable media packaging, autosave/checkpoints, and cross-browser/device acceptance remain open. Chromium acceptance launches the player route from the editor, verifies the player mounts without editor chrome, and exercises a player save slot. The full VNovel Maker workflow passed on commit `ff1e78d8c3fd205140c50df46c149b64a3c26de4` in run `47427450010`, including dependency installation, typecheck, production build, all six unit suites, Chromium installation, and browser acceptance. GitHub Pages build/deployment run `47427449167` and site publish run `47427450063` also succeeded.


## Independent player audio channels (2026-12-04)

The standalone player now has its own audio lifecycle rather than relying on the editor preview. Music and ambience use independent looping channels and honor Keep, Replace, and Stop when entering Sub-scenes; SFX and voiceover play once per Sub-scene entry. Audio Blobs are resolved from the active project's IndexedDB media store, object URLs are cached for the player session, and channels/URLs are cleaned up when playback stops or the player unmounts. Legacy single-character sprite references also render when a Sub-scene has no explicit staging records.

This remains same-origin/local-profile playback. Browser autoplay restrictions can reject playback until a user gesture occurs; manual audio verification, fades, volume authoring, and portable media delivery remain outstanding. Validation is pending.


## Standalone audio validation follow-up (2026-12-04)

The first CI attempt after adding player-owned audio passed TypeScript checking, production build, and all six unit suites. Chromium acceptance timed out in the pre-existing project duplicate/delete portion before reaching the new standalone-player assertions; the failure was at the source-project row removal wait, not in player audio. The browser test now explicitly awaits the confirmation dialog, asserts its type, accepts it, and waits for the source project to disappear from the library. Revalidation is pending.


## Browser acceptance dialog synchronization correction (2026-12-04)

The first retry of the project deletion browser test exposed a test-harness synchronization error: it awaited the click before accepting the native confirmation dialog, while Playwright correctly held the click open until that dialog was handled. The test now attaches a dialog handler that accepts the confirmation concurrently with the click, then waits for the source row to be removed. Application deletion logic was not changed. Revalidation is pending.


## Portable player bundle loading (2026-12-04)

Added a dedicated `?player=import` entry that opens the existing complete `.vnovel.zip` project export directly from a file, without first importing the project into the editor or depending on the editor's IndexedDB project/media records. The loader validates the project schema and bundle manifest, checks exact asset coverage, duplicate IDs and filenames, MIME metadata, file sizes, and rejects unlisted or missing media. Imported assets remain in memory and are served to the same shared narrative runtime, visual renderer, and audio channels. Portable playthrough save slots use the existing project-scoped browser save store; the bundle itself is not copied into browser storage.

The loader assigns a deterministic project identity to legacy bundles that predate project IDs, so save slots remain scoped consistently for repeated opens. A dedicated parser test suite covers valid bundles, legacy identity, malformed metadata, missing media, duplicate/mismatched assets, size mismatches, unsafe paths, and unlisted files. Chromium acceptance opens the exported game in a separate clean browser context and verifies the player renders the included visual assets without mounting the editor. Validation is pending. This is portable bundle playback through the hosted VNovel Maker player; a self-contained offline executable/HTML export remains separate work.


## Portable player bundle validation status

The new bundle parser and hosted portable-player acceptance coverage are wired into the VNovel Maker CI workflow. The import screen remains available after a malformed bundle is rejected, allowing the user to select a corrected archive without reloading the player route. Validation passed on commit `5f853eb4658e630e30d89eab2a4fb4d650c7467e`: VNovel Maker workflow `47431337998` passed typecheck, production build, all seven unit-test suites, and Chromium browser acceptance. GitHub Pages deployment `47431336708` and site publish `47431337997` also succeeded.


## Portable bundle entry point

The editor top bar now includes a Bundle Player action that opens the portable ZIP loader in a separate tab. Authors can export the existing complete project ZIP and open that archive in the player without importing it into the editor first. The route and direct file selection remain available for recipients who open the hosted player independently.


## Portable bundle parser test corrections (2026-12-04)

The first parser test run exposed two assertions that did not match actual data semantics: Blob contents must be read asynchronously with `arrayBuffer()` rather than inferred from the Blob's length, and duplicate manifest IDs were being masked by the subsequent asset-count mismatch check. The test now compares the actual media bytes, and the parser detects duplicate manifest IDs before checking the total count so malformed bundles receive the more specific diagnostic. The prior revision passed typecheck and production build plus all pre-existing suites; only the new parser suite failed. Revalidation is pending.


## Portable bundle player — validation passed (2026-12-04)

The hosted portable bundle player passed the complete VNovel Maker workflow on commit `5f853eb4658e630e30d89eab2a4fb4d650c7467e`, run `47431337998`. Validation included TypeScript checking, production build, ZIP/condition/state/runtime/project/snapshot/playable-bundle unit suites, Chromium installation, and browser acceptance. Chromium opened the exported `.vnovel.zip` directly in a separate clean browser context, rendered the bundled staged character sprites, CG, and overlays, and confirmed the editor toolbar was not mounted. GitHub Pages deployment `47431336708` and site publish `47431337997` also succeeded.

The first parser CI attempt exposed test harness and assertion defects: generated ESM test modules needed explicit `.mjs` import suffixes; Blob byte assertions needed to read `arrayBuffer()`; and duplicate manifest IDs needed to be detected before the aggregate asset-count check. Those issues were corrected and the full suite passed. The bundle player is still served by the hosted VNovel Maker application; this milestone does not produce a self-contained offline HTML or desktop executable. Bundle assets are read into memory, while runtime save slots remain local to the browser profile.


## Portable runtime save files (2026-12-04)

Added explicit JSON save-file export and import to the standalone player. A player can export the current validated runtime snapshot—including Game Scene/Sub-scene position, variables, character dispositions, and recorded Choice selections—and restore it later in another browser profile after opening the same project bundle. Imports pass through the shared snapshot validator, so mismatched project identities, stale scene positions, invalid state types, and unknown Choice selections are rejected. Save files are limited to 1 MB. This supplements the three browser-local save slots; it does not embed progress into the project ZIP automatically. Validation passed: the portable save exchange was exercised in Chromium across a ZIP-loaded playthrough, including export, story advancement, and restore of the earlier dialogue and runtime variable state.


## Portable save browser assertion correction (2026-12-04)

The first browser acceptance run for portable save-file exchange successfully loaded the game bundle, exported the JSON save, and advanced the player. The test then timed out because it searched for the exact text `Sub-scene 2 / 2`, while the standalone footer intentionally renders the scene name and position together in one text node. The assertion now matches the position within the footer text. This was a browser-test selector issue; typecheck, production build, and all seven unit suites passed. Browser revalidation passed on commit `93adb2d148bf34a0a4cfebc8d37881268a13600f`: VNovel Maker workflow `47432514315` passed typecheck, production build, all seven unit suites, and Chromium browser acceptance. GitHub Pages deployment `47432512722` passed; site publishing run `47432514483` succeeded.


## Portable runtime save-file exchange — validation passed (2026-12-04)

Portable player JSON save-file export/import passed the full VNovel Maker workflow on commit `93adb2d148bf34a0a4cfebc8d37881268a13600f`, run `47432514315`. Validation included typecheck, production build, all seven unit suites, and Chromium browser acceptance. The browser test exported a save from a directly loaded ZIP bundle, advanced to the next Sub-scene, imported the save, and verified restoration of the earlier dialogue position and `trust: 3` state. GitHub Pages deployment `47432512722` succeeded. The initial browser attempt failed only because its exact-text assertion did not account for the scene name in the footer; the selector was corrected and the full run passed. Site publishing for this revision is completing.


## Latest branch validation — portable player and save exchange (2026-12-04)

The implementation is present on `main` and its latest code revision `96dd2717f2cf4636a6617fa6d88328ba2c501bb2` passed VNovel Maker workflow `47432099643` after the browser acceptance selector correction was applied in `93adb2d148bf34a0a4cfebc8d37881268a13600f` (workflow `47432514315`). The subsequent documentation revision `5ec66478b89fbecddf87a1d4d5e4ddf0c8ac6004` passed VNovel Maker workflow `47432813879`, GitHub Pages deployment `47432813006` (successful retry, attempt 2; initial deployment conflicted with an in-progress deployment), and site publish `47432813947`. Portable ZIP playback and JSON save-file exchange are validated. Self-contained offline packaging remains open.


## Per-character entrance animations (2026-12-05)

Character staging now supports an optional per-stage entrance animation: None, Fade in, Reveal from left, Reveal from right, and Rise into view. The authored setting is rendered in both the editor's live visual preview and the independent/portable player when a Sub-scene is entered. The animation uses opacity and clip-path so it does not overwrite the sprite's left/center/right positioning transform. Existing schemaVersion 1 projects remain compatible because the field is optional; the structural validator rejects unsupported values. Reduced-motion preferences disable these entrance animations. Unit validation and Chromium acceptance coverage were added; CI validation is pending.


## Per-character entrance animation composition correction (2026-12-05)

The standalone player's scene transition now animates the complete stage container instead of competing with the per-character sprite animation. This allows scene-level Fade/Dissolve/Slide and each character's authored entrance to play together. Reduced-motion handling now suppresses both animation layers. Chromium acceptance checks the computed animation names in the editor and portable player and verifies that reduced-motion disables the character entrance. Validation is pending CI.


## Ordered foreground overlay layers (2026-12-05)

Scene Builder now provides an ordered overlay stack instead of relying on the browser's multi-select ordering. Authors can add, move, and remove individual overlay assets; the list is explicitly bottom-to-top, and the same order is preserved in editor preview, runtime preview, standalone playback, and portable ZIP playback. Overlay layers now use a dedicated high z-index range so they remain in front of staged characters even when character layers use values up to 99. Existing projects retain their overlayAssetIds arrays without migration. Chromium acceptance covers reorder behavior, visible stack order, foreground composition, and portable ZIP playback.

The overlay stack is intentionally placed between scene artwork and dialogue UI: dialogue windows retain a higher stacking level so foreground effects cannot obscure text or choices.

The first browser acceptance run for ordered overlays exposed one stale single-element wait in the runtime-preview test. The assertion has been updated to wait for and verify both ordered overlays and their stacking relationship to the dialogue UI.

The second browser run identified later responsive/theme CSS overrides that still assigned a lower z-index to the editor and runtime dialogue windows. Those final cascade rules are now raised above the overlay stack; the standalone dialogue rule is aligned as well. Browser acceptance checks the effective computed z-index values, not just the base declarations.

The subsequent browser run advanced through runtime and portable playback and exposed one remaining stale single-overlay wait in the clean-profile ZIP-import assertion. That check now expects both imported overlays and verifies their persisted order and dialogue stacking.

The duplicate-project browser path also contained a legacy single-overlay wait. It now checks both overlay assets and their order after opening the duplicated project, covering the final persistence path in the acceptance suite.


## CG placement and fit controls (2026-12-05)

Sub-scene CG/event illustrations now support two authorable presentation properties: placement behind or in front of staged characters, and contain or cover fitting. These optional schemaVersion 1 fields default to foreground placement and contain fitting, preserving the existing presentation for legacy projects. The editor preview, runtime preview, standalone player, and portable ZIP player apply the same settings. The standalone/runtime character sprites now share a dedicated stage stacking context so a behind-character CG remains behind every authored character layer. Project validation rejects unsupported values; Chromium acceptance covers both placement choices, cover fitting, and ZIP round-trip playback.

The CG browser run passed the CG-specific preview checks and reached the final offline-reload acceptance. That last assertion sampled the project title before the asynchronous IndexedDB restore completed; it now waits for the restored title, matching the existing online-reload check.


## Choice destination routing (2026-12-05)

Choice options can now target a specific Game Scene directly or defer to the Storyboard route graph. At Game Scene completion, the most recently encountered selected Choice with a direct destination overrides graph routing for that playthrough; choices without a direct destination continue through the existing condition/priority/fallback resolver. Missing destination references are rejected by project validation. Runtime tests cover routing precedence and deleted destinations, and browser acceptance covers destination authoring and clearing the direct target.

The route evaluator also reports the matched condition (or fallback/unconditional route) and its priority in the result, while graph edge labels show the condition/fallback, destination, priority, and disabled state.

Direct Choice destinations are now also rendered as distinct purple dotted edges in the Storyboard graph. Selecting one opens the corresponding Choice Sub-scene in Scene Builder, so direct branches are visible and navigable alongside ordinary condition/fallback connections.


## Conditional Choice availability (2026-12-05)

Choice options now support an optional availability condition using the same safe expression language as Storyboard routes. Conditions are evaluated against the current runtime variables and character dispositions, with empty conditions preserving the legacy always-available behavior. False conditions hide the option in both the editor runtime preview and standalone player. If every option is unavailable, the player explains that no options currently apply and allows the story to continue; otherwise a player must select one of the visible options before advancing. Runtime selection rechecks the condition against the current state, so hidden options cannot be selected through stale UI or direct runtime calls. Invalid expressions are surfaced as errors rather than silently treated as false. Project validation checks the expression against initial project state, and runtime tests cover state changes, invalid expressions, unavailable selections, and the no-options path. Chromium acceptance covers condition authoring.


## Storyboard branch debugger and saved canvas layout (2026-12-05)

The Storyboard graph now uses controlled React Flow nodes. Authors can drag Game Scene blocks freely; each drag completion stores the scene's flow-space x/y coordinates in the project as optional `storyboardPosition`. Existing projects without positions continue to use the established automatic grid placement. Project validation rejects malformed or non-finite coordinates, and the normal project autosave/JSON/ZIP pathways carry the positions with the project.

A Branch debugger has been added beneath the route evaluator. It starts the shared runtime at the selected Game Scene using the current temporary variable/disposition overrides, advances through Sub-scenes, evaluates Choice availability, applies selected Choice effects, and displays live variable/disposition values. Its execution trace records scene entry, selected choices, direct Choice destinations, Storyboard route condition/fallback and priority, and terminal/error outcomes. The debugger is isolated from authored defaults and real save slots.

Validation includes project-position schema tests, Chromium drag-and-reload persistence acceptance, and a simulated conditional Choice path through a direct destination. These checks are automated Chromium coverage, not manual cross-browser/device testing.


## Storyboard diagnostics and reversible debugger (2026-12-05)

- Routing reachability now includes direct Choice destinations as well as enabled Storyboard connections. A scene reached through a direct Choice can make its downstream graph reachable; invalid direct Choice source/destination references are surfaced as routing errors.
- Branch debugger now stores temporary checkpoints across simulation advances and Choice selections. Step back restores both the previous runtime state and its execution trace, enabling alternate-branch replay without mutating project defaults or real save slots.
- Added automated routing tests for direct Choice reachability and invalid destination references.
- Validation status: pending CI on the implementation commit. Manual cross-browser/device testing remains outstanding.


## Character Manager profile operations (2026-12-05)

- Added character duplication with a new stable ID, copied metadata, independent sprite ID arrays, and independent expression records. Existing media assets are referenced rather than redundantly copied.
- Character deletion now cleans up staged-character records and disposition-targeted Dialogue/Choice effects throughout the project to prevent dangling references.
- Added a live character count and Chromium acceptance coverage for duplicate naming, expression/sprite retention, independent edits, and deleting the copy.
- Validation for this commit: pending CI. The preceding Storyboard commit passed all automated suites and Pages deployment.