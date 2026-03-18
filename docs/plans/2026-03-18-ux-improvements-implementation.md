# UX Improvements Implementation Plan (15 Items)

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement 15 UX improvements across accessibility, responsive design, loading states, focus management, validation, tooltips, keyboard navigation, search highlighting, optimistic updates, virtualization, empty states, progress indicators, undo toasts, and breadcrumbs.

**Architecture:** Radix UI primitives for headless accessible components (Dialog, Tooltip, VisuallyHidden), @tanstack/react-virtual for table virtualization. All custom components follow the existing Void Space dark theme via CSS variables. No styling library changes.

**Tech Stack:** React 19, TypeScript, Radix UI, @tanstack/react-virtual, TanStack Query (existing), Tailwind CSS 4 (existing)

---

### Task 1: Install dependencies

**Files:**
- Modify: `frontend/package.json`

**Step 1: Install Radix UI packages and TanStack Virtual**

```bash
cd frontend
npm install @radix-ui/react-dialog @radix-ui/react-tooltip @radix-ui/react-visually-hidden @tanstack/react-virtual
```

**Step 2: Verify installation**

```bash
cd frontend && npx tsc --noEmit
```
Expected: No errors

**Step 3: Commit**

```bash
git add frontend/package.json frontend/package-lock.json
git commit -m "chore: add Radix UI and TanStack Virtual dependencies"
```

---

### Task 2: Add global focus ring styles and aria-live region

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/App.tsx`

**Step 1: Add focus-visible styles to `index.css`**

Add after the scrollbar styles (after line 66):

```css
/* Focus ring for accessibility */
button:focus-visible,
a:focus-visible,
input:focus-visible,
textarea:focus-visible,
select:focus-visible,
[tabindex]:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Remove default outline since we use focus-visible */
button:focus:not(:focus-visible),
a:focus:not(:focus-visible),
input:focus:not(:focus-visible),
textarea:focus:not(:focus-visible),
select:focus:not(:focus-visible),
[tabindex]:focus:not(:focus-visible) {
  outline: none;
}
```

**Step 2: Wrap Toaster in aria-live region in `App.tsx`**

Change lines 28-39 from:
```tsx
<Toaster
  position="bottom-right"
  toastOptions={{...}}
/>
```
to:
```tsx
<div aria-live="polite" aria-atomic="false">
  <Toaster
    position="bottom-right"
    toastOptions={{
      style: {
        background: "var(--surface)",
        color: "var(--text)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        fontSize: 14,
      },
    }}
  />
