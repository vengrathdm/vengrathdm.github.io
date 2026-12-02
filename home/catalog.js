export const FILTER_GROUPS = [
  { label: "Status", tags: ["Aktywna", "Zamknięta", "W przygotowaniu"] },
  { label: "Typ", tags: ["Kampania", "Narzędzie", "Archiwum", "MG", "Makieta"] },
  { label: "Źródło", tags: ["Homebrew", "Third-Party", "Wizards of the Coast"] },
  {
    label: "Świat",
    tags: [
      "Antarriah", "Irgaela", "Irensberg", "Drakkenheim", "Unspecified",
      "Forgotten Realms", "Ravenloft", "Planescape", "Call of Cthulhu",
      "Greyhawk", "Thylea", "Arcanum",
    ],
  },
];

export function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("pl")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function describe(record) {
  const tags = record.tags || [];
  if (tags.includes("Aktywna")) return "Aktywna kampania w kolekcji Vengrath.";
  if (tags.includes("Zamknięta")) return "Zakończona kampania zachowana w kolekcji Vengrath.";
  if (tags.includes("W przygotowaniu")) return "Projekt przygotowywany do przyszłej realizacji.";
  if (tags.includes("Narzędzie")) return "Interaktywne narzędzie z kolekcji Vengrath.";
  if (tags.includes("Archiwum")) return "Kronika zachowana w archiwum Vengrath.";
  return "Odkryj tę część kolekcji Vengrath.";
}

export function getVisibleRecords(records, activeTags, rawQuery) {
  const revealHidden = rawQuery === "VENGRATH";
  const query = normalize(rawQuery);

  if (revealHidden) {
    return records.filter(
      (record) =>
        record.visibility === "hidden" &&
        [...activeTags].every((tag) => (record.tags || []).includes(tag)),
    );
  }

  return records.filter(
    (record) =>
      record.visibility !== "hidden" &&
      [...activeTags].every((tag) => (record.tags || []).includes(tag)) &&
      (!query ||
        normalize(record.title).includes(query) ||
        (record.tags || []).some((tag) => normalize(tag).includes(query))),
  );
}

export function closeFilterMenus(filters, except = null) {
  filters.querySelectorAll(".filter-group").forEach((group) => {
    if (group === except) return;
    const trigger = group.querySelector("[data-filter-toggle]");
    const menu = group.querySelector(".filter-menu");
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    group.classList.remove("is-open");
  });
}

export function syncFilterControls({ filters, activeTags, search, clearButton }) {
  filters.querySelectorAll("button[data-tag]").forEach((button) => {
    const active =
      button.dataset.tag === "Wszystko"
        ? !activeTags.size
        : activeTags.has(button.dataset.tag);
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  filters.querySelectorAll(".filter-group").forEach((group) => {
    const selected = group.querySelectorAll("button[data-tag].active").length;
    const trigger = group.querySelector("[data-filter-toggle]");
    trigger.classList.toggle("active", selected > 0);
    trigger.setAttribute(
      "aria-label",
      trigger.textContent.replace(" ▾", "") +
        (selected ? `, ${selected} wybranych` : ""),
    );
  });

  clearButton.hidden = !activeTags.size && !search.value;
}

export function renderFilters({ filters, records, activeTags, search, clearButton }) {
  filters.replaceChildren();
  const available = new Set(
    records
      .filter((record) => record.visibility !== "hidden")
      .flatMap((record) => record.tags || []),
  );
  const allTags = [...available].sort((a, b) => a.localeCompare(b, "pl"));

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "filter";
  reset.textContent = "Wszystko";
  reset.dataset.tag = "Wszystko";
  filters.append(reset);

  const groups = FILTER_GROUPS.map((group) => ({
    label: group.label,
    tags: group.tags.filter((tag) => available.has(tag)),
  })).filter((group) => group.tags.length);

  const remaining = allTags.filter((tag) => !FILTER_GROUPS.some((group) => group.tags.includes(tag)));
  if (remaining.length) groups.push({ label: "Pozostałe", tags: remaining });

  groups.forEach(({ label, tags }) => {
    const wrapper = document.createElement("div");
    wrapper.className = "filter-group";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "filter filter-trigger";
    trigger.textContent = `${label} ▾`;
    trigger.dataset.filterToggle = "true";
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.className = "filter-menu";
    menu.hidden = true;
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", label);

    tags.forEach((tag) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "filter filter-option";
      option.textContent = tag;
      option.dataset.tag = tag;
      option.setAttribute("aria-pressed", "false");
      menu.append(option);
    });

    wrapper.append(trigger, menu);
    filters.append(wrapper);
  });

  syncFilterControls({ filters, activeTags, search, clearButton });
}
