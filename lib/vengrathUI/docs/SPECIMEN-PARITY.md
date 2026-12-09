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

## Fidelity notes

The reusable factories reproduce the reference specimen's core interaction model and use the Flowery Garden component profile in `styles/vengrathUI.css`. Several patterns that previously had only approximate analogues now have dedicated factories: the circular audio dial, column-fade transition, button-to-form, proximity typography, morphing search, fisheye dock, wheel picker, gooey segmented control, spatial carousel, calendar, application sidebar, hamburger navigation, confirmation dialog, and native anchored popover.

The library factories use semantic native DOM, explicit accessible state, and callbacks rather than copying the archive's page-level tab/search shell. The interactive component gallery includes these factories for side-by-side theme review. This matrix establishes specimen coverage, not pixel-perfect screenshot certification; final visual sign-off still requires browser comparison at the reference viewport and responsive breakpoints.
