import { useState, useEffect, useCallback } from "react";
import { useUpdateOpportunity } from "../hooks/useOpportunities";
import type { Opportunity } from "../types";
import toast from "react-hot-toast";
import StatusBadge from "./StatusBadge";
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
  const [initialValues, setInitialValues] = useState({ notes: "", deadline: "", outcome: "", tagsInput: "" });

  useEffect(() => {
    if (opportunity) {
      const n = opportunity.notes || "";
      const d = opportunity.deadline || "";
      const o = opportunity.outcome || "";
      const t = opportunity.tags?.join(", ") || "";
      setNotes(n); // eslint-disable-line react-hooks/set-state-in-effect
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

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  if (!opportunity) return null;

  const handleSave = () => {
    const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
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
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 40 }} />
          <Dialog.Content
            aria-describedby={undefined}
            style={{
              position: "fixed", top: 0, right: 0, bottom: 0, width: 400, maxWidth: "100vw",
              background: "var(--surface)", borderLeft: "1px solid var(--border)", zIndex: 50,
              overflowY: "auto", display: "flex", flexDirection: "column",
            }}
          >
            <div className="flex items-start justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <div className="flex-1 min-w-0 mr-3">
                <Dialog.Title className="text-sm font-semibold" style={{ color: "var(--text-strong)" }}>
                  {opportunity.title}
                </Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button aria-label="Close detail panel" className="shrink-0 text-sm" style={{ color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer", lineHeight: 1, padding: 4, minWidth: 44, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  &#x2715;
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 px-5 py-4 space-y-4">
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Description</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text)" }}>{opportunity.description}</p>
              </div>

              <div className="flex items-center gap-3">
                {opportunity.category && (
                  <span className="text-xs px-1.5 py-0.5" style={{ background: "var(--border-subtle)", color: "var(--text-muted)", borderRadius: 4 }}>
                    {opportunity.category}
                  </span>
                )}
                <StatusBadge status={opportunity.status} />
              </div>

              {opportunity.confidence != null && (
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Confidence</p>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 rounded-sm overflow-hidden flex-1" style={{ background: "var(--border)" }}>
                      <div className="h-full rounded-sm" style={{ width: `${Math.round(opportunity.confidence * 100)}%`, background: "var(--primary)" }} />
                    </div>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>{Math.round(opportunity.confidence * 100)}%</span>
                  </div>
                </div>
              )}

              {opportunity.impact && (
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Impact</p>
                  <span className="text-xs font-medium" style={{ color: impactColor(opportunity.impact) }}>{opportunity.impact}</span>
                </div>
              )}

              <div style={{ borderTop: "1px solid var(--border)" }} />

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className="border px-2.5 py-1.5 text-sm resize-none" style={inputStyle} placeholder="Add notes..."
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")} />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Deadline</label>
                <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="border px-2.5 py-1.5 text-sm" style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")} />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Outcome</label>
                <textarea value={outcome} onChange={(e) => setOutcome(e.target.value)} rows={3} className="border px-2.5 py-1.5 text-sm resize-none" style={inputStyle} placeholder="Describe the outcome..."
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")} />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Tags (comma-separated)</label>
                <input type="text" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="border px-2.5 py-1.5 text-sm" style={inputStyle} placeholder="tag1, tag2, tag3"
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")} />
              </div>
            </div>

            <div className="px-5 py-4" style={{ borderTop: "1px solid var(--border)" }}>
              <button onClick={handleSave} disabled={updateOpp.isPending} className="w-full px-3 py-2 text-sm font-medium transition-opacity duration-100 disabled:opacity-40" style={{ background: "var(--primary)", color: "#0d1117", borderRadius: 6, border: "none", cursor: updateOpp.isPending ? "default" : "pointer" }}>
                {updateOpp.isPending ? "Saving..." : "Save changes"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <AlertDialog.Root open={showUnsavedWarning} onOpenChange={setShowUnsavedWarning}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000 }} />
          <AlertDialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 1001, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: 24, maxWidth: 400, width: "90%" }}>
            <AlertDialog.Title className="text-sm font-semibold mb-2" style={{ color: "var(--text-strong)" }}>Unsaved changes</AlertDialog.Title>
            <AlertDialog.Description className="text-sm mb-5" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>You have unsaved changes. Do you want to discard them?</AlertDialog.Description>
            <div className="flex items-center justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button className="px-3 py-1.5 text-xs font-medium" style={{ background: "var(--border-subtle)", color: "var(--text)", border: "none", borderRadius: 6, cursor: "pointer" }}>Keep editing</button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <button onClick={onClose} className="px-3 py-1.5 text-xs font-medium" style={{ background: "var(--danger)", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>Discard</button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
