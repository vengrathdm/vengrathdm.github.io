# VVN — Visual Novel Studio

A standalone Windows application for creating 2D visual novels without programming.

## Product goal

VVN is a beginner-first visual novel editor. Users create stories through a visual dialogue/branching editor, arrange scenes and character sprites, attach music, sound effects and voiceovers, preview the game, and build a distributable Windows `.exe`.

The editor itself is a Windows desktop application. Finished games must run independently of the editor and must not require the player to install Python, Ren'Py, or development tools.

## Initial product principles

- **No-code first:** common authoring tasks use visual controls, forms, drag-and-drop and connected dialogue nodes.
- **Immediate feedback:** the scene canvas and game preview should closely match the final game.
- **Safe project files:** projects are portable folders with clearly organized assets and editable project data.
- **Reliable builds:** packaging reports errors clearly and produces a self-contained Windows distribution.
- **Beginner-friendly:** sensible defaults, templates, undo/redo, autosave, and helpful validation.

## MVP scope

1. Project creation, opening, saving and autosave.
2. Visual branching dialogue editor with dialogue, choice, jump and ending nodes.
3. Scene editor for backgrounds, character sprites, positions, expressions and transitions.
4. Character and asset library.
5. Background music, sound effects and per-line voiceover assignment.
6. Playable preview with branching choices.
7. Windows build/export workflow producing a distributable executable and required game files.

## Proposed technical direction

Evaluate a native-feeling desktop shell (Tauri or Electron) for the editor and Ren'Py as the generated-game runtime/build backend. Keep the editor's project format independent of the runtime so the authoring experience is not coupled to Ren'Py script syntax.

The final technology choice should be confirmed with a small technical prototype before substantial implementation.

## Suggested repository layout

```text
VVN/
  README.md
  docs/
    product-spec.md
    architecture.md
    project-format.md
  app/
    editor/
    runtime/
  examples/
  assets/
  build/
```

## Current status

Project initialized. No application code or executable has been created yet.

## Development rule

All files created for this application belong under this `VVN/` directory in the `vengrathdm/vengrathdm.github.io` repository. Do not place VVN files in the repository root or elsewhere.
