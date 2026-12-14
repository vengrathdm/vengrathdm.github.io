const STANDALONE_PAGES = [
  {
    id: "irensberg",
    title: "Irensberg",
    url: "/irensberg/",
    group: "Kampanie ukryte",
    description: "Kampania z własną mapą i siecią powiązań poza głównym widokiem Voronoi.",
    tags: ["Kampania", "Mapa", "Notatki"],
    image: null
  },
  {
    id: "echtra-lore",
    title: "Echtra Lore",
    url: "/echtra-lore/",
    group: "Wiki i Lore",
    description: "Zbiór artykułów opisujących świat, tradycje i regiony Irgaeli.",
    tags: ["Wiki", "Lore", "Irgaela"],
    image: null
  },
  {
    id: "couple-app",
    title: "CoupleApp",
    url: "/CoupleApp/",
    group: "Aplikacje i Eksperymenty",
    description: "Dedykowana aplikacja webowa w repozytorium.",
    tags: ["Aplikacja"],
    image: null
  },
  {
    id: "vvnovel-maker",
    title: "VVNovelMaker",
    url: "/VVNovelMaker/",
    group: "Aplikacje i Eksperymenty",
    description: "Narzędzie do tworzenia i odtwarzania powieści wizualnych.",
    tags: ["Narzędzie", "Aplikacja"],
    image: null
  },
  {
    id: "experiments-uiux",
    title: "Eksperymenty UI/UX (galeria makiet)",
    url: "/experiments/UIUX/",
    group: "Aplikacje i Eksperymenty",
    description: "Zestaw eksperymentalnych kierunków wizualnych dla stron kampanii.",
    tags: ["Eksperymenty", "UI/UX"],
    image: null
  },
  {
    id: "experiments-1",
    title: "Eksperyment 1",
    url: "/experiments/experiment1/",
    group: "Aplikacje i Eksperymenty",
    description: "Wczesny prototyp układu graficznego w katalogu eksperymentów.",
    tags: ["Eksperymenty"],
    image: null
  },
  {
    id: "experiments-2",
    title: "Eksperyment 2",
    url: "/experiments/experiment2/",
    group: "Aplikacje i Eksperymenty",
    description: "Drugi prototyp eksperymentalny układu strony.",
    tags: ["Eksperymenty"],
    image: null
  },
  {
    id: "vengrath-ui-bare",
    title: "Vengrath UI · Bare Library",
    url: "/vengrath-ui/bare-library.html",
    group: "Aplikacje i Eksperymenty",
    description: "Bazowy przegląd stylów i elementów interfejsu Vengrath UI.",
    tags: ["UI", "Biblioteka"],
    image: null
  },
  {
    id: "vengrath-ui-components",
    title: "Vengrath UI · Demo komponentów",
    url: "/vengrath-ui/demo/components.html",
    group: "Aplikacje i Eksperymenty",
    description: "Interaktywna prezentacja komponentów zestawu Vengrath UI.",
    tags: ["UI", "Komponenty"],
    image: null
  }
];

const GROUP_ORDER = [
  "Kampanie ukryte",
  "Wiki i Lore",
  "Aplikacje i Eksperymenty"
];

const $ = (sel) => document.querySelector(sel);
const $all = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const escapeHtml = (val) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function classifyRecord(record) {
  if (record.type === "wiki") return "Wiki i Lore";
  if (record.type === "tool" || record.type === "archive") return "Aplikacje i Eksperymenty";
  return "Kampanie ukryte";
}

function describeRecord(record) {
  const tags = Array.isArray(record.tags) ? record.tags : [];
  if (record.type === "wiki") return "Kompendium wiedzy i hasła świata dostępne pod bezpośrednim linkiem.";
  if (tags.includes("W przygotowaniu")) return "Ukryta kampania w przygotowaniu, niewidoczna jeszcze na głównej mapie Voronoi.";
  return "Strona kampanii ukryta przed publiczną mapą Voronoi.";
}

function renderCard(item) {
  const thumb = item.image
    ? `<img class="page-btn__thumb" src="${escapeHtml(item.image)}" alt="" loading="lazy" />`
    : "";
  const tagsHtml = (item.tags || [])
    .map((t) => `<span class="page-btn__tag">${escapeHtml(t)}</span>`)
    .join("");

  return `
    <a class="page-btn" href="${escapeHtml(item.url)}">
      <div>
        <div class="page-btn__top">
          ${thumb}
          <div class="page-btn__head">
            <span class="page-btn__group">${escapeHtml(item.group)}</span>
            <h3 class="page-btn__title">${escapeHtml(item.title)}</h3>
          </div>
        </div>
        ${item.description ? `<p class="page-btn__desc">${escapeHtml(item.description)}</p>` : ""}
      </div>
      ${tagsHtml ? `<div class="page-btn__tags">${tagsHtml}</div>` : ""}
      <div class="page-btn__foot">
        <span class="page-btn__url">${escapeHtml(item.url)}</span>
        <span class="page-btn__cta">Otwórz →</span>
      </div>
    </a>`;
}

