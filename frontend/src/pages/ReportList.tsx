import { useRef, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useReports, useDeleteReport } from "../hooks/useReports";
import { statusStyle } from "../utils/status";
import { api } from "../api/client";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import Pagination from "../components/Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import toast from "react-hot-toast";
import { SkeletonCard } from "../components/Skeleton";
import { useState } from "react";

const SORT_OPTIONS = [
  { label: "Newest first", sort_by: "created_at", sort_order: "desc" },
  { label: "Oldest first", sort_by: "created_at", sort_order: "asc" },
  { label: "Title A-Z", sort_by: "title", sort_order: "asc" },
  { label: "Title Z-A", sort_by: "title", sort_order: "desc" },
];

export default function ReportList() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "";
  const sortBy = searchParams.get("sort_by") || "created_at";
  const sortOrder = searchParams.get("sort_order") || "desc";
  const offset = parseInt(searchParams.get("offset") || "0", 10);
  const limit = 20;

  const sortIdx = SORT_OPTIONS.findIndex(
    (o) => o.sort_by === sortBy && o.sort_order === sortOrder
  );
  const effectiveSortIdx = sortIdx >= 0 ? sortIdx : 0;

  function updateParams(updates: Record<string, string>) {
    const newParams = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    }
    setSearchParams(newParams);
  }

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleteReport = useDeleteReport();

  const searchRef = useRef<HTMLInputElement>(null);

  const shortcuts = useMemo(() => [
    {
      key: "/",
      handler: () => searchRef.current?.focus(),
      description: "Focus search input",
    },
  ], []);

  useKeyboardShortcuts(shortcuts);

  const params: Record<string, string> = {
    limit: String(limit),
    offset: String(offset),
    sort_by: SORT_OPTIONS[effectiveSortIdx].sort_by,
    sort_order: SORT_OPTIONS[effectiveSortIdx].sort_order,
  };
  if (search.trim()) params.search = search.trim();
  if (statusFilter) params.status = statusFilter;

  const { data: reportsData, isLoading } = useReports(params);
  const reports = reportsData?.data;
  const total = reportsData?.total ?? 0;

  const handleDelete = () => {
    if (!deleteId) return;
    deleteReport.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Report deleted");
        setDeleteId(null);
      },
      onError: () => toast.error("Delete failed"),
    });
  };

  const handleExport = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.exportReport(id, "md");
      toast.success("Report downloaded");
    } catch {
      toast.error("Export failed");
    }
  };

  const selectStyle: React.CSSProperties = {
    background: "var(--surface)",
    borderColor: "var(--border)",
    color: "var(--text)",
    borderRadius: 6,
    outline: "none",
  };

  const inputStyle: React.CSSProperties = {
    ...selectStyle,
    minWidth: 200,
  };

  return (
    <div>
      <h1
        className="text-lg font-semibold mb-6"
        style={{ color: "var(--text-strong)" }}
      >
        Reports
      </h1>

      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <input
          ref={searchRef}
          type="text"
          value={search}
          onChange={(e) => updateParams({ search: e.target.value, offset: "" })}
          placeholder="Search reports..."
          className="border px-2.5 py-1.5 text-sm"
          style={inputStyle}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
        />
        <select
          value={statusFilter}
          onChange={(e) => updateParams({ status: e.target.value, offset: "" })}
          className="border px-2.5 py-1.5 text-sm"
          style={selectStyle}
        >
          <option value="">All statuses</option>
          <option value="draft">draft</option>
          <option value="reviewed">reviewed</option>
          <option value="archived">archived</option>
        </select>
        <select
          value={effectiveSortIdx}
          onChange={(e) => {
            const idx = Number(e.target.value);
            updateParams({
              sort_by: SORT_OPTIONS[idx].sort_by,
              sort_order: SORT_OPTIONS[idx].sort_order,
              offset: "",
            });
          }}
          className="border px-2.5 py-1.5 text-sm"
          style={selectStyle}
        >
          {SORT_OPTIONS.map((opt, i) => (
            <option key={i} value={i}>{opt.label}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="border overflow-hidden" style={{ borderColor: "var(--border)", borderRadius: 8 }}>
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !reports?.length ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No reports found.
        </p>
      ) : (
        <>
          <div
            className="border overflow-hidden"
            style={{ borderColor: "var(--border)", borderRadius: 8 }}
          >
            {reports.map((report, i) => (
              <div
                key={report.id}
                className="flex items-start justify-between px-5 py-4 transition-colors duration-100"
                style={{
                  borderBottom: i < reports.length - 1 ? "1px solid var(--border)" : "none",
                  background: "var(--surface)",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-raised)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
              >
                <Link
                  to={`/reports/${report.id}`}
                  className="flex-1 min-w-0"
                  style={{ textDecoration: "none" }}
                >
                  <p
                    className="text-sm font-medium"
                    style={{ color: "var(--text-strong)" }}
                  >
                    {report.title}
                  </p>
                  {report.summary && (
                    <p
                      className="text-sm mt-1 line-clamp-2"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {report.summary}
                    </p>
                  )}
                  <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
                    {new Date(report.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </Link>
                <div className="flex items-center gap-2 shrink-0 ml-4 mt-0.5">
                  <button
                    onClick={(e) => handleExport(e, report.id)}
                    aria-label="Export report"
                    className="text-xs px-2 py-0.5 font-medium transition-opacity duration-100"
                    style={{
                      background: "var(--border-subtle)",
                      color: "var(--text-muted)",
                      borderRadius: 4,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Export
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDeleteId(report.id);
                    }}
                    aria-label="Delete report"
                    className="text-xs px-2 py-0.5 font-medium transition-opacity duration-100"
                    style={{
                      background: "var(--danger-muted)",
                      color: "var(--danger)",
                      borderRadius: 4,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                  <span
                    className="text-xs font-medium px-2 py-0.5 shrink-0"
                    style={{ borderRadius: 4, ...statusStyle(report.status) }}
                  >
                    {report.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <Pagination
            total={total}
            limit={limit}
            offset={offset}
            onPageChange={(newOffset) => updateParams({ offset: newOffset ? String(newOffset) : "" })}
          />
        </>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete report"
        message="This action cannot be undone. Are you sure you want to delete this report?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
