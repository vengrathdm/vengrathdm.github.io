import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), ts = require("typescript");
const root = new URL("../src/", import.meta.url), temp = await mkdtemp(join(tmpdir(), "vnovel-playable-bundle-"));
async function compile(name) {
  const source = await readFile(new URL(name + ".ts", root), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
    .replaceAll('from "./project"', 'from "./project.mjs"')
    .replaceAll('from "./condition-engine"', 'from "./condition-engine.mjs"')
    .replaceAll('from "./zip-bundle"', 'from "./zip-bundle.mjs"');
  await writeFile(join(temp, name + ".mjs"), output);
}
await Promise.all(["condition-engine", "project", "zip-bundle", "playable-bundle"].map(compile));
const { createStoredZip } = await import(pathToFileURL(join(temp, "zip-bundle.mjs")));
const { readPlayableBundle } = await import(pathToFileURL(join(temp, "playable-bundle.mjs")));
const project = { schemaVersion: 1, projectId: "portable-1", name: "Portable Test", scenes: [{ id: "scene-1", name: "Opening", subscenes: [{ id: "sub-1", type: "dialogue", title: "Start", speaker: "Narrator", text: "Hello", musicMode: "keep", options: [] }] }], characters: [], variables: [], assets: [{ id: "image-1", name: "tiny.png", path: "asset://image-1", extension: "png", category: "background" }], connections: [] };
const media = new Uint8Array([137,80,78,71,13,10,26,10,0,1,2,3]);
function archive({ document = project, assets = [{ id: "image-1", name: "tiny.png", filename: "assets/image-1.png", mimeType: "image/png", size: media.length }], files = [{ name: "assets/image-1.png", data: media }] } = {}) {
  return createStoredZip([{ name: "project.json", data: new TextEncoder().encode(JSON.stringify(document)) }, { name: "manifest.json", data: new TextEncoder().encode(JSON.stringify({ format: "vnovel-maker-project", formatVersion: 1, assets })) }, ...files]);
}
test("opens a complete project bundle and exposes media blobs by original asset ID", async () => {
  const result = readPlayableBundle(archive());
  assert.equal(result.project.name, "Portable Test"); assert.equal(result.project.projectId, "portable-1");
  assert.equal(result.assets.get("image-1").type, "image/png");
  assert.deepEqual([...new Uint8Array(await result.assets.get("image-1").arrayBuffer())], [...media]);
});
test("assigns a stable identity to legacy projects without projectId", () => {
  const legacy = structuredClone(project); delete legacy.projectId; const bytes = archive({ document: legacy });
  const first = readPlayableBundle(bytes), second = readPlayableBundle(bytes);
  assert.match(first.project.projectId, /^bundle-[0-9a-f]{8}$/); assert.equal(first.project.projectId, second.project.projectId);
});
test("rejects malformed project documents and unsupported bundle metadata", () => {
  assert.throws(() => readPlayableBundle(archive({ document: { ...project, schemaVersion: 99 } })), /failed validation/);
  const bytes = createStoredZip([{ name: "project.json", data: new TextEncoder().encode("{}") }]);
  assert.throws(() => readPlayableBundle(bytes), /project.json and manifest.json/);
});
test("rejects missing, duplicate, mismatched, and size-corrupt media manifest entries", () => {
  assert.throws(() => readPlayableBundle(archive({ files: [] })), /missing media file/);
  const duplicate = [{ id: "image-1", name: "tiny.png", filename: "assets/one.png", size: media.length }, { id: "image-1", name: "tiny.png", filename: "assets/two.png", size: media.length }];
  assert.throws(() => readPlayableBundle(archive({ assets: duplicate, files: [{ name: "assets/one.png", data: media }, { name: "assets/two.png", data: media }] })), /duplicate asset/);
  assert.throws(() => readPlayableBundle(archive({ assets: [{ id: "other", name: "tiny.png", filename: "assets/image-1.png" }] })), /unknown, mismatched, or duplicate/);
  assert.throws(() => readPlayableBundle(archive({ assets: [{ id: "image-1", name: "tiny.png", filename: "assets/image-1.png", size: media.length + 1 }] })), /size mismatch/);
});
test("rejects unlisted files and unsafe media locations", () => {
  assert.throws(() => readPlayableBundle(archive({ files: [{ name: "assets/image-1.png", data: media }, { name: "README.txt", data: new Uint8Array([1]) }] })), /unlisted file/);
  assert.throws(() => readPlayableBundle(archive({ assets: [{ id: "image-1", name: "tiny.png", filename: "../tiny.png" }] })), /invalid entry/);
});
await rm(temp, { recursive: true, force: true });
