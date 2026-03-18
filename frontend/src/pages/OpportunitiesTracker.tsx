import { useState } from "react";
import { useOpportunities, useUpdateOpportunity } from "../hooks/useOpportunities";
import { Link } from "react-router-dom";
import { statusStyle } from "../utils/status";
import type { OpportunityStatus } from "../types";

const STATUS_OPTIONS = ["suggested", "accepted", "dismissed", "in_progress", "acted_on"];
const IMPACT_OPTIONS = ["low", "medium", "high"];

export default function OpportunitiesTracker() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [impactFilter, setImpactFilter] = useState<string>("");

  const params: Record<string, string> = {};
  if (statusFilter) params.status = statusFilter;
  if (categoryFilter) params.category = categoryFilter;
  if (impactFilter) params.impact = impactFilter;

  const { data: opportunities, isLoading } = useOpportunities(
    Object.keys(params).length > 0 ? params : undefined
  );
  const updateOpp = useUpdateOpportunity();

  const selectStyle: React.CSSProperties = {
    background: "var(--surface)",
    borderColor: "var(--border)",
    color: "var(--text)",
    borderRadius: 6,
    outline: "none",
  };

  return (
    <div>
      <h1
        className="text-lg font-semibold mb-6"
        style={{ color: "var(--text-strong)" }}
      >
        Opportunities
      </h1>

      <div className="flex items-center gap-3 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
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
          onChange={(e) => setImpactFilter(e.target.value)}
          className="border px-2.5 py-1.5 text-sm"
          style={selectStyle}
        >
          <option value="">All impacts</option>
          {IMPACT_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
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

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading...</p>
      ) : !opportunities?.length ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>No opportunities found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Title", "Category", "Confidence", "Impact", "Status", ""].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-2.5 text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {opportunities.map((opp: any) => (
                <tr
                  key={opp.id}
                  className="transition-colors duration-100"
                  style={{ borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--surface)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <td className="px-4 py-3" style={{ maxWidth: 320 }}>
                    <p
                      className="font-medium truncate"
                      style={{ color: "var(--text-strong)" }}
                    >
                      {opp.title}
                    </p>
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
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {opp.impact || "\u2014"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
