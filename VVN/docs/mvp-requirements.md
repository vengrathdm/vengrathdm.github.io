# VVN — MVP Product Requirements

**Document status:** Initial requirements baseline  
**Product:** VVN (working name: Vengrath Visual Novel Studio)  
**Target platform:** Windows 10/11, 64-bit  
**Primary user:** A beginner who wants to create a conventional 2D visual novel without writing code

## 1. Product objective

VVN is a standalone Windows desktop application for authoring, previewing, and packaging 2D visual novels. A user must be able to create a small but complete branching visual novel using visual controls and ordinary file selection, without editing scripts or using a command line.

The MVP is successful when a beginner can create a project, add scenes and characters, write dialogue, connect player choices to different story outcomes, attach audio, preview the result, save the project, and export a playable Windows build.

The editor and the exported game are separate deliverables:

- **VVN Editor:** the desktop application used by the author.
- **Exported game:** a self-contained Windows distribution that a player can run without installing VVN, Python, Ren'Py, or other development tools.

## 2. Target user and usability requirements

The MVP is designed for users with no programming or game-development experience.

The interface must:
- Use plain language such as “Dialogue”, “Choice”, “Background”, “Character”, “Preview” and “Build Game”.
- Avoid exposing generated scripts, engine configuration, command lines, or build-tool details during normal authoring.
- Provide sensible defaults so a new project can be tested quickly.
- Make the current project, current scene, selected dialogue node, and unsaved state clear.
- Provide contextual help for non-obvious controls.
- Prevent destructive actions from happening without confirmation when recovery is not possible.
- Support undo and redo for common editing operations.
- Save work automatically where practical and clearly indicate save status.

No workflow in the MVP may require the user to write code.

## 3. MVP scope

### 3.1 Project management

**Requirements**
- Create a new project by entering a project title and choosing a folder.
- Open an existing VVN project.
- Save and close a project.
- Autosave project data and provide a visible save indicator.
- Offer a starter project or short tutorial project.
- Store project assets and data within a portable project directory.
- Provide a “Project Settings” screen for title, resolution, and basic presentation settings.

**Acceptance criteria**
- A user can create, close, and reopen a project without losing saved content.
- A project can be copied to another folder or Windows computer and reopened, provided its files are copied with it.
- Missing or moved assets are reported clearly, with a way to locate them again.
- The application does not silently overwrite an unrelated project.

### 3.2 Story and dialogue editor

The story editor is the central authoring feature. It must provide both a visual node graph and a straightforward way to edit the selected node.

**Node types required for MVP**
- **Start:** the entry point of the story.
- **Dialogue:** one character speaks a line of text.
- **Choice:** presents two or more choices to the player.
- **Jump:** sends story flow to another existing node.
- **End:** ends the current route or story.

**Requirements**
- Add nodes from a simple toolbar or context menu.
- Connect nodes by dragging a visible connector from one node to another.
- Move nodes around the canvas without changing story logic.
- Select a node to edit its properties in a side panel.
- Edit dialogue text and select the speaking character.
- Add, rename, reorder, and remove choice options.
- Connect each choice to its own destination node.
- Zoom and pan around the graph.
- Display the start node and make disconnected or unreachable nodes identifiable.
- Allow a node to be deleted with a clear warning if it has connections.
- Support undo and redo for node creation, deletion, movement, editing, and connection changes.

**Acceptance criteria**
- A user can create a story with at least two player choices that lead to different dialogue and endings.
- Each choice follows the connection assigned to it.
- The graph can be saved and reopened with its layout and connections intact.
- The editor detects missing destinations, invalid connections, and stories with no reachable ending.
- Moving a node on the canvas does not alter its dialogue or connections.

**Out of scope for MVP**
- Variables, conditional expressions, inventory checks, quest systems, complex scripting, and advanced state-dependent dialogue.
- These can be considered after the basic branching model is stable.

### 3.3 Scene and presentation editor

**Requirements**
- Create and manage named scenes.
- Import common image formats, at minimum PNG, JPG/JPEG, and WebP.
- Assign a background image to a scene.
- Add character sprites to a scene and position them visually.
- Support multiple characters in one scene.
- Change a character's selected sprite/expression.
- Adjust character placement using mouse controls and simple position controls.
- Set a basic scene transition, including instant change and crossfade.
- Preview the scene at the selected game resolution.
- Reuse a scene in multiple parts of a story.

**Acceptance criteria**
- A user can create a scene with a background and at least two positioned characters.
- The scene preview uses the same composition and resolution as the exported game.
- Reopening the project preserves scene content and character placement.
- The editor warns when a scene used by the story has no background or contains a missing image.

**MVP simplification**
The scene editor may use a fixed 16:9 canvas initially, with a default resolution of 1920×1080. Additional aspect ratios and advanced layout tools can follow later.

### 3.4 Characters and asset library

**Requirements**
- Create, rename, and delete character records.
- Assign a display name to each character.
- Import multiple sprite images for a character.
- Give each sprite a user-defined expression label, such as Neutral, Happy, Sad, or Angry.
- Select a character and expression from the dialogue or scene editor.
- Provide a central asset browser for images and audio.
- Show asset thumbnails and filenames.
- Allow assets to be renamed within the project without breaking references.
- Report missing assets.

