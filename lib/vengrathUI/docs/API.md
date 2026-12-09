# Vengrath Interface Kit — Public API reference

All factories are exported from `vengrathUI.js`. They create native DOM elements; include `styles/vengrathUI.css` once. The `theme` option accepts any canonical ID in `themes/registry.js`. Aliases include `cyberpunk`, `dwarven`, `editorial`, `art-deco`, `dark-academia`, `vice-city`, `snow-white`, `belle-epoque`, and `zlota`.

Unless stated otherwise, callbacks are optional functions. Factory validation errors are thrown synchronously. Component factories do not perform application operations such as saving, deleting, routing, or fetching data; pass callbacks to connect those operations.

## Actions and controls

| Factory | Required options | Optional options | Return value / behavior |
|---|---|---|---|
| `createButton` | `label` | `variant` (`primary`, `secondary`, `outline`, `ghost`, `danger`), `theme`, `size`, `disabled`, `type`, `className`, `id`, `title`, `ariaLabel`, `attributes`, `onClick` | `HTMLButtonElement`; native button semantics, disabled state, visible focus, click callback. |
| `createMagneticButton` | `label` | `theme`, `strength` (0–24), `onClick` | `HTMLButtonElement`; pointer attraction is disabled for reduced-motion users. |
| `createToggleSwitch` | `label` | `checked`, `disabled`, `theme`, `onChange(checked)` | `HTMLLabelElement`; native checkbox with an associated visible label. |
| `createSegmentedControl` | `options` (at least two strings) | `value`, `theme`, `ariaLabel`, `onChange(value)` | `HTMLDivElement`; pressed state, arrow-key navigation, Home/End and roving focus. |
| `createHoldToConfirm` | — | `label`, `confirmedLabel`, `duration` (ms), `theme`, `variant`, `onConfirm()` | `HTMLButtonElement`; pointer or Space/Enter must be held continuously; release/cancel aborts progress. |
| `createAudioControl` | — | `volume` (0–100), `playing`, `theme`, `onVolumeChange(value)`, `onPlayChange(playing)` | `HTMLDivElement`; native range slider and separate play/pause state; does not play audio. |
| `createRating` | — | `value`, `max` (1–10), `label`, `theme`, `readOnly`, `onChange(value)` | `HTMLDivElement`; labelled group of rating buttons with pressed state. |
| `createSlider` | `label` | `min`, `max`, `value`, `step`, `theme`, `onInput(value)`, `onChange(value)` | `HTMLLabelElement`; labelled native range input; underlying input is `.control`. |
| `createCheckbox` | `label` | `checked`, `disabled`, `theme`, `onChange(checked)` | `HTMLLabelElement`; native checkbox with visible label; input is `.control`. |
| `createRadioGroup` | `label`, `options` | `value`, `direction` (`vertical` or `horizontal`), `theme`, `onChange(value)` | `HTMLFieldSetElement`; native radio group with legend. |
 
## Navigation

| Factory | Required options | Optional options | Return value / behavior |
|---|---|---|---|
| `createTabs` | `tabs` ({`label`, `content`}[]) | `active` (index), `theme`, `onChange(index, tab)` | `HTMLDivElement`; tablist/tabpanel roles, selected state, arrow-key navigation, Home/End; exposes `.select(index)`. |
| `createBreadcrumbs` | `items` ({`label`, `href?`}[]) | `separator`, `theme` | `HTMLElement` nav; labelled breadcrumb trail and current-page marker. |
| `createStepper` | `steps` (string[]) | `active` (index), `theme` | `HTMLOListElement`; current/complete/upcoming states; exposes `.setStep(index)`. |
| `createPagination` | `pages` | `page`, `theme`, `onChange(page)` | `HTMLElement` nav; previous/next and page controls; exposes `.setPage(page)`. |
| `createDockNavigation` | `items` ({`label`, `icon?`, `current?`}[]) | `theme`, `onSelect(item, index)` | `HTMLElement` nav; labelled navigation buttons and current-page state. |
| `createFileNavigation` | `items` ({`label`}[]) | `theme`, `onSelect(item)` | `HTMLElement` nav; list of labelled file/destination actions. |

## Menus and overlays

