# UX Improvements Design — 15 Items

## Decisions

- **Mobile:** Full mobile support (collapsible sidebar, touch targets, responsive tables)
- **Component library:** Radix UI primitives (headless, unstyled — integrates with Void Space theme)
- **Virtualization:** `@tanstack/react-virtual` for opportunities table
- **Undo pattern:** Hybrid — undo toasts for single-item actions, confirm dialogs for bulk operations
- **No other new deps** — skeletons, breadcrumbs, search highlighting, empty states built custom

## Phases

### Phase A: Foundation

**#15 — Accessibility basics**
- `aria-label` on all icon-only buttons (export, delete, close, retry)
- `aria-live="polite"` wrapping toast container
- Visible focus rings: `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]`
- Radix `VisuallyHidden` for screen-reader-only labels
- `role="status"` on loading indicators

**#1 — Mobile-responsive navigation**
- Sidebar collapses to top bar with hamburger at `< 768px`
- Hamburger opens Radix Dialog slide-out drawer with backdrop + focus trap
- Nav links close drawer on click
- Main content full-width on mobile
- Touch targets minimum 44x44px

**#2 — Skeleton loaders**
- `<Skeleton />` component with CSS `@keyframes` shimmer
- Variants: `text`, `card`, `table-row`, `circle`
- Replace "Loading..." in ReportList, OpportunitiesTracker, ReportView, ResearchLauncher
- Purpose-built skeleton layouts matching final page structure

### Phase B: Modals & Panels

**#3 — Focus trapping**
- Replace `ConfirmDialog` with Radix `Dialog` (keeps styling, gains focus trap + Escape + aria)
- Opportunity detail panel wrapped in Radix Dialog as side-sheet
- Keyboard shortcuts help modal gets Radix Dialog

**#9 — Unsaved changes warning**
- Track dirty state: compare current form values vs. last-saved
- On close when dirty: Radix AlertDialog "Discard or Save?"
- `beforeunload` for browser tab close

**#4 — Inline form validation**
- ResearchLauncher: "Topic is required" on blur/submit
- New Opportunity form: field-level errors for title, description, report
- Error text in `var(--danger)`, clear on typing
- Confidence clamps to 0–1

**#8 — Status tooltips**
- Radix `Tooltip` on all status badges
- Content explains status + hints next action
- 300ms enter delay, 0ms leave

### Phase C: Tables & Data

**#10 — Keyboard table navigation**
- Rows get `tabIndex={0}` + `onKeyDown`
- Arrow Up/Down moves focus, Enter opens detail, Space toggles checkbox
- Home/End jump to first/last row
- Visual focus ring on focused row

**#6 — Search result highlighting**
- `<Highlight text={text} query={searchTerm} />` component
- Regex split, `<mark>` with `var(--warning-muted)` background
- Applied to report titles/summaries, opportunity titles
- Case-insensitive

**#7 — Optimistic UI updates**
- `useUpdateOpportunity` gets `onMutate` (snapshot + cache update)
- `onError` rollback, `onSettled` invalidation
- Applied to status changes, accept/dismiss, detail panel save

**#11 — Table virtualization**
- `@tanstack/react-virtual` on OpportunitiesTracker table body
- Render visible rows + overscan 5
- Fixed row height 48px
- Preserves sort, filter, checkbox, keyboard nav

### Phase D: Polish

**#5 — Empty state illustrations**
- `<EmptyState icon={...} title="..." action={...} />` component
- Simple geometric SVGs matching Void Space theme
- Specific messages + CTAs per page
- Filtered-empty vs. truly-empty get different messages

**#12 — Progress indicator refinements**
- Elapsed time counter: "Elapsed: 2m 34s"
- Hint: "Deep research typically takes 3–10 minutes"
- Indeterminate animated progress bar connecting stepper dots

**#13 — Undo toasts (hybrid)**
- Single-item dismiss/delete: execute → undo toast 5s with countdown
- Undo reverses action (re-create or re-status)
- Bulk operations: keep confirm dialogs

**#14 — Breadcrumb navigation**
- `<Breadcrumbs items={[{label, href}]} />` component
- ReportView: `Reports > Report Title`
- OpportunitiesTracker detail: `Opportunities > Opportunity Title`
- Last item is current page (not a link), `>` separator in `var(--text-muted)`
