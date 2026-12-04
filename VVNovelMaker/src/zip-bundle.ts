const UTF8 = new TextEncoder();
const DECODER = new TextDecoder();
const MAX_ARCHIVE_BYTES = 512 * 1024 * 1024;
const MAX_ENTRIES = 10000;

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function safeName(name: string): string {
  const normalized = name.replace(/\\/g, "/");
  if (!normalized || normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized) ||
      normalized.split("/").some(part => part === ".." || part === "." || part === "")) {
    throw new Error(`Unsafe ZIP entry path: ${name}`);
  }
  return normalized;
}
function join(parts: Uint8Array[]): Uint8Array {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
export interface ZipEntry { name: string; data: Uint8Array; }
export function createStoredZip(entries: ZipEntry[]): Uint8Array {
  if (entries.length > MAX_ENTRIES) throw new Error("Too many files in project bundle");
  const names = new Set<string>();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = safeName(entry.name);
    if (names.has(name)) throw new Error(`Duplicate ZIP entry: ${name}`);
    names.add(name);
    const nameBytes = UTF8.encode(name);
    if (nameBytes.length > 65535 || entry.data.length > 0xffffffff) throw new Error("Project bundle entry exceeds ZIP limits");
    const crc = crc32(entry.data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true); lv.setUint32(14, crc, true);
    lv.setUint32(18, entry.data.length, true); lv.setUint32(22, entry.data.length, true);
    lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true); local.set(nameBytes, 30);
    localParts.push(local, entry.data);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, entry.data.length, true); cv.setUint32(24, entry.data.length, true);
    cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true); central.set(nameBytes, 46); centralParts.push(central);
    offset += local.length + entry.data.length;
  }
  const centralDirectory = join(centralParts);
  if (offset > 0xffffffff || centralDirectory.length > 0xffffffff) throw new Error("Project bundle exceeds classic ZIP size limits");
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirectory.length, true); ev.setUint32(16, offset, true);
  return join([...localParts, centralDirectory, end]);
}
export function readStoredZip(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length > MAX_ARCHIVE_BYTES) throw new Error("Project ZIP is larger than the 512 MB import limit");
  if (bytes.length < 22) throw new Error("This file is not a valid project ZIP");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minEnd = Math.max(0, bytes.length - 65557);
  let endOffset = -1;
  for (let i = bytes.length - 22; i >= minEnd; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { endOffset = i; break; }
  }
  if (endOffset < 0) throw new Error("ZIP end directory was not found");
  const diskNumber = view.getUint16(endOffset + 4, true);
  const centralDisk = view.getUint16(endOffset + 6, true);
  const diskCount = view.getUint16(endOffset + 8, true);
  const count = view.getUint16(endOffset + 10, true);
  const centralSize = view.getUint32(endOffset + 12, true);
  const centralOffset = view.getUint32(endOffset + 16, true);
  const commentLength = view.getUint16(endOffset + 20, true);
  if (endOffset + 22 + commentLength !== bytes.length) throw new Error("Invalid ZIP end directory comment length");
  if (diskNumber !== 0 || centralDisk !== 0 || diskCount !== count) throw new Error("Multi-disk ZIP archives are not supported");
  if (count === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) throw new Error("ZIP64 archives are not supported");
  if (count > MAX_ENTRIES || centralOffset + centralSize !== endOffset) throw new Error("Invalid ZIP directory bounds");
  const result = new Map<string, Uint8Array>();
  let cursor = centralOffset;
  let totalUncompressed = 0;
  const localRanges: Array<{ start: number; end: number }> = [];
  for (let index = 0; index < count; index++) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) throw new Error("Invalid ZIP directory entry");
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const crc = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const entryEnd = cursor + 46 + nameLength + extraLength + commentLength;
    if (entryEnd > centralOffset + centralSize || (flags & 1) !== 0 || (flags & 8) !== 0 || method !== 0 || compressedSize !== uncompressedSize || compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error("Unsupported or malformed ZIP entry (only unencrypted, uncompressed ZIP bundles are supported)");
    }
    let decodedName: string;
    try { decodedName = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength)); }
    catch { throw new Error("ZIP entry name is not valid UTF-8"); }
    const name = safeName(decodedName);
    if (result.has(name)) throw new Error(`Duplicate ZIP entry: ${name}`);
    if (localOffset + 30 > centralOffset || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error("Invalid ZIP local file header");
    const localFlags = view.getUint16(localOffset + 6, true);
    const localMethod = view.getUint16(localOffset + 8, true);
    const localCrc = view.getUint32(localOffset + 14, true);
    const localCompressedSize = view.getUint32(localOffset + 18, true);
    const localUncompressedSize = view.getUint32(localOffset + 22, true);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const localHeaderEnd = localOffset + 30 + localNameLength + localExtraLength;
    if (localHeaderEnd > centralOffset || localFlags !== flags || localMethod !== method || localCrc !== crc || localCompressedSize !== compressedSize || localUncompressedSize !== uncompressedSize) {
      throw new Error("ZIP local and central file headers do not match");
    }
    let localName: string;
    try { localName = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLength)); }
    catch { throw new Error("ZIP local entry name is not valid UTF-8"); }
    if (localName !== name) throw new Error("ZIP local and central entry names do not match");
    const dataStart = localHeaderEnd;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > centralOffset) throw new Error("ZIP entry data overlaps the directory");
    localRanges.push({ start: localOffset, end: dataEnd });
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_ARCHIVE_BYTES) throw new Error("Project ZIP expands beyond the 512 MB import limit");
    const data = bytes.slice(dataStart, dataEnd);
    if (crc32(data) !== crc) throw new Error(`ZIP integrity check failed for ${name}`);
    if (!name.endsWith("/")) result.set(name, data);
    cursor = entryEnd;
  }
  if (cursor !== centralOffset + centralSize) throw new Error("ZIP central directory entry count or size is inconsistent");
  localRanges.sort((a, b) => a.start - b.start);
  for (let index = 1; index < localRanges.length; index++) {
    if (localRanges[index - 1].end > localRanges[index].start) throw new Error("ZIP local file records overlap");
  }
  return result;
}
