# Vengrath's VNovel Maker — Browser Foundation 0.2

VNovel Maker is a browser-first visual novel authoring application in active development. The target is an installable Progressive Web App that works online and can reopen offline after its first successful load.

## Required contributor reading

**All AI agents and contributors must read [VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md) before making changes.** It contains the product definition, architecture constraints, progress map, acceptance criteria, known limitations, and handoff instructions. Every commit that changes VNovel Maker must update that report in the same commit. The project owner has requested direct commits to `main`; do not create pull requests unless that instruction changes.

## Run the browser application

Development requirements only: Node.js 20+ and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. End users will not need Node.js or a terminal; those are development-only requirements.

## Production build

```bash
npm run typecheck
npm run build
npm run preview
```

Deploy the contents of `dist/` to a static HTTPS host. The Vite base path is relative so the application can be hosted at a project subpath, including a GitHub Pages project site.

## Browser storage and portability

The current foundation stores multiple projects in IndexedDB and provides a Project Library to create, open, rename, duplicate, and delete them. Imported asset files are stored as binary Blobs in IndexedDB rather than temporary file-system paths. Save JSON downloads a readable text-only backup. **Export ZIP** creates a complete project bundle containing project JSON, a manifest, and every imported binary asset; **Open** accepts either JSON or ZIP. ZIP import validates entry paths and CRC integrity and assigns new project/asset IDs. ZIP archives are currently uncompressed and limited to 512 MB; encrypted/compressed/ZIP64 archives are not supported. Browser storage remains local to that browser profile and device; export ZIP backups regularly.

## Offline behavior

A service worker caches the application shell and same-origin application resources. Load the app successfully online once before offline use. Browser storage and offline availability depend on browser policy and available disk space. Deploy over HTTPS (localhost is treated as a secure development context). A headless Chromium acceptance test now verifies a service-worker-controlled offline reload after network access is disabled. Cross-browser/device behavior and offline cache upgrades on the deployed Pages site still require verification.

## Current development scope

The Project Library, Scene Builder, Storyboard visualization, Character Manager, Variables workspace, and simplified preview are available. The browser foundation adds local autosave, JSON import/export, binary asset storage, PWA metadata, and a service worker.

This is an incremental prototype, not a feature-complete product. Multi-version recovery, pre-emptive storage-quota UX, conditional narrative routing, editable graph connections, state-effect authoring, full character staging, persistent audio channels, save slots, custom HTML/CSS/JS UI, XML export, and portable game packaging remain future work. Legacy Electron sources/dependencies remain temporarily during migration.

See [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for a concise status snapshot and the mandatory [progress map and agent report](./VNOVEL_MAKER_PROGRESS_MAP_AND_AGENT_REPORT.md) for the full roadmap and acceptance criteria.

## Privacy

The browser foundation does not require user accounts or send project contents to a server. Project data and imported assets are stored in the user's browser storage.


## Automated acceptance tests

`npm run test:zip` runs the dependency-free ZIP parser/writer tests with Node's built-in test runner. The browser acceptance suite uses Playwright and Chromium; CI installs Playwright ephemerally, then runs `npm run test:browser` against the production preview. It covers project creation/rename, media import, ZIP export/import into a separate browser profile, duplicate/delete media isolation, and last-opened restoration.