| Factory | Required options | Optional options | Return value / behavior |
|---|---|---|---|
| `createModal` | `title` | `content`, `closeLabel`, `theme`, `onClose()` | `HTMLDialogElement`; native modal dialog; exposes `.openModal()`. |
| `createDrawer` | `title` | `content`, `side` (`left` or `right`), `theme`, `onClose()` | `HTMLDialogElement`; modal drawer; exposes `.openDrawer()`. |
| `createPopover` | `triggerLabel` | `content`, `theme` | `HTMLDivElement`; trigger exposes expanded state and toggles a content panel. |
| `createTooltip` | `text`, `content` | `theme` | `HTMLSpanElement`; focusable trigger references a tooltip description. |
| `createCommandPalette` | `commands` ({`label`, `action()`}[]) | `placeholder`, `theme`, `onSelect(command, index)` | `HTMLDialogElement`; searchable command list; exposes `.openPalette()`. |
| `createMenu` | `items` ({`label`, `action()`}[]) | `label`, `theme` | `HTMLDivElement`; expandable menu with Escape-to-close and focus restoration. |
| `createRadialMenu` | `items` ({`label`, `action()`}[], 1–8) | `label`, `theme` | `HTMLDivElement`; expandable radial action layout with expanded state. |
| `createToolbar` | `items` ({`label`, `action()`}[]) | `theme`, `label` | `HTMLElement` nav; labelled action toolbar. |
| `createMegaMenu` | `sections` ({`title`, `items`: {`label`, `href`}[]}[]) | `label`, `theme` | `HTMLDivElement`; expandable multi-section navigation panel. |
| `createContextMenu` | `items` ({`label`, `action()`}[]) | `label`, `theme` | `HTMLDivElement`; menu opens by button activation or right-click; Escape closes it. |

## Search and data entry

| Factory | Required options | Optional options | Return value / behavior |
|---|---|---|---|
| `createSearchInput` | — | `placeholder`, `value`, `theme`, `onSearch(value)` | `HTMLLabelElement`; native search input; exposes `.control`. |
| `createAutocomplete` | `suggestions` (string[]) | `label`, `value`, `theme`, `onSelect(value)` | `HTMLDivElement`; filtered suggestion list with listbox/option semantics; exposes `.control`. |
| `createTextInput` | `label` | `value`, `placeholder`, `type`, `required`, `disabled`, `theme`, `name`, `autocomplete`, `onInput(value)`, `onChange(value)` | `HTMLLabelElement`; labelled native input; exposes `.control`. |
| `createTextarea` | `label` | `value`, `placeholder`, `rows`, `required`, `disabled`, `theme`, `name`, `onInput(value)`, `onChange(value)` | `HTMLLabelElement`; labelled native textarea; exposes `.control`. |
| `createDateInput` | `label` | `value`, `min`, `max`, `required`, `disabled`, `theme`, `onChange(value)` | `HTMLLabelElement`; native date input; exposes `.control`. |
| `createSelect` | `label`, `options` (strings or {`label`, `value`}[]) | `value`, `disabled`, `required`, `theme`, `onChange(value)` | `HTMLLabelElement`; labelled native select; exposes `.control`. |
| `createMultiSelect` | `options` (string[] ) | `label`, `selected`, `theme`, `onChange(values)` | `HTMLFieldSetElement`; labelled checkbox collection. |
| `createFileDropzone` | — | `label`, `accept`, `multiple`, `theme`, `onFiles(files)` | `HTMLLabelElement`; keyboard-accessible file input and drag/drop; callback receives File objects. |
| `createFilterChips` | `options` (string[]) | `selected`, `theme`, `onChange(values)` | `HTMLDivElement`; selectable filter buttons with pressed state. |
| `createPasswordStrength` | — | `label`, `theme`, `onStrength({score,label})` | `HTMLDivElement`; password input and strength meter; exposes `.control`. Strength is a simple client-side heuristic, not a security assessment. |
| `createMultiStepForm` | `steps` ({`title`, `content`}[]) | `theme`, `onComplete()`, `onStepChange(index)` | `HTMLElement` section; previous/next flow; exposes `.goTo(index)`. Application validation remains the caller's responsibility. |
| `createWheelPicker` | `options` (string[]) | `value`, `label`, `theme`, `onChange(value)` | `HTMLLabelElement`; native select-based picker; exposes `.control`. |
| `createInlineValidation` | `label`, `validator(value)` | `value`, `theme`, `onValidChange(valid, value)` | `HTMLLabelElement`; input exposes invalid state and live validation message; exposes `.control`. Validator returns `true` for valid or an error string/false for invalid. |

## Content and feedback

