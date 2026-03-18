import type { CSSProperties } from "react";

export function statusStyle(status: string): CSSProperties {
  const map: Record<string, { bg: string; color: string }> = {
    pending: { bg: "var(--warning-muted)", color: "var(--warning)" },
    researching: { bg: "var(--primary-muted)", color: "var(--primary)" },
    generating: { bg: "var(--primary-muted)", color: "var(--secondary)" },
    reviewing: { bg: "var(--success-muted)", color: "var(--success)" },
    completed: { bg: "var(--success-muted)", color: "var(--success)" },
    failed: { bg: "var(--danger-muted)", color: "var(--danger)" },
    draft: { bg: "var(--warning-muted)", color: "var(--warning)" },
    reviewed: { bg: "var(--success-muted)", color: "var(--success)" },
    archived: { bg: "var(--border-subtle)", color: "var(--text-muted)" },
    suggested: { bg: "var(--warning-muted)", color: "var(--warning)" },
    accepted: { bg: "var(--success-muted)", color: "var(--success)" },
    dismissed: { bg: "var(--border-subtle)", color: "var(--text-muted)" },
    in_progress: { bg: "var(--primary-muted)", color: "var(--primary)" },
    acted_on: { bg: "var(--success-muted)", color: "var(--success)" },
  };
  const s = map[status] || { bg: "var(--border-subtle)", color: "var(--text-muted)" };
  return { background: s.bg, color: s.color };
}
