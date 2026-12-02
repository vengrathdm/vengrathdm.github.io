import fs from "node:fs";
import path from "node:path";

const REGISTRY_PATH = "core/data/site-pages.json";
const SITE_ORIGIN = "https://vengrath.invalid";
const ALLOWED_TYPES = new Set(["archive", "campaign", "tool", "wiki"]);
const ALLOWED_VISIBILITY = new Set(["hidden", "public"]);
const ALLOWED_LAYOUTS = new Set(["bespoke", "campaign-shell", "page-specific"]);

function addIssue(issues, recordIndex, id, field, code, message) {
  issues.push({
    file: REGISTRY_PATH,
    recordIndex,
    id: id || null,
    field,
    code,
    message,
  });
}

export function validateSitePages(siteRoot) {
  const issues = [];
  let records;

  try {
    records = JSON.parse(
      fs.readFileSync(path.join(siteRoot, REGISTRY_PATH), "utf8"),
    );
  } catch (error) {
    addIssue(issues, null, null, null, "invalid-json", error.message);
    return issues;
  }

  if (!Array.isArray(records)) {
    addIssue(issues, null, null, null, "invalid-root", "Expected the registry to contain an array of page records.");
    return issues;
  }

  const ids = new Map();
  const urls = new Map();

  records.forEach((record, index) => {
    const recordIndex = index + 1;
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      addIssue(issues, recordIndex, null, null, "invalid-record", "Expected a page record object.");
      return;
    }

    const id = typeof record.id === "string" ? record.id.trim() : "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      addIssue(issues, recordIndex, id, "id", "invalid-id", "Use a unique lowercase kebab-case ID.");
    } else if (ids.has(id)) {
      addIssue(issues, recordIndex, id, "id", "duplicate-id", `ID is also used by record ${ids.get(id)}.`);
    } else {
      ids.set(id, recordIndex);
    }

    if (typeof record.title !== "string" || !record.title.trim()) {
      addIssue(issues, recordIndex, id, "title", "missing-title", "Title must be a non-empty string.");
    }

    if (!ALLOWED_TYPES.has(record.type)) {
      addIssue(issues, recordIndex, id, "type", "invalid-type", `Expected one of: ${[...ALLOWED_TYPES].join(", ")}.`);
    }

    if (!ALLOWED_VISIBILITY.has(record.visibility)) {
      addIssue(issues, recordIndex, id, "visibility", "invalid-visibility", `Expected one of: ${[...ALLOWED_VISIBILITY].join(", ")}.`);
    }

    if (!ALLOWED_LAYOUTS.has(record.layout)) {
      addIssue(issues, recordIndex, id, "layout", "invalid-layout", `Expected one of: ${[...ALLOWED_LAYOUTS].join(", ")}.`);
    }

    if (typeof record.url !== "string" || !record.url.startsWith("/") || record.url.startsWith("//")) {
      addIssue(issues, recordIndex, id, "url", "invalid-url", "URL must be a site-root-relative path beginning with one slash.");
    } else {
      try {
        const parsedUrl = new URL(record.url, SITE_ORIGIN);
        const normalizedUrl = `${parsedUrl.pathname.replace(/\/+$/, "") || "/"}${parsedUrl.search}${parsedUrl.hash}`;
        if (urls.has(normalizedUrl)) {
          addIssue(issues, recordIndex, id, "url", "duplicate-url", `URL is also used by record ${urls.get(normalizedUrl)}.`);
        } else {
          urls.set(normalizedUrl, recordIndex);
        }
      } catch {
        addIssue(issues, recordIndex, id, "url", "invalid-url", "URL could not be parsed.");
      }
    }

    if (typeof record.image !== "string" || !record.image.trim() || !record.image.startsWith("/") || record.image.startsWith("//")) {
      addIssue(issues, recordIndex, id, "image", "invalid-image", "Image must be a non-empty site-root-relative path.");
    }

    if (!Array.isArray(record.tags)) {
      addIssue(issues, recordIndex, id, "tags", "invalid-tags", "Tags must be an array of strings.");
    } else {
      const tags = new Set();
      record.tags.forEach((tag, tagIndex) => {
        if (typeof tag !== "string" || !tag.trim()) {
          addIssue(issues, recordIndex, id, `tags[${tagIndex}]`, "invalid-tag", "Each tag must be a non-empty string.");
        } else if (tags.has(tag)) {
          addIssue(issues, recordIndex, id, `tags[${tagIndex}]`, "duplicate-tag", `Tag "${tag}" appears more than once.`);
        } else {
          tags.add(tag);
        }
      });
    }

    if (record.manifest !== undefined && record.manifest !== null) {
      if (typeof record.manifest !== "string" || !record.manifest.startsWith("/") || record.manifest.startsWith("//")) {
        addIssue(issues, recordIndex, id, "manifest", "invalid-manifest", "Manifest must be null or a site-root-relative path.");
      }
    }
  });

  return issues;
}
