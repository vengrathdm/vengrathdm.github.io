import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = await readFile(new URL("../src/zip-bundle.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 }
}).outputText;
const moduleUrl = "data:text/javascript;base64," + Buffer.from(compiled).toString("base64");
const { createStoredZip, readStoredZip } = await import(moduleUrl);
const encoder = new TextEncoder();

function locateAll(haystack, needle) {
  const found = [];
  let from = 0;
  while (true) {
    const index = Buffer.from(haystack).indexOf(Buffer.from(needle), from);
    if (index < 0) return found;
    found.push(index);
    from = index + 1;
  }
}

test("round-trips JSON, manifest, binary media and UTF-8 names", () => {
  const entries = [
    { name: "project.json", data: encoder.encode('{"name":"Sample"}') },
    { name: "manifest.json", data: encoder.encode('{"formatVersion":1}') },
    { name: "assets/背景.png", data: new Uint8Array([0, 1, 2, 255, 17]) }
  ];
  const parsed = readStoredZip(createStoredZip(entries));
  assert.equal(parsed.size, 3);
  for (const entry of entries) assert.deepEqual(parsed.get(entry.name), entry.data);
});

test("rejects CRC corruption", () => {
  const archive = createStoredZip([{ name: "assets/image.png", data: new Uint8Array([1, 2, 3, 4]) }]);
  const name = encoder.encode("assets/image.png");
  const nameOffset = locateAll(archive, name)[0];
  archive[nameOffset + name.length] = archive[nameOffset + name.length] ^ 0xff;
  assert.throws(() => readStoredZip(archive), /integrity check failed/);
});

test("rejects traversal paths when local and central headers agree", () => {
  const archive = createStoredZip([{ name: "assets/a.png", data: new Uint8Array([1]) }]);
  const safe = encoder.encode("assets/a.png");
  const unsafe = encoder.encode("../evil.txt!");
  assert.equal(safe.length, unsafe.length);
  const positions = locateAll(archive, safe);
  assert.equal(positions.length, 2);
  for (const position of positions) archive.set(unsafe, position);
  assert.throws(() => readStoredZip(archive), /Unsafe ZIP entry path/);
});

test("writer rejects duplicate normalized names and traversal", () => {
  assert.throws(() => createStoredZip([
    { name: "assets/a.png", data: new Uint8Array() },
    { name: "assets\\\\a.png", data: new Uint8Array() }
  ]), /Duplicate ZIP entry/);
  assert.throws(() => createStoredZip([{ name: "../escape.txt", data: new Uint8Array() }]), /Unsafe ZIP entry path/);
});

test("reader rejects compressed entries", () => {
  const archive = createStoredZip([{ name: "asset.bin", data: new Uint8Array([9]) }]);
  const central = locateAll(archive, new Uint8Array([0x50, 0x4b, 0x01, 0x02]))[0];
  new DataView(archive.buffer).setUint16(8, 8, true);
  new DataView(archive.buffer).setUint16(central + 10, 8, true);
  assert.throws(() => readStoredZip(archive), /Unsupported or malformed ZIP entry/);
});

test("reader rejects local/central filename mismatch", () => {
  const archive = createStoredZip([{ name: "assets/a.png", data: new Uint8Array([1]) }]);
  const safe = encoder.encode("assets/a.png");
  const changed = encoder.encode("assets/b.png");
  const localName = locateAll(archive, safe)[0];
  archive.set(changed, localName);
  assert.throws(() => readStoredZip(archive), /names do not match/);
});

test("reader rejects truncated and inconsistent central directories", () => {
  const archive = createStoredZip([{ name: "project.json", data: encoder.encode("{}") }]);
  assert.throws(() => readStoredZip(archive.slice(0, 12)), /not a valid project ZIP/);
  const broken = archive.slice();
  new DataView(broken.buffer).setUint16(broken.length - 14, 2, true);
  new DataView(broken.buffer).setUint16(broken.length - 12, 2, true);
  assert.throws(() => readStoredZip(broken), /central directory entry count or size is inconsistent|Invalid ZIP directory entry/);
});

test("writer rejects duplicate entry names", () => {
  assert.throws(() => createStoredZip([
    { name: "project.json", data: new Uint8Array() },
    { name: "project.json", data: new Uint8Array() }
  ]), /Duplicate ZIP entry/);
});