**Acceptance criteria**
- A character can have multiple expressions and be selected in a dialogue node.
- The selected expression appears in the relevant scene during preview.
- Imported assets are copied into or managed by the project so that moving the project does not depend on the original import location.

### 3.5 Music, sound effects, and voiceovers

**Requirements**
- Import at least WAV, MP3, and OGG audio files, subject to runtime support and licensing constraints.
- Assign background music to a scene.
- Configure music looping and volume.
- Assign a sound effect to a dialogue node or scene event.
- Assign an optional voiceover file to an individual dialogue line.
- Preview audio in the editor.
- Provide basic volume controls for music, sound effects, and voiceover.
- Stop or replace scene music when the next scene requests different music.
- Handle missing audio files with a clear warning rather than crashing.

**Acceptance criteria**
- A project can play background music, a sound effect, and a voiceover during the appropriate story events.
- Voiceover playback is associated with the correct dialogue line.
- Audio settings are preserved after saving and reopening.
- The exported game includes all referenced audio assets.

**Out of scope for MVP**
- Built-in voice recording, text-to-speech generation, audio editing, lip synchronization, and complex mixing.

### 3.6 Game preview and testing

**Requirements**
- Provide a prominent Preview/Play action.
- Launch a playable version of the current project.
- Support dialogue progression and player choices.
- Follow the same story connections as the visual graph.
- Display backgrounds, character sprites, dialogue text, and choice buttons.
- Play assigned music, effects, and voiceovers.
- Provide a way to restart the preview from the beginning.
- Surface validation errors before or during preview in a useful form.

**Acceptance criteria**
- The user can test both branches of a choice and reach their respective endings.
- The preview does not require the user to interact with generated scripts or a command prompt.
- A preview reflects the latest saved or explicitly applied project changes.
- A failed preview reports a readable error and does not corrupt the project.

### 3.7 Validation

Before export, VVN must run a project check.

**The MVP validator must detect**
- No start node.
- Missing or invalid choice destinations.
- Dialogue nodes with no continuation where one is required.
- Unreachable nodes.
- Routes that cannot reach an ending.
- Missing scenes, characters, images, or audio referenced by the story.
- Unsupported or invalid asset files.
- Empty project title or invalid output path.

Validation results must identify the affected item and offer a way to select or open it in the editor.

### 3.8 Windows game export

This is a release-critical requirement, not a future enhancement.

**Requirements**
- Provide a clearly labeled “Build Windows Game” action.
- Generate a distributable Windows x64 game build from the project.
- Include the game runtime and all required project assets.
- The exported game must run on a supported Windows computer without VVN, Python, Ren'Py, or development tools being installed separately.
- Allow the author to choose an output folder.
- Display build progress and readable success or failure messages.
- Preserve the editable VVN project; exporting must not replace or damage it.
- Include basic game metadata such as title and application icon where supported.
- Document any runtime redistribution requirements and include required third-party notices.

**Acceptance criteria**
- A clean test Windows machine can launch the exported game without installing the editor or development dependencies.
- The exported game can reach all endings in a test branching project.
- Images, music, sound effects, and voiceovers are present in the exported game.
- Build failures are reported with actionable messages and do not delete the source project.
- The build output contains everything needed to distribute the game, subject to any clearly documented platform prerequisites.

**Important technical constraint**
A Windows executable may be accompanied by data files or a packaged game directory. The MVP should prioritize a reliable, self-contained distributable folder containing the EXE and required files. A single-file EXE is not required unless it proves reliable and compatible with the selected runtime.

## 4. Desktop application requirements

- The editor must be a Windows desktop application, not a website that requires a browser.
- Target Windows 10 and Windows 11, 64-bit.
- Provide an installer or an equivalent straightforward installation package.
- The editor must work offline for core authoring, preview, saving, and building once its required components are installed.
- No account or online service should be required for ordinary use.
- Project files must be stored locally under user-selected locations.
- The application must handle paths containing spaces and non-English characters.
- Errors must be shown in the interface in plain language, with technical details available for troubleshooting.
- The application must not require administrator privileges for ordinary project editing.

## 5. Technical architecture requirements

The implementation should keep the authoring format separate from the game engine.

**Proposed architecture**
- Desktop editor: Tauri or Electron, selected after a small prototype comparing packaging, file access, UI implementation, and maintenance.
- Editor interface: a component-based UI with a node-graph library and a scene canvas.
- Project format: versioned, human-readable JSON for story structure and scene configuration, with assets stored in the project directory.
- Runtime/build backend: evaluate Ren'Py as the initial visual novel runtime because it already provides dialogue, choices, audio, saves, and Windows packaging.
- Export pipeline: convert the VVN project data into runtime data/scripts, invoke the build backend, collect the resulting Windows distribution, and report build status to the editor.

The user must not need to know which runtime is used. Runtime-specific files and scripts should be generated automatically and kept separate from the user's primary authoring data.

