# Flowery Garden specimen parity

This matrix is derived from the `add(...)` registrations in the uploaded `flowery-garden.html` reference. The source registers **63 distinct specimens**. The table below maps each reference concept to a reusable general-purpose factory; it is a semantic API map, not evidence of one-to-one DOM, visual, or behavioral parity. For source-level parity, use the dedicated `createFloweryGardenSpecimen()` or `createFloweryGardenSpecimenArchive()` renderer described below.

| Reference specimen | Library factory |
|---|---|
| Button | `createButton` |
| Rotating infocard | `createFlipCard` |
| Audio-control button | `createAudioControl` |
| ColumnFade section transition | `createColumnFadeTransition` |
| Marquee ticker | `createMarquee` |
| Hold-to-confirm button | `createHoldToConfirm` |
| Magnetic button | `createMagneticButton` |
| Radial menu | `createRadialMenu` |
| Folding toolbar | `createToolbar` |
| Dynamic island | `createDynamicIsland` |
| Button that becomes a form | `createButtonForm` |
| Tilt and glare card | `createTiltCard` |
| Compare wipe | `createCompareSlider` |
| Fisheye dock | `createDockNavigation` |
| Wheel picker | `createWheelPicker` |
| Anchored popover | `createAnchoredPopover` |
| Gooey segmented control | `createGooeySegmentedControl` |
| Proximity type | `createProximityType` |
| Hamburger navigation | `createHamburgerNavigation` |
| Morphing search bar | `createMorphingSearch` |
| Search bar with live suggestions | `createAutocomplete` |
| Toast notification | `createToast` |
| Modal dialog | `createModal` |
| Tabbed content | `createTabs` |
| Toggle switch | `createToggleSwitch` |
| Progress indicator | `createProgress` |
| Skeleton loading state | `createSkeleton` |
| Filter chips | `createFilterChips` |
| Accordion | `createAccordion` |
| Star rating | `createRating` |
| Command palette | `createCommandPalette` |
| Breadcrumb navigation | `createBreadcrumbs` |
| Content carousel | `createCarousel` |
| Stepper / multi-step flow | `createStepper` |
| Tooltip | `createTooltip` |
| Password strength meter | `createPasswordStrength` |
| Spatial category carousel | `createSpatialCarousel` |
| Date picker / calendar | `createCalendar` |
| File upload dropzone | `createFileDropzone` |
| Inline form validation | `createInlineValidation` |
| Empty and error states | `createEmptyState` |
| Sortable data table | `createSortableTable` |
| Notification center | `createNotificationCenter` |
| Application sidebar navigation | `createSidebarNavigation` |
| Mega menu | `createMegaMenu` |
| Right-side drawer | `createDrawer` |
| Multi-select dropdown | `createMultiSelect` |
| Autocomplete field | `createAutocomplete` |
| Multi-step form | `createMultiStepForm` |
| Pagination | `createPagination` |
| Context menu | `createContextMenu` |
| Confirmation dialog | `createConfirmationDialog` |
| Full-screen loading state | `createLoadingState` |
| Connection / offline status | `createConnectionStatus` |
| Undoable action | `createUndoAction` |
| Radio group | `createRadioGroup` |
| Text input | `createTextInput` |
| Textarea | `createTextarea` |
| Slider | `createSlider` |
| Popover | `createPopover` |
| Link | `createLink` |
| Cite | `createCitation` |
| File navigation list | `createFileNavigation` |

## Fidelity status

The authoritative reference path is now `createFloweryGardenSpecimen(name)` and `createFloweryGardenSpecimenArchive()`. The implementation ports the **63 original `add(...)` definitions** from the supplied HTML: each specimen retains its source markup, original initializer callback, source text, and the complete specimen stylesheet. The archive renderer also rebuilds the eight category groups, specimen counts, tab switching, and global search. Each instance uses Shadow DOM so the shared Vengrath stylesheet cannot overwrite its specimen-specific geometry or texture. Initializers run only after the returned host is connected to the document, preserving the reference layout measurements; await the host’s `ready` promise when the caller needs deterministic initialization.

This is deliberately distinct from the reusable component factories in `core.js` and `advanced.js`. Those factories expose configurable APIs and can provide semantic equivalents, but they are not claimed to be pixel-identical to every bespoke archive specimen. Use the source-faithful renderer when parity with the uploaded HTML is the requirement.

### Verification boundary

The source definitions are mechanically copied from the supplied HTML and the renderer includes all 63 unique specimen names. The Playwright regression test loads the checked-in source fixture and the library archive in Chromium. It compares document metadata, archive chrome, each specimen's initialized DOM, computed styles, and per-card screenshots at desktop (1440×1100), tablet (768×1024), and mobile (390×844) viewports. It also checks global search, the iframe theme-switcher bridge, 62 source-supported per-specimen interaction states, nine multi-step interaction sequences, the repaired library Pagination behavior, and all 63 standalone `createFloweryGardenSpecimen(name)` mounts. A separate no-preference motion context checks animation and transition styles, marquee pause-on-hover, and Space-key hold-to-confirm behavior; the main visual suite runs with reduced motion for deterministic screenshots. The test is enforced by `.github/workflows/vengrath-ui-reference-parity.yml`. The passing Chromium run asserts zero differing pixels (pixelmatch threshold 0 with antialiasing included) for archive chrome and all specimen cards at all three viewports: 63 desktop cards, 126 responsive cards, and the archive header/tab chrome. The measured maximum pixel difference was 0.000% at desktop and responsive sizes. All 63 standalone factories were mounted at their source-card width, allowed to complete layout/resize initialization, and checked for source-equivalent structure and readiness; layout-dependent inline geometry is intentionally not compared across different host contexts. Manual assistive-technology and screen-reader review remains separate. The decorative medallion, pollen canvas, and tab-transition bloom are included in the full archive renderer as page chrome; they are not attached to individual results from `createFloweryGardenSpecimen(name)`. The original iframe theme-switcher bridge is also preserved: embedded archives announce `archive:ready`, report `archive:state`, and accept `archive:set` messages to synchronize the selected category and global search. It remains inert when the archive is opened as a top-level page.


### Source defects corrected in the library renderer

The checked-in source fixture exposes three helper-call defects in its archive shell: the final tab-sync pass calls `$$` without a root element, global search reverses the `$` helper arguments when looking up its empty state, and the Pagination specimen calls `$$` without its specimen root. Those defects leave the source page with incomplete hidden/ARIA synchronization, a search error after matching cards, and a nonfunctional Pagination initializer. The library renderer retains the source visuals and intended interactions but supplies the correct root arguments; the browser test records the known source-side errors and requires the library renderer to run without browser errors. This is a deliberate repair of source defects, not an attempt to reproduce broken behavior.
