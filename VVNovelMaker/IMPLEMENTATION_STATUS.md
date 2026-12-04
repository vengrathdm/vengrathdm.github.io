# Implementation status — Browser Foundation 0.2

This file is a concise implementation snapshot. The mandatory cross-agent roadmap, architecture rules, acceptance criteria, work log, and commit protocol live in [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md). Every contributor must read that report first and update it in the same commit as any VNovel Maker change.

## Implemented browser foundation
- Multi-project IndexedDB records with stable local project IDs and created/updated timestamps.
- Legacy single active-project record migration into the project library.
- Project Library UI: create, list, open, rename, duplicate, and delete locally saved projects.
- Imported JSON projects receive a stable local ID and are saved as separate library records.
- Imported legacy JSON projects receive a local project identity and are saved as separate library entries.
- Browser-first Vite development and production scripts; Electron is not launched by the default scripts.
- PWA manifest, SVG application icon, service worker registration, application-shell caching, and same-origin resource caching.
- IndexedDB storage for multiple project records and imported binary asset Blobs.
- Automatic local project save and restoration of the most recently saved project; explicit last-opened-project tracking and recovery checkpoints remain unfinished.
- Browser JSON project import and JSON backup download. Imported projects are assigned a separate local project ID.
- Asset import through the browser file picker; imported binary data is retained in IndexedDB.
- Existing basic Scene Builder, Storyboard visualization, Character Manager, Variables Manager, and simplified preview retained.
- GitHub Actions browser build workflow passed `npm ci`, `npm run typecheck`, and `npm run build` on the browser foundation branch commit.

## M1 limitations / not yet implemented
- Active-project selection is currently restored by most-recent-save ordering; explicit last-opened tracking is not yet implemented.
- Autosave debounce/flush, last-known-good recovery checkpoints, storage quota warnings, and write-failure recovery UX are not complete.
- Imported asset Blobs are in a shared IndexedDB asset store rather than being fully managed as project-owned resources; deleting a project does not yet garbage-collect unused asset Blobs.
- ZIP project bundles containing project JSON and every referenced binary asset are not implemented. JSON backups remain incomplete for projects with imported media.

## Not yet implemented / not yet verified
- Multi-project library, complete recovery and storage quota UX.
- Complete ZIP project bundles containing project JSON and all binary assets.
- Asset retrieval/preview, robust path resolution, and exported-player asset access.
- Full narrative engine, typed state effects, conditional routing, priorities, fallback, and End Game.
- Fully editable Storyboard connections.
- Full character staging, CG, overlays, particles, and persistent visual effects.
- Actual persistent music/ambience channels and one-shot SFX/voiceover behavior.
- Save slots and complete runtime state serialization.
- Custom HTML/CSS/JS UI authoring and safe runtime API.
- Readable XML export and independently packaged portable game player.
- Automated unit/integration/browser offline tests.
- Removal of legacy Electron source/dependencies after browser migration validation.
- Successful GitHub Pages deployment and real-browser offline verification.

## Next milestone
M1 — Project library, persistence, recovery, and complete asset-aware ZIP import/export. Follow the acceptance criteria and direct-to-main commit protocol in the progress/agent report.

## Latest implementation validation
- Initial project-library CI run failed on TypeScript parsing (TS1127/TS1434) due to malformed newline escapes in the first pushed App.tsx revision. Corrected in commit `428e99a7e5997785aa97a345feda42ee8a2baa56`; a passing CI run for that correction is not yet confirmed. No browser-level test has been performed for multi-project isolation, migration, or project lifecycle actions.

## Validation caveat
A successful GitHub Actions build is evidence of dependency installation, type checking, and bundling only. It does not prove end-to-end runtime behavior, offline operation, GitHub Pages deployment, or feature completeness.