**Architecture decision gate**
Before implementing the full editor, build a small proof of concept that imports a minimal VVN project, runs a branching story, plays audio, and produces a Windows build. Confirm that the resulting distribution works on a clean Windows environment. Do not commit the product to an engine until this test succeeds.

## 6. Project data and portability

The project should use a clear folder structure, for example:

```text
MyVisualNovel/
  project.vvn.json
  assets/
    backgrounds/
    characters/
    music/
    sound/
    voice/
  generated/
  builds/
```

The exact schema must be documented and versioned.

Requirements:
- Store stable IDs for scenes, characters, nodes, choices, and assets; do not rely on display names as identifiers.
- Store references to assets using project-relative paths.
- Include a project format version and migration strategy.
- Keep generated runtime files separate from the editable source data.
- Do not require assets to remain at their original locations on the author's computer.

## 7. Reliability, performance, and quality

The MVP must:
- Avoid data loss during normal editing and application shutdown.
- Recover from an interrupted session using autosaved data where possible.
- Handle at least 500 dialogue nodes in a project without making basic graph editing unusable on a typical supported computer.
- Handle common image and audio assets without freezing the entire interface during import.
- Give progress feedback for longer operations such as importing assets and building games.
- Provide useful diagnostics for failed imports, previews, and builds.
- Include automated tests for project serialization, graph validation, branching execution, and export packaging.
- Include a small example project that exercises dialogue, branching, scenes, characters, and audio.

These are initial targets and should be measured during implementation rather than treated as claims about an untested build.

## 8. Accessibility and localization

For the MVP:
- Use readable text sizes and clear contrast.
- Make important actions available through menus or keyboard shortcuts as well as mouse controls where practical.
- Keep UI labels and user-facing messages in a localization-ready resource structure.
- Start with English UI text; do not block a later Polish translation.

## 9. Security and licensing

- Treat imported files and project data as untrusted input.
- Do not execute user-provided scripts in the MVP.
- Use only dependencies and runtime components whose licenses permit the intended distribution.
- Document third-party licenses and notices in the editor and exported game.
- Do not bundle copyrighted example art, music, or voices unless redistribution is permitted.
- Do not upload project content or assets to external services.

## 10. Explicitly out of scope for MVP

To keep the first release achievable, the following are excluded:
- 3D scenes and 3D characters.
- Complex character animation and skeletal rigs.
- Built-in drawing, painting, or sprite editing.
- Built-in music composition or audio editing.
- AI-generated dialogue, images, or voices.
- Online collaboration, cloud projects, accounts, and publishing services.
- Mobile, web, macOS, and Linux game export.
- Steam integration, achievements, DRM, and analytics.
- Advanced variables, conditional logic, inventory, quests, and custom scripting.
- Modding systems and user-created runtime plugins.
- Advanced UI skinning and custom game interface construction.

## 11. MVP release acceptance test

The MVP is ready for an initial release candidate only when a non-programmer can complete the following test using the installed VVN editor:

1. Create a new project.
2. Import two backgrounds and two character sprites, including at least two expressions for one character.
3. Create a short story with a start, dialogue, a two-option choice, separate dialogue branches, and two endings.
4. Create scenes and assign backgrounds and character positions.
5. Assign background music, one sound effect, and at least one voiceover line.
6. Save, close, and reopen the project.
7. Run validation and resolve any reported errors.
8. Preview the game and test both branches.
9. Build the Windows game.
10. Copy the build to a clean supported Windows computer and launch it without installing VVN or development tools.
11. Confirm that both story branches, both endings, images, and audio work in the exported game.

A release candidate must pass this end-to-end test. A visually convincing editor mockup without working project persistence, story execution, and Windows export does not satisfy the MVP.

## 12. Delivery milestones

**Milestone 0 — Technical feasibility**
- Compare desktop shells.
- Prove project data can be translated to the chosen runtime.
- Prove branching, image display, audio playback, and Windows packaging.
- Record the chosen architecture and build instructions.

**Milestone 1 — Desktop foundation**
- Application shell, project creation/open/save, asset folder, project format, autosave.

**Milestone 2 — Story editor**
- Node graph, node properties, connections, choices, validation, undo/redo.

**Milestone 3 — Scenes and assets**
- Backgrounds, character library, expressions, placement canvas, scene transitions.

**Milestone 4 — Audio and preview**
- Music, effects, voiceovers, playable preview, branch testing.

**Milestone 5 — Windows export**
- Build pipeline, progress and errors, packaged distribution, clean-machine test.

**Milestone 6 — Usability and release candidate**
- Starter project, help text, recovery checks, accessibility pass, licensing notices, end-to-end acceptance test.

## 13. Definition of done

The MVP is done when all in-scope requirements have been implemented and tested, the end-to-end acceptance test passes, the editor can be installed and used on Windows 10/11 x64, and the exported game runs independently of the editor.

The product must be usable by a beginner without programming. If a normal authoring task requires editing generated code, using a terminal, or manually configuring the runtime, that task is not complete.
