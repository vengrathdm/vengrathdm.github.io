/**
 * Public entry point for the Vengrath UI component library.
 *
 * Load css/components.css once in the consuming page. This module has no
 * framework or runtime dependencies and creates native DOM elements.
 */
import { THEMES } from "./themes/registry.js";

const THEME_ALIASES = Object.freeze({
  cyberpunk: "cyberpunk-terminal",
  dwarven: "dwarven-runes",
  editorial: "vengrath-editorial",
  "art-deco": "rich-art-deco",
  "dark-academia": "arcane-dark-academia",
  "vice-city": "vice-city-after-dark",
  "snow-white": "blood-red-snow-white",
  "belle-epoque": "belle-epoque-romana",
  "orient-express": "orient-express",
  "zlota": "zlota-herezja"
});

const THEME_IDS = new Set(THEMES.map(({ id }) => id));
const BUTTON_VARIANTS = new Set(["primary", "secondary", "outline", "ghost", "danger"]);
const BUTTON_SIZES = new Set(["small", "medium", "large"]);

function resolveTheme(theme = "arcane-dark-academia") {
  const resolved = THEME_ALIASES[theme] || theme;
  if (!THEME_IDS.has(resolved)) {
    throw new RangeError(
      `Unknown Vengrath UI theme "${theme}". Use a registered theme ID or supported alias.`
    );
  }
  return resolved;
}

function applyAttributes(element, attributes) {
  if (!attributes) return;
  if (typeof attributes !== "object" || Array.isArray(attributes)) {
    throw new TypeError("attributes must be an object of HTML attribute names and values.");
  }
  for (const [name, value] of Object.entries(attributes)) {
    if (!/^[a-zA-Z_:][a-zA-Z0-9:._-]*$/.test(name) || /^on/i.test(name)) {
      throw new TypeError(`Invalid or unsafe HTML attribute name: ${name}`);
    }
    if (value === null || value === undefined || value === false) continue;
    if (value === true) element.setAttribute(name, "");
    else element.setAttribute(name, String(value));
  }
}

/**
 * Create a themed native button.
 *
 * @param {object} options
 * @param {string} options.label Visible button text.
 * @param {"primary"|"secondary"|"outline"|"ghost"|"danger"} [options.variant="primary"]
 * @param {string} [options.theme="arcane-dark-academia"] Registered theme ID or alias.
 * @param {"small"|"medium"|"large"} [options.size="medium"]
 * @param {boolean} [options.disabled=false]
 * @param {string} [options.type="button"]
 * @param {string} [options.className]
 * @param {string} [options.id]
 * @param {string} [options.title]
 * @param {string} [options.ariaLabel]
 * @param {(event: MouseEvent) => void} [options.onClick]
 * @param {object} [options.attributes] Additional HTML attributes.
 * @returns {HTMLButtonElement}
 */
export function createButton(options = {}) {
  if (typeof document === "undefined" || typeof document.createElement !== "function") {
    throw new Error("createButton() requires a browser DOM. Call it in a document context.");
  }
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("createButton() expects an options object.");
  }

  const {
    label,
    variant = "primary",
    theme = "arcane-dark-academia",
    size = "medium",
    disabled = false,
    type = "button",
    className = "",
    id,
    title,
    ariaLabel,
    onClick,
    attributes
  } = options;

  if (typeof label !== "string" || !label.trim()) {
    throw new TypeError("createButton() requires a non-empty string label.");
  }
  if (!BUTTON_VARIANTS.has(variant)) {
    throw new RangeError(`Unknown button variant "${variant}".`);
  }
  if (!BUTTON_SIZES.has(size)) {
    throw new RangeError(`Unknown button size "${size}".`);
  }
  if (!["button", "submit", "reset"].includes(type)) {
    throw new RangeError('Button type must be "button", "submit", or "reset".');
  }
  if (typeof onClick !== "undefined" && typeof onClick !== "function") {
    throw new TypeError("onClick must be a function when provided.");
  }

  const element = document.createElement("button");
  element.type = type;
  element.textContent = label;
  element.disabled = Boolean(disabled);
  element.className = ["ui-patterns-button", className].filter(Boolean).join(" ");
  element.dataset.uiComponent = "button";
  element.dataset.uiVariant = variant;
  element.dataset.uiSize = size;
  element.dataset.uiTheme = resolveTheme(theme);

  if (id) element.id = id;
  if (title) element.title = title;
  if (ariaLabel) element.setAttribute("aria-label", ariaLabel);
  applyAttributes(element, attributes);
  if (onClick) element.addEventListener("click", onClick);

  return element;
}


/**
 * Create an accessible, keyboard-operable segmented control.
 * @param {{options:string[], value?:string, theme?:string, ariaLabel?:string, onChange?:(value:string)=>void}} options
 * @returns {HTMLDivElement}
 */
