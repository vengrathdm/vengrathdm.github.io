import { validateProject } from "./project";
import type { VNovelProject } from "./types";
import { readStoredZip } from "./zip-bundle";
export interface PlayableBundle { project: VNovelProject; assets: Map<string, Blob>; }
interface BundleManifest { format?: string; formatVersion?: number; assets?: Array<{ id: string; name: string; filename: string; mimeType?: string; size?: number }>; }
function stableProjectId(bytes: Uint8Array): string {
  let hash = 2166136261;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
  return `bundle-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}
/** Validates and opens a complete project ZIP directly in memory for portable playback. */
export function readPlayableBundle(bytes: Uint8Array): PlayableBundle {
  const entries = readStoredZip(bytes);
  const projectBytes = entries.get("project.json"), manifestBytes = entries.get("manifest.json");
  if (!projectBytes || !manifestBytes) throw new Error("Playable bundle must contain project.json and manifest.json");
  let parsed: unknown, manifest: BundleManifest;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(projectBytes));
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes)) as BundleManifest;
  } catch { throw new Error("Playable bundle contains invalid JSON metadata"); }
  const validation = validateProject(parsed);
  if (!validation.ok) throw new Error(`Playable project failed validation: ${validation.error}`);
  const project = validation.project;
  if (manifest.format !== "vnovel-maker-project" || manifest.formatVersion !== 1 || !Array.isArray(manifest.assets)) throw new Error("Unsupported VNovel playable bundle format");
  const expected = new Map(project.assets.map(asset => [asset.id, asset]));
  if (expected.size !== project.assets.length) throw new Error("Project contains duplicate asset IDs");
  const manifestIds = new Set<string>();
  for (const item of manifest.assets) {
    if (item && typeof item.id === "string") {
      if (manifestIds.has(item.id)) throw new Error(`Bundle media manifest contains duplicate asset ID: ${item.id}`);
      manifestIds.add(item.id);
    }
  }
  if (manifest.assets.length !== expected.size) throw new Error("Bundle media manifest does not match the project asset count");
  const assets = new Map<string, Blob>(), filenames = new Set<string>();
  for (const item of manifest.assets) {
    if (!item || typeof item.id !== "string" || typeof item.name !== "string" || typeof item.filename !== "string" ||
        !item.filename.startsWith("assets/") || item.filename.slice(7).includes("/") ||
        (item.mimeType !== undefined && typeof item.mimeType !== "string") ||
        (item.size !== undefined && (!Number.isSafeInteger(item.size) || item.size < 0))) throw new Error("Bundle media manifest contains an invalid entry");
    const asset = expected.get(item.id);
    if (!asset || asset.name !== item.name || assets.has(item.id)) throw new Error(`Bundle media manifest has an unknown, mismatched, or duplicate asset: ${item.name}`);
    if (filenames.has(item.filename)) throw new Error(`Bundle reuses a media filename: ${item.filename}`);
    filenames.add(item.filename);
    const data = entries.get(item.filename);
    if (!data) throw new Error(`Playable bundle is missing media file: ${item.name}`);
    if (item.size !== undefined && item.size !== data.length) throw new Error(`Media size mismatch: ${item.name}`);
    assets.set(item.id, new Blob([data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer], { type: item.mimeType || "application/octet-stream" }));
  }
  for (const filename of entries.keys()) if (filename !== "project.json" && filename !== "manifest.json" && !filenames.has(filename)) throw new Error(`Playable bundle contains an unlisted file: ${filename}`);
  if (!project.projectId) project.projectId = stableProjectId(bytes);
  return { project, assets };
}
