# VVN Studio — desktop editor prototype

This folder contains the first runnable application foundation for VVN Studio. It is a Windows desktop app shell built with Tauri 2 and a Vite frontend.

## Implemented in this prototype

- Desktop application shell and dark editor interface.
- Story node list with dialogue, player-choice, and ending node types.
- Editing speaker names and dialogue text.
- Branch destinations for dialogue and individual choice options.
- A playable text-only preview that follows story branches.
- Basic story validation.
- Scene records with image-background and music asset selectors.
- Character records with sprite selection.
- Import of image and audio assets.
- Save a portable `.vvn.json` project file, including imported asset data.
- Open a previously saved `.vvn.json` project.
- A sample branching story.

## Not implemented yet

This is an early prototype, not the completed MVP. In particular:

- The story editor is currently a simple ordered node list, not the final drag-and-drop node graph.
- Scene backgrounds and character sprites are selectable but are not yet composed into the game preview.
- Audio import and assignment exist, but audio playback and voiceover timing are not implemented.
- Project files are saved and opened through JSON file downloads/file selection; native project-folder management and autosave are not implemented.
- The Windows game export pipeline is not implemented. The current build script only builds the VVN editor executable.
- A signed installer and application icon are not configured yet.

## Build the desktop editor on Windows

Requirements:
- Windows 10 or 11, 64-bit.
- Node.js 22 or newer.
- Rust stable via rustup.
- Microsoft C++ Build Tools / Visual Studio Build Tools with the Desktop development with C++ workload.
- WebView2 Runtime (normally present on supported Windows 10/11 installations).

Open PowerShell in this folder and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\build-windows.ps1
```

The executable is expected at:

```text
src-tauri\target\release\vvn-studio.exe
```

For frontend-only development:

```powershell
npm install
npm run dev
```

To run the desktop shell in development mode:

```powershell
npm run tauri -- dev
```

## Important distinction

Building `vvn-studio.exe` creates the **editor application**. It does not create an EXE for a visual novel authored inside the editor. The game runtime integration and distributable game compiler remain future milestones.

## Project boundary

All VVN application files must remain under the repository's `VVN/` directory.
