# Vengrath's VNovel Maker — Browser Foundation 0.2

VNovel Maker is being migrated from an Electron prototype to a browser-first application. The target is an installable Progressive Web App (PWA) that works online and can reopen offline after its first successful load.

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

The active project is autosaved in IndexedDB. Imported asset files are stored as binary Blobs in IndexedDB rather than temporary file-system paths. Save downloads a readable JSON project backup, and Open imports one. Browser storage is local to that browser profile and device; clearing site data can remove locally stored projects, so users should keep backups. ZIP bundles and a managed multi-project library are planned follow-up work.

## Offline behavior

A service worker caches the application shell and same-origin application resources. Load the app successfully online once before offline use. Browser storage and offline availability depend on browser policy and available disk space. Deploy over HTTPS (localhost is treated as a secure development context).

## Current migration status

The existing Scene Builder, Storyboard visualization, Character Manager, Variables workspace, and simplified preview are retained. The browser foundation adds local autosave, JSON import/export, binary asset storage, PWA metadata, and a service worker.

This is an incremental migration, not a feature-complete product. Conditional narrative routing, editable graph connections, state-effect authoring, full character staging, persistent audio channels, save slots, ZIP bundles, XML export, and exported player packaging remain unimplemented. Electron source and development dependencies are retained temporarily, but the default development and production scripts now run the browser app.

## Deployment

Build the app and deploy `dist/` as a static site. Preserve the deployed subpath. Do not point GitHub Pages directly at TypeScript source; deploy the generated output.

## Privacy

The browser foundation does not require user accounts or send project contents to a server. Project data and imported assets are stored in the user's browser storage.
