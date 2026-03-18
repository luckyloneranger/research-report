import { useState, useRef, useMemo } from "react";
import {
  useOpportunities,
  useUpdateOpportunity,
  useCreateOpportunity,
  useDeleteOpportunity,
  useBulkUpdateOpportunities,
} from "../hooks/useOpportunities";
import { useReports } from "../hooks/useReports";
import { Link, useSearchParams } from "react-router-dom";
import { statusStyle } from "../utils/status";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import type { Opportunity, OpportunityStatus, OpportunityImpact } from "../types";
import Pagination from "../components/Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import OpportunityDetailPanel from "../components/OpportunityDetailPanel";
import toast from "react-hot-toast";
import { SkeletonTableRow } from "../components/Skeleton";
import Highlight from "../components/Highlight";
import EmptyState from "../components/EmptyState";

const STATUS_OPTIONS = ["suggested", "accepted", "dismissed", "in_progress", "acted_on"];
const IMPACT_OPTIONS = ["low", "medium", "high"];

type SortableColumn = "title" | "category" | "confidence" | "impact" | "status" | "created_at";

const COLUMN_DEFS: { key: SortableColumn; label: string }[] = [
  { key: "title", label: "Title" },
  { key: "category", label: "Category" },
  { key: "confidence", label: "Confidence" },
  { key: "impact", label: "Impact" },
  { key: "status", label: "Status" },
];

function impactColor(impact: string | null): string {
  switch (impact) {
    case "high": return "var(--accent)";
    case "medium": return "var(--warning)";
    case "low": return "var(--text-muted)";
    default: return "var(--text-muted)";
  }
}

function findSimilar(opp: Opportunity, allOpps: Opportunity[]): number {
  const normalizedTitle = opp.title.toLowerCase().trim();
  return allOpps.filter(
    (o) =>
      o.id !== opp.id &&
      o.report_id !== opp.report_id &&
      (o.title.toLowerCase().trim() === normalizedTitle ||
        o.title.toLowerCase().trim().includes(normalizedTitle) ||
        normalizedTitle.includes(o.title.toLowerCase().trim()))
  ).length;
}