(async function init() {
  let registry = [];
  try {
    const res = await fetch("/core/data/site-pages.json", { cache: "no-store" });
    if (res.ok) registry = await res.json();
  } catch (err) {
    console.warn("Nie udało się pobrać rejestru site-pages.json:", err);
  }

  // Dokładnie ten sam warunek co home.js / catalog.js dla kart Voronoi na stronie głównej
  const publicVoronoiUrls = new Set(
    registry
      .filter(
        (r) =>
          r.visibility !== "hidden" &&
          typeof r.url === "string" &&
          r.url.startsWith("/") &&
          !r.url.startsWith("//") &&
          typeof r.title === "string" &&
          typeof r.image === "string"
      )
      .map((r) => r.url)
  );

  const registryNonVoronoi = registry
    .filter(
      (r) =>
        typeof r.url === "string" &&
        r.url !== "/draft-templates/" &&
        !publicVoronoiUrls.has(r.url)
    )
    .map((r) => ({
      id: r.id,
      title: r.title || r.url,
      url: r.url,
      group: classifyRecord(r),
      description: describeRecord(r),
      tags: Array.isArray(r.tags) ? r.tags : [],
      image: r.image || null
    }));

  const seenUrls = new Set(registryNonVoronoi.map((x) => x.url));
  const standaloneNonVoronoi = STANDALONE_PAGES.filter(
    (item) => !publicVoronoiUrls.has(item.url) && !seenUrls.has(item.url)
  );

  const allItems = [...registryNonVoronoi, ...standaloneNonVoronoi].sort((a, b) => {
    const gDiff = GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
    if (gDiff !== 0) return gDiff;
    return a.title.localeCompare(b.title, "pl");
  });

  const gridEl = $("#pagesGrid");
  const countEl = $("#pageCount");
  const searchEl = $("#pageSearch");
  const filterHost = $("#categoryFilters");
  const emptyEl = $("#emptyState");
  const resetBtn = $("#resetFilters");

  let activeCat = "Wszystkie";
  let query = "";

  function draw() {
    const q = query.trim().toLocaleLowerCase("pl");
    const filtered = allItems.filter((item) => {
      if (activeCat !== "Wszystkie" && item.group !== activeCat) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.url} ${item.description || ""} ${(item.tags || []).join(" ")}`.toLocaleLowerCase("pl");
      return hay.includes(q);
    });

    if (countEl) {
      countEl.textContent =
        filtered.length === allItems.length
          ? `${allItems.length} stron`
          : `${filtered.length} z ${allItems.length} stron`;
    }

    if (emptyEl) emptyEl.hidden = filtered.length > 0;
    if (!gridEl) return;

    if (filtered.length === 0) {
      gridEl.innerHTML = "";
      return;
    }

    const groupsToShow =
      activeCat === "Wszystkie"
        ? GROUP_ORDER.filter((g) => filtered.some((item) => item.group === g))
        : [activeCat];

    gridEl.innerHTML = groupsToShow
      .map((group) => {
        const list = filtered.filter((item) => item.group === group);
        return `
          <section class="group-block" aria-label="${escapeHtml(group)}">
            <div class="group-block__head">
              <h2 class="group-block__title">${escapeHtml(group)}</h2>
              <span class="group-block__count">${list.length}</span>
            </div>
            <div class="card-grid">
              ${list.map(renderCard).join("")}
            </div>
          </section>`;
      })
      .join("");
  }

  if (filterHost) {
    $all(".cat-pill", filterHost).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.dataset.cat || "Wszystkie";
        $all(".cat-pill", filterHost).forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        draw();
      });
    });
  }

  if (searchEl) {
    searchEl.addEventListener("input", () => {
      query = searchEl.value;
      draw();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      activeCat = "Wszystkie";
      query = "";
      if (searchEl) searchEl.value = "";
      if (filterHost) {
        $all(".cat-pill", filterHost).forEach((b) => {
          const on = b.dataset.cat === "Wszystkie";
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
      }
      draw();
    });
  }

  draw();
})();
