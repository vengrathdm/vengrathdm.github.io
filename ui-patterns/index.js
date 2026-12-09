/**
 * Public entry point for the UI Patterns component library.
 *
 * Load css/components.css once in the consuming page. This module has no
 * framework or runtime dependencies and creates native DOM elements.
 */
import { THEMES } from "./js/theme-registry.js";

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
      `Unknown UI Patterns theme "${theme}". Use a registered theme ID or supported alias.`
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
    if (!/^[a-zA-Z_:][a-zA-Z0-9:._-]*$/.test(name)) {
      throw new TypeError(`Invalid HTML attribute name: ${name}`);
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

export { THEMES };
export const UI_PATTERNS_VERSION = "1.0.0";
