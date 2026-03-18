import { useState, useEffect } from "react";
import { useUpdateOpportunity } from "../hooks/useOpportunities";
import { statusStyle } from "../utils/status";
import type { Opportunity } from "../types";
import toast from "react-hot-toast";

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

  useEffect(() => {
    if (opportunity) {
      setNotes(opportunity.notes || "");
      setDeadline(opportunity.deadline || "");
      setOutcome(opportunity.outcome || "");
      setTagsInput(opportunity.tags?.join(", ") || "");
    }
  }, [opportunity]);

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
        onSuccess: () => toast.success("Opportunity updated"),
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
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0, 0, 0, 0.3)",
          zIndex: 40,
        }}
      />

      {/* Panel */}
      <div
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
            <h2
              className="text-sm font-semibold"
              style={{ color: "var(--text-strong)" }}
            >
              {opportunity.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close detail panel"
            className="shrink-0 text-sm"
            style={{
              color: "var(--text-muted)",
              background: "none",
              border: "none",
              cursor: "pointer",
              lineHeight: 1,
              padding: 4,
            }}
          >
            &#x2715;
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-5 py-4 space-y-4">
          {/* Description */}
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
              Description
            </p>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text)" }}>
              {opportunity.description}
            </p>
          </div>

          {/* Category + Status */}
          <div className="flex items-center gap-3">
            {opportunity.category && (
              <span
                className="text-xs px-1.5 py-0.5"
                style={{
                  background: "var(--border-subtle)",
                  color: "var(--text-muted)",
                  borderRadius: 4,
                }}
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

          {/* Confidence */}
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

          {/* Impact */}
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

          {/* Divider */}
          <div style={{ borderTop: "1px solid var(--border)" }} />

          {/* Notes (editable) */}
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

          {/* Deadline (editable) */}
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

          {/* Outcome (editable) */}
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

          {/* Tags (editable) */}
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
      </div>
    </>
  );
}