| Factory | Required options | Optional options | Return value / behavior |
|---|---|---|---|
| `createCard` | `title` | `description`, `content`, `footer`, `theme` | `HTMLElement` article; semantic content container. |
| `createLink` | `label`, `href` | `target`, `theme` | `HTMLAnchorElement`; rejects javascript/data/vbscript URL schemes; adds `noopener noreferrer` for new tabs. |
| `createAccordion` | `items` ({`title`, `content`}[]) | `allowMultiple`, `theme` | `HTMLDivElement`; buttons control labelled regions with expanded state. |
| `createBadge` | `label` | `tone` (`neutral`, `success`, `warning`, `danger`, `info`), `theme` | `HTMLSpanElement`; non-interactive status label. |
| `createProgress` | — | `value`, `max`, `label`, `theme`, `showValue` | `HTMLDivElement`; native progress element; exposes `.setValue(value)`. |
| `createToast` | `message` | `tone`, `duration` (ms; 0 means persistent), `theme`, `onDismiss()` | `HTMLDivElement`; status or alert role; exposes `.dismiss()`. |
| `createSkeleton` | — | `width`, `height`, `lines`, `theme` | `HTMLDivElement`; decorative loading placeholder hidden from assistive technology. |
| `createEmptyState` | `title` | `description`, `actionLabel`, `onAction()`, `theme` | `HTMLElement` section; optional action requires a callback. |
| `createCarousel` | `items` | `initialIndex`, `label`, `theme`, `onChange(index)` | `HTMLElement` section; previous/next controls; exposes `.goTo(index)`. |
| `createSortableTable` | `columns` ({`key`, `label`}[]), `rows` (objects[]) | `theme`, `caption` | `HTMLTableElement`; semantic table with button-based column sorting. |
| `createMarquee` | `items` (string[]) | `separator`, `theme`, `pauseOnHover` | `HTMLDivElement`; decorative moving text; reduced-motion CSS disables animation. |
| `createUndoAction` | — | `message`, `undoLabel`, `duration`, `theme`, `onUndo()`, `onCommit()` | `HTMLDivElement`; undo window starts on creation; exposes `.start()` and `.commit()`. |
| `createConnectionStatus` | — | `online`, `theme`, `onChange(online)` | `HTMLSpanElement`; listens to window online/offline events; exposes `.destroy()` to remove listeners. |
| `createLoadingState` | — | `label`, `fullScreen`, `theme` | `HTMLDivElement`; live status; optional fixed full-screen overlay. |
| `createDynamicIsland` | — | `message`, `tone`, `theme` | `HTMLDivElement`; live status pill; exposes `.setMessage(message, tone)`. |
| `createTiltCard` | `title` | `content`, `intensity` (0–20), `theme` | `HTMLElement` article; pointer tilt is disabled under reduced-motion preference. |
| `createCitation` | `quote`, `source` | `href`, `theme` | `HTMLElement` figure; semantic blockquote and caption; rejects executable URL schemes. |
| `createNotificationCenter` | — | `title`, `theme` | `HTMLElement` section; exposes `.addNotification(message)` and `.clear()`. |
| `createCompareSlider` | `beforeSrc`, `afterSrc` | `beforeLabel`, `afterLabel`, `value` (0–100), `theme` | `HTMLDivElement`; layered images and labelled native range control. |
| `createFlipCard` | `front`, `back` | `label`, `theme` | `HTMLButtonElement`; toggles front/back content with `aria-pressed`. |


