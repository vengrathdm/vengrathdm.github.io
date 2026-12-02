import { Delaunay } from "https://cdn.jsdelivr.net/npm/d3-delaunay@6.0.4/+esm";

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createSvgElement(name, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attributes).forEach(([key, value]) =>
    element.setAttribute(key, value),
  );
  return element;
}

function pathOf(points) {
  return `M${points.map((point) => point.join(",")).join("L")}Z`;
}

function fitText(group, text, x, y, maxWidth, maxLines, fontSize, className, letterSpacing = 0) {
  const element = createSvgElement("text", {
    x,
    y,
    class: className,
    "font-size": fontSize,
    "letter-spacing": letterSpacing,
  });
  const words = String(text || "").split(/\s+/);
  const charWidth = fontSize * (className === "cell-title" ? 0.54 : 0.62) + letterSpacing;
  const capacity = Math.max(5, Math.floor(maxWidth / charWidth));
  const lines = [];
  let line = "";

  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > capacity && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);

  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines && shown.length) {
    const last = shown[shown.length - 1];
    shown[shown.length - 1] = `${last.slice(0, Math.max(2, capacity - 1)).trim()}…`;
  }

  const lineHeight = fontSize * (className === "cell-title" ? 1.05 : 1.35);
  shown.forEach((part, index) => {
    const span = createSvgElement("tspan", {
      x,
      dy: index === 0 ? 0 : lineHeight,
    });
    span.textContent = part;
    element.append(span);
  });
  group.append(element);
  return shown.length * lineHeight;
}

export function createVoronoiWorld(
  items,
  width,
  height,
  rows,
  { viewport, prefetchPage, showPreview, hidePreview, openContextMenu },
) {
  const columns = Math.ceil(items.length / rows);
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const baseSites = items.map((record, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const random = seededRandom(93517 + index * 7919 + items.length * 31);
    const stagger = (row % 2 ? -0.13 : 0.13) * cellWidth;

    return [
      (column + 0.5) * cellWidth +
        stagger +
        (random() - 0.5) * cellWidth * 0.3,
      (row + 0.5) * cellHeight + (random() - 0.5) * cellHeight * 0.3,
      record,
      index,
    ];
  });

  // Ghost worlds preserve continuous Voronoi cells across the three visible copies.
  const sites = [];
  for (let copy = -1; copy <= 3; copy += 1) {
    for (const site of baseSites) {
      sites.push([site[0] + copy * width, site[1], site[2], copy, site[3]]);
    }
  }

  const totalWidth = width * 3;
  const delaunay = Delaunay.from(sites, (site) => site[0], (site) => site[1]);
  const voronoi = delaunay.voronoi([0, 0, totalWidth, height]);
  const svg = createSvgElement("svg", {
    width: totalWidth,
    height,
    viewBox: `0 0 ${totalWidth} ${height}`,
    role: "group",
    "aria-label": "Kolekcja wpisów Vengrath",
  });
  const defs = createSvgElement("defs");
  svg.append(defs);
  const imageObserver =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const image = entry.target;
              const source = image.dataset.imageSource;
              if (source) image.setAttribute("href", source);
              image.removeAttribute("data-image-source");
              observer.unobserve(image);
            });
          },
          { root: viewport, rootMargin: "0px 600px" },
        )
      : null;

  sites.forEach((site, index) => {
    const [, , record, copy, itemIndex] = site;
    if (copy < 0 || copy > 2) return;

    const polygon = voronoi.cellPolygon(index);
    if (!polygon || polygon.length < 3) return;

    const id = `h2-${copy}-${itemIndex}`;
    const path = pathOf(polygon);
    const clip = createSvgElement("clipPath", { id });
    clip.append(createSvgElement("path", { d: path }));
    defs.append(clip);

    const xs = polygon.map((point) => point[0]);
    const ys = polygon.map((point) => point[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const cellW = Math.max(...xs) - x;
    const cellH = Math.max(...ys) - y;
    const anchor = createSvgElement("a", {
      href: record.url,
      class: "cell",
      tabindex: copy === 1 ? "0" : "-1",
      "aria-label": `${record.title} — ${(record.tags || []).join(", ")}`,
    });
    if (copy !== 1) anchor.setAttribute("aria-hidden", "true");
    const image = createSvgElement("image", {
      x,
      y,
      width: cellW,
      height: cellH,
      preserveAspectRatio: "xMidYMid slice",
      "clip-path": `url(#${id})`,
      class: "cell-image",
      fetchpriority: copy === 1 ? "high" : "low",
      decoding: "async",
      loading: "lazy",
    });
    const imageSource = record.image || "";
    if (imageObserver) {
      image.dataset.imageSource = imageSource;
      imageObserver.observe(image);
    } else if (imageSource) {
      image.setAttribute("href", imageSource);
    }
    anchor.append(image, createSvgElement("path", { d: path, class: "cell-shade" }));

    const labels = createSvgElement("g", { "clip-path": `url(#${id})` });
    const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const safeWidth = Math.max(50, cellW * 0.72);
    const safeHeight = Math.max(34, cellH * 0.58);
    const titleSize = Math.max(
      12,
      Math.min(
        23,
        safeWidth / (Math.min(record.title.length, 18) * 0.57),
        safeHeight * 0.36,
      ),
    );
    const titleLines = fitText(
      labels,
      record.title,
      centerX,
      centerY - titleSize * 0.45,
      safeWidth,
      2,
      titleSize,
      "cell-title",
    );
    const categoryY = centerY + Math.max(14, titleLines * titleSize * 0.72) + 7;
    fitText(
      labels,
      (record.tags || []).join(" · "),
      centerX,
      categoryY,
      safeWidth,
      2,
      Math.max(7.5, Math.min(9.5, safeWidth / 24)),
      "cell-tag",
      0.3,
    );
    anchor.append(labels);

    anchor.addEventListener("pointerenter", () => {
      prefetchPage(record);
      showPreview(record);
    });
    anchor.addEventListener("pointerleave", hidePreview);
    anchor.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      openContextMenu(record, event.clientX, event.clientY, anchor);
    });
    anchor.addEventListener("focus", () => {
      prefetchPage(record);
      showPreview(record);
    });
    anchor.addEventListener("blur", hidePreview);
    svg.append(anchor);
  });

  return {
    svg,
    disconnectImageObserver() {
      imageObserver?.disconnect();
    },
  };
}
