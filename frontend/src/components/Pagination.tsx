interface PaginationProps {
  total: number;
  limit: number;
  offset: number;
  onPageChange: (offset: number) => void;
}

export default function Pagination({ total, limit, offset, onPageChange }: PaginationProps) {
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);
  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;

  if (total <= limit) return null;

  const btnBase: React.CSSProperties = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    color: "var(--text-strong)",
    cursor: "pointer",
    padding: "6px 12px",
    fontSize: 13,
    transition: "opacity 150ms",
  };

  const btnDisabled: React.CSSProperties = {
    ...btnBase,
    opacity: 0.4,
    cursor: "default",
  };

  return (
    <div
      className="flex items-center justify-between mt-4"
      style={{ fontSize: 13 }}
    >
      <span style={{ color: "var(--text-muted)" }}>
        Showing {start}&ndash;{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          disabled={!hasPrev}
          style={hasPrev ? btnBase : btnDisabled}
        >
          Previous
        </button>
        <button
          onClick={() => onPageChange(offset + limit)}
          disabled={!hasNext}
          style={hasNext ? btnBase : btnDisabled}
        >
          Next
        </button>
      </div>
    </div>
  );
}
