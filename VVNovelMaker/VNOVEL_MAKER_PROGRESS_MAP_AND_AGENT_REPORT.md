# Vengrath's VNovel Maker — Progress Map & Agent Handoff Report

> **MANDATORY CONTEXT FILE — READ THIS FIRST.**
>
> Every AI assistant, coding agent, contractor, or human contributor making changes under `VVNovelMaker/` MUST read this document before inspecting or editing code. It is the shared source of truth for project goals, architecture constraints, implementation status, known limitations, validation evidence, and next work.
>
> **Update rule:** Every commit that changes any VNovel Maker application code, configuration, tests, build/deployment setup, or project documentation MUST also update this file in the same commit. Update the current status, completed/in-progress work, test evidence, known issues, next actions, and the dated change log. Never make an application commit that leaves this report stale. If work is split across commits, every commit must contain a corresponding report update. Do not claim a feature or test is complete without evidence.
>
> **Git workflow:** Work directly on `main`. The project owner has explicitly requested direct commits and pushes to `main`, with no pull requests. Do not create a branch or PR unless the owner later changes this instruction. Before pushing, inspect the current `main` head and avoid overwriting newer work. Never force-push.

**Repository:** [vengrathdm/vengrathdm.github.io](https://github.com/vengrathdm/vengrathdm.github.io)  
**Application folder:** `VVNovelMaker/`  
**Active branch:** `main`  
**Product:** Vengrath's VNovel Maker  
**Product direction:** Browser-first, installable PWA; offline-capable after first successful online load; designed for nontechnical visual-novel authors.  
**Current baseline:** Browser Foundation 0.2  
**Browser foundation baseline commit:** `b331690a89a6e6953d5dad2a88fbdb2dffd96764` (merge of PR #177).
**Latest implementation commit:** `7400ee697a09c1c397b5423b3110cfe4e2dfa535` (Storyboard reachability and reversible branch debugger; build, unit suites, Chromium acceptance, and Pages deployment passed in CI runs 47533083317 and 47533083776).  
**Current report status:** The product is not feature-complete. The active implementation priorities remain Visual Presentation, Storyboard and Branching, and Characters Manager; the shared narrative runtime is a tested M3 foundation, and M8 now has a hosted portable ZIP player with JSON save exchange.

---

## 1. Product definition and completion target

VNovel Maker is a visual-first authoring tool for creating visual novels without requiring authors to write code. The authoring application runs in a modern browser and should be installable as a Progressive Web App. It should work offline after its application shell has been loaded successfully online. User projects and imported assets should be stored locally by default; cloud accounts or server storage are not a prerequisite.

The exported game is a separate deliverable from the editor. It must run independently of the editor and the author's browser profile. The target export is a portable game package containing a runtime, readable XML project/story data, and ordinary referenced media files (for example PNG, WebP, MP3, and other supported formats). Do not encrypt user-authored story data or assets by default.

**Definition of done:** A nontechnical author can create a project, import and manage assets, build scenes and branching narrative through visual tools, preview and debug the story, save and transfer the project, export a playable game, and distribute that game. The exported game must run on a clean supported target without VNovel Maker or development tools installed.

## 2. Non-negotiable product and architecture decisions

1. **Browser-first editor.** The default application is a web app/PWA, not an Electron app. Node.js is a developer/build requirement only, not an end-user requirement.
2. **Offline-first behavior.** The editor shell and same-origin application resources must be available offline after initial online load. Project content and media are local by default. Clearly explain browser storage limitations and provide portable backups.
3. **Project portability.** A complete project bundle must include schema data and all referenced media. A JSON-only backup is not a complete backup once assets are imported.
4. **Separate editor and game player.** The player must be independent of React editor state and must consume the same validated project format and narrative semantics.
5. **Shared domain packages.** Narrative execution, conditions, schema validation, asset identity/path resolution, and save-state logic must not be embedded in React components.
6. **Readable export.** Export readable XML and separate ordinary media files. Keep stable IDs, schema versions, and deterministic export behavior.
7. **Safe custom scripting.** Future author-authored HTML/CSS/JS UI customization must run in a restricted environment with a narrow documented API. Never execute arbitrary user-authored scripts with privileged application access.
8. **Reliability before breadth.** Project recovery, asset portability, schema migration, and validation are prerequisites for adding large amounts of authoring UI.
9. **Direct-to-main workflow.** Commit directly to `main`, as requested by the project owner. Do not create PRs. Keep commits scoped, buildable, and documented here.
10. **No unsupported completion claims.** Distinguish implemented, partially implemented, planned, and verified. Record exact commands and outcomes for validation.

## 3. Current repository baseline

The current application is located in `VVNovelMaker/`. The 0.2 browser foundation was merged into `main` in commit `b331690a89a6e6953d5dad2a88fbdb2dffd96764` (PR #177).

### Present in the browser foundation

- React + TypeScript + Vite browser application.
- Browser-first development/build scripts; default scripts no longer launch Electron.
- PWA manifest and SVG icon.
- Service worker registration for production and same-origin application-shell/resource caching.
- IndexedDB storage for one active project record and imported binary asset Blobs.
- Automatic local project save and restoration.
- Browser file picker for project JSON import and asset import.
- JSON project backup download.
- Existing basic workspaces retained: Scene Builder, Storyboard visualization, Character Manager, Variables Manager, and simplified preview.
- GitHub Actions workflow for npm install, TypeScript checking, and production build.
- GitHub Pages deployment workflow intended to publish the built app under `/VVNovelMaker/` while preserving other repository content.

### Verified evidence

- GitHub Actions workflow `VNovel Maker browser build` completed successfully for commit `9ed71aa600016502df8f8967d6f6a13d22121a8a` (the browser foundation head before the Pages workflow commit): `npm ci`, `npm run typecheck`, and `npm run build` all passed.
- PR #177 is merged into `main`.
- The GitHub Pages deployment workflow was added in the same change set, but a successful Pages deployment has **not** been verified in this report.
- No end-to-end browser/offline tests have been evidenced yet.
- Do not interpret the CI pass as proof that all runtime behaviors work in real browsers or that Pages is deployed.

### Important known limitations / risks

- M1 now includes complete ZIP export/import for the application's own uncompressed classic ZIP bundles. The importer validates CRC-32, path safety, local/central header agreement, bounds, and record overlap; ZIP64, encryption, compression, and multi-disk variants are rejected. The import cap is 512 MB.
- The editor supports one recovery snapshot, best-effort page lifecycle flush, and informational storage quota reporting. Real-browser tests are required for crash/reload behavior and quota exhaustion.
- Legacy ownerless asset Blobs are retained for compatibility; project duplication copies retrievable media into new project-owned IDs.
- The application remains a prototype. Narrative engine/routing, full authoring, independent player, save slots, XML export, and portable game packaging are not implemented.
- Offline service-worker behavior and Pages deployment need real-browser verification.

## 4. Progress map

Statuses: **DONE** = implemented and supported by evidence; **PARTIAL** = foundation exists but acceptance criteria are not met; **NEXT** = recommended immediate work; **PLANNED** = not yet implemented; **BLOCKED** = waiting on a prerequisite or owner decision.

| ID | Milestone | Status | Exit criteria |
|---|---|---|---|
| M0 | Browser foundation / PWA baseline | PARTIAL | Browser app builds; PWA/offline deployment and real browser behavior verified |
| M1 | Project library, persistence, recovery, backups | PARTIAL | Multiple projects, safe autosave/recovery, complete ZIP import/export including media |
| M2 | Asset management and portability | PLANNED | Stable asset IDs, project-local media, previews, validation, portable references |
| M3 | Shared schema and narrative/state engine | PARTIAL | Deterministic independent engine; dialogue, choices, variables, flags, dispositions, state effects |
| M4 | Storyboard graph and conditional routing | PARTIAL | Editable edges, conditions, priorities, fallback, End Game, diagnostics |
| M5 | Scene and Sub-scene authoring | PARTIAL | Full Dialogue and Choice authoring with ordering, effects, staging, transitions |
| M6 | Character, variable, and visual-effect systems | PARTIAL | Complete character profiles, staging, typed state, overlays, CG, persistent effects |
| M7 | Audio and presentation system | PLANNED | Persistent independent music/ambience, one-shot SFX, voiceover, fades, typewriter |
| M8 | Independent player and UIScene/UI authoring | PARTIAL | Standalone player, menus/settings/credits, safe custom UI runtime |
| M9 | Game save/load and progression | PARTIAL | Slots, autosaves, full future-affecting runtime state, migration and corruption handling |
| M10 | Preview, debugger, validation, automated tests | PARTIAL | Runtime trace/debugger, project diagnostics, unit/integration/browser tests |
| M11 | XML export and portable game packaging | PLANNED | Readable XML + separate assets + independent player; clean-machine test |
| M12 | UX polish, documentation, release | PLANNED | Nontechnical user can author, transfer, export, and play a game without code |

### Dependency map

```text
M0 Browser/PWA baseline
  -> M1 Project management, autosave, recovery, complete ZIP bundles
  -> M2 Asset system and project portability
  -> M3 Shared project schema + narrative/state engine
  -> M4 Storyboard graph + conditional routing
  -> M5 Scene/Sub-scene authoring completion
  -> M6 Characters, variables, staging, visual effects
  -> M7 Audio and presentation
  -> M8 Independent game player + UIScenes + safe custom UI
  -> M9 Save/load and game progression
  -> M10 Preview/debugger + validation + automated test coverage
  -> M11 XML export + portable game packaging
  -> M12 Release hardening, onboarding, docs, clean-machine acceptance
```

Some work can proceed in parallel only after its data contracts are agreed. Do not implement multiple competing project schemas or duplicate narrative logic in editor and player.

## 5. Detailed milestone requirements and acceptance tests

### M0 — Browser foundation / PWA baseline (PARTIAL)

Retain the browser-first Vite app, manifest, service worker, IndexedDB foundation, and existing workspaces. Verify the Pages workflow and deployed subpath. Test offline startup after a successful online visit, service-worker update behavior, cache invalidation, and local data persistence in at least Chromium-based and Firefox browsers where supported. Confirm the app does not require remote fonts or other nonessential network resources to render.

**Exit:** A production build is deployed under the intended subpath, installability is verified where supported, and offline behavior is tested rather than assumed.

### M1 — Project library, persistence, recovery, and complete backups (PARTIAL)

Create a project library supporting New, Open, Rename, Duplicate, Delete, Recent Projects, and project metadata. Use stable project IDs and schema versions. Add robust IndexedDB transaction handling, autosave debounce/flush, explicit save state, storage quota warnings, backup reminders, and crash/reload recovery. Prevent partial writes from destroying the last known-good project.

Implement a versioned ZIP project bundle containing project JSON plus all imported media and metadata. Support export and import with validation, safe extraction/path handling, duplicate ID handling, and clear error messages. Preserve compatibility with current 0.2 JSON projects as an import path.

**Acceptance:** Create two projects; edit each; reload; verify isolation. Import images/audio; export ZIP; import into a clean browser profile; verify all project data and media. Simulate malformed project JSON and interrupted/failed writes; the last known-good project remains recoverable.

### M2 — Asset management and portability

Create a central asset catalog with stable IDs, original filename, normalized project-relative path, media type/category, MIME type, size, optional dimensions/duration, tags, and optional hash. Support images, sprites, backgrounds, CG, UI, animation, particles, music, ambience, SFX, voiceovers, and fonts. Add search/filter, thumbnail generation, preview, rename/replace, unused-asset detection, duplicate detection, and missing-reference validation. Store binaries in a project bundle rather than external absolute paths.

**Acceptance:** Move a project bundle to another device/profile and confirm all media resolves. No absolute path from the author's computer is required.

### M3 — Shared schema and narrative/state engine

Define a versioned typed project schema and validation layer. Keep project/domain logic in reusable TypeScript packages/modules, separate from React components. Implement deterministic execution of ordered Game Scenes and Dialogue/Choice Sub-scenes. Support Number, Boolean, Text, and Enumeration variables, flags, per-character numeric disposition, and typed state effects. Replay is literal replay: effects apply again to the current state; no implicit rollback. Define evaluation timing and deterministic ordering for simultaneous effects.

**Acceptance:** Unit tests prove same initial state + same player actions produce same outcomes. Test replay, invalid values, missing references, and schema migration.

### M4 — Storyboard graph and conditional routing

Implement graph edges as first-class project data with stable IDs, source/destination scene IDs, conditions, priority/order, and fallback semantics. Add End Game as an explicit terminal route. Evaluate routing when the parent Game Scene ends. Define deterministic tie-breaking and no-match behavior. Build editable graph connections and property panels; validate unreachable scenes, cycles where relevant, missing destinations, ambiguous fallback, and scenes with no valid exit.

**Acceptance:** A branching test project exercises multiple conditions, priority ties, fallback, and endings; expected routes are asserted in tests.

### M5 — Scene and Sub-scene authoring

Complete Scene Builder and Sub-scene Builder. Game Scenes contain ordered Sub-scenes. Sub-scenes are Dialogue or Choice. Support adding, editing, deleting, duplicating, reordering, and previewing. Dialogue authoring includes speaker label, dialogue, voiceover reference, background, character staging, CG, overlays, transition, music/ambience behavior, SFX, and state effects. Choice authoring includes options, conditional visibility/availability where supported, and option-specific state effects. Do not make a choice jump directly to a different Game Scene; parent-scene exit routing decides the next Game Scene.

**Acceptance:** Author a chapter entirely through UI and play through it without editing JSON.

### M6 — Characters, variables, staging, and visual effects

Character Manager supports metadata, starting disposition, sprites, expressions/moods, and notes. Sub-scene Builder owns character staging (multiple characters, position, layer, expression, visibility, transitions). Global Variables and Flags Manager supports typed defaults, descriptions, validation, and references. Visual layers support backgrounds, CG, overlays, particles, and persistence/clear semantics. Effects must not restart accidentally at every Sub-scene.

**Acceptance:** A chapter changes character disposition and variables, stages multiple characters, and maintains/clears visual effects according to explicit instructions.

### M7 — Audio and presentation

Music and ambience are independent concurrent persistent channels, each with Keep, Replace, and Clear/Stop semantics. SFX plays once on Sub-scene entry, with optional manual replay. Voiceover plays once per dialogue line/Sub-scene with optional replay. Support fades, volume controls, typewriter text, click-to-advance, transitions, and proper lifecycle cleanup.

**Acceptance:** Test simultaneous music and ambience, replacement/fades, one-shot SFX, voiceover replay, and navigation without accidental duplicate playback.

### M8 — Independent player, UIScenes, and safe custom UI

Build a player runtime independent of the React editor. It consumes validated project data and shared narrative semantics. Render backgrounds, sprites, CG, dialogue, choices, transitions, effects, and audio. Implement UIScenes for main menu, settings, credits, save/load, pause, gallery, and other overlays. Default menu: New Game, Continue, Save, Load, Credits, Quit, Settings. Provide HTML/CSS/JS authoring with a rendered viewport only after defining a restricted runtime API and sandbox boundary.

**Acceptance:** Exported player launches without editor code/dev server, runs a story, navigates menus, and cannot access privileged APIs from user-authored scripts.

### M9 — Game save/load and progression

Save all future-affecting runtime state: global variables/flags, character dispositions, recorded choices, current Game Scene/Sub-scene/dialogue position, persistent audio/effects, and other defined engine state. Support multiple slots, Continue, autosave checkpoints, timestamps, optional thumbnails, schema versioning/migrations, and corrupted/incompatible save handling.

**Acceptance:** Save mid-scene, restart player, load, and continue with identical future behavior and relevant presentation state.

### M10 — Preview, debugger, validation, and automated tests

Provide editor runtime preview and debugger: current scene/sub-scene, variables, flags, dispositions, condition evaluations, selected route, event log, and controlled jump/step controls. Validate missing assets, broken edges, unreachable scenes, invalid conditions, duplicate IDs, missing characters, unsupported media, and schema errors. Add unit tests for domain logic; integration tests for project persistence/import/export; browser tests for core authoring workflows and offline mode.

**Acceptance:** Deliberately broken sample projects produce precise actionable diagnostics. Valid sample projects pass the test suite.

### M11 — XML export and portable game packaging

Specify and document XML schema and version. Export readable XML and a separate ordinary asset tree. Include player runtime and required static resources. Resolve all references deterministically and validate every referenced asset. Do not depend on editor IndexedDB or source absolute paths. Produce a portable web game package and, if required by the product release target, a simple downloadable offline package that can be launched by a nontechnical user. Do not promise native EXE output unless separately implemented and tested.

**Acceptance:** Export a sample game; copy to a clean machine; run without Node.js, source repository, VNovel Maker editor, or authoring browser profile. Verify XML readability and media references.

### M12 — UX polish, documentation, and release

Provide onboarding, project templates, contextual help, keyboard shortcuts, accessibility, responsive layout, useful empty states, clear errors, and a sample project. Document supported browsers, offline behavior, storage/backups, project format, asset support, export process, and troubleshooting. Test clean installation and recovery.

**Acceptance:** A nontechnical test user completes a small project and exports/plays it without editing source or JSON and without developer assistance.

## 6. Immediate next implementation sequence

M1 is functionally sufficient to proceed but remains PARTIAL until release-hardening coverage is complete. M3 now has a React-independent narrative runtime foundation with unit and browser validation. Do not mark the shared engine complete: project schema validation, persisted runtime snapshots, and additional domain invariants remain outstanding.

1. Extend M3 with strict project/schema validation and clear migration boundaries while preserving existing schemaVersion 1 projects.
2. Add runtime snapshot serialization and validation for variables, dispositions, selected choices, current Game Scene/Sub-scene position, and future-affecting presentation state. Keep persistence storage separate from the pure engine.
3. Complete M4 routing diagnostics: conditional reachability, unreachable scenes, invalid destinations, duplicate IDs, fallback ambiguity, route loops, and scenes with no valid exit. Keep diagnostics actionable and avoid treating intentionally looping stories as errors.
4. Complete M5 authoring acceptance for Choice options, ordered Sub-scenes, duplication/reordering, and state effects. Choice options must not directly jump to Game Scenes; parent-scene routing remains authoritative.
5. Continue M6/M7 presentation work with explicit persistent-effect and audio lifecycle semantics. Keep preview behavior aligned with shared runtime contracts.
6. Build M8's independent player only after the shared schema/runtime contracts are stable. Do not import React editor state or duplicate narrative logic in the player.
7. Keep M1 legacy migration, quota/write-failure, storage-eviction, and cross-browser checks tracked for release hardening.
8. Update this report in every commit, run targeted unit/browser checks, and record exact workflow evidence. Do not claim a milestone is complete until its exit criteria pass.

## 7. Engineering and contribution protocol for all agents

Before coding:
- Read this file completely.
- Inspect the actual current `main` branch and relevant source files; this report is guidance, not a substitute for source inspection.
- Check recent commits and existing changes. Do not overwrite another agent's work.
- Identify the milestone and acceptance criteria affected by the task.
- Preserve stable project IDs and backward compatibility unless a migration is included.

While coding:
- Keep domain logic out of React components.
- Prefer small modules with explicit types and testable pure functions.
- Validate untrusted project JSON and ZIP contents.
- Never trust user-authored scripts or imported file names/paths.
- Avoid adding dependencies without a concrete need.
- Avoid unrelated refactors.
- Do not delete legacy Electron files until the browser app and migration are proven and deletion is documented.
- Never commit secrets, local machine paths, test user data, or generated dependency folders.

Before each commit:
- Run applicable checks; at minimum run `npm ci` only when lock/dependencies changed, `npm run typecheck`, and `npm run build` for application changes.
- Run targeted tests and browser checks added for the feature.
- Record exact commands and pass/fail results. If a check cannot be run, state that explicitly.
- Update this report in the **same commit**: status table, current work, known limitations, test evidence, next step, and change log.
- Ensure documentation and `IMPLEMENTATION_STATUS.md` do not contradict this report.
- Commit directly to `main` with a descriptive message. No PRs under the current owner instruction.
- Re-read the pushed commit and confirm the branch head advanced as expected.

After each commit:
- Report the commit SHA and changed files.
- State what is implemented and what remains.
- Never claim deployment or runtime validation unless the relevant workflow/browser/device test confirms it.

## 8. Current work log

### 2026-12-04 — M1 first slice: local project library
- Added stable optional project identity and creation/update timestamps while retaining schemaVersion 1 compatibility for existing projects.
- Expanded IndexedDB project storage from a single active-project record to multiple project records using the existing object store; the legacy active-project record is migrated on first library access.
- Added project library listing, opening, renaming, duplication, and deletion, plus creating and saving distinct projects.
- Imported legacy JSON projects are assigned a stable local project identity and saved as separate library entries.
- The README and implementation snapshot were synchronized with the new Project Library capability and remaining M1 limitations.
- Updated app status and this report in the same commit.
- CI run for the initial implementation commit `708f2eab950bac3704db222970f100addc67f39e` failed at `npm run typecheck` due to malformed newline escape characters in `App.tsx` (TS1127/TS1434). The source was corrected in follow-up commit `428e99a7e5997785aa97a345feda42ee8a2baa56`; the corrected revision still requires a successful CI run. No browser automation or manual browser test was available during implementation.
- Known limitation: imported asset Blobs remain in a separate global asset store; project-specific asset ownership/cleanup and ZIP import/export are not implemented. JSON backups still omit binary assets.


### 2026-12-04 — Browser Foundation 0.2 merged
- PR #177 merged into `main` as `b331690a89a6e6953d5dad2a88fbdb2dffd96764`.
- Browser-first Vite scripts, PWA manifest/icon/service worker, IndexedDB active-project and asset Blob storage, autosave/restore, JSON import/export, and Pages deployment workflow added.
- Browser CI passed `npm ci`, `npm run typecheck`, and `npm run build` on pre-merge branch commit `9ed71aa600016502df8f8967d6f6a13d22121a8a`.
- Pages deployment, offline browser behavior, complete ZIP backup, and end-to-end editor behavior remain unverified.

### 2026-12-04 — Validation correction
- Fixed the App.tsx newline-escape/typecheck failure found by GitHub Actions on the first M1 implementation commit. The corrected commit is `428e99a7e5997785aa97a345feda42ee8a2baa56`.
- Re-triggering CI through this report update; do not mark M1 complete until corrected typecheck/build and project-library browser tests pass.

### 2026-12-04 — Agent handoff and progress map established
- Added this mandatory shared progress/agent report.
- Established direct-to-`main` commit workflow per owner instruction.
- M1 Project Management, Persistence, Recovery, and Complete ZIP Backups designated as the next milestone.
- No application functionality changed in this documentation commit.

---

### 2026-12-04 — Documentation consistency pass
- Rewrote `IMPLEMENTATION_STATUS.md` to remove stale claims that the Project Library was missing and to accurately describe the new M1 slice and its remaining limitations.
- Confirmed the report and status file distinguish the prior successful browser-foundation CI run from the failed initial M1 run and the not-yet-verified correction.

### 2026-12-04 — Main-tree consistency correction
- Rebased the working tree update on the actual latest `main` tree to preserve all earlier commits.
- Restored the corrected Project Library UI source from commit `428e99a7e5997785aa97a345feda42ee8a2baa56`, which had been omitted by a later documentation-only tree update.
- Synchronized README and implementation status with the current Project Library capability and outstanding M1 limitations.
- CI for the corrected source remains unconfirmed; the earlier failure is recorded above.

## 9. Current handoff for the next agent

**Read this report first, then inspect the current source.** Work directly on `main`. The next task is M1, beginning with a compatibility-preserving inspection of the current project model and IndexedDB implementation. Do not jump ahead to narrative routing or large UI additions before project integrity and complete asset-aware backups are in place.

**Required files to inspect first:** `src/types.ts`, `src/project.ts`, `src/App.tsx`, `src/browser-storage.ts`, `package.json`, `package-lock.json`, `vite.config.ts`, `public/sw.js`, `README.md`, and `IMPLEMENTATION_STATUS.md`.

**Required deliverable for every future change:** working code + relevant tests + this report updated in the same commit.


### 2026-12-04 — GitHub Pages deployment failure diagnosis and correction
- Investigated the reported white screen against the latest `main` commit and GitHub Actions run `47377680856`.
- Confirmed the VNovel Maker Pages workflow failed at `npm run typecheck` in `src/browser-storage.ts` (TS2322): optional `VNovelProject.projectId/createdAt/updatedAt` fields were assigned directly to required IndexedDB record strings. The build, artifact upload, and deploy steps were skipped; therefore the latest Project Library revision was not published.
- Corrected persistence writes by deriving required, non-optional metadata strings before writing IndexedDB records. Project JSON compatibility remains unchanged.
- The latest attempted deployment run was a failure; the correction must be verified by a new successful typecheck/build/Pages deployment before claiming the site is fixed.
- Browser console/runtime testing is still pending. If the deployment succeeds but a browser still shows a blank page, inspect browser console and service-worker cache next.
\n\n### 2026-12-04 — M1 safety and recovery slice\n- Extended IndexedDB to schema version 2 with dedicated metadata and recovery stores; existing project and asset stores remain in place.\n- Added explicit last-opened-project tracking; startup prefers that marker and retains most-recently-saved fallback for older installations.\n- Debounced autosave and added best-effort asynchronous flush on page-hide/hidden visibility transitions.\n- Preserved one last-known-good project snapshot before changed project writes and added a startup prompt to restore it.\n- Added browser storage usage/quota reporting where supported and clearer quota/security write errors.\n- Newly imported asset Blobs now record their owning project; project deletion removes owned assets and its recovery checkpoint while preserving legacy ownerless assets. Project duplication now copies each available binary asset Blob to a new ID owned by the duplicate. Legacy assets without a retrievable Blob remain shared references and cannot be made independent until recovered.\n- Initial GitHub Actions run 47379300398 failed at TypeScript parsing in App.tsx because literal newline escape characters were inserted into state declarations. A first cleanup commit still left three literal newline escapes in App.tsx (including a project-delete handler). A second cleanup is being pushed. No browser-level lifecycle, recovery, quota-exhaustion, or asset-isolation tests have been run; do not mark M1 complete.\n\n\n### 2026-12-04 — M1 safety slice typecheck correction\n- GitHub Actions run 47379300398 failed at TypeScript parsing in App.tsx (TS1127/TS1434) because literal newline escape sequences were emitted in the newly added state declarations.\n- Corrected the source formatting and ensured a brand-new installation assigns, saves, and marks its starter project as last-opened; deleting the active project now marks its replacement as last-opened.\n- Re-running typecheck/build through the follow-up main commit. Browser-level behavior remains unverified.\n

### 2026-12-04 — M1 safety UI second formatting correction
- Follow-up CI run 47379484542 was queued after the first correction; source inspection found three remaining literal newline escape sequences in App.tsx. Replaced the remaining malformed sequences before the next typecheck run.
- The first safety-slice commit remains a failed validation attempt; do not treat it as a passing build. The current main revision is expected to rerun CI.


### 2026-12-04 — M1 safety slice recovery import correction
- GitHub Actions run 47379616587 passed npm ci but failed typecheck because App.tsx imported getRecoveryProject while the storage module exports loadRecoveryProject. Correcting the import name; build validation remains pending.


### 2026-12-04 — M1 safety slice build verification
- Final code revision: `eb43a527cf93bdc4dc7b05c15e6322441db3da03`. GitHub Actions run 47379755718 completed successfully: `npm ci`, `npm run typecheck`, and `npm run build` all passed.
- Earlier validation runs 47379300398, 47379484542, and 47379616587 failed during iterative source corrections; their causes are documented above. The final revision is the one with passing checks.
- No real-browser tests were run. Page lifecycle flush is best-effort, checkpoint restoration and quota reporting need manual/browser verification, and duplicate projects still share existing asset IDs. M1 remains in progress because complete ZIP project backup/import and acceptance tests are outstanding.


### 2026-12-04 — M1 duplicate-project asset isolation
- Updated Project Library duplication to copy each retrievable asset Blob into a new asset ID owned by the duplicate and rewrite the duplicate's asset path references. Deleting the source project therefore does not delete media copied into the duplicate.
- Legacy ownerless assets are copied when their Blob can be retrieved; otherwise the reference is retained and remains shared. ZIP portability and full migration/asset integrity tests remain outstanding.
- This follow-up is being validated by GitHub Actions; the preceding safety-slice code build passed in run 47379755718.


### 2026-12-04 — M1 complete ZIP bundle implementation (validation pending)
- Added a dependency-free ZIP writer/reader using classic ZIP storage (no compression). The archive contains `project.json`, `manifest.json`, and one binary entry for every project asset. Export fails clearly if any referenced asset Blob is missing rather than creating an incomplete backup.
- ZIP import validates the archive directory and local headers, rejects unsafe paths, duplicate entries, encryption, compression methods other than stored, data descriptors, malformed bounds, unsupported ZIP64/multi-disk variants, CRC-32 mismatches, and archives over 512 MB. This avoids extracting arbitrary filesystem paths because entries are read into memory only.
- Imported bundles receive new project and asset IDs; asset path fields and current Sub-scene asset references are remapped before one IndexedDB transaction stores the project and its media. JSON import/export remains as a legacy text-only path.
- Added explicit Save JSON and Export ZIP controls; Open accepts both JSON and ZIP. Updated status and README. CI for the previous duplicate-asset commit failed because App.tsx omitted the getAssetBlob import; the ZIP implementation corrects that import. CI for this revision is pending. No real-browser ZIP round-trip test has been run.


### 2026-12-04 — ZIP bundle Blob typing and manifest validation correction
- GitHub Pages workflow run 47380591658 reached TypeScript check and failed on two Blob constructors because TypeScript's Uint8Array buffer type may be SharedArrayBuffer. The follow-up now passes exact ArrayBuffer slices to Blob constructors.
- Added strict ZIP manifest-to-project asset ID/count matching and explicit rejection of multi-disk archives. Revalidation is pending; no browser-level round-trip test is claimed.


### 2026-12-04 — ZIP manifest validation formatting correction
- CI run 47380791086 passed dependency installation but failed TypeScript parsing at App.tsx line 287 because a literal newline escape was emitted in the manifest validation block. Replaced it with a real source newline. Build validation is pending for this follow-up.


### 2026-12-04 — M1 project-open marker coverage and ZIP identity validation
- Code review found that creating a new project and opening an existing project from the Project Library did not update the explicit last-opened marker. Added marker writes to both actions so startup restoration follows the user's last explicit project selection rather than autosave ordering.
- Added rejection of duplicate asset IDs in the project payload before comparing its manifest. This prevents a malformed project from collapsing multiple asset references onto one imported ID.
- CI for ZIP bundle follow-up is still running; this commit triggers a fresh validation run. No browser-level tests are claimed.


### 2026-12-04 — M1 ZIP bundle and project-open follow-up validation status
- Current main head: `74f534e2370df6319a93b6736b9f914196ca5041`. GitHub Actions browser build run 47381120653 was queued and is currently in progress; the Pages deployment workflow was also triggered. Do not claim the ZIP implementation is build-verified until the final run completes successfully.
- The immediately preceding run 47380791086 failed at TypeScript parsing due a literal newline escape; the source formatting was corrected in commit c31ea522. The current head includes that correction plus explicit last-opened marker updates for New Project and Project Library Open.
- Complete ZIP bundle behavior has not been exercised in a real browser. ZIP round-trip, CRC rejection, malformed archive, path traversal, and cross-profile import tests remain required.


### 2026-12-04 — M1 automated ZIP and Chromium acceptance tests
- Added Node test coverage for ZIP round-trip (JSON, manifest, binary payloads, and UTF-8 filenames), CRC corruption, traversal paths, duplicate names, compressed entries, local/central filename mismatch, truncated archives, and inconsistent central-directory metadata. Tests transpile the production TypeScript module using the repository's existing TypeScript dev dependency; no app dependency or lockfile change is required.
- Hardened ZIP parsing to require exact EOCD comment length and central-directory bounds, reject ZIP64 sentinels and multi-disk archives, verify local and central flags/method/CRC/sizes/names, reject invalid UTF-8 names, and detect overlapping local file records.
- Added a Chromium Playwright acceptance script to create and rename a project, import a PNG, export a ZIP, import it into a clean browser profile, verify its binary Blob in IndexedDB, duplicate the project, delete the source, and verify the duplicate retains its media after reload (including last-opened restoration).
- Updated browser CI to install Chromium and run both suites after typecheck/build. Playwright is installed ephemerally with `--no-save --package-lock=false`; it is not an application runtime dependency. CI is pending; no browser test pass is claimed until Actions confirms it.


### 2026-12-04 — Acceptance harness race and malformed-directory test correction
- Tightened the malformed-directory unit test so the synthetic archive remains a single-disk archive and exercises entry-count validation rather than the multi-disk guard.
- Added an explicit wait for the asynchronous duplicate operation before locating the duplicate row in Chromium acceptance testing. CI remains the source of truth for pass/fail.


### 2026-12-04 — ZIP unit-test fixture correction
- CI run 47382405649 passed dependency installation, TypeScript typecheck, and production build, then failed one unit test at the duplicate-normalized-path assertion. Inspection showed the test fixture encoded two literal backslashes, which normalized to an empty path segment rather than the intended single-backslash equivalent path. The fixture now contains one backslash character.
- Seven other ZIP tests passed in that run. Chromium acceptance did not execute because the workflow correctly stopped after the unit-test failure. The corrected commit triggers a full rerun.


### 2026-12-04 — Chromium runner compatibility correction
- CI run 47382608339 passed `npm ci`, typecheck, production build, and all 8 ZIP unit tests. The browser setup step failed before launching the test because GitHub's ubuntu-latest runner resolved to Ubuntu 26.04, which Playwright 1.56.1 does not support.
- Pinned the browser-test job to `ubuntu-24.04`, a Playwright-supported runner image. Also selected the first of the two visible Import Assets buttons to avoid Playwright strict-locator ambiguity in the empty Asset Library view. Browser acceptance remains unverified until the next workflow passes.


### 2026-12-04 — Chromium acceptance locator correction
- CI run 47382843633 passed `npm ci`, typecheck, production build, and all 8 ZIP unit tests. Chromium and Playwright installed successfully on Ubuntu 24.04. The browser test started and successfully created/renamed the project, then failed because a text locator for the renamed project matched three expected UI locations (Project Library row, top bar, and project tree).
- Scoped the rename and duplicate-name assertions to the Project Library dialog to avoid strict-mode ambiguity. The next CI run will exercise the remaining media import, ZIP cross-profile round-trip, duplicate/delete isolation, and last-opened reload checks.


### 2026-12-04 — Recovery checkpoint semantics and browser acceptance coverage
- Corrected checkpoint comparison to ignore the volatile `updatedAt` field. Previously, a page-hide flush could create a redundant checkpoint even when project content had not changed, potentially replacing the useful last-known-good snapshot.
- When the user accepts recovery, the restored project is now saved without creating a new checkpoint and the consumed recovery record is cleared. This prevents the same recovery prompt from recurring on every startup.
- Extended Chromium acceptance coverage: edit dialogue, allow autosave, make a later edit, reload and accept recovery, assert the earlier text is restored, then reload again and assert the recovery prompt is gone. The remainder of the browser test continues with media ZIP export/import, project duplication/deletion isolation, and last-opened restoration.
- The prior CI run 47382843633 passed typecheck/build and all ZIP unit tests, installed Chromium, then failed on a strict locator that matched the same project name in three UI regions. The dialog-scoped locator and new recovery coverage are being validated in the next run.


### 2026-12-04 — Recovery acceptance synchronization
- Strengthened the browser recovery assertions to wait for the application's startup restoration status and the recovered dialogue value, rather than only waiting for the initial React shell. This avoids reading the starter project's first-render value before IndexedDB restoration finishes.


### 2026-12-04 — Cross-profile import locator and deletion synchronization
- CI run 47383592215 passed `npm ci`, typecheck, production build, all 8 ZIP unit tests, Chromium installation, and the browser recovery scenario: the previous dialogue text was restored after a later edit and the consumed recovery checkpoint did not prompt again on the next reload.
- The browser suite then stopped because the import-status text appeared in both the main status area and footer; scoped the assertion to the unique `.save-state` element. Added a wait for the source Project Library row to detach after deletion before opening its duplicate, preventing a race between asynchronous deletion and opening.
- Cross-profile ZIP import, Blob persistence, duplicate/delete media isolation, and last-opened reload are still pending in the next CI run.


### 2026-12-04 — Browser dialog-handler isolation
- CI run 47383937325 passed dependency install, typecheck, production build, all 8 ZIP unit tests, Chromium installation, recovery restoration (including checkpoint clearing/no repeated prompt), ZIP import into a separate browser profile, binary media persistence in IndexedDB, and duplicate project creation.
- The test then failed because a persistent dialog listener used to detect an unexpected repeated recovery prompt also dismissed the later project-delete confirmation, racing the dedicated accept handler. The listener is now explicitly removed after the recovery assertion and before deletion testing. The next run will verify source deletion, duplicate media survival, and last-opened restoration.


### 2026-12-04 — Stable project-row deletion assertion and offline acceptance
- Corrected the project deletion test to wait for the exact source project name to disappear from the Project Library, rather than waiting on a positional `.nth(0)` locator that began pointing at the duplicate after list reordering.
- Added a service-worker acceptance check: wait until the production preview's service worker controls the page, reload once to cache application resources, disable the browser context network, reload again, and verify the project editor and last-opened duplicate render while `navigator.onLine` is false.
- The preceding run 47384283845 passed typecheck/build and all ZIP unit tests, installed Chromium, and completed earlier browser checks; it failed because the positional row locator remained attached to the duplicate after the source row was deleted. The stable name-based assertion and offline check are pending CI validation.


### 2026-12-04 — Stable name-keyed Project Library row selectors
- CI run 47384754410 passed dependency installation, typecheck, production build, all 8 ZIP unit tests, Chromium installation, recovery and ZIP import checks, and reached source deletion. It failed because a row locator created from `.nth(index)` changed identity after Project Library sorting when the duplicate was inserted; the delete action targeted the wrong row.
- Replaced positional row locators with exact project-name selectors and explicit uniqueness assertions. The next run will verify deletion of the original project, survival of the duplicate's independent Blob, last-opened restoration, and offline service-worker reload.


### 2026-12-04 — M1 automated acceptance suite passed
- Final tested application/test revision: `e2cb42cb962c7c50bd5daebcf0082c1011f0d79c`. GitHub Actions run 47385201290 passed all steps: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:zip` (8/8), Chromium installation, and `npm run test:browser`.
- The headless Chromium browser test passed project create/rename, image media import, ZIP export, import into a separate browser profile, binary Blob persistence in IndexedDB, recovery checkpoint restore after a later edit, clearing the consumed recovery checkpoint (no repeated prompt), project duplication, deletion of the source project, survival of the duplicate's independent media, last-opened project restoration, and a service-worker-controlled offline reload with the network disabled.
- GitHub Pages build/deployment run 47385199764 succeeded, and VNovel Maker Pages deployment run 47385201419 succeeded for the same tested commit.
- M1 is not marked complete: legacy IndexedDB migration, quota exhaustion/write-failure behavior, storage eviction, and cross-browser/physical-device compatibility still need focused verification. The current ZIP format remains uncompressed classic ZIP with a 512 MB import limit.


---

## 10. Owner priority update and implementation handoff — 2026-12-04

The project owner explicitly set the active priorities in this order:

1. **Visual Presentation**
2. **Storyboard and Branching**
3. **Characters Manager**

This priority order supersedes the earlier generic milestone sequencing wherever the two conflict. Asset Management remains important, but should be implemented as enabling infrastructure for these three areas rather than taking priority over them.

### Implementation delivered in this slice

- Extended the backwards-compatible project model with optional character-stage records (character, sprite asset, expression, and screen position).
- Added optional Sub-scene presentation references for CG/event illustration, voiceover, ambience, and transition type while retaining the existing background, music, and SFX fields.
- Added Scene Builder controls for staging one or more characters, choosing sprite assets, expressions and left/center/right positions, and assigning background, CG, voiceover, music, ambience, SFX, and transition metadata.
- Added a live editor preview that loads the selected background and first staged character sprite from the project's IndexedDB media store. This is a limited authoring preview, not the finished game renderer.
- Expanded Character Manager profiles with description/role, notes, portrait asset, reusable sprite asset list, default expression, and existing persistent disposition.
- Added editable Storyboard connections: drag between graph nodes to create a route; select a route to edit source, destination, condition text, priority, fallback and enabled state; add explicit End Game routes; delete routes.
- Updated duplicate-project and ZIP-import media-ID remapping to include character portrait/sprite references and all newly added Sub-scene presentation references. This preserves project-owned media identity when project copies or imported bundles receive new asset IDs.

### Explicit limitations after this slice

- Route condition strings, priority, fallback, and enabled state are stored and edited, but are not yet executed. The shared condition/narrative engine and Game Scene completion routing remain future work.
- The preview renders the selected background and first staged sprite only. It does not yet render multi-character compositions, CG overlays, transitions, particles, or complete runtime UI.
- Audio references and Keep/Replace/Stop choices are stored; music/ambience mixing, one-shot SFX, and voiceover playback are not yet implemented.
- Character sprite lists and default expression metadata are present, but a dedicated expression/mood library and character disposition state-effect editor remain future work.
- No new automated UI acceptance tests have yet been added for these authoring controls. Typecheck, production build, ZIP unit tests, and existing Chromium acceptance suite must be run against the resulting commit before treating this slice as validated.

### M1 disposition

M1 is **functionally sufficient to proceed**, not formally complete. Existing Chromium acceptance tests cover core project creation, save/restore, ZIP portability, media duplication/deletion isolation, and offline reload. Legacy IndexedDB migration, quota exhaustion/write-failure, storage eviction, and broad cross-browser/device testing are deferred until release hardening and must remain visible as outstanding risks.

### Next work order

1. Deepen Visual Presentation: multiple character composition, CG and overlay rendering, persistent effect channels, transition behavior, and actual audio playback controls.
2. Complete Storyboard and Branching: define and implement a documented condition grammar, deterministic priority/fallback semantics, Game Scene completion routing, End Game handling, and diagnostics with unit tests.
3. Expand Characters Manager: sprite/expression library, mood definitions, disposition ranges/metadata, and reusable character staging presets.
4. Implement Asset Management features needed by these workflows (category assignment, search, preview, tags, usage tracking, missing-reference validation).

Every future commit must update this report and `IMPLEMENTATION_STATUS.md` together, and must be pushed directly to `main` without a pull request.


### 2026-12-04 — Layered Visual Presentation preview
- Extended the backward-compatible Sub-scene schema with optional `overlayAssetIds`, allowing multiple reusable visual layers to be attached to a Dialogue Sub-scene without changing existing project schema version 1 records.
- Replaced the first-character-only preview media loader with a project-scoped loader for the background, every staged character sprite, CG illustration, and selected overlay images. Object URLs are revoked when the preview selection changes or the component unmounts.
- The Scene Builder now displays multiple staged sprites at left/center/right positions, a CG illustration layer, and selected overlay layers above character art and below the dialogue window. Character default sprites and default expressions are used when a stage does not override them; legacy `characterAssetId` records continue to preview as a centered character.
- Added visual preview transition animations for Fade, Dissolve, and Slide. Cut remains immediate. These are authoring-preview effects only; they are not yet a shared runtime transition engine.
- Added a multi-select Overlay Images control. Transparent PNG/WebP assets are recommended for foreground effects; the current overlay system displays static images and does not yet animate particles or persist effect channels across Sub-scenes.
- Updated project duplication and ZIP-import asset-ID remapping to preserve overlay references.
- Validation for this slice is pending the current GitHub Actions run. No claim is made yet that audio playback, runtime transitions, persistent effects, or the independent game player are complete.


### 2026-12-04 — Visual presentation acceptance coverage
- The first layered-preview implementation commit `126f65a456787a42d2875501c28185b4f24ff6b2` passed GitHub Actions run `47393569598`: dependency installation, TypeScript typecheck, production build, all ZIP unit tests, Chromium installation, and the existing Chromium project/ZIP/recovery/offline acceptance suite.
- Added explicit Chromium acceptance steps that stage two character sprites at left and right, select a CG illustration and overlay, choose Fade, and assert that the layered preview renders both sprites and both visual layers.
- Extended the clean-profile ZIP import and project-duplication checks to assert that staged sprites, CG, and overlay references still resolve after asset-ID remapping.
- Avoided reloading every preview Blob when dialogue text or unrelated Sub-scene fields change by narrowing the media-loader effect dependencies. Raised the dialogue window above visual overlays so overlays remain behind the dialogue UI.
- The expanded acceptance suite is pending CI validation in the next run. The Pages build/deployment for commit `126f65a456787a42d2875501c28185b4f24ff6b2` completed successfully (run `47393568570`). The separate site publication smoke workflow failed (run `47393569963`); this is tracked separately from the VNovel Maker build and browser tests.


### 2026-12-04 — Deterministic Storyboard condition and routing engine
- Added `src/condition-engine.ts`, a UI-independent parser/evaluator that does not use JavaScript eval or execute authored code.
- Documented grammar in the Storyboard editor: variable identifiers; numeric, quoted string, and Boolean literals; parentheses; strict equality/inequality; numeric comparisons; NOT, AND, OR; and `disposition("character-id")` lookups. Boolean variables are the project's flag mechanism.
- Defined routing semantics: enabled non-fallback connections are evaluated by ascending numeric priority (lower value first); equal priorities retain their original connection-array order. Blank conditions are unconditional. The first matching regular route wins. Fallback routes are considered only if no regular route matches and must have an empty condition. The explicit `END` destination ends the game. Invalid expressions stop routing with a surfaced error rather than silently selecting a fallback.
- Added structural and expression diagnostics for invalid references, malformed expressions, duplicate connection IDs, multiple fallbacks, invalid fallback conditions, scenes with no enabled outgoing route, and scenes unreachable from the first Game Scene.
- Added a Storyboard Route Evaluator using the project's current variable initial values and character disposition values, plus routing diagnostics. The runtime preview now resolves the next Game Scene or End Game when the active Game Scene's final Sub-scene is advanced. This preview currently uses initial variable values and profile disposition values; editable in-game state effects and choices are not implemented yet.
- Added Node unit tests for expression parsing, types, unknown identifiers, priority ordering/tie-breaking, disabled routes, fallback behavior, End Game, invalid expressions, and structural diagnostics.
- Corrected the layered visual preview browser acceptance selectors: character staging rows contain three selects (character, sprite, position), not four.
- CI for the preceding visual preview acceptance commit `9db2debebf2f7cf980adc3ea077e2061abb0b31f` failed only at the new browser test's incorrect position-select index; typecheck, production build, ZIP unit tests, and both Pages deployment jobs passed. The selector correction and new routing implementation are included in this commit; fresh CI is pending.


### 2026-12-04 — Condition engine CI integration
- Added `npm run test:conditions` to the VNovel Maker GitHub Actions workflow so the seven new parser/routing tests run on every relevant push and pull request. The engine's unit test file is no longer merely a local/manual test.
- The current implementation CI run for `81cc29186e9a8fe8e6140abc906d6d629eda6b43` was started before this workflow update and therefore will not include the new condition test step; the follow-up workflow run will include it.


### 2026-12-04 — Runtime state effects and stateful branching preview
- Added optional typed state effects to Dialogue/Choice Sub-scenes and individual Choice options, preserving compatibility with existing schema-version-1 projects.
- Added a standalone state engine that initializes variable and character disposition values, applies ordered Set/Add/Subtract effects, records selected option IDs, and produces condition-evaluation context from live runtime state. Numeric character disposition changes are constrained to the existing 0–100 profile range.
- Added authoring controls for Sub-scene entry effects and per-choice-option effects. Numeric variables and character dispositions support Set/Add/Subtract; Boolean, Text, and Enumeration variables support Set.
- Updated runtime preview so Sub-scene entry effects execute when a Sub-scene is entered, Choice option effects execute only when the authoring choice is selected, and the next Game Scene is resolved against the resulting live variable/disposition state. A Choice Sub-scene requires an option selection before Continue; selecting an option does not directly route to another Game Scene.
- Replay semantics are additive/current-state semantics: re-entering a Sub-scene reapplies its effects to the current runtime state; there is no automatic rollback.
- Added six state-engine unit tests and wired them into GitHub Actions. CI validation is pending.
- The current preview runtime state is in-memory only. Persistent game save/load, full game player, and effect authoring validation in a production browser remain future work.


### 2026-12-04 — Runtime state effect acceptance coverage
- Commit `66b5e9a73b0300dc0d691a5b4e8a6c4e38f942a2` passed GitHub Actions run `47395950180`: dependency installation, TypeScript typecheck, production build, ZIP unit tests, condition/routing unit tests, and six state-engine unit tests. The Chromium browser acceptance step also passed.
- Added a compact live runtime-state inspector to the preview modal so authors can see variable values and character dispositions as effects are applied.
- Extended Chromium acceptance to author a numeric Sub-scene entry effect, start preview, and assert the live variable value changes. The test also verifies the effect value survives ZIP import and project duplication.
- The expanded Chromium acceptance passed in GitHub Actions run `47396300150`, including authoring a numeric Sub-scene entry effect, verifying that Preview applies it to the live runtime state, and checking that the effect value survives ZIP import and project duplication.
- GitHub Pages build/deployment run `47395948954` and VNovel Maker deployment run `47395949911` succeeded for commit `66b5e9a73b0300dc0d691a5b4e8a6c4e38f942a2`. The separate site-publication smoke workflow was cancelled by overlapping publication activity.


### 2026-12-04 — Runtime state browser validation complete
- Commit `36facaa1a086e4d9b58c8e2e53286a590f4a5de4` passed GitHub Actions run `47396300150`: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:zip`, `npm run test:conditions`, `npm run test:state`, Chromium installation, and the expanded `npm run test:browser` suite.
- Browser acceptance verified two staged character sprites, CG and overlay rendering, Fade preview selection, Sub-scene entry state effect execution (trust increases by 3 in preview), ZIP import preservation of that effect, and project duplication preservation of that effect, alongside existing project recovery, media portability, and offline reload checks.
- Both GitHub Pages build/deployment run `47396298952` and dedicated VNovel Maker deployment run `47396300184` succeeded for this commit. The separate site-publication smoke workflow was cancelled by overlapping publication activity; it is not the VNovel Maker build or Pages deployment workflow.


### 2026-12-04 — GitHub Pages build/deployment pipeline diagnosis and correction
- Confirmed that the VNovel Maker browser build on main commit `e82d76459e162c3e0aa6b68e97f7cd152ac932b7` passed, as did the standard GitHub Pages artifact build/deployment workflow.
- Diagnosed the repository-wide `Publish Vengrath site` failure: Chromium smoke checking waited for a visible `main` on an intentionally hidden campaign route (the hidden `rise-of-the-drow` route), causing a 20-second timeout. The smoke check now verifies the body for non-public routes and retains visible-content checks for public routes.
- Diagnosed competing Pages deployments: `pages.yml` and `vnovel-maker-pages.yml` shared the same `github-pages` concurrency group with cancellation enabled. Consolidated deployment ownership into `pages.yml`; it now builds VNovel Maker and includes only its production `dist` output at `/VVNovelMaker/`. The competing dedicated deployment workflow is removed; `vnovel-maker.yml` remains the dedicated VNovel Maker CI workflow.
- Updated the Pages assembly script to exclude the source tree and node_modules from the published artifact, copy the built application only after legacy cursor injection, and fail clearly if the VNovel Maker production build is missing.
- This pipeline correction is pending fresh GitHub Actions validation. Do not mark the deployment fixed until the Pages smoke check and deployment both pass.


### 2026-12-04 — Follow-up Pages smoke-test defects
- Reviewed the full Chromium smoke failure log for commit `75d00a93c17cdb07134ed01a0f9f0a6be7aa7eb0`.
- Classified `net::ERR_ABORTED` image/script requests as expected navigation cancellations; smoke testing now ignores only that exact cancellation code while retaining failures for HTTP 4xx/5xx and other request failures.
- Fixed Rime of the Frostmaiden's nonexistent `/res/graphics/hero-image.jpg` reference by reusing the existing `/core/graphics/voronoi/rime-of-the-frostmaiden.webp` asset.
- Added the missing Descent into Avernus `theme.heroImage` reference to the existing `/core/graphics/voronoi/descent-into-avernus.webp` asset, removing the generated `/undefined` request.
- Fixed Dragon of Icespire Peak hero initialization to target its actual `.doip-hero-kicker` and `.doip-hero-lead` elements instead of nonexistent campaign-startup class names.
- Validation is pending the Pages build and Chromium smoke test on this commit.


### 2026-12-04 — VNovel Maker blank-page smoke coverage
- The published VNovel Maker route was not included in the repository-wide Pages Chromium smoke test. The prior green Pages smoke result therefore verified the surrounding site routes but did not prove that the editor mounted in the published subdirectory.
- Added `/VVNovelMaker/` to the Pages smoke route list and require the React application shell (`.app-shell`) to become visible. Existing browser page-error and local console/request checks now apply to the editor route as well.
- The latest Pages deployment and dedicated editor CI had passed, but the `/VVNovelMaker/` route and visible `.app-shell` mount passed the deployed-route-equivalent Chromium smoke check in run `47410920172`, and Pages deployment also completed successfully. The original white-screen exception was not captured at the time, so this confirms the current route mounts rather than proving a specific historical root cause.


## Character expression and mood library — implementation (2026-12-04)

Character profiles now support an optional reusable expression/mood library. Each named expression can reference its own sprite asset; Sub-scene staging accepts a library expression name while retaining free-form labels for projects that do not define presets. The authoring preview resolves the expression-specific sprite before falling back to the character sprite library. Existing project files remain compatible because the new `expressions` field is optional. Project duplication and ZIP import remap expression sprite asset IDs along with other character media references.

The Chromium acceptance workflow now authors an `angry` expression mapped to an imported image, selects it on a staged character, and asserts that both the expression and its sprite reference survive ZIP import and project duplication. Validation passed on commit `da9428d8872cc30b15657fe527252ba82e544e71`. VNovel Maker browser build run `47410464462` completed successfully, including typecheck, production build, ZIP/condition/state unit suites, and Chromium acceptance. The browser test authored the expression, selected it in staging, and verified expression and sprite-reference preservation through ZIP import and project duplication. Published-site build, Chromium smoke test (including `/VVNovelMaker/`), and Pages deployment passed in run `47410920172` after a separate broken campaign image URL was corrected in site commit `f5422044613cad20e90673e3aee891e90d5e1383`.


## Pages smoke and deployment verification after character-library work (2026-12-04)

The first Pages smoke run for the character-expression commit exposed an unrelated missing campaign image reference at `/dragon-of-icespire-peak/res/graphics/dragon-of-icespire-peak.webp`. The campaign already shipped the correct artwork at `/core/graphics/voronoi/dragon-of-icespire-peak.webp`; `dragon-of-icespire-peak/content.json` was corrected in commit `f5422044613cad20e90673e3aee891e90d5e1383`. The subsequent Pages run `47410920172` passed the production build, Chromium smoke checks (including `/VVNovelMaker/`), artifact upload, and deployment. This fix is a site content correction, not a VNovel Maker code change.


### 2026-12-04 — Runtime preview audio channels
- Added preview playback for the existing music, ambience, SFX, and voiceover asset references. Music and ambience use independent looping channels and honor Keep/Replace/Stop semantics across Sub-scenes; SFX and voiceover play once on Sub-scene entry.
- Audio media Blobs are resolved from the active project's IndexedDB store, object URLs are cached for the preview session, and channels/one-shots are paused and URLs revoked when the preview closes.
- This is an authoring/runtime-preview slice only. The standalone player, audio fades, authoring volume controls, persistent audio save-state, and manual cross-browser/device playback verification remain outstanding.
- The VNovel Maker CI workflow passed for this commit in run `47413459850`, including dependency installation, typecheck, production build, ZIP/condition/state unit suites, and Chromium browser acceptance. GitHub Pages build/deployment passed in run `47413458828`.
- Manual audio playback on physical browsers/devices remains unverified; browser autoplay policy may prevent playback until the user interacts with the page. Audio fades, authoring volume controls, standalone player audio runtime, and persistent audio save-state remain outstanding.


### 2026-12-04 — Runtime visual composition follow-up
- Replaced the runtime preview's decorative placeholder with the actual active Sub-scene composition: background, all staged character sprites, CG illustration, and ordered overlay layers.
- Advancing to the next Sub-scene now updates the active Sub-scene ID as well as the playback index, ensuring visual asset resolution and the audio preview follow the same runtime step.
- Applied the selected Fade, Dissolve, or Slide entrance animation to the runtime visual stage. Dialogue remains above the visual layers.
- Extended Chromium acceptance to assert the two staged sprites, CG, overlay, and selected transition inside the runtime player. CI is pending; do not mark this slice validated until the workflow passes.


### 2026-12-04 — Repeatable Sub-scene transitions
- Fixed transition lifecycle behavior in both the editor preview and runtime preview. Previously, React reused the same visual-stage element when two consecutive Sub-scenes selected the same transition class, so the CSS entrance animation did not restart.
- Keyed both visual-stage elements by Sub-scene ID. Entering a new Sub-scene now remounts the stage and restarts the selected Fade, Dissolve, or Slide animation without changing project data or transition timing.
- Extended Chromium acceptance to author two consecutive Fade Sub-scenes, enter the second during runtime preview, and assert that the previous stage element is detached and the new stage retains Fade. CI validation is pending for this commit.


### 2026-12-04 — Character staging layer and visibility
- Added optional per-stage `layer` and `visible` fields. Existing project data remains valid: missing layer values fall back to the stage index, and missing visibility defaults to visible.
- Added authoring controls for numeric layer order (bounded to 0–99) and visibility. Both the Scene Builder and runtime preview apply layer order; hidden stages retain their authoring data and are omitted from rendered sprites.
- Extended Chromium acceptance to hide and restore a staged character and verify the configured layer value reaches the rendered sprite. CI validation is pending.


### 2026-12-04 — Explicit End Game Storyboard terminal
- Added a dedicated END GAME terminal node to the Storyboard graph and connected `END` routes to it directly. The previous visual fallback drew terminal routes as source-scene self-loops, which obscured their meaning.
- Prevented the terminal node from originating new connections while retaining drag-to-connect from Game Scenes into END.
- Extended browser acceptance to create an End Game route, assert its terminal node and graph edge, and finish the runtime preview through the explicit terminal outcome. CI validation is pending.


### 2026-12-04 — Staging identity and End Game acceptance correction
- Filter hidden sprites by their individual stage record before loading media. Character IDs are not unique stage identities because a character may appear multiple times in one Sub-scene.
- Expanded the staging row grid for layer and visibility controls and tightened the React Flow / runtime notice selectors in the End Game browser test.
- Validation is pending the current VNovel Maker and Pages workflows.


### 2026-12-04 — End Game acceptance lifecycle correction
- Corrected the browser test to account for the intended runtime lifecycle: reaching END GAME closes the preview modal automatically, so the test now waits for the terminal notice and proceeds directly to ZIP export.
- The preceding workflow passed typecheck, production build, ZIP, condition, and state tests. Its browser test confirmed the End Game route closed the modal, then failed on an obsolete attempt to close that already-closed modal. Revalidation is pending.


### 2026-12-04 — Shared narrative runtime engine
- Added a framework-independent runtime engine module for story start, Sub-scene entry, ordered advancement, choice selection/effects, route resolution, destination entry, and explicit terminal/error outcomes.
- Refactored the editor runtime preview to delegate story progression to this shared engine. This creates a single domain implementation that a future standalone player can consume without importing React editor state.
- Added runtime-engine unit tests for entry effects, ordered progression, choice effects and branching, duplicate selection prevention, End Game, no route, invalid conditions, missing scenes, and empty destination scenes.
- The immediately preceding implementation passed the complete VNovel Maker browser workflow (run `47419769766`) and Pages build/deployment (run `47419767744`). This extraction is awaiting its own CI validation.


### 2026-12-04 — Shared narrative runtime engine implementation
- Implemented `src/runtime-engine.ts` as a React-independent domain module for starting a story, entering Sub-scenes, applying state effects, selecting and recording Choice options, advancing ordered Sub-scenes, resolving conditional Game Scene routes, and handling terminal/error outcomes.
- Refactored the authoring preview to use the shared engine rather than maintaining its own story progression branches. The route evaluator remains available in the Storyboard inspector for direct route diagnostics.
- Added `test:runtime` and seven unit tests covering initial effects, ordered progression, choice-driven branching, invalid/repeated choice selection, End Game, no-route, invalid conditions, missing scenes, empty destinations, and invalid indices.
- Validation is pending for commit `7abb4833481231281bc6df4ac15c23889c42f110`.


### 2026-12-04 — Runtime test CI integration
- Added `npm run test:runtime` to `.github/workflows/vnovel-maker.yml` between the existing state-engine tests and Chromium setup. Runtime-engine tests are now part of the required browser-build workflow rather than only being available as a local script.
- Validation of the runtime suite and updated workflow is pending.


### 2026-12-04 — Shared narrative runtime validation
- The runtime-engine integration passed VNovel Maker workflow run `47422877840` on commit `60512038a6d8215643db29d817f2d0bc4f066290`: dependency installation, typecheck, production build, ZIP, condition, state, and runtime unit suites, Chromium installation, and browser acceptance all succeeded.
- GitHub Pages build/deployment run `47422877024` and Publish Vengrath site run `47422877873` also completed successfully for the same commit.
- M3 is now PARTIAL rather than PLANNED. The shared runtime is a tested foundation; schema validation, save/load snapshots, full runtime diagnostics, and independent player integration remain future work.


### 2026-12-04 — Structural project validation
- Replaced `isProject`'s shallow root-array checks with a structural schemaVersion 1 validator covering nested scene/subscene data, options, state effects, character metadata/expressions, typed variable defaults, asset records, staging/presentation fields, and route records.
- Kept later-added metadata and presentation properties optional for backward compatibility with earlier schemaVersion 1 projects. JSON and ZIP imports now report the failing field path instead of only a generic schema error.
- Added `test:project` with legacy compatibility, current optional-field, malformed nested record, typed-default, effect-value, stage, route, and asset cases; integrated it into GitHub Actions.
- Baseline evidence: shared runtime engine passed workflow `47422877840` and Pages deployment `47422877024` on commit `60512038a6d8215643db29d817f2d0bc4f066290`. Structural validation CI is pending.


### 2026-12-04 — Project validator type-safety correction
- Fixed TypeScript's `unknown` narrowing in the structural validator by retaining the five checked root arrays as typed `unknown[]` references before traversing them.
- JSON and ZIP import now use the validated `VNovelProject` returned by `validateProject` rather than spreading/accessing the original `unknown` parse result.
- The first validation attempt for this feature failed at `npm run typecheck` with these exact narrowing issues; build, tests, and browser acceptance were skipped. No success is claimed for that run. Revalidation is pending.


### 2026-12-04 — Project validator local-array binding correction
- Corrected the five local array initializers to reference the validated root record (`value.*`) rather than self-reference. The immediately preceding type-safety correction had introduced a local binding typo; this revision fixes it before accepting validation evidence.
- Revalidation is pending.


### 2026-12-04 — ZIP import validated-data reference correction
- Updated the remaining ZIP media-remapping paths to read `characters` and `scenes` from the structurally validated `projectData`, not the original `unknown` JSON value.
- Re-scanned the ZIP import block to ensure no `parsed.*` property reads remain after validation. The corrected commit is awaiting CI.


### 2026-12-04 — Final ZIP import narrowing cleanup
- Completed the ZIP import type-safety cleanup by replacing every post-validation `parsed.*` access with `projectData.*`, including character expression remapping and Sub-scene staging/media remapping.
- Confirmed the validated project binding is established before those accesses. The preceding run still failed typecheck on remaining character/scene references and skipped later steps; the new commit is pending CI.


### 2026-12-04 — Structural project validation passed
- Structural project validation, detailed JSON/ZIP import errors, and the new `test:project` suite passed VNovel Maker workflow run `47423923926` on commit `3a0db91314622e730926e3971e09915d0aa8ba56`.
- The complete workflow passed dependency installation, typecheck, production build, ZIP/condition/state/runtime/project unit suites, Chromium installation, and browser acceptance.
- GitHub Pages build/deployment run `47423922838` and Publish Vengrath site run `47423923998` both succeeded.
- This is structural validation only. Duplicate IDs, cross-reference integrity, semantic route diagnostics, and schema migrations are not yet part of the validator.


### 2026-12-04 — Runtime snapshot serialization foundation
- Added `src/runtime-snapshot.ts` with a versioned JSON-safe save contract for project identity, current Game Scene/Sub-scene position, variables, character dispositions, and recorded Choice selections.
- Added strict restore validation for format/schema version, project identity, timestamps, current scene/subscene position, exact variable/disposition identity sets and value types, and recorded Choice references.
- Added `test:snapshot` and integrated it into GitHub Actions. This is a pure serialization/validation foundation; actual save slots, browser persistence, autosave, migrations, audio/effect persistence, and standalone-player integration remain outstanding.
- Baseline structural validation passed workflow `47423923926`, Pages run `47423922838`, and publish run `47423923998`. This snapshot feature is pending validation.


### 2026-12-04 — Persistent runtime preview save slots
- Upgraded the IndexedDB database to version 3 and added a project-scoped runtime save store. Added APIs to save, load, and list runtime save slots; deleting a project removes its saved runtime slots.
- Added three manual save slots to the runtime preview. Saving records the current scene/Sub-scene position and shared runtime state; loading validates the snapshot and restores the current preview position, state values, and selected Choice.
- Extended Chromium acceptance to save Slot 1, advance to another Sub-scene, close and reload the editor, load the saved slot, verify the restored dialogue/state, and resume the story.
- This is editor preview save-slot functionality only. The standalone player, autosave, migrations, thumbnails, and persistent audio/visual effect state remain outstanding. Validation is pending.


### 2026-12-04 — Runtime save-slot acceptance timing correction
- The first save-slot browser run verified that Slot 1 persisted through editor reload and restored the expected dialogue and `trust: 3` state. It then timed out looking for Continue because the browser test had not awaited the latest authored project autosave before reloading.
- Added an explicit wait for the local autosave notice before preview start, waited for the project-restored notice after reload, and asserted the loaded position is Sub-scene 1 of 2 before advancing.
- The preceding run passed typecheck, production build, ZIP/condition/state/runtime/project/snapshot unit tests and Pages build/deployment; browser acceptance failed only at the post-load Continue action. Revalidation is pending.


### 2026-12-04 — Save-slot acceptance IndexedDB version correction
- Updated the browser acceptance test's direct `indexedDB.open` call from version 2 to version 3 to match the application database upgrade that added the runtime-save object store.
- The preceding run passed typecheck/build, ZIP/condition/state/runtime/project/snapshot unit tests, and the new save-slot browser sequence (save, reload, restore, continue). It then failed because the test itself requested the obsolete database version while inspecting imported media. Revalidation is pending.


### 2026-12-04 — Persistent runtime preview save slots validated
- Three manual project-scoped runtime preview slots are stored in the new IndexedDB `runtime-saves` object store. The editor preview can save the current scene/Sub-scene position, variables, dispositions, and recorded Choice selections and restore them after a full editor reload.
- Project deletion removes its runtime save records. Save snapshots are validated through the shared runtime snapshot contract before restore.
- Chromium acceptance now covers save, advance, close preview, reload editor, restore slot, verify saved dialogue and variable state, and resume story progression. It also continues through ZIP import/media persistence and the existing portability acceptance checks.
- VNovel Maker workflow `47425821942` passed all unit suites, typecheck, production build, and Chromium browser acceptance on commit `0df296ac66b315b21ffd15d9945de91506a1a82a`. GitHub Pages deployment run `47425821070` and site publish run `47425822004` also succeeded.
- M9 is PARTIAL: this is authoring-preview save-slot support, not the standalone player's save/load system. Player menu integration, autosaves/checkpoints, migration policy, thumbnails, and persistent audio/visual effect state remain outstanding.


### 2026-12-04 — Independent player route: first executable slice
- Added a separate player entry selected by the `player` query parameter. The editor can launch the active locally saved project in a new tab without replacing the authoring workspace.
- The player validates and loads the project from IndexedDB, then uses the shared runtime engine for story start, Sub-scene progression, Choice effects, conditional routing, and End Game. It renders background, staged character art, CG, overlays, and authored transitions using the project's locally stored media.
- Reused the versioned runtime snapshot format and three project-scoped save slots for player save/load. The player UI does not mount editor navigation, graph, asset manager, or authoring controls.
- This is not yet a portable game export: the player still depends on the same origin and browser profile for project JSON and media. Standalone audio channels, UIScenes, menu/settings/credits, portable media resolution, autosave, and cross-device distribution remain outstanding.
- Chromium acceptance now launches the player from the editor, asserts that the player mounts without editor chrome, and saves a runtime slot. VNovel Maker browser workflow run `47427450010` passed on commit `ff1e78d8c3fd205140c50df46c149b64a3c26de4`, including dependency installation, typecheck, production build, ZIP/condition/state/runtime/project/snapshot unit suites, and the Chromium browser acceptance sequence. GitHub Pages deployment run `47427449167` and site publish run `47427450063` also succeeded.


### 2026-12-04 — Independent player route validation passed
- The player route passed the complete VNovel Maker browser workflow on commit `ff1e78d8c3fd205140c50df46c149b64a3c26de4`, run `47427450010`. TypeScript checking, production build, all six unit suites, and Chromium browser acceptance succeeded.
- Chromium acceptance opened the player from the editor in a separate tab, verified the project title and player surface, asserted the editor toolbar was not mounted, and saved Slot 1 through the player interface.
- GitHub Pages build/deployment run `47427449167` and site publish run `47427450063` succeeded for the same commit.
- M8 remains PARTIAL. The player still resolves project data and media from the same origin/browser profile. Portable exported-game packaging, standalone audio, UI scenes, menus/settings/credits, and broader player progression/accessibility acceptance remain open.


### 2026-12-04 — Standalone player audio runtime
- Added independent player music and ambience channels with looping playback and Keep/Replace/Stop entry semantics. SFX and voiceover trigger once when a Sub-scene is entered.
- Audio Blobs are resolved from the active project's IndexedDB media store; object URLs are cached for the player session and revoked during teardown. Playback errors are surfaced in the player status message rather than silently discarded.
- Added visual entrance animations to the independent player's Fade, Dissolve, and Slide stage layers. Restored rendering for legacy Sub-scenes that use the single `characterAssetId` without explicit character-stage records.
- Audio fades, authoring volume controls, autoplay/device verification, portable media delivery, and UIScene authoring remain open. Validation is pending.


### 2026-12-04 — Browser acceptance deletion wait correction
- The first validation attempt for standalone player audio passed typecheck, production build, and all six unit suites, but Chromium acceptance timed out in the existing duplicate/delete-project sequence before the standalone-player assertions ran.
- Replaced the fire-and-forget confirmation listener with an explicitly awaited confirmation event, asserted that it is a confirm dialog, accepted it, and waited for the exact source-project row to disappear from the Project Library.
- This is a browser-test synchronization correction; it does not change project deletion behavior. Revalidation is pending.


### 2026-12-04 — Confirmation-dialog test handler concurrency fix
- The previous browser-test correction waited for the click to finish before accepting the confirmation dialog. Playwright holds the click while a native dialog is open, so the test itself deadlocked until timeout.
- The acceptance test now attaches an event handler that asserts and accepts the confirmation dialog concurrently with the click action, then verifies that the exact source project row is removed.
- No application behavior changed. Revalidation is pending.


### 2026-12-04 — Standalone player audio validation passed
- The standalone player audio runtime and legacy single-sprite fallback passed the complete VNovel Maker workflow on commit `54d1c58f2e67aebcc0326019faa4174c6f18a6a7`, run `47428874216`. TypeScript checking, production build, ZIP/condition/state/runtime/project/snapshot unit suites, Chromium installation, and browser acceptance all succeeded.
- The browser acceptance sequence also passed after correcting the test's native-confirm dialog handler to accept the dialog concurrently with the click. The initial failing attempts were test-harness synchronization issues before the new player-specific checks ran; no application deletion behavior was changed.
- GitHub Pages deployment run `47428872121` and site publish run `47428874191` succeeded for the same revision.
- Audio behavior is implemented but not manually verified on physical browsers/devices. Autoplay policy, fades, volume authoring, and portable media resolution remain open.


### 2026-12-04 — Portable bundle playback entry
- Added `src/playable-bundle.ts` to validate and open the complete existing `.vnovel.zip` export directly in memory. It validates the project with the shared schema validator, verifies the versioned manifest, exact asset coverage, unique IDs and filenames, safe media paths, MIME types, byte sizes, and rejects unlisted or missing files.
- Added the dedicated `?player=import` entry. It accepts a ZIP file and starts the shared standalone runtime without importing the project into the editor or relying on editor IndexedDB project/media records. Visual assets and player audio resolve from the in-memory bundle. Player save slots remain browser-local and project-scoped.
- Legacy projects without project IDs receive a deterministic bundle identity for consistent save scoping.
- Added parser unit coverage and a Chromium acceptance path that opens the exported ZIP in a separate browser context and checks that staged sprites, CG, and overlays render in the player with no editor chrome.
- This is hosted portable-bundle playback; self-contained offline HTML/executable packaging and device-level validation are still outstanding. Validation pending.


### 2026-12-04 — Portable bundle CI and import recovery
- Added the dedicated `test:playable` unit suite to the required VNovel Maker CI workflow.
- Kept the portable bundle picker available after validation errors so users can retry with a corrected archive without navigating away or reloading.
- Full typecheck, unit, production-build, and browser validation pending.


### 2026-12-04 — Bundle player discoverability
- Added a dedicated Bundle Player action beside the existing local-project Player launch. It opens the hosted portable bundle loader in a new tab, where the exported `.vnovel.zip` can be selected directly.
- Corrected the parser test harness to rewrite extensionless TypeScript imports to the generated `.mjs` module filenames before running its compiled modules under Node's ESM loader.
- Validation pending.


### 2026-12-04 — Portable bundle test and diagnostic correction
- The first `test:playable` run exposed a test assertion that compared a zero-filled byte array of the Blob's size rather than reading the actual Blob data. The test now awaits `Blob.arrayBuffer()` and compares the stored media bytes.
- Duplicate manifest asset IDs were caught by the general asset-count check before the duplicate-ID branch. The parser now checks duplicate manifest IDs first, producing a specific diagnostic and making duplicate-media tampering distinguishable from incomplete manifests.
- The first run's only failures were in these new tests; typecheck, production build, and the six existing unit suites passed. Revalidation pending.


### 2026-12-04 — Portable bundle player validation passed
- The complete VNovel Maker workflow passed on commit `5f853eb4658e630e30d89eab2a4fb4d650c7467e`, run `47431337998`: typecheck, production build, all seven unit suites (including the new playable-bundle suite), and Chromium browser acceptance.
- Browser acceptance exported the project ZIP, opened `?player=import` in a separate clean browser context, selected the archive directly, and verified the included layered sprites, CG illustration, and overlay render in the standalone player without mounting the editor or importing the project into editor storage.
- GitHub Pages deployment `47431336708` and site publish `47431337997` succeeded for the same revision.
- The first parser test attempts failed on the test harness's extensionless ESM imports, an incorrect Blob-byte assertion, and diagnostic ordering for duplicate manifest IDs. The harness and assertions/parser ordering were corrected; the final full workflow is green.
- The editor now exposes a Bundle Player action beside the local-project Player launch. This is portable ZIP playback through the hosted app, not a self-contained offline HTML or desktop executable. Runtime save slots remain browser-profile-local; physical-device acceptance and offline executable packaging remain open.


### 2026-12-04 — Portable runtime save-file exchange
- Added Export Save and Import Save actions to the standalone player. Export serializes the current state through `createRuntimeSnapshot`; import validates with `restoreRuntimeSnapshot` before changing the active playthrough.
- Save files carry the project identity, location, variables, character dispositions, and recorded Choice selections. The shared validator rejects incompatible project IDs, invalid positions, type mismatches, and invalid Choice references. Imported JSON is size-limited to 1 MB.
- Chromium acceptance now exports a save from a portable ZIP playthrough, advances the story, imports the save, and checks that the original dialogue position and variable value are restored. Validation pending.


### 2026-12-04 — Portable save browser selector correction
- The first browser acceptance attempt timed out after advancing because the test expected the exact text `Sub-scene 2 / 2`, but the player footer includes the Game Scene name before that position text.
- Updated the assertion to match the position within `.standalone-footer` instead of requiring an exact whole-node match. The portable ZIP load and save-file download completed before the selector timeout; all seven unit suites and the build passed.
- Application behavior was not changed. Browser revalidation pending.


### 2026-12-04 — Portable runtime save exchange validated
- Portable player save-file export/import passed VNovel Maker workflow `47432514315` on commit `93adb2d148bf34a0a4cfebc8d37881268a13600f`: typecheck, production build, all seven unit suites, and Chromium browser acceptance.
- Browser acceptance downloaded a JSON save from a portable bundle session, advanced to the second Sub-scene, imported the save, and confirmed the first dialogue and `trust: 3` runtime value were restored. The snapshot validator enforces project identity and schema compatibility.
- GitHub Pages deployment `47432512722` succeeded. The first browser attempt was a test selector issue (exact matching ignored the scene name preceding the position in the footer); the corrected selector passed. Site publishing for the revision is completing.


### 2026-12-04 — Final portable-player branch verification
- Portable ZIP bundle loading and player save-file export/import are validated on `main`. The portable save-file browser acceptance passed in run `47432514315`; the code-only implementation plus test selector correction are contained in commit `96dd2717f2cf4636a6617fa6d88328ba2c501bb2`.
- The latest documentation revision `5ec66478b89fbecddf87a1d4d5e4ddf0c8ac6004` passed VNovel Maker workflow `47432813879` and site publish `47432813947`. Pages deployment `47432813006` succeeded on retry attempt 2 after its first deploy job encountered a concurrent in-progress Pages deployment.
- Remaining portable delivery work is self-contained offline HTML/desktop packaging, not ZIP playback or JSON save exchange.


### 2026-12-04 — Standalone presentation transition lifecycle and reduced motion
- The standalone player stage is now keyed by the active Sub-scene ID. This remounts the stage when story progression changes Sub-scenes, ensuring Fade, Dissolve, and Slide entrance animations replay instead of depending on a CSS class that may remain unchanged across renders.
- Added a `prefers-reduced-motion: reduce` override for the editor preview and standalone player visual entrance animations. The authored transition metadata remains intact; only motion playback is suppressed when the operating system requests reduced motion.
- Validation status: implementation committed; typecheck, production build, unit suites, Chromium transition replay, and accessibility behavior are pending the automated GitHub Actions run. No manual browser/device verification is claimed.


### 2026-12-05 — Standalone dialogue typewriter and reduced-motion behavior
- Added a character-by-character dialogue reveal to the independent player. The reveal restarts for each entered Sub-scene and uses Unicode code points so emoji and supplementary characters are not split.
- Added a keyboard-focusable Skip text control. Continue now reveals any remaining dialogue before advancing, preventing the default progression action from cutting off unread text. Choice selection remains available while text is revealing.
- The player bypasses the typewriter animation when the operating system requests reduced motion. The complete dialogue remains available as the paragraph's accessible label while the visual text is revealed.
- Extended Chromium acceptance to verify the typewriter's skip control and full-text reveal in portable ZIP playback, including save import restoration.
- Validation status: browser workflow is triggered by this commit; typecheck, production build, unit suites, and Chromium acceptance results are pending. Manual assistive-technology and physical-device checks are not claimed.


### 2026-12-05 — Standalone player audio mixing and crossfades
- Added independent Music and Ambience volume sliders to the standalone player's header. The controls are labelled for assistive technology and update the active channels during playback.
- Reworked looping channel replacement to crossfade the incoming track up while fading the previous track down. Re-selecting the same asset across Sub-scenes now preserves its playback position rather than restarting it.
- Stop commands fade looping channels out before pausing. Explicit channel volume changes are applied smoothly, and the player still stops one-shot SFX/voiceover and looping channels when the story reaches a terminal state.
- Extended portable-player Chromium acceptance to assert both independent volume controls and their initial/default values.
- Validation status: typecheck, production build, seven unit suites, Chromium acceptance, and Pages/site publishing are pending the current GitHub Actions run. Crossfade listening checks and physical-device autoplay behavior remain unverified.

- Follow-up correctness adjustment: live volume slider changes now update the active loops in a dedicated effect rather than restarting the Sub-scene audio-entry effect. This prevents moving a volume control from replaying entry-triggered SFX or voiceover.


### 2026-12-05 — Authored per-character entrance animations
- Extended the optional CharacterStage presentation data with a validated entrance mode: none, fade, reveal-left, reveal-right, or rise. This preserves existing schemaVersion 1 projects without migration.
- Added the entrance selector to Character staging. The editor preview and standalone player now apply the authored entrance when the Sub-scene stage mounts; clip-path/opacity animation avoids clobbering the sprite's horizontal positioning transform.
- Added reduced-motion overrides for the new animations and expanded project-validator and Chromium acceptance coverage. The browser test checks the editor preview and confirms the selected entrance survives ZIP export into the portable player.
- Validation status: implementation and tests committed together; typecheck, production build, unit suites, Chromium acceptance, and Pages deployment are pending CI.


### 2026-12-05 — Compose scene and character entrance animations
- Adjusted standalone-player scene transitions to animate the stage container rather than overriding the sprite-level animation shorthand. Scene-level Fade, Dissolve, or Slide can now run concurrently with per-character Fade/Reveal/Rise.
- Extended reduced-motion overrides to the standalone stage transition container and added Chromium assertions for the actual computed animation names in editor and portable playback, including suppression under reduced-motion emulation.
- Validation status: follow-up implementation and acceptance assertions committed; full CI pending.


### 2026-12-05 — Ordered foreground overlay layers
- Replaced the order-ambiguous multi-select overlay authoring control with an explicit stack that adds, moves up/down, and removes assets; list order is bottom-to-top.
- Applied overlay ordering consistently to editor and standalone/portable previews, with a dedicated z-index range above character sprites (including maximum authored sprite layers).
- Extended Chromium acceptance to import two foreground assets, reorder them, and verify that editor and portable playback preserve both the selected order and foreground stacking.
- Validation status: code and browser assertions committed; full CI and Pages deployment pending.

- Kept the dialogue and choice interface above the new foreground overlay stack; browser acceptance checks this stacking boundary in editor and portable playback.

- Corrected the runtime-preview browser assertion to expect the two-image overlay stack and verify order plus dialogue layering; the first failure was a stale single-element locator, not a product runtime error.

- Corrected later theme/responsive CSS overrides that superseded the base dialogue z-index declarations; the effective stacking level for editor, runtime, and standalone dialogue windows is now 110.

- Updated the clean-profile ZIP-import browser assertion to expect the two-image overlay stack and verify order plus dialogue layering after import.

- Updated duplicate-project acceptance to verify the two authored overlay assets and their order after duplicating and reopening a project.


### 2026-12-05 — CG placement and fit controls
- Added optional Sub-scene CG placement (behind or foreground) and fit (contain or cover) properties, with legacy-safe defaults and validator checks.
- Added authoring controls and applied the same stacking/fitting rules in editor preview, runtime preview, standalone playback, and portable ZIP playback.
- Wrapped runtime and standalone sprites in a shared stage stacking context so behind-character CG reliably sits below all character layer values.
- Extended project validation and Chromium acceptance to cover behind/foreground placement, cover fitting, and ZIP round-trip preservation.
- Validation status: implementation and test updates committed; full CI and Pages deployment pending.

- Stabilized the final offline-reload acceptance by waiting for the duplicated project title to be restored from local storage before asserting it; the prior failure sampled the initial starter-project title too early.

- Added direct Choice destination authoring and runtime routing; the latest selected Choice controls direct routing: a selected direct target takes precedence over Storyboard graph connections, while an unassigned latest choice defers to condition/priority/fallback routing. Added cross-reference validation and runtime/browser coverage.
- Route evaluation results now include the matched condition/fallback and priority; graph edge labels show the route, destination, priority, and disabled state.
- Direct Choice destinations now appear as purple dotted Storyboard edges; selecting an edge opens its Choice Sub-scene for editing.


## Conditional Choice availability (2026-12-05)

Choice options now support an optional availability condition using the same safe expression language as Storyboard routes. Conditions are evaluated against the current runtime variables and character dispositions, with empty conditions preserving the legacy always-available behavior. False conditions hide the option in both the editor runtime preview and standalone player. If every option is unavailable, the player explains that no options currently apply and allows the story to continue; otherwise a player must select one of the visible options before advancing. Runtime selection rechecks the condition against the current state, so hidden options cannot be selected through stale UI or direct runtime calls. Invalid expressions are surfaced as errors rather than silently treated as false. Project validation checks the expression against initial project state, and runtime tests cover state changes, invalid expressions, unavailable selections, and the no-options path. Chromium acceptance covers condition authoring.


## Storyboard branch debugger and saved canvas layout (2026-12-05)

The Storyboard graph now uses controlled React Flow nodes. Authors can drag Game Scene blocks freely; each drag completion stores the scene's flow-space x/y coordinates in the project as optional `storyboardPosition`. Existing projects without positions continue to use the established automatic grid placement. Project validation rejects malformed or non-finite coordinates, and the normal project autosave/JSON/ZIP pathways carry the positions with the project.

A Branch debugger has been added beneath the route evaluator. It starts the shared runtime at the selected Game Scene using the current temporary variable/disposition overrides, advances through Sub-scenes, evaluates Choice availability, applies selected Choice effects, and displays live variable/disposition values. Its execution trace records scene entry, selected choices, direct Choice destinations, Storyboard route condition/fallback and priority, and terminal/error outcomes. The debugger is isolated from authored defaults and real save slots.

Validation includes project-position schema tests, Chromium drag-and-reload persistence acceptance, and a simulated conditional Choice path through a direct destination. These checks are automated Chromium coverage, not manual cross-browser/device testing.


### Next implementation step

Continue branching work with debugger affordances for stepping backward, editing/replaying a scenario from a trace point, and validating graph reachability. Preserve Storyboard positions through project duplication/import/export and keep the layout editor independent of runtime route semantics.


### 2026-12-05 — Storyboard reachability and reversible branch simulation
- Extended routing diagnostics to include configured direct Choice destinations as graph edges. Reachability now traverses both enabled Storyboard connections and direct Choice targets, then continues through downstream routes; missing direct Choice sources/destinations are reported explicitly.
- Added debugger checkpoints for every simulation advance and selected Choice. Authors can step backward to restore the prior runtime state and trace, then choose a different option or continue along another branch. Re-selecting a Choice replaces the current checkpoint instead of creating a misleading extra step.
- The debugger history is temporary and isolated from project defaults and persistent preview save slots.
- Added condition-engine tests for Choice-based reachability, downstream traversal, unreachable scenes, and missing direct Choice references.
- Validation status: code and unit tests committed together; typecheck, production build, complete unit suites, Chromium acceptance, and Pages deployment pending CI.


## Character Manager profile operations (2026-12-05)

Character profiles can now be duplicated from the Character Manager. Duplication creates a fresh character ID and independent copies of the sprite ID list and expression records while retaining references to the project’s existing media assets. This supports creating variants without rebuilding expression libraries.

Deleting a character now also removes its staged-character records and disposition-targeted effects from Dialogue and Choice Sub-scenes, preventing dangling character references from being left in the project. The manager header reports the current character count. Chromium acceptance verifies duplicate naming, copied expression/sprite references, independent edits, and removal of the duplicate.

Validation status for this change: pending CI. Previous commit `7400ee6` passed typecheck, production build, all unit suites, Chromium browser acceptance, Pages smoke check, and deployment.