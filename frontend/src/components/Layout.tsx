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
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "var(--border-subtle)"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-5 py-4 border-t" style={{ borderColor: "var(--border)" }}>
        <div className="text-xs" style={{ color: "var(--text-muted)" }}>Gemini Deep Research</div>
        <div className="mt-1" style={{ color: "var(--text-muted)", fontSize: 10, opacity: 0.6 }}>? for shortcuts</div>
      </div>
    </>
  );
}

function BrandLogo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-6 h-6 rounded flex items-center justify-center" style={{ background: "var(--primary)", borderRadius: 6 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0d1117" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
          <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
        </svg>
      </div>
      <span className="font-semibold text-sm" style={{ color: "var(--text-strong)" }}>Research Report</span>
    </div>
  );
}

export default function Layout() {
  const location = useLocation();
  const [showHelp, setShowHelp] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const shortcuts = useMemo(() => [
    { key: "?", handler: () => setShowHelp((prev) => !prev), description: "Show keyboard shortcuts help" },
    { key: "Escape", handler: () => setShowHelp(false), description: "Close help modal" },
  ], []);

  useKeyboardShortcuts(shortcuts);

  return (
    <div className="flex h-screen" style={{ background: "var(--bg)" }}>
      {/* Desktop sidebar */}
      <aside className="sidebar-desktop flex-col border-r" style={{ width: 248, minWidth: 248, background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2 px-5 h-14 border-b" style={{ borderColor: "var(--border)" }}>
          <BrandLogo />
        </div>
        <NavContent location={location} />
      </aside>

      {/* Mobile top bar */}
      <div className="mobile-topbar">
        <div className="flex items-center justify-between px-4 h-14 border-b" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <BrandLogo />
          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Trigger asChild>
              <button aria-label="Open navigation menu" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text)", minWidth: 44, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12h18M3 6h18M3 18h18" />
                </svg>
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100 }} />
              <Dialog.Content style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: 280, maxWidth: "85vw", background: "var(--surface)", borderRight: "1px solid var(--border)", zIndex: 101, display: "flex", flexDirection: "column", overflowY: "auto" }}>
                <Dialog.Title asChild><VisuallyHidden>Navigation menu</VisuallyHidden></Dialog.Title>
                <div className="flex items-center justify-between px-5 h-14 border-b" style={{ borderColor: "var(--border)" }}>
                  <span className="font-semibold text-sm" style={{ color: "var(--text-strong)" }}>Menu</span>
                  <Dialog.Close asChild>
                    <button aria-label="Close navigation menu" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 4, minWidth: 44, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>&#x2715;</button>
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