</div>
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/index.css frontend/src/App.tsx
git commit -m "feat: add global focus-visible rings and aria-live toast region"
```

---

### Task 3: Add aria-labels to all icon-only buttons

**Files:**
- Modify: `frontend/src/pages/ResearchLauncher.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/ReportView.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`
- Modify: `frontend/src/components/OpportunityDetailPanel.tsx`
- Modify: `frontend/src/components/KeyboardShortcutsHelp.tsx`

**Step 1: ResearchLauncher — add aria-labels to Retry and Re-run buttons**

At line 279 (Retry button), add `aria-label="Retry research"`:
```tsx
<button
  aria-label="Retry research"
  onClick={(e) => {
```

At line 300 (Re-run button), add `aria-label="Re-run research"`:
```tsx
<button
  aria-label="Re-run research"
  onClick={(e) => {
```

**Step 2: ReportList — add aria-labels to Export and Delete buttons**

At line 211 (Export button), add `aria-label="Export report"`:
```tsx
<button
  aria-label="Export report"
  onClick={(e) => handleExport(e, report.id)}
```

At line 224 (Delete button), add `aria-label="Delete report"`:
```tsx
<button
  aria-label="Delete report"
  onClick={(e) => {
```

**Step 3: ReportView — add aria-labels to action buttons**

At line 106 (Download button), add `aria-label="Download report"`.
At line 113 (Archive button), add `aria-label="Archive report"`.
At line 122 (Mark reviewed button), add `aria-label="Mark report as reviewed"`.
At lines 283-312 (Accept/Dismiss buttons for opportunities), add `aria-label="Accept opportunity"` and `aria-label="Dismiss opportunity"`.

**Step 4: OpportunitiesTracker — add aria-labels**

At line 451 (bulk Accept), add `aria-label="Accept selected opportunities"`.
At line 464 (bulk Dismiss), add `aria-label="Dismiss selected opportunities"`.
At line 477 (bulk Delete), add `aria-label="Delete selected opportunities"`.

**Step 5: OpportunityDetailPanel — add aria-label to close button**

At line 115 (close button ✕), add `aria-label="Close detail panel"`:
```tsx
<button
  aria-label="Close detail panel"
  onClick={onClose}
```

**Step 6: KeyboardShortcutsHelp — add aria-label to close button**

At line 78 (close button), add `aria-label="Close keyboard shortcuts"`.

**Step 7: Add role="status" to all loading indicators**

In ResearchLauncher line 222, ReportList line 161, ReportView line 32, OpportunitiesTracker line 494:
Change `<p className="text-sm"` to `<p role="status" className="text-sm"`.

**Step 8: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 9: Commit**

```bash
git add frontend/src/pages/ frontend/src/components/
git commit -m "feat: add aria-labels to all icon buttons and role=status to loading indicators"
```

---

### Task 4: Create Skeleton component

**Files:**
- Create: `frontend/src/components/Skeleton.tsx`

**Step 1: Create the Skeleton component**

```tsx
import type { CSSProperties } from "react";

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: number;
  className?: string;
  style?: CSSProperties;
}

export default function Skeleton({
  width = "100%",
  height = 16,
  borderRadius = 4,
  className = "",
  style,
}: SkeletonProps) {
  return (
    <div
      className={`animate-pulse ${className}`}
      style={{
        width,
        height,
        borderRadius,
        background: "var(--border-subtle)",
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard() {
  return (
    <div
      className="px-5 py-4"
      style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
    >
      <Skeleton width="60%" height={14} className="mb-2" />
      <Skeleton width="90%" height={12} className="mb-1" />
      <Skeleton width="70%" height={12} className="mb-2" />
      <Skeleton width="30%" height={10} />
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr style={{ borderBottom: "1px solid var(--border)" }}>
      <td className="px-4 py-3"><Skeleton width={16} height={16} /></td>
      <td className="px-4 py-3">
        <Skeleton width="80%" height={14} className="mb-1" />
        <Skeleton width="50%" height={10} />
      </td>
      <td className="px-4 py-3"><Skeleton width={60} height={20} borderRadius={4} /></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Skeleton width={48} height={6} borderRadius={2} />
          <Skeleton width={24} height={10} />
        </div>
      </td>
      <td className="px-4 py-3"><Skeleton width={40} height={12} /></td>
      <td className="px-4 py-3"><Skeleton width={70} height={20} borderRadius={4} /></td>
      <td className="px-4 py-3"><Skeleton width={60} height={12} /></td>
    </tr>
  );
}

export function SkeletonReportView() {
  return (
    <div>
      <Skeleton width="40%" height={20} className="mb-2" />
      <Skeleton width="30%" height={12} className="mb-6" />
      <div
        className="border px-5 py-4 mb-6"
        style={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 8 }}
      >
        <Skeleton width="100%" height={14} className="mb-2" />
        <Skeleton width="85%" height={14} />
      </div>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="border px-5 py-4 mb-4"
          style={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 8 }}
        >
          <Skeleton width="50%" height={14} className="mb-3" />
          <Skeleton width="100%" height={12} className="mb-1" />
          <Skeleton width="95%" height={12} className="mb-1" />
          <Skeleton width="80%" height={12} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonJobList() {
  return (
    <div
      className="border overflow-hidden"
      style={{ borderColor: "var(--border)", borderRadius: 8 }}
    >
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex items-center justify-between px-4 py-3"
          style={{
            background: "var(--surface)",
            borderBottom: i < 3 ? "1px solid var(--border)" : "none",
          }}
        >
          <div className="flex-1 mr-4">
            <Skeleton width="70%" height={14} className="mb-1" />
            <Skeleton width="30%" height={10} />
          </div>
          <Skeleton width={60} height={20} borderRadius={4} />
        </div>
      ))}
    </div>
  );
}
```

**Step 2: Add the Tailwind animate-pulse keyframe to index.css**

Add after the focus-visible styles:

```css
/* Skeleton shimmer animation */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/components/Skeleton.tsx frontend/src/index.css
git commit -m "feat: create Skeleton component with card, table-row, report, and job-list variants"
```

---

### Task 5: Replace loading text with skeletons in all pages

**Files:**
- Modify: `frontend/src/pages/ResearchLauncher.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/ReportView.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`

**Step 1: ResearchLauncher — replace "Loading..." (line 222)**

Add import:
```tsx
import { SkeletonJobList } from "../components/Skeleton";
```

Replace line 222:
```tsx
<p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading...</p>
```
with:
```tsx
<SkeletonJobList />
```

**Step 2: ReportList — replace "Loading reports..." (line 161)**

Add import:
```tsx
import { SkeletonCard } from "../components/Skeleton";
```

Replace lines 160-161:
```tsx
{isLoading ? (
  <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading reports...</p>
```
with:
```tsx
{isLoading ? (
  <div
    className="border overflow-hidden"
    style={{ borderColor: "var(--border)", borderRadius: 8 }}
  >
    {Array.from({ length: 3 }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
```

**Step 3: ReportView — replace "Loading report..." (line 32)**

Add import:
```tsx
import { SkeletonReportView } from "../components/Skeleton";
```

Replace line 32:
```tsx
return <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading report...</p>;
```
with:
```tsx
return <SkeletonReportView />;
```

**Step 4: OpportunitiesTracker — replace "Loading..." (line 494)**

Add import:
```tsx
import { SkeletonTableRow } from "../components/Skeleton";
```

Replace lines 493-494:
```tsx
{isLoading ? (
  <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading...</p>
```
with:
```tsx
{isLoading ? (
  <div className="overflow-x-auto">
    <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
      <tbody>
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonTableRow key={i} />
        ))}
      </tbody>
    </table>
  </div>
```

**Step 5: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 6: Commit**

```bash
git add frontend/src/pages/
git commit -m "feat: replace loading text with skeleton loaders in all pages"
```

---

### Task 6: Mobile-responsive sidebar navigation

**Files:**
- Modify: `frontend/src/components/Layout.tsx`
- Modify: `frontend/src/index.css`

**Step 1: Rewrite Layout.tsx with responsive sidebar**

Replace the entire content of `Layout.tsx`:

```tsx
import { useState, useMemo, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import KeyboardShortcutsHelp from "./KeyboardShortcutsHelp";
import * as Dialog from "@radix-ui/react-dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

const navItems = [
  { path: "/", label: "Research", icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" },
  { path: "/reports", label: "Reports", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { path: "/opportunities", label: "Opportunities", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
];

function NavContent({ location, onNavigate }: { location: ReturnType<typeof useLocation>; onNavigate?: () => void }) {
  return (
    <>
      <nav className="flex-1 py-3 px-3">
        {navItems.map((item) => {
          const active = item.path === "/"
            ? location.pathname === "/"
            : location.pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              className="flex items-center gap-3 px-3 py-2 text-sm transition-colors duration-100"
              style={{
                borderRadius: 6,
                color: active ? "var(--text-strong)" : "var(--text-muted)",
                background: active ? "var(--primary-muted)" : "transparent",
                minHeight: 44,
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = "var(--border-subtle)";
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = "transparent";
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div
        className="px-5 py-4 border-t"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
          Gemini Deep Research
        </div>
        <div
          className="mt-1"
          style={{ color: "var(--text-muted)", fontSize: 10, opacity: 0.6 }}
        >
          ? for shortcuts
        </div>
      </div>
    </>
  );
}

export default function Layout() {
  const location = useLocation();
  const [showHelp, setShowHelp] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const shortcuts = useMemo(() => [
    {
      key: "?",
      handler: () => setShowHelp((prev) => !prev),
      description: "Show keyboard shortcuts help",
    },
    {
      key: "Escape",
      handler: () => setShowHelp(false),
      description: "Close help modal",
    },
  ], []);

  useKeyboardShortcuts(shortcuts);

  return (
    <div className="flex h-screen" style={{ background: "var(--bg)" }}>
      {/* Desktop sidebar */}
      <aside
        className="sidebar-desktop flex-col border-r"
        style={{
          width: 248,
          minWidth: 248,
          background: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <div
          className="flex items-center gap-2 px-5 h-14 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div
            className="w-6 h-6 rounded flex items-center justify-center"
            style={{ background: "var(--primary)", borderRadius: 6 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0d1117" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
              <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
            </svg>
          </div>
          <span className="font-semibold text-sm" style={{ color: "var(--text-strong)" }}>
            Research Report
          </span>
        </div>

        <NavContent location={location} />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="mobile-topbar">
        <div
          className="flex items-center justify-between px-4 h-14 border-b"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded flex items-center justify-center"
              style={{ background: "var(--primary)", borderRadius: 6 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0d1117" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
                <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
              </svg>
            </div>
            <span className="font-semibold text-sm" style={{ color: "var(--text-strong)" }}>
              Research Report
            </span>
          </div>

          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Trigger asChild>
              <button
                aria-label="Open navigation menu"
                className="p-2"
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text)",
                  minWidth: 44,
                  minHeight: 44,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12h18M3 6h18M3 18h18" />
                </svg>
              </button>
            </Dialog.Trigger>

            <Dialog.Portal>
              <Dialog.Overlay
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.5)",
                  zIndex: 100,
                }}
              />
              <Dialog.Content
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: 280,
                  maxWidth: "85vw",
                  background: "var(--surface)",
                  borderRight: "1px solid var(--border)",
                  zIndex: 101,
                  display: "flex",
                  flexDirection: "column",
                  overflowY: "auto",
                }}
              >
                <Dialog.Title asChild>
                  <VisuallyHidden>Navigation menu</VisuallyHidden>
                </Dialog.Title>
                <div
                  className="flex items-center justify-between px-5 h-14 border-b"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span className="font-semibold text-sm" style={{ color: "var(--text-strong)" }}>
                    Menu
                  </span>
                  <Dialog.Close asChild>
                    <button
                      aria-label="Close navigation menu"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--text-muted)",
                        padding: 4,
                        minWidth: 44,
                        minHeight: 44,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      &#x2715;
                    </button>
                  </Dialog.Close>
                </div>
                <NavContent location={location} onNavigate={() => setMobileOpen(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>

      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto main-content-padding py-8">
          <Outlet />
        </div>
      </main>

      <KeyboardShortcutsHelp open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
```

**Step 2: Add responsive CSS to `index.css`**

Add after the animate-pulse styles:

```css
/* Responsive layout */
.sidebar-desktop {
  display: flex;
}
.mobile-topbar {
  display: none;
}
.main-content-padding {
  padding-left: 2rem;
  padding-right: 2rem;
}

@media (max-width: 767px) {
  .sidebar-desktop {
    display: none !important;
  }
  .mobile-topbar {
    display: block;
    position: sticky;
    top: 0;
    z-index: 50;
  }
  .main-content-padding {
    padding-left: 1rem;
    padding-right: 1rem;
  }
}
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/components/Layout.tsx frontend/src/index.css
git commit -m "feat: responsive sidebar — collapses to hamburger drawer on mobile"
```

---

### Task 7: Replace ConfirmDialog with Radix Dialog

**Files:**
- Modify: `frontend/src/components/ConfirmDialog.tsx`

**Step 1: Rewrite ConfirmDialog using Radix Dialog**

```tsx
import * as Dialog from "@radix-ui/react-dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ open, title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.5)",
          }}
        />
        <Dialog.Content
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1001,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: 24,
            maxWidth: 400,
            width: "90%",
          }}
        >
          <Dialog.Title
            className="text-sm font-semibold mb-2"
            style={{ color: "var(--text-strong)" }}
          >
            {title}
          </Dialog.Title>
          <Dialog.Description
            className="text-sm mb-5"
            style={{ color: "var(--text-muted)", lineHeight: 1.5 }}
          >
            {message}
          </Dialog.Description>
          <div className="flex items-center justify-end gap-2">
            <Dialog.Close asChild>
              <button
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  background: "var(--border-subtle)",
                  color: "var(--text)",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </Dialog.Close>
            <button
              onClick={onConfirm}
              className="px-3 py-1.5 text-xs font-medium"
              style={{
                background: "var(--danger)",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Confirm
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

**Step 2: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add frontend/src/components/ConfirmDialog.tsx
git commit -m "feat: replace ConfirmDialog with Radix Dialog for focus trapping and accessibility"
```

---

### Task 8: Replace KeyboardShortcutsHelp with Radix Dialog

**Files:**
- Modify: `frontend/src/components/KeyboardShortcutsHelp.tsx`

**Step 1: Rewrite using Radix Dialog**

```tsx
import * as Dialog from "@radix-ui/react-dialog";

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onClose: () => void;
}

const shortcuts = [
  { keys: "?", description: "Show this help" },
  { keys: "N", description: "Focus topic input (Research page)" },
  { keys: "/", description: "Focus search input" },
  { keys: "Escape", description: "Close panel/modal" },
];

const badgeStyle: React.CSSProperties = {
  background: "var(--surface-raised)",
  borderRadius: 4,
  color: "var(--text-muted)",
  padding: "2px 6px",
  fontSize: 11,
  fontFamily: "monospace",
  fontWeight: 500,
  display: "inline-block",
  minWidth: 20,
  textAlign: "center",
};

export default function KeyboardShortcutsHelp({ open, onClose }: KeyboardShortcutsHelpProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.5)",
          }}
        />
        <Dialog.Content
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1001,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: 24,
            maxWidth: 360,
            width: "90%",
          }}
        >
          <Dialog.Title
            className="text-sm font-semibold mb-4"
            style={{ color: "var(--text-strong)" }}
          >
            Keyboard shortcuts
          </Dialog.Title>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {shortcuts.map((s) => (
              <div
                key={s.keys}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span className="text-sm" style={{ color: "var(--text)" }}>
                  {s.description}
                </span>
                <span style={badgeStyle}>{s.keys}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5">
            <Dialog.Close asChild>
              <button
                aria-label="Close keyboard shortcuts"
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  background: "var(--border-subtle)",
                  color: "var(--text)",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

**Step 2: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add frontend/src/components/KeyboardShortcutsHelp.tsx
git commit -m "feat: migrate KeyboardShortcutsHelp to Radix Dialog"
```

---

### Task 9: Wrap OpportunityDetailPanel in Radix Dialog (focus trap + unsaved changes)

**Files:**
- Modify: `frontend/src/components/OpportunityDetailPanel.tsx`

**Step 1: Rewrite with Radix Dialog + dirty state tracking**

```tsx
import { useState, useEffect, useCallback } from "react";
import { useUpdateOpportunity } from "../hooks/useOpportunities";
import { statusStyle } from "../utils/status";
import type { Opportunity } from "../types";
import toast from "react-hot-toast";
import * as Dialog from "@radix-ui/react-dialog";
import * as AlertDialog from "@radix-ui/react-alert-dialog";

interface OpportunityDetailPanelProps {
  opportunity: Opportunity | null;
  onClose: () => void;
}

function impactColor(impact: string | null): string {
  switch (impact) {
    case "high": return "var(--accent)";
    case "medium": return "var(--warning)";
    case "low": return "var(--text-muted)";
    default: return "var(--text-muted)";
  }
}

export default function OpportunityDetailPanel({ opportunity, onClose }: OpportunityDetailPanelProps) {
  const updateOpp = useUpdateOpportunity();

  const [notes, setNotes] = useState("");
  const [deadline, setDeadline] = useState("");
  const [outcome, setOutcome] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);

  // Track initial values for dirty checking
  const [initialValues, setInitialValues] = useState({ notes: "", deadline: "", outcome: "", tagsInput: "" });

  useEffect(() => {
    if (opportunity) {
      const n = opportunity.notes || "";
      const d = opportunity.deadline || "";
      const o = opportunity.outcome || "";
      const t = opportunity.tags?.join(", ") || "";
      setNotes(n);
      setDeadline(d);
      setOutcome(o);
      setTagsInput(t);
      setInitialValues({ notes: n, deadline: d, outcome: o, tagsInput: t });
    }
  }, [opportunity]);

  const isDirty = notes !== initialValues.notes ||
    deadline !== initialValues.deadline ||
    outcome !== initialValues.outcome ||
    tagsInput !== initialValues.tagsInput;

  const handleClose = useCallback(() => {
    if (isDirty) {
      setShowUnsavedWarning(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  // Warn on browser tab close
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  if (!opportunity) return null;

  const handleSave = () => {
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    updateOpp.mutate(
      {
        id: opportunity.id,
        data: {
          notes: notes || undefined,
          deadline: deadline || undefined,
          outcome: outcome || undefined,
          tags: tags.length > 0 ? tags : undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success("Opportunity updated");
          setInitialValues({ notes, deadline, outcome, tagsInput });
        },
        onError: () => toast.error("Failed to update opportunity"),
      }
    );
  };

  const inputStyle: React.CSSProperties = {
    background: "var(--bg)",
    borderColor: "var(--border)",
    color: "var(--text-strong)",
    borderRadius: 6,
    outline: "none",
    width: "100%",
  };

  return (
    <>
      <Dialog.Root open={true} onOpenChange={(isOpen) => { if (!isOpen) handleClose(); }}>
        <Dialog.Portal>
          <Dialog.Overlay
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.3)",
              zIndex: 40,
            }}
          />
          <Dialog.Content
            aria-describedby={undefined}
            style={{
              position: "fixed",
              top: 0,
              right: 0,
              bottom: 0,
              width: 400,
              maxWidth: "100vw",
              background: "var(--surface)",
              borderLeft: "1px solid var(--border)",
              zIndex: 50,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between px-5 py-4"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <div className="flex-1 min-w-0 mr-3">
                <Dialog.Title
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-strong)" }}
                >
                  {opportunity.title}
                </Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button
                  aria-label="Close detail panel"
                  className="shrink-0 text-sm"
                  style={{
                    color: "var(--text-muted)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    lineHeight: 1,
                    padding: 4,
                    minWidth: 44,
                    minHeight: 44,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  &#x2715;
                </button>
              </Dialog.Close>
            </div>

            {/* Body */}
            <div className="flex-1 px-5 py-4 space-y-4">
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                  Description
                </p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text)" }}>
                  {opportunity.description}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {opportunity.category && (
                  <span
                    className="text-xs px-1.5 py-0.5"
                    style={{ background: "var(--border-subtle)", color: "var(--text-muted)", borderRadius: 4 }}
                  >
                    {opportunity.category}
                  </span>
                )}
                <span
                  className="text-xs font-medium px-1.5 py-0.5"
                  style={{ borderRadius: 4, ...statusStyle(opportunity.status) }}
                >
                  {opportunity.status}
                </span>
              </div>

              {opportunity.confidence != null && (
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                    Confidence
                  </p>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-1.5 rounded-sm overflow-hidden flex-1"
                      style={{ background: "var(--border)" }}
                    >
                      <div
                        className="h-full rounded-sm"
                        style={{
                          width: `${Math.round(opportunity.confidence * 100)}%`,
                          background: "var(--primary)",
                        }}
                      />
                    </div>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {Math.round(opportunity.confidence * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {opportunity.impact && (
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                    Impact
                  </p>
                  <span
                    className="text-xs font-medium"
                    style={{ color: impactColor(opportunity.impact) }}
                  >
                    {opportunity.impact}
                  </span>
                </div>
              )}

              <div style={{ borderTop: "1px solid var(--border)" }} />

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  className="border px-2.5 py-1.5 text-sm resize-none"
                  style={inputStyle}
                  placeholder="Add notes..."
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                  Deadline
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="border px-2.5 py-1.5 text-sm"
                  style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                  Outcome
                </label>
                <textarea
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  rows={3}
                  className="border px-2.5 py-1.5 text-sm resize-none"
                  style={inputStyle}
                  placeholder="Describe the outcome..."
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="border px-2.5 py-1.5 text-sm"
                  style={inputStyle}
                  placeholder="tag1, tag2, tag3"
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
                />
              </div>
            </div>

            {/* Footer */}
            <div
              className="px-5 py-4"
              style={{ borderTop: "1px solid var(--border)" }}
            >
              <button
                onClick={handleSave}
                disabled={updateOpp.isPending}
                className="w-full px-3 py-2 text-sm font-medium transition-opacity duration-100 disabled:opacity-40"
                style={{
                  background: "var(--primary)",
                  color: "#0d1117",
                  borderRadius: 6,
                  border: "none",
                  cursor: updateOpp.isPending ? "default" : "pointer",
                }}
              >
                {updateOpp.isPending ? "Saving..." : "Save changes"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Unsaved changes warning */}
      <AlertDialog.Root open={showUnsavedWarning} onOpenChange={setShowUnsavedWarning}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              zIndex: 1000,
            }}
          />
          <AlertDialog.Content
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 1001,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: 24,
              maxWidth: 400,
              width: "90%",
            }}
          >
            <AlertDialog.Title
              className="text-sm font-semibold mb-2"
              style={{ color: "var(--text-strong)" }}
            >
              Unsaved changes
            </AlertDialog.Title>
            <AlertDialog.Description
              className="text-sm mb-5"
              style={{ color: "var(--text-muted)", lineHeight: 1.5 }}
            >
              You have unsaved changes. Do you want to discard them?
            </AlertDialog.Description>
            <div className="flex items-center justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button
                  className="px-3 py-1.5 text-xs font-medium"
                  style={{
                    background: "var(--border-subtle)",
                    color: "var(--text)",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  Keep editing
                </button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 text-xs font-medium"
                  style={{
                    background: "var(--danger)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  Discard
                </button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
```

**Step 2: Install AlertDialog**

```bash
cd frontend && npm install @radix-ui/react-alert-dialog
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/components/OpportunityDetailPanel.tsx frontend/package.json frontend/package-lock.json
git commit -m "feat: OpportunityDetailPanel with Radix Dialog focus trap and unsaved changes warning"
```

---

### Task 10: Inline form validation

**Files:**
- Modify: `frontend/src/pages/ResearchLauncher.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`

**Step 1: Add validation state to ResearchLauncher**

Add state after line 13:
```tsx
const [topicError, setTopicError] = useState("");
```

Add validation to handleSubmit (replace lines 31-41):
```tsx
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!topic.trim()) {
    setTopicError("Topic is required");
    topicRef.current?.focus();
    return;
  }
  setTopicError("");
  const result = await createResearch.mutateAsync({
    topic: topic.trim(),
    context: context.trim() || undefined,
  });
  setActiveJobId(result.id);
  setTopic("");
  setContext("");
};
```

Add onBlur validation to the topic input (after line 90):
```tsx
onBlur={(e) => {
  e.currentTarget.style.borderColor = "var(--border)";
  if (!topic.trim()) setTopicError("Topic is required");
}}
onChange={(e) => {
  setTopic(e.target.value);
  if (topicError) setTopicError("");
}}
```

Add error message after the topic input (after the closing `/>` around line 102):
```tsx
{topicError && (
  <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{topicError}</p>
)}
```

**Step 2: Add validation to OpportunitiesTracker new form**

Add state variables after line 90:
```tsx
const [formErrors, setFormErrors] = useState<Record<string, string>>({});
```

Update handleCreateSubmit (replace lines 180-206):
```tsx
const handleCreateSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  const errors: Record<string, string> = {};
  if (!newTitle.trim()) errors.title = "Title is required";
  if (!newDesc.trim()) errors.description = "Description is required";
  if (!newReportId) errors.report = "Report is required";
  const conf = parseFloat(newConfidence);
  if (isNaN(conf) || conf < 0 || conf > 1) errors.confidence = "Must be between 0 and 1";
  if (Object.keys(errors).length > 0) {
    setFormErrors(errors);
    return;
  }
  setFormErrors({});
  createOpp.mutate(
    {
      report_id: newReportId,
      title: newTitle.trim(),
      description: newDesc.trim(),
      category: newCategory.trim() || undefined,
      confidence: conf || undefined,
      impact: newImpact,
    },
    {
      onSuccess: () => {
        toast.success("Opportunity created");
        setNewTitle("");
        setNewDesc("");
        setNewCategory("");
        setNewConfidence("0.5");
        setNewImpact("medium");
        setNewReportId("");
        setShowNewForm(false);
      },
      onError: () => toast.error("Failed to create opportunity"),
    }
  );
};
```

Add error messages below each input in the new form. After the Title input (around line 304), add:
```tsx
{formErrors.title && (
  <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{formErrors.title}</p>
)}
```

Same pattern for description, confidence, and report inputs.

Also add `onChange` handlers that clear the specific error:
```tsx
onChange={(e) => {
  setNewTitle(e.target.value);
  if (formErrors.title) setFormErrors(prev => { const next = {...prev}; delete next.title; return next; });
}}
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/pages/ResearchLauncher.tsx frontend/src/pages/OpportunitiesTracker.tsx
git commit -m "feat: inline form validation with error messages for research and opportunity forms"
```

---

### Task 11: Status tooltips with Radix Tooltip

**Files:**
- Create: `frontend/src/components/StatusBadge.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/pages/ResearchLauncher.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`
- Modify: `frontend/src/components/OpportunityDetailPanel.tsx`

**Step 1: Create StatusBadge component**

```tsx
import * as Tooltip from "@radix-ui/react-tooltip";
import { statusStyle } from "../utils/status";

const STATUS_DESCRIPTIONS: Record<string, string> = {
  pending: "Waiting to start research",
  researching: "Gemini is researching this topic...",
  generating: "Generating structured report from research",
  reviewing: "Extracting opportunities from the report",
  completed: "Research complete — view the report",
  failed: "Research failed — retry or check the error",
  draft: "Report not yet reviewed",
  reviewed: "Report has been reviewed",
  archived: "Report archived",
  suggested: "AI-suggested opportunity — accept or dismiss",
  accepted: "Opportunity accepted for tracking",
  dismissed: "Opportunity dismissed",
  in_progress: "Opportunity is being acted on",
  acted_on: "Opportunity has been completed",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const description = STATUS_DESCRIPTIONS[status];

  return (
    <Tooltip.Root delayDuration={300}>
      <Tooltip.Trigger asChild>
        <span
          className={`text-xs font-medium px-2 py-0.5 ${className}`}
          style={{ borderRadius: 4, cursor: "default", ...statusStyle(status) }}
        >
          {status.replace("_", " ")}
        </span>
      </Tooltip.Trigger>
      {description && (
        <Tooltip.Portal>
          <Tooltip.Content
            side="top"
            sideOffset={4}
            className="text-xs px-2.5 py-1.5"
            style={{
              background: "var(--surface-raised)",
              color: "var(--text)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              maxWidth: 220,
              zIndex: 2000,
            }}
          >
            {description}
            <Tooltip.Arrow style={{ fill: "var(--surface-raised)" }} />
          </Tooltip.Content>
        </Tooltip.Portal>
      )}
    </Tooltip.Root>
  );
}
```

**Step 2: Wrap App in Tooltip.Provider in `App.tsx`**

Add import:
```tsx
import * as Tooltip from "@radix-ui/react-tooltip";
```

Wrap the return value inside `<Tooltip.Provider delayDuration={300}>`:
```tsx
return (
  <QueryClientProvider client={queryClient}>
    <Tooltip.Provider delayDuration={300}>
      <ErrorBoundary>
        ...
      </ErrorBoundary>
      <div aria-live="polite" aria-atomic="false">
        <Toaster ... />
      </div>
    </Tooltip.Provider>
  </QueryClientProvider>
);
```

**Step 3: Replace all inline status badge `<span>` elements with `<StatusBadge>`**

In ResearchLauncher (lines 312-317), ReportList (lines 241-246), and OpportunityDetailPanel (lines 157-163), replace:
```tsx
<span
  className="text-xs font-medium px-2 py-0.5"
  style={{ borderRadius: 4, ...statusStyle(someStatus) }}
>
  {someStatus}
</span>
```
with:
```tsx
<StatusBadge status={someStatus} />
```

Import `StatusBadge` in each file:
```tsx
import StatusBadge from "../components/StatusBadge";
```

**Step 4: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 5: Commit**

```bash
git add frontend/src/components/StatusBadge.tsx frontend/src/App.tsx frontend/src/pages/ frontend/src/components/OpportunityDetailPanel.tsx
git commit -m "feat: add StatusBadge with Radix Tooltip showing status descriptions"
```

---

### Task 12: Keyboard table navigation in OpportunitiesTracker

**Files:**
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`

**Step 1: Add keyboard navigation to table rows**

Add a state variable for the focused row index after the existing state declarations:
```tsx
const [focusedRowIdx, setFocusedRowIdx] = useState<number>(-1);
```

Add a `ref` for the table body:
```tsx
const tbodyRef = useRef<HTMLTableSectionElement>(null);
```

Add a keyboard handler function:
```tsx
const handleTableKeyDown = (e: React.KeyboardEvent, idx: number, opp: Opportunity) => {
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault();
      if (opportunities && idx < opportunities.length - 1) {
        setFocusedRowIdx(idx + 1);
        const nextRow = tbodyRef.current?.children[idx + 1] as HTMLElement;
        nextRow?.focus();
      }
      break;
    case "ArrowUp":
      e.preventDefault();
      if (idx > 0) {
        setFocusedRowIdx(idx - 1);
        const prevRow = tbodyRef.current?.children[idx - 1] as HTMLElement;
        prevRow?.focus();
      }
      break;
    case "Enter":
      e.preventDefault();
      setSelectedOpportunity(opp);
      break;
    case " ":
      e.preventDefault();
      toggleSelect(opp.id);
      break;
    case "Home":
      e.preventDefault();
      setFocusedRowIdx(0);
      (tbodyRef.current?.children[0] as HTMLElement)?.focus();
      break;
    case "End":
      e.preventDefault();
      if (opportunities) {
        const lastIdx = opportunities.length - 1;
        setFocusedRowIdx(lastIdx);
        (tbodyRef.current?.children[lastIdx] as HTMLElement)?.focus();
      }
      break;
  }
};
```

Modify the `<tbody>` to use the ref:
```tsx
<tbody ref={tbodyRef}>
```

Modify each `<tr>` to be focusable with keyboard handling:
```tsx
<tr
  key={opp.id}
  tabIndex={0}
  role="row"
  className="transition-colors duration-100"
  style={{
    borderBottom: "1px solid var(--border)",
    cursor: "pointer",
    outline: "none",
  }}
  onClick={() => setSelectedOpportunity(opp)}
  onKeyDown={(e) => handleTableKeyDown(e, idx, opp)}
  onFocus={() => setFocusedRowIdx(idx)}
  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface)")}
  onMouseLeave={(e) => (e.currentTarget.style.background = focusedRowIdx === idx ? "var(--surface)" : "transparent")}
>
```

Note: the `opportunities.map((opp)` needs to become `opportunities.map((opp, idx)` to pass the index.

**Step 2: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add frontend/src/pages/OpportunitiesTracker.tsx
git commit -m "feat: keyboard navigation for opportunities table (arrow keys, Enter, Space, Home/End)"
```

---

### Task 13: Search result highlighting

**Files:**
- Create: `frontend/src/components/Highlight.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`

**Step 1: Create Highlight component**

```tsx
interface HighlightProps {
  text: string;
  query: string;
}

export default function Highlight({ text, query }: HighlightProps) {
  if (!query.trim()) return <>{text}</>;

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));

  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark
            key={i}
            style={{
              background: "var(--warning-muted)",
              color: "var(--text-strong)",
              borderRadius: 2,
              padding: "0 1px",
            }}
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
```

**Step 2: Use in ReportList**

Import `Highlight` and wrap report title and summary text:
```tsx
import Highlight from "../components/Highlight";
```

Replace `{report.title}` (line 192) with:
```tsx
<Highlight text={report.title} query={search} />
```

Replace `{report.summary}` (line 199) with:
```tsx
<Highlight text={report.summary} query={search} />
```

**Step 3: Use in OpportunitiesTracker for category filter**

Import `Highlight` and wrap opportunity title (line 566):
```tsx
<Highlight text={opp.title} query={categoryFilter} />
```

**Step 4: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 5: Commit**

```bash
git add frontend/src/components/Highlight.tsx frontend/src/pages/ReportList.tsx frontend/src/pages/OpportunitiesTracker.tsx
git commit -m "feat: search result highlighting in report list and opportunities tracker"
```

---

### Task 14: Optimistic UI updates for opportunity mutations

**Files:**
- Modify: `frontend/src/hooks/useOpportunities.ts`

**Step 1: Add optimistic updates to useUpdateOpportunity**

Replace the `useUpdateOpportunity` function (lines 13-21):

```tsx
export function useUpdateOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: OpportunityUpdate }) =>
      api.updateOpportunity(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ["opportunities"] });
      const previousQueries = queryClient.getQueriesData<PaginatedResponse<Opportunity>>({
        queryKey: ["opportunities"],
      });
      queryClient.setQueriesData<PaginatedResponse<Opportunity>>(
        { queryKey: ["opportunities"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((opp) =>
              opp.id === id ? { ...opp, ...data } as Opportunity : opp
            ),
          };
        }
      );
      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}
```

**Step 2: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add frontend/src/hooks/useOpportunities.ts
git commit -m "feat: optimistic UI updates for opportunity mutations with rollback"
```

---

### Task 15: Table virtualization with @tanstack/react-virtual

**Files:**
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`

**Step 1: Add virtualization to the table**

Add import:
```tsx
import { useVirtualizer } from "@tanstack/react-virtual";
```

Add a ref and virtualizer after the existing refs:
```tsx
const tableContainerRef = useRef<HTMLDivElement>(null);

const rowVirtualizer = useVirtualizer({
  count: opportunities?.length ?? 0,
  getScrollElement: () => tableContainerRef.current,
  estimateSize: () => 56,
  overscan: 5,
});
```

Replace the `<div className="overflow-x-auto">` wrapper and table body (around lines 499-678) with:

```tsx
<div
  ref={tableContainerRef}
  className="overflow-auto"
  style={{ maxHeight: "calc(100vh - 350px)" }}
>
  <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
    <thead style={{ position: "sticky", top: 0, zIndex: 10, background: "var(--bg)" }}>
      {/* existing thead content unchanged */}
    </thead>
    <tbody
      ref={tbodyRef}
      style={{
        height: `${rowVirtualizer.getTotalSize()}px`,
        position: "relative",
      }}
    >
      {rowVirtualizer.getVirtualItems().map((virtualRow) => {
        const opp = opportunities![virtualRow.index];
        const idx = virtualRow.index;
        const similarCount = findSimilar(opp, opportunities!);
        return (
          <tr
            key={opp.id}
            tabIndex={0}
            role="row"
            data-index={virtualRow.index}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`,
              borderBottom: "1px solid var(--border)",
              cursor: "pointer",
              outline: "none",
              display: "table-row",
            }}
            className="transition-colors duration-100"
            onClick={() => setSelectedOpportunity(opp)}
            onKeyDown={(e) => handleTableKeyDown(e, idx, opp)}
            onFocus={() => setFocusedRowIdx(idx)}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {/* existing td cells unchanged */}
          </tr>
        );
      })}
    </tbody>
  </table>
</div>
```

Note: Virtualized absolute-positioned `<tr>` inside a `<table>` has limitations. If virtualization causes layout issues, fall back to using `<div>` rows with flexbox instead of `<tr>`. Test with 100+ items and adjust.

**Step 2: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add frontend/src/pages/OpportunitiesTracker.tsx
git commit -m "feat: virtualize opportunities table for large datasets"
```

---

### Task 16: Empty state component

**Files:**
- Create: `frontend/src/components/EmptyState.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`
- Modify: `frontend/src/pages/ResearchLauncher.tsx`

**Step 1: Create EmptyState component**

```tsx
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4"
      style={{ color: "var(--text-muted)" }}
    >
      <div
        className="mb-4 flex items-center justify-center"
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text-muted)",
        }}
      >
        {icon}
      </div>
      <h3
        className="text-sm font-semibold mb-1"
        style={{ color: "var(--text-strong)" }}
      >
        {title}
      </h3>
      <p className="text-sm mb-4 text-center" style={{ maxWidth: 280 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
```

**Step 2: Use in ResearchLauncher (replace "No research jobs yet." at line 224)**

```tsx
import EmptyState from "../components/EmptyState";
```

Replace line 224:
```tsx
<EmptyState
  icon={
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  }
  title="No research jobs yet"
  description="Submit a topic above to start your first deep research."
  action={
    <button
      onClick={() => topicRef.current?.focus()}
      className="px-3 py-1.5 text-xs font-medium"
      style={{
        background: "var(--primary)",
        color: "#0d1117",
        borderRadius: 6,
        border: "none",
        cursor: "pointer",
      }}
    >
      Start researching
    </button>
  }
/>
```

**Step 3: Use in ReportList (replace "No reports found." at lines 163-165)**

```tsx
import EmptyState from "../components/EmptyState";
import { Link } from "react-router-dom";
```

Replace with two variants — filtered vs. truly empty:
```tsx
{search || statusFilter ? (
  <EmptyState
    icon={
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    }
    title="No matching reports"
    description="Try adjusting your search or filters."
    action={
      <button
        onClick={() => updateParams({ search: "", status: "", offset: "" })}
        className="px-3 py-1.5 text-xs font-medium"
        style={{ background: "var(--border-subtle)", color: "var(--text)", borderRadius: 6, border: "none", cursor: "pointer" }}
      >
        Clear filters
      </button>
    }
  />
) : (
  <EmptyState
    icon={
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    }
    title="No reports yet"
    description="Start a research job to generate your first report."
    action={
      <Link
        to="/"
        className="px-3 py-1.5 text-xs font-medium"
        style={{ background: "var(--primary)", color: "#0d1117", borderRadius: 6, textDecoration: "none" }}
      >
        Start research
      </Link>
    }
  />
)}
```

**Step 4: Use in OpportunitiesTracker (replace "No opportunities found." at line 496)**

Same pattern — filtered vs. truly empty.

**Step 5: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 6: Commit**

```bash
git add frontend/src/components/EmptyState.tsx frontend/src/pages/
git commit -m "feat: empty state component with contextual messages and CTAs"
```

---

### Task 17: Progress indicator refinements

**Files:**
- Modify: `frontend/src/pages/ResearchLauncher.tsx`

**Step 1: Add elapsed time counter and hint**

Add a `startTime` ref after the existing refs:
```tsx
const [elapsedMs, setElapsedMs] = useState(0);
```

Add an effect to track elapsed time when a job is active:
```tsx
useEffect(() => {
  if (!activeJobId) {
    setElapsedMs(0);
    return;
  }
  const start = Date.now();
  const interval = setInterval(() => {
    setElapsedMs(Date.now() - start);
  }, 1000);
  return () => clearInterval(interval);
}, [activeJobId]);
```

Add a helper to format elapsed time:
```tsx
function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return min > 0 ? `${min}m ${sec}s` : `${sec}s`;
}
```

Modify the progress stepper section (around lines 153-212). After the steps row, add:

```tsx
<div className="flex items-center justify-between mt-2">
  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
    Deep research typically takes 3–10 minutes
  </span>
  <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
    Elapsed: {formatElapsed(elapsedMs)}
  </span>
</div>
```

Also add an indeterminate progress bar below the stepper dots:

```tsx
<div
  className="mt-2 h-0.5 rounded-full overflow-hidden"
  style={{ background: "var(--border)" }}
>
  <div
    className="h-full rounded-full progress-bar-indeterminate"
    style={{ background: "var(--primary)", width: "30%" }}
  />
</div>
```

**Step 2: Add CSS animation for indeterminate progress bar in `index.css`**

```css
@keyframes indeterminate {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(400%); }
}

.progress-bar-indeterminate {
  animation: indeterminate 1.5s linear infinite;
}
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/pages/ResearchLauncher.tsx frontend/src/index.css
git commit -m "feat: elapsed timer, time hint, and indeterminate progress bar on research stepper"
```

---

### Task 18: Undo toasts for single-item actions (hybrid pattern)

**Files:**
- Create: `frontend/src/components/UndoToast.tsx`
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`
- Modify: `frontend/src/pages/ReportView.tsx`

**Step 1: Create UndoToast helper**

```tsx
import toast from "react-hot-toast";

interface UndoToastOptions {
  message: string;
  onUndo: () => void;
  duration?: number;
}

export function showUndoToast({ message, onUndo, duration = 5000 }: UndoToastOptions) {
  toast(
    (t) => (
      <div className="flex items-center gap-3">
        <span className="text-sm">{message}</span>
        <button
          onClick={() => {
            onUndo();
            toast.dismiss(t.id);
          }}
          className="text-xs font-medium px-2 py-1 shrink-0"
          style={{
            background: "var(--primary-muted)",
            color: "var(--primary)",
            borderRadius: 4,
            border: "none",
            cursor: "pointer",
          }}
        >
          Undo
        </button>
      </div>
    ),
    { duration }
  );
}
```

**Step 2: Use in ReportList for single report delete**

Replace the ConfirmDialog pattern for single-report delete with immediate delete + undo toast.

Replace the delete handler (lines 74-83):
```tsx
const handleDelete = (id: string) => {
  deleteReport.mutate(id, {
    onSuccess: () => {
      showUndoToast({
        message: "Report deleted",
        onUndo: () => {
          // Note: true undo would require backend support (soft delete).
          // For now, just inform the user.
          toast("Report deletion cannot be undone", { icon: "ℹ️" });
        },
      });
    },
    onError: () => toast.error("Delete failed"),
  });
};
```

Update the delete button onClick (line 228):
```tsx
onClick={(e) => {
  e.preventDefault();
  e.stopPropagation();
  handleDelete(report.id);
}}
```

Remove the `deleteId` state and `ConfirmDialog` at the bottom of the component since single deletes now use undo toast. Keep `ConfirmDialog` only if there's bulk delete (not the case in ReportList).

**Step 3: Use in OpportunitiesTracker for single-item accept/dismiss**

For the inline status select change (around line 639), use the undo pattern for dismiss:
```tsx
onChange={(e) => {
  const prevStatus = opp.status;
  const newStatus = e.target.value as OpportunityStatus;
  updateOpp.mutate(
    { id: opp.id, data: { status: newStatus } },
    {
      onSuccess: () => {
        if (newStatus === "dismissed") {
          showUndoToast({
            message: "Opportunity dismissed",
            onUndo: () => updateOpp.mutate({ id: opp.id, data: { status: prevStatus } }),
          });
        }
      },
    }
  );
}}
```

Bulk operations keep the existing ConfirmDialog — no change there.

**Step 4: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 5: Commit**

```bash
git add frontend/src/components/UndoToast.tsx frontend/src/pages/
git commit -m "feat: undo toasts for single-item delete/dismiss, confirm dialogs for bulk ops"
```

---

### Task 19: Breadcrumb navigation

**Files:**
- Create: `frontend/src/components/Breadcrumbs.tsx`
- Modify: `frontend/src/pages/ReportView.tsx`

**Step 1: Create Breadcrumbs component**

```tsx
import { Link } from "react-router-dom";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 mb-1">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              /
            </span>
          )}
          {item.href ? (
            <Link
              to={item.href}
              className="text-xs transition-colors duration-100"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
```

**Step 2: Use in ReportView**

Import and replace the existing back link (lines 82-90):

```tsx
import Breadcrumbs from "../components/Breadcrumbs";
```

Replace the Link at lines 82-90 with:
```tsx
<Breadcrumbs items={[
  { label: "Reports", href: "/reports" },
  { label: report.title },
]} />
```

**Step 3: Verify**

```bash
cd frontend && npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add frontend/src/components/Breadcrumbs.tsx frontend/src/pages/ReportView.tsx
git commit -m "feat: breadcrumb navigation component used in ReportView"
```

---

### Task 20: Final verification and type check

**Step 1: Run type check**

```bash
cd frontend && npx tsc --noEmit
```
Expected: No errors

**Step 2: Run lint**

```bash
cd frontend && npm run lint
```
Expected: No new errors

**Step 3: Run build**

```bash
cd frontend && npm run build
```
Expected: Build succeeds

**Step 4: Fix any issues found in steps 1-3**

**Step 5: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: address type and lint issues from UX improvements"
```
