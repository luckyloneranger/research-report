import { useState, useMemo } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import KeyboardShortcutsHelp from "./KeyboardShortcutsHelp";

const navItems = [
  { path: "/", label: "Research", icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" },
  { path: "/reports", label: "Reports", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { path: "/opportunities", label: "Opportunities", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
];

export default function Layout() {
  const location = useLocation();
  const [showHelp, setShowHelp] = useState(false);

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
      <aside
        className="flex flex-col border-r"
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

        <nav className="flex-1 py-3 px-3">
          {navItems.map((item) => {
            const active = item.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-3 px-3 py-2 text-sm transition-colors duration-100"
                style={{
                  borderRadius: 6,
                  color: active ? "var(--text-strong)" : "var(--text-muted)",
                  background: active ? "var(--primary-muted)" : "transparent",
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
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>

      <KeyboardShortcutsHelp open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
