# VNovel Maker — Implementation Status

The full roadmap, architecture rules, acceptance criteria, agent handoff, and mandatory commit protocol are in [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md). Every contributor must read that report first and update it in the same commit as any VNovel Maker change.

## Current milestone: M1 — Project Management & Data Safety

M1 is **in progress**. The first project-library slice is implemented, but backup portability and recovery acceptance criteria are not yet met.

## Implemented

- Browser-first React, TypeScript, and Vite application; default development/build scripts do not launch Electron.
- PWA manifest, SVG icon, service-worker registration, and same-origin application-shell/resource caching.
- IndexedDB stores multiple project records with stable local project IDs and creation/update timestamps.
- Existing single `active-project` IndexedDB record is migrated to a project-library record on first library access.
- Project Library UI supports create, list, open, rename, duplicate, and delete.
- Imported legacy JSON projects receive a local project identity and are saved as separate library records.
- Automatic local project save/restore.
- JSON project import and JSON backup download.
- Imported media Blobs are stored in IndexedDB.
- Existing Scene Builder, Storyboard visualization, Character Manager, Variables workspace, Asset Library, and simplified preview remain available.

## M1 limitations

- Startup restores the most recently saved project, not a separately tracked last-opened project.
- Autosave debounce/flush, last-known-good recovery checkpoints, storage-quota warnings, and robust write-failure recovery UX are not complete.
- Imported asset Blobs remain in a shared asset store rather than a fully project-owned asset store. Deleting a project does not yet garbage-collect unused Blobs.
- JSON backups do not contain imported binary media. Complete ZIP project export/import, including all referenced assets, is not implemented.

## Remaining product work

- Complete asset manager and portable asset references.
- Shared versioned schema and narrative/state engine.
- Editable Storyboard graph, conditional routing, priorities, fallback, and End Game.
- Full Dialogue/Choice Sub-scene authoring, state effects, character staging, visual effects, and persistent audio channels.
- Independent game player, UIScenes, safe custom UI runtime, save/load, debugger, validation, readable XML export, and portable game packaging.
- Real-browser offline/PWA verification and successful GitHub Pages deployment verification.
- Removal of legacy Electron source/dependencies only after migration validation.

## Validation evidence

- Browser foundation CI previously passed `npm ci`, `npm run typecheck`, and `npm run build` on commit `9ed71aa600016502df8f8967d6f6a13d22121a8a`.
- Pages workflow run `47377680856` for commit `2ee5e211a0f357d7f06501994eb5d8c785e41dda` failed at `npm run typecheck`: IndexedDB project record writes assigned optional project metadata fields to required string fields. The deployment job was skipped, so that revision was not published. A type-safe correction is being committed; deployment remains unverified until the next workflow succeeds.
- Initial M1 implementation commit `708f2eab950bac3704db222970f100addc67f39e` failed `npm run typecheck` with TS1127/TS1434 caused by malformed newline escapes in `App.tsx`.
- Corrected App source was pushed in `428e99a7e5997785aa97a345feda42ee8a2baa56`. A successful CI run for the corrected revision has not been confirmed.
- No browser-level test has yet verified multi-project isolation, legacy migration, or project lifecycle actions.

A passing TypeScript/build workflow is necessary but does not replace browser-level acceptance tests.

## Next implementation step

Continue M1: implement explicit last-opened-project tracking, safer debounced autosave/recovery behavior, storage/quota error handling, and project-owned asset lifecycle. Then add complete ZIP bundles containing project JSON and every referenced binary asset, with import/export round-trip tests.
