# VNovel Maker — Implementation Status

The complete roadmap, architecture rules, acceptance criteria, agent handoff, and commit protocol are in [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md). Read it before contributing and update it in the same commit as every application, test, workflow, or documentation change.

## Current milestone: M1 — Project Management & Data Safety

M1 remains **in progress** pending automated and real-browser acceptance evidence.

## Implemented

- Browser-first React, TypeScript, Vite application with PWA metadata and same-origin service-worker caching.
- IndexedDB Project Library with create, open, rename, duplicate, delete, legacy active-project migration, explicit last-opened tracking, and autosave.
- One previous-version recovery checkpoint per project, best-effort page lifecycle flush, storage usage estimate, and surfaced quota/security errors.
- Project-owned imported media Blobs; deleting a project removes owned media, and duplication copies retrievable media into new IDs.
- JSON text-only import/export for compatibility.
- Complete `.vnovel.zip` export/import: project JSON, manifest, and every referenced media Blob. Import creates fresh project/asset IDs and remaps supported asset references.
- ZIP parser validates path safety, duplicate names, UTF-8 names, CRC-32, local/central header consistency, directory bounds, overlap, supported storage method, multi-disk/ZIP64 rejection, and a 512 MB limit.

## M1 limitations and acceptance work

- ZIP format currently uses stored (uncompressed) entries; compressed, encrypted, ZIP64, and multi-disk archives are intentionally unsupported.
- Recovery is a single prior snapshot, not version history. Page-hide flush is best-effort and must not be treated as guaranteed by browsers.
- Storage quota reporting is informational; there is no proactive quota threshold warning.
- Legacy ownerless media may remain shared when the Blob cannot be retrieved for duplication.
- ZIP tests and Chromium acceptance tests are integrated into CI. The first run passed install, typecheck, and build, then found a malformed duplicate-path test fixture (two backslashes rather than one). The fixture is corrected in this revision; browser tests did not run in that failed attempt.
- Offline/PWA behavior, deployment behavior, and quota-exhaustion recovery still need dedicated browser/device tests.

## Remaining product work

Complete asset manager and portable asset references; narrative schema/engine and conditional routing; full Dialogue/Choice authoring and state effects; characters, persistent audio and visual effects; independent player and UIScenes; save/load; debugger and validation; readable XML export and portable Windows packaging; onboarding, accessibility, and release hardening.

## Validation evidence

- Project-safety implementation commit `eb43a527cf93bdc4dc7b05c15e6322441db3da03` passed CI run `47379755718` (`npm ci`, typecheck, production build).
- ZIP bundle and last-opened marker implementation passed CI run `47381120653` (`npm ci`, typecheck, production build).
- CI run 47382405649: `npm ci`, typecheck, and production build passed; `test:zip` failed on the duplicate-path fixture, so Playwright installation/browser tests were skipped. A corrected fixture is committed. CI run 47382608339 passed typecheck/build and all 8 ZIP tests, then failed at browser installation because Playwright 1.56.1 does not support ubuntu26.04. The workflow now targets ubuntu-24.04. Run 47382843633 successfully installed Chromium and executed the browser suite; the first test stopped at an overly broad locator on the rename assertion. This locator is scoped to the dialog in this follow-up; rerun pending.
- No manual browser/device verification has been performed from this session.

## Next implementation step

Run and repair the ZIP and Chromium acceptance suites until green. Then add focused IndexedDB migration/recovery tests and offline service-worker verification before marking M1 complete.
