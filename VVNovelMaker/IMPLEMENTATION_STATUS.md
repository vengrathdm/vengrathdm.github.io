# Implementation status — Browser Foundation 0.2

## Browser foundation implemented in this branch
- Browser-first Vite development and production scripts; Electron is no longer launched by the default scripts.
- PWA manifest, SVG application icon, service worker registration, application-shell caching, and same-origin resource caching.
- IndexedDB storage for the active project and imported binary assets.
- Automatic local project save after edits and restoration on next launch.
- JSON project backup download and JSON project import.
- Asset import through the browser file picker; imported binary data is retained in IndexedDB.
- Existing editor workspaces and preview retained.

## Still to implement
- Multi-project library, project naming/management, and explicit storage quota/recovery UI.
- ZIP project bundles containing project JSON and binary assets.
- Asset retrieval/preview in the editor and exported player.
- Narrative engine and conditional routing.
- Editable storyboard connections, priorities, fallback, and End Game.
- State effects per Sub-scene and choice.
- Character staging, CG, overlays, particles, and persistent audio channels.
- Save slots and runtime state serialization.
- Custom HTML/CSS/JS UI authoring and safe runtime API.
- Readable XML export and independently packaged web player.
- Automated unit, integration, and browser offline tests.
- Remove legacy Electron source/dependencies after browser migration is validated.

## Validation status
This branch has not yet been run through npm install, TypeScript checks, production build, or browser offline tests. Those checks must pass before release.