export default function OpportunitiesTracker() {
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = searchParams.get("status") || "";
  const categoryFilter = searchParams.get("category") || "";
  const impactFilter = searchParams.get("impact") || "";
  const sortBy = (searchParams.get("sort_by") || "created_at") as SortableColumn;
  const sortOrder = (searchParams.get("sort_order") || "desc") as "asc" | "desc";
  const offset = parseInt(searchParams.get("offset") || "0", 10);
  const limit = 20;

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

  // Detail panel
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmAction, setConfirmAction] = useState<{ type: string; label: string } | null>(null);

  // New opportunity form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newConfidence, setNewConfidence] = useState("0.5");
  const [newImpact, setNewImpact] = useState<OpportunityImpact>("medium");
  const [newReportId, setNewReportId] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [focusedRowIdx, setFocusedRowIdx] = useState<number>(-1);

  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const categoryRef = useRef<HTMLInputElement>(null);

  const shortcuts = useMemo(() => [
    {
      key: "/",
      handler: () => categoryRef.current?.focus(),
      description: "Focus category filter input",
    },
  ], []);

  useKeyboardShortcuts(shortcuts);

  const params: Record<string, string> = {
    limit: String(limit),
    offset: String(offset),
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  if (statusFilter) params.status = statusFilter;
  if (categoryFilter) params.category = categoryFilter;
  if (impactFilter) params.impact = impactFilter;

  const { data: oppsData, isLoading } = useOpportunities(params);
  const opportunities = oppsData?.data;
  const total = oppsData?.total ?? 0;

  const updateOpp = useUpdateOpportunity();
  const createOpp = useCreateOpportunity();
  const deleteOpp = useDeleteOpportunity();
  const bulkUpdate = useBulkUpdateOpportunities();

  // For the new form's report_id selector
  const { data: reportsData } = useReports();
  const reports = reportsData?.data;

  const toggleSort = (col: SortableColumn) => {
    if (sortBy === col) {
      updateParams({ sort_order: sortOrder === "asc" ? "desc" : "asc", offset: "" });
    } else {
      updateParams({ sort_by: col, sort_order: "asc", offset: "" });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (!opportunities) return;
    if (selectedIds.size === opportunities.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(opportunities.map((o) => o.id)));
    }
  };

  const handleBulkAction = () => {
    if (!confirmAction) return;
    const ids = Array.from(selectedIds);
    if (confirmAction.type === "delete") {
      Promise.all(ids.map((id) => deleteOpp.mutateAsync(id)))
        .then(() => {
          toast.success(`Deleted ${ids.length} opportunities`);
          setSelectedIds(new Set());
          setConfirmAction(null);
        })
        .catch(() => toast.error("Some deletions failed"));
    } else {
      const status = confirmAction.type as OpportunityStatus;
      bulkUpdate.mutate(
        { opp_ids: ids, status },
        {
          onSuccess: () => {
            toast.success(`Updated ${ids.length} opportunities to ${status}`);
            setSelectedIds(new Set());
            setConfirmAction(null);
          },
          onError: () => toast.error("Bulk update failed"),
        }
      );
    }
  };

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
        confidence: parseFloat(newConfidence) || undefined,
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

  const selectStyle: React.CSSProperties = {
    background: "var(--surface)",
    borderColor: "var(--border)",
    color: "var(--text)",
    borderRadius: 6,
    outline: "none",
  };

  const inputStyle: React.CSSProperties = {
    ...selectStyle,
    width: "100%",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1
          className="text-lg font-semibold"
          style={{ color: "var(--text-strong)" }}
        >
          Opportunities
        </h1>
        <button
          onClick={() => setShowNewForm(!showNewForm)}
          className="px-3 py-1.5 text-xs font-medium transition-opacity duration-100"
          style={{
            background: "var(--primary)",
            color: "#0d1117",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
          }}
        >
          {showNewForm ? "Cancel" : "New"}
        </button>
      </div>

      {/* Summary dashboard */}
      {opportunities && opportunities.length > 0 && (() => {
        const statusCounts: Record<string, number> = {};
        const impactCounts: Record<string, number> = {};
        for (const o of opportunities) {
          statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
          if (o.impact) impactCounts[o.impact] = (impactCounts[o.impact] || 0) + 1;
        }
        const statusParts = Object.entries(statusCounts)
          .map(([k, v]) => ({ label: k.replace("_", " "), count: v }));
        const impactParts = Object.entries(impactCounts)
          .map(([k, v]) => ({ label: k, count: v }));

        return (
          <p className="text-xs mb-5" style={{ color: "var(--text-muted)" }}>
            <span style={{ color: "var(--text-strong)" }}>{total}</span> total
            {statusParts.map((s) => (
              <span key={s.label}>
                {" · "}
                <span style={{ color: "var(--text-strong)" }}>{s.count}</span> {s.label}
              </span>
            ))}
            {impactParts.length > 0 && (
              <>
                <span style={{ margin: "0 6px", color: "var(--border)" }}>|</span>
                {impactParts.map((s, i) => (
                  <span key={s.label}>
                    {i > 0 && " · "}
                    <span style={{ color: "var(--text-strong)" }}>{s.count}</span> {s.label}
                  </span>
                ))}
              </>
            )}
          </p>
        );
      })()}

      {showNewForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="border p-5 mb-6"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: 8,
          }}
        >
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
                Title
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (formErrors.title) setFormErrors(prev => { const next = {...prev}; delete next.title; return next; });
                }}
                className="border px-2.5 py-1.5 text-sm"
                style={inputStyle}
                required
              />
              {formErrors.title && <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{formErrors.title}</p>}
            </div>
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
                Category
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="border px-2.5 py-1.5 text-sm"
                style={inputStyle}
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
              Description
            </label>
            <textarea
              value={newDesc}
              onChange={(e) => {
                setNewDesc(e.target.value);
                if (formErrors.description) setFormErrors(prev => { const next = {...prev}; delete next.description; return next; });
              }}
              rows={2}
              className="border px-2.5 py-1.5 text-sm resize-none"
              style={inputStyle}
              required
            />
            {formErrors.description && <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{formErrors.description}</p>}
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
                Confidence (0-1)
              </label>
              <input
                type="number"
                min="0"
                max="1"
                step="0.1"
                value={newConfidence}
                onChange={(e) => {
                  setNewConfidence(e.target.value);
                  if (formErrors.confidence) setFormErrors(prev => { const next = {...prev}; delete next.confidence; return next; });
                }}
                className="border px-2.5 py-1.5 text-sm"
                style={inputStyle}
              />
              {formErrors.confidence && <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{formErrors.confidence}</p>}
            </div>
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
                Impact
              </label>
              <select
                value={newImpact}
                onChange={(e) => setNewImpact(e.target.value as OpportunityImpact)}
                className="border px-2.5 py-1.5 text-sm w-full"
                style={selectStyle}
              >
                {IMPACT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: "var(--text-muted)" }}>
                Report
              </label>
              <select
                value={newReportId}
                onChange={(e) => {
                  setNewReportId(e.target.value);
                  if (formErrors.report) setFormErrors(prev => { const next = {...prev}; delete next.report; return next; });
                }}
                className="border px-2.5 py-1.5 text-sm w-full"
                style={selectStyle}
                required
              >
                <option value="">Select report...</option>
                {reports?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
              {formErrors.report && <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{formErrors.report}</p>}
            </div>
          </div>
          <button
            type="submit"
            disabled={createOpp.isPending}
            className="px-3 py-1.5 text-xs font-medium transition-opacity duration-100 disabled:opacity-40"
            style={{
              background: "var(--primary)",
              color: "#0d1117",
              borderRadius: 6,
              border: "none",
              cursor: createOpp.isPending ? "default" : "pointer",
            }}
          >
            {createOpp.isPending ? "Creating..." : "Create"}
          </button>
        </form>
      )}

      <div className="flex items-center gap-3 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => updateParams({ status: e.target.value, offset: "" })}
          className="border px-2.5 py-1.5 text-sm"
          style={selectStyle}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={impactFilter}
          onChange={(e) => updateParams({ impact: e.target.value, offset: "" })}
          className="border px-2.5 py-1.5 text-sm"
          style={selectStyle}
        >
          <option value="">All impacts</option>
          {IMPACT_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          ref={categoryRef}
          type="text"
          value={categoryFilter}
          onChange={(e) => updateParams({ category: e.target.value, offset: "" })}
          placeholder="Filter by category..."
          className="border px-2.5 py-1.5 text-sm"
          style={{
            ...selectStyle,
            minWidth: 180,
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
        />
      </div>

      {selectedIds.size > 0 && (
        <div
          className="flex items-center gap-3 mb-4 px-4 py-2.5 border"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: 6,
          }}
        >
          <span className="text-xs font-medium" style={{ color: "var(--text-strong)" }}>
            {selectedIds.size} selected
          </span>
          <button
            onClick={() => setConfirmAction({ type: "accepted", label: "accept" })}
            aria-label="Accept selected opportunities"
            className="text-xs px-2.5 py-1 font-medium"
            style={{
              background: "var(--success-muted)",
              color: "var(--success)",
              borderRadius: 4,
              border: "none",
              cursor: "pointer",
            }}
          >
            Accept
          </button>
          <button
            onClick={() => setConfirmAction({ type: "dismissed", label: "dismiss" })}
            aria-label="Dismiss selected opportunities"
            className="text-xs px-2.5 py-1 font-medium"
            style={{
              background: "var(--border-subtle)",
              color: "var(--text-muted)",
              borderRadius: 4,
              border: "none",
              cursor: "pointer",
            }}
          >
            Dismiss
          </button>
          <button
            onClick={() => setConfirmAction({ type: "delete", label: "delete" })}
            aria-label="Delete selected opportunities"
            className="text-xs px-2.5 py-1 font-medium"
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
        </div>
      )}

      {isLoading ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => <SkeletonTableRow key={i} />)}
            </tbody>
          </table>
        </div>
      ) : !opportunities?.length ? (
        statusFilter || impactFilter || categoryFilter ? (
          <EmptyState
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
            title="No matching opportunities"
            description="Try adjusting your filters."
            action={
              <button
                onClick={() => updateParams({ status: "", impact: "", category: "", offset: "" })}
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
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
            title="No opportunities yet"
            description="Opportunities are extracted from research reports."
          />
        )
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <th className="text-left px-4 py-2.5" style={{ width: 32 }}>
                    <input
                      type="checkbox"
                      checked={opportunities.length > 0 && selectedIds.size === opportunities.length}
                      onChange={toggleAll}
                      style={{ cursor: "pointer" }}
                    />
                  </th>
                  {COLUMN_DEFS.map((col) => (
                    <th
                      key={col.key}
                      className="text-left px-4 py-2.5 text-xs font-medium"
                      style={{
                        color: "var(--text-muted)",
                        cursor: "pointer",
                        userSelect: "none",
                      }}
                      onClick={() => toggleSort(col.key)}
                    >
                      {col.label}
                      {sortBy === col.key && (
                        <span className="ml-1">
                          {sortOrder === "asc" ? "\u25B2" : "\u25BC"}
                        </span>
                      )}
                    </th>
                  ))}
                  <th
                    className="text-left px-4 py-2.5 text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  />
                </tr>
              </thead>
              <tbody ref={tbodyRef}>
                {opportunities.map((opp, idx) => {
                  const similarCount = findSimilar(opp, opportunities);
                  return (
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
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "var(--surface)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(opp.id)}
                          onChange={() => toggleSelect(opp.id)}
                          style={{ cursor: "pointer" }}
                        />
                      </td>
                      <td className="px-4 py-3" style={{ maxWidth: 320 }}>
                        <div className="flex items-center gap-2">
                          <p
                            className="font-medium truncate"
                            style={{ color: "var(--text-strong)" }}
                          >
                            <Highlight text={opp.title} query={categoryFilter} />
                          </p>
                          {similarCount > 0 && (
                            <span
                              className="text-xs px-1.5 py-0.5 shrink-0"
                              style={{
                                background: "var(--accent-muted)",
                                color: "var(--accent)",
                                borderRadius: 4,
                                fontWeight: 500,
                              }}
                            >
                              Similar ({similarCount})
                            </span>
                          )}
                        </div>
                        <p
                          className="text-xs mt-0.5 truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {opp.description}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {opp.category ? (
                          <span
                            className="text-xs px-1.5 py-0.5"
                            style={{
                              background: "var(--border-subtle)",
                              color: "var(--text-muted)",
                              borderRadius: 4,
                            }}
                          >
                            {opp.category}
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>&mdash;</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {opp.confidence != null ? (
                          <div className="flex items-center gap-1.5">
                            <div
                              className="h-1.5 rounded-sm overflow-hidden"
                              style={{ width: 48, background: "var(--border)" }}
                            >
                              <div
                                className="h-full rounded-sm"
                                style={{
                                  width: `${Math.round(opp.confidence * 100)}%`,
                                  background: "var(--primary)",
                                }}
                              />
                            </div>
                            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                              {Math.round(opp.confidence * 100)}%
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>&mdash;</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="text-xs font-medium"
                          style={{ color: impactColor(opp.impact) }}
                        >
                          {opp.impact || "\u2014"}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={opp.status}
                          onChange={(e) =>
                            updateOpp.mutate({
                              id: opp.id,
                              data: { status: e.target.value as OpportunityStatus },
                            })
                          }
                          className="text-xs border px-1.5 py-1 font-medium"
                          style={{
                            borderRadius: 4,
                            borderColor: "transparent",
                            cursor: "pointer",
                            ...statusStyle(opp.status),
                          }}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/reports/${opp.report_id}`}
                          className="text-xs transition-colors duration-100"
                          style={{ color: "var(--primary)" }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.color = "var(--secondary)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.color = "var(--primary)")
                          }
                        >
                          View report
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
        open={confirmAction !== null}
        title={`${confirmAction?.label ?? ""} ${selectedIds.size} opportunities`}
        message={`Are you sure you want to ${confirmAction?.label ?? ""} ${selectedIds.size} selected opportunities?`}
        onConfirm={handleBulkAction}
        onCancel={() => setConfirmAction(null)}
      />

      <OpportunityDetailPanel
        opportunity={selectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
      />
    </div>
  );
}
