# VNovel Maker — Implementation Status

The complete roadmap, architecture rules, acceptance criteria, agent handoff, and commit protocol are in [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md). Read it before contributing and update it in the same commit as every application, test, workflow, or documentation change.

## Current milestone: M1 — Project Management & Data Safety

M1 remains **in progress**. The first automated Chromium acceptance slice now passes, but additional storage migration, quota-failure, and cross-browser/device acceptance work remains before M1 can be closed.

## Implemented

- Browser-first React, TypeScript, Vite application with PWA metadata and same-origin service-worker caching.
- IndexedDB Project Library with create, open, rename, duplicate, delete, legacy active-project migration, explicit last-opened tracking, and autosave.
- One previous-version recovery checkpoint per project, best-effort page lifecycle flush, storage usage estimate, and surfaced quota/security errors.
- Recovery checkpoints compare project content independently of volatile `updatedAt`; accepting a recovery saves the restored snapshot and clears the consumed checkpoint.
- Project-owned imported media Blobs; deleting a project removes owned media, and duplication copies retrievable media into new IDs.
- JSON text-only import/export for compatibility.
- Complete `.vnovel.zip` export/import: project JSON, manifest, and every referenced media Blob. Import creates fresh project/asset IDs and remaps supported asset references.
- ZIP parser validates path safety, duplicate names, UTF-8 names, CRC-32, local/central header consistency, directory bounds, overlap, supported storage method, multi-disk/ZIP64 rejection, and a 512 MB limit.
- Automated Node ZIP tests and a Playwright/Chromium production-preview acceptance suite are part of GitHub Actions.

## M1 limitations and remaining acceptance work

- ZIP format currently uses stored (uncompressed) entries; compressed, encrypted, ZIP64, and multi-disk archives are intentionally unsupported.
- Recovery is a single prior snapshot, not version history. Page-hide flush is best-effort and must not be treated as guaranteed by browsers.
- Storage quota reporting is informational; there is no proactive quota threshold warning.
- Legacy ownerless media may remain shared when the Blob cannot be retrieved for duplication.
- Automated coverage does not yet exercise legacy IndexedDB migration, quota exhaustion/write failure, or browser storage eviction. Cross-browser and physical-device offline behavior also remain unverified.
- The current Chromium offline check validates service-worker-controlled reload after disabling network in a clean headless browser profile; it does not prove offline behavior on every browser/device or after a deployed Pages cache upgrade.

## Remaining product work

Complete asset manager and portable asset references; narrative schema/engine and conditional routing; full Dialogue/Choice authoring and state effects; characters, persistent audio and visual effects; independent player and UIScenes; save/load; debugger and validation; readable XML export and portable Windows packaging; onboarding, accessibility, and release hardening.

## Validation evidence

- Project-safety implementation commit `eb43a527cf93bdc4dc7b05c15e6322441db3da03` passed CI run `47379755718` (`npm ci`, typecheck, production build).
- ZIP bundle and last-opened marker implementation passed CI run `47381120653` (`npm ci`, typecheck, production build).
- Final automated acceptance revision `e2cb42cb962c7c50bd5daebcf0082c1011f0d79c` passed GitHub Actions run `47385201290`: `npm ci`, `npm run typecheck`, `npm run build`, all 8 ZIP unit tests, Chromium installation, and `npm run test:browser`.
- Chromium acceptance covered project creation/rename, media import, ZIP export, ZIP import into a separate browser profile, binary Blob persistence, recovery restoration and checkpoint clearing, project duplication, source deletion, duplicate media survival, last-opened restoration, and an offline reload with the network disabled.
- GitHub Pages build/deployment run `47385199764` completed successfully; VNovel Maker Pages deployment run `47385201419` completed successfully.
- These are automated headless Chromium results, not manual testing on the owner's browser/device. Quota exhaustion, IndexedDB legacy migration, and multi-browser compatibility remain untested.

## Next implementation step

Add focused automated tests for legacy IndexedDB migration, quota/write-failure handling, and asset ownership edge cases. Then perform manual cross-browser/offline verification before closing M1 and beginning M2 Asset Management.
