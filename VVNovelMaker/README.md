# Vengrath's VNovel Maker — Prototype 0.1

This repository is the first runnable desktop prototype, not the complete product described in the design specification. It establishes the TypeScript/React/Electron foundation and a small authoring-to-preview workflow.

## Included in this prototype

- Electron desktop shell with context isolation, sandboxing, and a narrow preload bridge.
- Create a starter project, open a project JSON file, and save a project JSON file.
- Scene Builder with ordered Dialogue and Choice Sub-scenes.
- Edit speaker labels, dialogue text, choice options, and basic music behavior.
- Basic player preview of the selected Game Scene.
- Character Manager with numeric disposition values.
- Global Variables & Flags workspace with Number, Boolean, Text, and Enumeration types.
- Asset import references for common image and audio formats.
- Storyboard workspace with scene nodes and a preliminary connection display.
- Typed project model and stable IDs.

## Requirements

- Windows 10/11, macOS, or Linux
- Node.js 20 or newer
- pnpm 9 or newer (npm can also be used)

## Run in development

```bash
pnpm install
pnpm dev
```

The Vite renderer runs locally and Electron opens the desktop window.

## Build

```bash
pnpm build:renderer
```

For a packaged Windows portable build, run on Windows:

```bash
pnpm build
```

The build configuration currently targets Electron Builder's `portable` Windows target. Packaging has not yet been validated on a clean Windows machine.

## Project format

Projects are currently saved as versioned JSON (`schemaVersion: 1`). This is the editor's initial working format. The planned export pipeline will validate the project model and convert it into readable XML plus separate referenced asset files.

## Current limitations

This is an early foundation, not a feature-complete visual novel engine. In particular, conditional scene routing, editable graph connections, state-effect authoring, character sprite staging, persistent audio playback, save slots, full asset copying/packaging, custom HTML/CSS/JS UI authoring, and XML export are not implemented yet. Asset import currently records source file paths; it does not copy files into a managed project assets directory. The preview is a simplified prototype renderer.

## Suggested next implementation increment

1. Add project-local asset copying and stable asset path resolution.
2. Implement the narrative runtime independently of React.
3. Add variable effects and conditional outgoing Scene connections with priorities and fallback.
4. Connect Storyboard graph edge editing to the narrative model.
5. Add XML export and test the exported player separately from the editor.
