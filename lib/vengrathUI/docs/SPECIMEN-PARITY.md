# Flowery Garden specimen parity

This matrix is derived from the `add(...)` registrations in the uploaded `flowery-garden.html` reference. The source registers **63 distinct specimens**. Every registered specimen now has a named factory in the Vengrath UI public API.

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

This matrix is a name-to-factory coverage map. It is **not proof of one-to-one visual or behavioral parity**. The first implementation pass incorrectly treated the existence of a factory as evidence that its rendered DOM, CSS, states, and interactions matched the reference. That was too broad a claim.

The latest parity pass has corrected several concrete mismatches and updated the gallery to use reference data: the two-sided rotating infocard, feedback button-to-form, proximity-weight typography, compare wipe, tilt/glare pass, simulated full-screen loading layer, offline toggle, inline citation marker, hamburger links, dynamic island, inline command palette, folding toolbar, undoable removal, four-section ColumnFade transition, five-item fisheye dock, twelve-category spatial carousel, eight-value wheel picker, and six-action radial menu.

### Known outstanding differences

The following reference behaviors still need direct implementation or a browser comparison before this matrix can be marked complete: the empty/error state toggle; sortable-table row selection and pagination; notification read/clear behavior; file-dropzone filename and size feedback; the context-menu surface positioning and dismissal behavior; the multi-step form's input and review states; the source calendar's initial selected date; and the exact tab, accordion, rating, filter-chip, and sidebar specimen data. The modal and right-side drawer also need comparison against the archive's in-card overlay behavior rather than assuming native dialog equivalence.

The factories use native DOM and callbacks, but that architectural choice does not itself guarantee parity. A final sign-off requires comparing each of the 63 reference specimens at the same viewport, checking responsive layouts and reduced-motion behavior, and exercising every interactive state. No pixel-level or complete browser sign-off is claimed by this document.
