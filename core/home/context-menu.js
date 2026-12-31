import { describe } from "./catalog.js";

export function createContextMenu({
  contextMenu,
  contextPreview,
  getRecords,
  hidePreview,
  openSearch,
}) {
  let previewReturnFocus = null;

  function restorePreviewFocus() {
    const target = previewReturnFocus;
    previewReturnFocus = null;
    if (
      target?.isConnected &&
      !target.closest('[aria-hidden="true"]') &&
      !target.closest("[inert]")
    ) {
      target.focus();
    } else {
      document.querySelector("#search")?.focus();
    }
  }

  function closeContextPreview() {
    if (contextPreview.hidden) return;
    contextPreview.classList.remove("is-open");
    contextPreview.hidden = true;
    restorePreviewFocus();
  }

  function openContextPreview(record, returnFocus = document.activeElement) {
    previewReturnFocus = returnFocus;
    document.querySelector("#context-preview-image").src = record.image || "";
    document.querySelector("#context-preview-image").alt = record.title || "";
    document.querySelector("#context-preview-category").textContent =
      (record.tags || []).join(" · ") || "Kolekcja Vengrath";
    document.querySelector("#context-preview-title").textContent = record.title || "";
    document.querySelector("#context-preview-description").textContent = describe(record);
    document.querySelector("#context-preview-open").href = record.url;
    hidePreview();
    contextPreview.hidden = false;
    contextPreview.classList.add("is-open");
    document.querySelector("#context-preview-close")?.focus();
  }

  function closeContextMenu() {
    contextMenu.classList.remove("is-open");
    contextMenu.hidden = true;
    contextMenu.removeAttribute("data-url");
    contextMenu.removeAttribute("data-image");
    contextMenu.removeAttribute("data-title");
    document.querySelector("#context-menu-record-actions").hidden = true;
  }

  function openContextMenu(record, x, y, returnFocus) {
    previewReturnFocus = returnFocus || document.activeElement;
    if (record) {
      contextMenu.dataset.url = new URL(record.url, location.href).href;
      contextMenu.dataset.image = new URL(record.image, location.href).href;
      contextMenu.dataset.title = record.title || "";
      document.querySelector("#context-menu-record-actions").hidden = false;
    } else {
      delete contextMenu.dataset.url;
      delete contextMenu.dataset.image;
      delete contextMenu.dataset.title;
      document.querySelector("#context-menu-record-actions").hidden = true;
    }
    contextMenu.hidden = false;
    contextMenu.classList.add("is-open");

    // The search component lives inside VengrathUI's isolated stage, so
    // open it through the callback supplied by home.js rather than querying
    // for its internal button from the outer context-menu DOM.
    openSearch?.();

    const padding = 10;
    const rect = contextMenu.getBoundingClientRect();
    contextMenu.style.left = `${Math.max(padding, Math.min(x, innerWidth - rect.width - padding))}px`;
    contextMenu.style.top = `${Math.max(padding, Math.min(y, innerHeight - rect.height - padding))}px`;
  }

  async function copyAddress(value) {
    try {
      await navigator.clipboard.writeText(value);
    } catch (error) {
      const field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw error;
    }
  }

  document.querySelector("#context-preview-close").addEventListener("click", closeContextPreview);
  contextMenu.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action } = button.dataset;
    const { url, image } = contextMenu.dataset;
    closeContextMenu();

    if (action === "preview") {
      const record = getRecords().find(
        (item) => new URL(item.url, location.href).href === url,
      );
      if (record) openContextPreview(record, previewReturnFocus);
    }
    if (action === "new-tab") window.open(url, "_blank", "noopener,noreferrer");
    if (action === "open-image") window.open(image, "_blank", "noopener,noreferrer");
    if (action === "copy-image") {
      try {
        await copyAddress(image);
        button.blur();
      } catch (error) {
        console.warn("Could not copy image URL", error);
      }
    }
    if (action === "copy-link") {
      try {
        await copyAddress(url);
        button.blur();
      } catch (error) {
        console.warn("Could not copy link address", error);
      }
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!contextMenu.hidden && !contextMenu.contains(event.target)) closeContextMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!contextMenu.hidden) closeContextMenu();
      if (!contextPreview.hidden) closeContextPreview();
    }
  });
  window.addEventListener("resize", closeContextMenu);

  return { closeContextMenu, openContextMenu };
}
