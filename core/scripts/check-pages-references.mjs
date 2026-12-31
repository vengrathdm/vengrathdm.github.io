import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const externalReference = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;
const dynamicReference = /(?:\$\{|\{\{|\+\s*[\w$]|[\w$]\s*\+)/;

function listFiles(root, directory = root) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(root, absolutePath) : [
      path.relative(root, absolutePath).split(path.sep).join("/"),
    ];
  });
}

function localPath(value) {
  const clean = value.trim().replaceAll("&amp;", "&");
  if (
    !clean ||
    clean.startsWith("#") ||
    clean.startsWith("?") ||
    /^var\(/i.test(clean) ||
    externalReference.test(clean) ||
    dynamicReference.test(clean)
  ) {
    return null;
  }

  try {
    return decodeURIComponent(clean.split(/[?#]/, 1)[0]).replaceAll("\\", "/");
  } catch {
    return null;
  }
}

export function checkPagesReferences(siteRoot) {
  const files = listFiles(siteRoot);
  const exactFiles = new Set(files);
  const caseInsensitiveFiles = new Map(
    files.map((file) => [file.toLocaleLowerCase("en-US"), file]),
  );
  const errors = [];

  function readJson(file, kind) {
    try {
      return JSON.parse(fs.readFileSync(path.join(siteRoot, file), "utf8"));
    } catch (error) {
      errors.push({
        fromFile: file,
        kind,
        value: file,
        reason: `invalid JSON: ${error.message}`,
      });
      return null;
    }
  }

  function resolve(value, baseFile, fromFile, kind) {
    const clean = localPath(value);
    if (clean === null) return null;

    const target = clean === "/"
      ? ""
      : clean.startsWith("/")
      ? path.posix.normalize(clean.slice(1))
      : path.posix.normalize(path.posix.join(path.posix.dirname(baseFile), clean));
    if (target === ".." || target.startsWith("../")) {
      errors.push({ fromFile, kind, value, reason: "path escapes the Pages artifact" });
      return null;
    }

    const candidates = target ? [target] : ["index.html"];
    if (clean.endsWith("/")) candidates.unshift(`${target.replace(/\/$/, "")}/index.html`);
    else if (!path.posix.extname(target)) {
      candidates.push(`${target}/index.html`, `${target}.html`);
    }

    const exact = candidates.find((candidate) => exactFiles.has(candidate));
    if (exact) return exact;

    const caseMismatch = candidates
      .map((candidate) => caseInsensitiveFiles.get(candidate.toLocaleLowerCase("en-US")))
      .find(Boolean);
    errors.push({
      fromFile,
      kind,
      value,
      reason: caseMismatch
        ? `case mismatch; found ${caseMismatch}`
        : "target file does not exist",
    });
    return null;
  }

  function inspectCss(css, baseFile, fromFile) {
    for (const match of css.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)) {
      resolve(match[2], baseFile, fromFile, "CSS URL");
    }
    for (const match of css.matchAll(/@import\s+(?:url\()?\s*(["'])(.*?)\1/gi)) {
      resolve(match[2], baseFile, fromFile, "CSS import");
    }
  }

  function inspectHtml(html, pageFile) {
    const scripts = [];
    for (const tag of html.matchAll(/<([a-z][\w:-]*)\b[^>]*>/gi)) {
      const tagName = tag[1].toLowerCase();
      const attributes = new Map();
      for (const attribute of tag[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gi)) {
        attributes.set(attribute[1].toLowerCase(), attribute[3]);
      }

      for (const name of ["href", "src", "poster", "data"]) {
        const value = attributes.get(name);
        if (!value) continue;
        const target = resolve(value, pageFile, pageFile, `HTML ${name}`);
        if (name === "src" && tagName === "script" && target?.match(/\.(?:m?js)$/i)) {
          scripts.push(target);
        }
      }

      if (attributes.has("srcset")) {
        for (const candidate of attributes.get("srcset").split(",")) {
          resolve(candidate.trim().split(/\s+/)[0], pageFile, pageFile, "HTML srcset");
        }
      }
      if (attributes.has("style")) {
        inspectCss(attributes.get("style"), pageFile, pageFile);
      }
    }

    for (const style of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
      inspectCss(style[1], pageFile, pageFile);
    }
    for (const script of html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      inspectFetches(script[1], pageFile, pageFile);
    }
    return scripts;
  }

  const inspectedScripts = new Set();
  function inspectScriptGraph(scriptFile, pageFile) {
    const key = `${pageFile}\0${scriptFile}`;
    if (inspectedScripts.has(key)) return;
    inspectedScripts.add(key);

    const source = fs.readFileSync(path.join(siteRoot, scriptFile), "utf8");
    inspectFetches(source, pageFile, scriptFile);

    for (const match of source.matchAll(/\b(?:from\s*|import\s*\()\s*(["'])([^"']+)\1|\bimport\s+(["'])([^"']+)\3/g)) {
      const specifier = match[2] || match[4];
      if (!specifier || (!specifier.startsWith("./") && !specifier.startsWith("../") && !specifier.startsWith("/"))) {
        continue;
      }

      const importedFile = resolve(specifier, scriptFile, scriptFile, "JavaScript import");
      if (importedFile?.match(/\.(?:m?js)$/i)) inspectScriptGraph(importedFile, pageFile);
    }
  }

  function inspectFetches(source, pageFile, fromFile) {
    for (const match of source.matchAll(/\bfetch\(\s*(["'])([^"']+)\1/g)) {
      resolve(match[2], pageFile, fromFile, "fetch URL");
    }
  }

  function inspectCampaignJsonAssets(value, pageFile, jsonFile, key = "") {
    if (Array.isArray(value)) {
      value.forEach((item) => inspectCampaignJsonAssets(item, pageFile, jsonFile, key));
      return;
    }
    if (!value || typeof value !== "object") {
      if (
        typeof value === "string" &&
        /^(?:image|.*image|portrait|.*audio(?:url|src)?|video(?:url|src)?|src|poster|thumbnail|cover|icon|dataurl|asset|file|path)$/i.test(key)
      ) {
        resolve(value, pageFile, jsonFile, `campaign JSON ${key}`);
      }
      return;
    }
    for (const [childKey, childValue] of Object.entries(value)) {
      inspectCampaignJsonAssets(childValue, pageFile, jsonFile, childKey);
    }
  }

  for (const file of files) {
    const extension = path.posix.extname(file).toLowerCase();
    if (extension === ".css") {
      inspectCss(fs.readFileSync(path.join(siteRoot, file), "utf8"), file, file);
    }
  }

  const htmlFiles = files.filter((file) => path.posix.extname(file).toLowerCase() === ".html");
  for (const pageFile of htmlFiles) {
    const html = fs.readFileSync(path.join(siteRoot, pageFile), "utf8");
    inspectHtml(html, pageFile).forEach((scriptFile) => inspectScriptGraph(scriptFile, pageFile));
  }

  for (const file of files) {
    if (file === "core/data/site-pages.json") {
      const records = readJson(file, "page registry JSON");
      if (!Array.isArray(records)) continue;
      records.forEach((record, index) => {
        if (!record || typeof record !== "object" || Array.isArray(record)) return;
        if (record.url) resolve(record.url, file, `${file} record ${index + 1}`, "page registry URL");
        if (record.image) resolve(record.image, file, `${file} record ${index + 1}`, "page registry image");
        if (record.manifest) resolve(record.manifest, file, `${file} record ${index + 1}`, "page registry manifest");

        if (record.type !== "campaign" || !record.manifest) return;
        const manifestFile = resolve(record.manifest, file, `${file} record ${index + 1}`, "campaign manifest");
        if (!manifestFile) return;
        const manifest = readJson(manifestFile, "campaign manifest JSON");
        if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return;
        const pageFile = `${path.posix.dirname(manifestFile)}/index.html`;
        for (const field of ["theme", "content"]) {
          if (typeof manifest[field] !== "string") continue;
          const jsonFile = resolve(manifest[field], manifestFile, manifestFile, `campaign manifest ${field}`);
          if (!jsonFile || !jsonFile.endsWith(".json")) continue;
          const data = readJson(jsonFile, `campaign ${field} JSON`);
          if (data !== null) inspectCampaignJsonAssets(data, pageFile, jsonFile);
        }
      });
    }

    if (file.endsWith("/config/map.json")) {
      const config = readJson(file, "map configuration JSON");
      if (!config || typeof config !== "object" || Array.isArray(config)) continue;
      const pageFile = `${path.posix.dirname(path.posix.dirname(file))}/index.html`;
      if (config.image) resolve(config.image, pageFile, file, "map image");
      if (config.dataUrl) resolve(config.dataUrl, pageFile, file, "map data URL");
    }
  }

  return errors;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  const siteRoot = path.resolve(process.argv[2] || "dist");
  const errors = checkPagesReferences(siteRoot);
  if (errors.length) {
    console.error(`Found ${errors.length} broken local reference(s) in ${siteRoot}:`);
    errors.forEach(({ fromFile, kind, value, reason }) => {
      console.error(`- ${fromFile}: ${kind} "${value}" — ${reason}`);
    });
    process.exitCode = 1;
  } else {
    console.log(`All local references resolve in ${siteRoot}.`);
  }
}