| `createColumnFadeTransition` | `sections` ({`label`, `title`, `description`}[]; minimum 2 | `initialIndex`, `theme`, `onChange(index, section)` | `HTMLElement`; section tabs and a staggered 12-column reveal; exposes `.goTo(index)`. |
| `createProximityType` | — | `text`, `maxScale` (1–2.5), `theme` | `HTMLDivElement`; pointer-proximity typography with a static keyboard/touch fallback. |
| `createMorphingSearch` | — | `placeholder`, `label`, `theme`, `onSearch(value)` | `HTMLDivElement`; expands from a search icon to a search field; exposes `.open()` and `.close()`. |
| `createButtonForm` | — | `label`, `placeholder`, `submitLabel`, `cancelLabel`, `theme`, `onSubmit(value)` | `HTMLDivElement`; primary action expands into a validated textarea form. |
| `createSidebarNavigation` | `items` ({`label`, `description` or `content`}[]) | `activeIndex`, `theme`, `onChange(item, index)` | `HTMLDivElement`; compact sidebar with a live content preview. |
| `createSpatialCarousel` | `items` ({`title` or `label`, optional `description`, `symbol`, `tone`}[]; minimum 3 | `initialIndex`, `label`, `theme`, `onChange(item, index)` | `HTMLElement` section; 3D category ring with pointer swipe, arrows, dots, and keyboard navigation; exposes `.goTo(index)`. |
| `createCalendar` | — | `value`, `min`, `max`, `label`, `theme`, `onChange(isoDate, date)` | `HTMLElement` section; month-grid calendar with date bounds and previous/next navigation; exposes `.setValue(date)`. |
| `createGooeySegmentedControl` | `options` (string[], minimum 2) | `value`, `label`, `theme`, `onChange(value)` | `HTMLDivElement`; animated gooey selector; exposes `.setValue(index)` and `.value`. |
| `createHamburgerNavigation` | `items` ({`label`, optional `description`}[]) | `label`, `theme`, `onSelect(item, index)` | `HTMLDivElement`; collapsible navigation with Escape handling and a live destination preview. |
| `createConfirmationDialog` | `message` | `title`, `confirmLabel`, `cancelLabel`, `theme`, `onConfirm()`, `onCancel()` | `HTMLDialogElement`; native modal confirmation with explicit outcomes; exposes `.openDialog()`. |
| `createAnchoredPopover` | — | `triggerLabel`, `content`, `label`, `theme` | `HTMLDivElement`; browser top-layer popover anchored to its trigger, with a fallback for browsers without the Popover API. |

## Minimal example

```js
import {
  createButton,
  createTabs,
  createAccordion,
  createToast,
  createProgress
} from "./vengrathUI.js";

const save = createButton({
  label: "Save changes",
  variant: "primary",
  theme: "cyberpunk",
  onClick: () => console.log("Save requested")
});

const tabs = createTabs({
  theme: "cyberpunk",
  tabs: [
    { label: "Overview", content: "Overview content" },
    { label: "Details", content: "Details content" }
  ]
});

const faq = createAccordion({
  theme: "cyberpunk",
  items: [{ title: "How does it work?", content: "It uses native DOM." }]
});

const progress = createProgress({ label: "Upload", value: 45, theme: "cyberpunk" });
const notice = createToast({ message: "Saved", tone: "success", theme: "cyberpunk" });

document.body.append(save, tabs, faq, progress, notice);
```

All components use textContent for user-provided labels and messages rather than treating those values as HTML. For content slots that accept a Node, the supplied Node is inserted as-is; callers remain responsible for sanitizing any untrusted HTML before creating that Node.

The component library is browser-DOM oriented and is not an SSR renderer. The table in the [specimen parity matrix](./SPECIMEN-PARITY.md) maps archive concepts to reusable factories; it is not a claim that those general-purpose factories are pixel-identical. Use the source-faithful API below for the original specimen markup, styling, and interactions. Pixel-level parity still requires browser visual-regression review at the target viewport sizes.


## Source-faithful Flowery Garden specimens

The reference archive is also available as an exact specimen renderer. Its 63 specimen records preserve the supplied archive's original markup, specimen-specific CSS, initial content, and interaction initializers. The renderer isolates the reference stylesheet in a Shadow DOM root so the consuming page's component styles cannot flatten the specimens. The full archive factory also restores the eight category tabs, global search, medallion, pollen canvas, and tab-transition bloom from the source page. Both returned hosts expose a `ready` promise that resolves after mounting and initializing their source interactions, plus a `destroy()` method for cleanup.

```js
import {
  FLOWERY_GARDEN_SPECIMEN_NAMES,
  createFloweryGardenSpecimen,
  createFloweryGardenSpecimenArchive
} from "./vengrathUI.js";

// Render one of the 63 reference specimens by its exact archive title.
const specimen = createFloweryGardenSpecimen("Rotating infocard");
document.body.append(specimen);
await specimen.ready;

// Render the complete archive with its eight category tabs and global search.
const archive = createFloweryGardenSpecimenArchive();
document.body.append(archive);
await archive.ready;
```

`FLOWERY_GARDEN_SPECIMEN_NAMES` is the canonical ordered list of source titles. The exact-reference renderer is intentionally fixed to the Flowery Garden visual language; the regular component factories remain the reusable, configurable API for other themes. The archive page's separate decorative medallion/background layer is not part of an individual specimen.
