const PREFETCH_LIMIT = 4;
const PREFETCH_ORIGINS = new Set([
  location.origin,
  "https://cdn.jsdelivr.net",
  "https://fonts.googleapis.com",
  "https://fonts.gstatic.com",
]);

export function createPagePrefetcher() {
  const prefetchedPages = new Set();
  const prefetchedAssets = new Set();
  const inspectedStylesheets = new Set();
  const queue = [];
  let activePrefetches = 0;

  function schedule(task) {
    queue.push(task);
    drainQueue();
  }

  function drainQueue() {
    while (activePrefetches < PREFETCH_LIMIT && queue.length) {
      const task = queue.shift();
      activePrefetches += 1;
      Promise.resolve()
        .then(task)
        .catch(() => {})
        .finally(() => {
          activePrefetches -= 1;
          drainQueue();
        });
    }
  }

  function allowedUrl(value, base = location.href) {
    try {
      const url = new URL(value, base);
      return /^https?:$/.test(url.protocol) && PREFETCH_ORIGINS.has(url.origin)
        ? url
        : null;
    } catch {
      return null;
    }
  }

  function prefetchAsset(value, as, base = location.href, priority = "low") {
    const url = allowedUrl(value, base);
    if (!url || prefetchedAssets.has(url.href)) return null;

    prefetchedAssets.add(url.href);
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url.href;
    link.as = as;
    link.fetchPriority = priority;
    if (as === "font") link.crossOrigin = "anonymous";
    document.head.append(link);
    return url.href;
  }

  function preloadModule(value, base = location.href) {
    const url = allowedUrl(value, base);
    if (!url || prefetchedAssets.has(url.href)) return;

    prefetchedAssets.add(url.href);
    const link = document.createElement("link");
    link.rel = "modulepreload";
    link.href = url.href;
    link.crossOrigin = url.origin === location.origin ? "same-origin" : "anonymous";
    link.fetchPriority = "low";
    document.head.append(link);
  }

  function inspectCssResources(css, base) {
    const imports = [...css.matchAll(/@import\s+(?:url\()?['"]?([^'")\s;]+)['"]?\)?/gi)]
      .map((match) => match[1]);
    const fonts = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)]
      .map((match) => match[2])
      .filter((url) => /\.(?:woff2?|ttf|otf)(?:[?#]|$)/i.test(url));

    imports.slice(0, 2).forEach((value) => {
      const url = allowedUrl(value, base);
      if (url) inspectStylesheet(url.href);
    });
    fonts.slice(0, 6).forEach((value) => prefetchAsset(value, "font", base));
  }

  async function inspectStylesheet(href) {
    const url = allowedUrl(href);
    if (!url || inspectedStylesheets.has(url.href)) return;

    inspectedStylesheets.add(url.href);
    schedule(async () => {
      try {
        const response = await fetch(url.href, {
          mode: "cors",
          credentials: url.origin === location.origin ? "same-origin" : "omit",
        });
        if (response.ok) inspectCssResources(await response.text(), url.href);
      } catch {}
    });
  }

  function prefetchDocumentAssets(doc, pageUrl) {
    const styles = [...doc.querySelectorAll('link[rel~="stylesheet"][href]')]
      .map((element) => element.href)
      .slice(0, 4);
    styles.forEach((href) => {
      const url = prefetchAsset(href, "style", pageUrl);
      if (url) inspectStylesheet(url);
    });

    const modules = [...doc.querySelectorAll('script[type="module"][src]')]
      .map((element) => element.src)
      .slice(0, 4);
    modules.forEach((src) => preloadModule(src, pageUrl));

    const scripts = [...doc.querySelectorAll('script[src]:not([type="module"])')]
      .map((element) => element.src)
      .slice(0, 3);
    scripts.forEach((src) => prefetchAsset(src, "script", pageUrl));

    const images = [];
    doc
      .querySelectorAll("img[src], img[srcset], source[srcset], meta[property='og:image'][content]")
      .forEach((element) => {
        const source =
          element.getAttribute("src") ||
          element.getAttribute("content") ||
          element
            .getAttribute("srcset")
            ?.split(",")[0]
            ?.trim()
            .split(/\s+/)[0];
        if (source) images.push(new URL(source, pageUrl).href);
      });

    doc.querySelectorAll("[style]").forEach((element) => {
      for (const match of element
        .getAttribute("style")
        .matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) {
        images.push(new URL(match[2], pageUrl).href);
      }
    });

    [...new Set(images)]
      .slice(0, 6)
      .forEach((src) => prefetchAsset(src, "image", pageUrl));
    doc.querySelectorAll("style").forEach((element) =>
      inspectCssResources(element.textContent, pageUrl),
    );
  }

  async function prefetchPage(record) {
    if (!record?.url) return;
    const url = allowedUrl(record.url);
    if (!url || url.origin !== location.origin || prefetchedPages.has(url.href)) return;

    prefetchedPages.add(url.href);
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url.href;
    link.as = "document";
    link.fetchPriority = "low";
    document.head.append(link);

    schedule(async () => {
      try {
        const response = await fetch(url.href, { credentials: "same-origin" });
        if (!response.ok) return;
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        prefetchDocumentAssets(doc, url.href);
      } catch (error) {
        console.debug("Page asset prefetch skipped", url.href, error);
      }
    });
  }

  return prefetchPage;
}