export function createSegmentedControl(options = {}) {
  if (typeof document === "undefined") throw new Error("createSegmentedControl() requires a browser DOM.");
  if (!Array.isArray(options.options) || options.options.length < 2 ||
      options.options.some(value => typeof value !== "string" || !value.trim())) {
    throw new TypeError("options.options must contain at least two non-empty strings.");
  }
  if (options.onChange !== undefined && typeof options.onChange !== "function") {
    throw new TypeError("onChange must be a function.");
  }
  const theme = resolveTheme(options.theme);
  const root = document.createElement("div");
  root.className = "ui-patterns-segmented";
  root.dataset.uiTheme = theme;
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", options.ariaLabel || "Choose an option");
  const buttons = options.options.map((label, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-patterns-segmented__option";
    button.textContent = label;
    button.dataset.value = label;
    button.setAttribute("aria-pressed", "false");
    button.tabIndex = -1;
    button.addEventListener("click", () => select(index, true));
    root.append(button);
    return button;
  });
  let selected = Math.max(0, options.options.indexOf(options.value));
  function select(index, notify) {
    selected = index;
    buttons.forEach((button, i) => {
      const active = i === selected;
      button.setAttribute("aria-pressed", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    if (notify) options.onChange?.(options.options[selected]);
  }
  root.addEventListener("keydown", event => {
    let next = selected;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (selected + 1) % buttons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (selected - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else return;
    event.preventDefault();
    select(next, true);
    buttons[next].focus();
  });
  select(selected, false);
  return root;
}

/**
 * Create a hold-to-confirm action button.
 * @param {{label?:string, confirmedLabel?:string, duration?:number, theme?:string, variant?:string, onConfirm?:()=>void}} options
 * @returns {HTMLButtonElement}
 */
export function createHoldToConfirm(options = {}) {
  if (typeof document === "undefined") throw new Error("createHoldToConfirm() requires a browser DOM.");
  const duration = options.duration ?? 1200;
  if (!Number.isFinite(duration) || duration < 250) throw new RangeError("duration must be at least 250 milliseconds.");
  if (options.onConfirm !== undefined && typeof options.onConfirm !== "function") throw new TypeError("onConfirm must be a function.");
  const button = createButton({
    label: options.label || "Hold to confirm",
    variant: options.variant || "danger",
    theme: options.theme,
    className: "ui-patterns-hold",
    title: "Press and hold until the action is confirmed."
  });
  let frame = 0;
  let started = 0;
  let complete = false;
  const cancel = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    started = 0;
    if (!complete) button.style.setProperty("--ui-hold-progress", "0%");
  };
  const finish = () => {
    frame = 0;
    complete = true;
    button.disabled = true;
    button.textContent = options.confirmedLabel || "Confirmed";
    button.style.setProperty("--ui-hold-progress", "100%");
    options.onConfirm?.();
  };
  const tick = now => {
    const progress = Math.min(1, (now - started) / duration);
    button.style.setProperty("--ui-hold-progress", (progress * 100) + "%");
    if (progress >= 1) finish();
    else frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (frame || complete || button.disabled) return;
    started = performance.now();
    frame = requestAnimationFrame(tick);
  };
  button.addEventListener("pointerdown", event => { if (event.button === 0) { button.setPointerCapture?.(event.pointerId); start(); } });
  button.addEventListener("pointerup", cancel);
  button.addEventListener("pointercancel", cancel);
  button.addEventListener("lostpointercapture", cancel);
  button.addEventListener("pointerleave", cancel);
  button.addEventListener("keydown", event => {
    if (event.code === "Space" || event.code === "Enter") { event.preventDefault(); start(); }
  });
  button.addEventListener("keyup", event => { if (event.code === "Space" || event.code === "Enter") cancel(); });
  button.addEventListener("blur", cancel);
  return button;
}

/**
 * Create the circular, pointer- and keyboard-operable audio control specimen.
 * @param {{volume?:number, playing?:boolean, theme?:string, onVolumeChange?:(value:number)=>void, onPlayChange?:(playing:boolean)=>void}} options
 * @returns {HTMLDivElement}
 */
export function createAudioControl(options = {}) {
  if (typeof document === "undefined") throw new Error("createAudioControl() requires a browser DOM.");
  let volume = Number(options.volume ?? 70);
  if (!Number.isFinite(volume)) throw new TypeError("volume must be a number from 0 to 100.");
  volume = Math.max(0, Math.min(100, volume));
  let playing = Boolean(options.playing);
  if (options.onVolumeChange !== undefined && typeof options.onVolumeChange !== "function") throw new TypeError("onVolumeChange must be a function.");
  if (options.onPlayChange !== undefined && typeof options.onPlayChange !== "function") throw new TypeError("onPlayChange must be a function.");

  const theme = resolveTheme(options.theme);
  const root = document.createElement("div");
  root.className = "ui-patterns-audio";
  root.dataset.uiTheme = theme;
  const dial = document.createElement("div");
  dial.className = "ui-patterns-audio__dial";
  dial.setAttribute("role", "group");
  dial.setAttribute("aria-label", "Audio playback and volume");

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 200 200");
  svg.setAttribute("role", "slider");
  svg.setAttribute("tabindex", "0");
  svg.setAttribute("aria-label", "Volume");
  svg.setAttribute("aria-valuemin", "0");
  svg.setAttribute("aria-valuemax", "100");
  const makeCircle = (className, radius, cx = 100, cy = 100) => {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("class", className);
    circle.setAttribute("cx", String(cx));
    circle.setAttribute("cy", String(cy));
    circle.setAttribute("r", String(radius));
    return circle;
  };
  const track = makeCircle("ui-patterns-audio__track", 82);
  const progress = makeCircle("ui-patterns-audio__progress", 82);
  const knob = makeCircle("ui-patterns-audio__knob", 7, 100, 18);
  svg.append(track, progress, knob);

  const center = document.createElement("div");
  center.className = "ui-patterns-audio__center";
  const toggle = createButton({
    label: playing ? "Pause" : "Play",
    variant: "secondary",
    theme,
    className: "ui-patterns-audio__toggle",
    ariaLabel: playing ? "Pause audio" : "Play audio"
  });
  toggle.setAttribute("aria-pressed", String(playing));
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  icon.append(iconPath);
  toggle.textContent = "";
  toggle.append(icon);
  center.append(toggle);

  const readout = document.createElement("div");
  readout.className = "ui-patterns-audio__readout";
  readout.setAttribute("aria-live", "polite");
  const help = document.createElement("div");
  help.className = "ui-patterns-audio__help";
  help.textContent = "Drag the ring to change volume";
  dial.append(svg, center);
  root.append(dial, readout, help);

  const circumference = 2 * Math.PI * 82;
  progress.style.strokeDasharray = String(circumference);
  const paint = (notify = false) => {
    const angle = volume / 100 * 360 - 90;
    const radians = angle * Math.PI / 180;
    knob.setAttribute("cx", String(100 + 82 * Math.cos(radians)));
    knob.setAttribute("cy", String(100 + 82 * Math.sin(radians)));
    progress.style.strokeDashoffset = String(circumference * (1 - volume / 100));
    svg.setAttribute("aria-valuenow", String(volume));
    svg.setAttribute("aria-valuetext", volume + " percent");
    readout.textContent = "Volume · " + volume + "%";
    if (notify) options.onVolumeChange?.(volume);
  };
  const setVolumeFromPointer = event => {
    const rect = svg.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    let degrees = Math.atan2(y, x) * 180 / Math.PI + 90;
    if (degrees < 0) degrees += 360;
    volume = Math.round(degrees / 360 * 100);
    paint(true);
  };
  let dragging = false;
  dial.addEventListener("pointerdown", event => {
    if (toggle.contains(event.target) || event.button !== 0) return;
    dragging = true;
    dial.setPointerCapture?.(event.pointerId);
    setVolumeFromPointer(event);
  });
  dial.addEventListener("pointermove", event => { if (dragging) setVolumeFromPointer(event); });
  const stopDragging = () => { dragging = false; };
  dial.addEventListener("pointerup", stopDragging);
  dial.addEventListener("pointercancel", stopDragging);
  svg.addEventListener("keydown", event => {
    let next = volume;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(100, volume + 5);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(0, volume - 5);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 100;
    else return;
    event.preventDefault();
    volume = next;
    paint(true);
  });
  toggle.addEventListener("click", () => {
    playing = !playing;
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
    toggle.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h4v16H7zM15 4h4v16h-4z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.8v16.4L20 12z"/></svg>';
    options.onPlayChange?.(playing);
  });
  paint();
  return root;
}

export { THEMES };
export const VENGRATH_UI_VERSION = "1.0.0";
export const UI_PATTERNS_VERSION = VENGRATH_UI_VERSION; // Deprecated compatibility alias.

export {
  createBadge, createToggleSwitch, createAccordion, createModal, createToast,
  createProgress, createRating, createTextInput, createTextarea, createCheckbox,
  createSelect, createTooltip, createPopover, createSkeleton, createEmptyState,
  createFilterChips, createPagination, createTabs, createBreadcrumbs, createStepper,
  createSlider, createCard, createLink, createSearchInput, createDateInput,
  createRadioGroup, createFileDropzone
} from "./components/core.js";

export {
  createDrawer, createCommandPalette, createCarousel, createSortableTable,
  createPasswordStrength, createMultiStepForm, createWheelPicker, createMarquee,
  createUndoAction, createConnectionStatus, createLoadingState, createMenu,
  createAutocomplete, createMultiSelect, createDynamicIsland, createTiltCard,
  createFileNavigation, createCitation, createNotificationCenter,
  createMagneticButton, createDockNavigation, createRadialMenu, createToolbar,
  createMegaMenu, createContextMenu, createCompareSlider, createFlipCard,
  createInlineValidation, createColumnFadeTransition, createProximityType,
  createMorphingSearch, createButtonForm, createSidebarNavigation,
  createSpatialCarousel, createCalendar, createGooeySegmentedControl,
  createHamburgerNavigation, createConfirmationDialog, createAnchoredPopover
} from "./components/advanced.js";


export {
  FLOWERY_GARDEN_SPECIMEN_NAMES,
  createFloweryGardenSpecimen,
  createFloweryGardenSpecimenArchive
} from "./components/flowery-garden-specimens.js";
