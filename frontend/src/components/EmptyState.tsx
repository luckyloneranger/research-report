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
      <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--text-strong)" }}>
        {title}
      </h3>
      <p className="text-sm mb-4 text-center" style={{ maxWidth: 280 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
