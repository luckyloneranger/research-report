import { useParams, Link } from "react-router-dom";
import { useReport, useUpdateReport } from "../hooks/useReports";
import { api } from "../api/client";
import type { PaginatedResponse } from "../api/client";
import type { Opportunity } from "../types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";

export default function ReportView() {
  const { id } = useParams<{ id: string }>();
  const { data: report, isLoading } = useReport(id!);
  const updateReport = useUpdateReport(id!);
  const queryClient = useQueryClient();

  const { data: oppsData } = useQuery<PaginatedResponse<Opportunity>>({
    queryKey: ["opportunities", { report_id: id }],
    queryFn: () => api.listOpportunities({ report_id: id! }),
    enabled: !!id,
  });
  const opportunities = oppsData?.data;

  const updateOpp = useMutation({
    mutationFn: ({ oppId, data }: { oppId: string; data: any }) =>
      api.updateOpportunity(oppId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });

  if (isLoading)
    return <p className="text-sm" role="status" style={{ color: "var(--text-muted)" }}>Loading report...</p>;
  if (!report)
    return <p className="text-sm" style={{ color: "var(--danger)" }}>Report not found.</p>;

  const sections = report.content?.sections || [];
  const sources = report.content?.sources || [];

  function extractDomain(url: string): string {
    try {
      const hostname = new URL(url).hostname.replace("www.", "");
      if (url.includes("vertexaisearch") || url.includes("googleusercontent.com/proxy")) {
        return "Google Search";
      }
      return hostname;
    } catch {
      return url;
    }
  }

  const handleExport = async () => {
    try {
      await api.exportReport(id!, "md");
      toast.success("Report downloaded");
    } catch {
      toast.error("Export failed");
    }
  };

  const handleArchive = () => {
    updateReport.mutate(
      { status: "archived" },
      {
        onSuccess: () => toast.success("Report archived"),
        onError: () => toast.error("Failed to archive report"),
      }
    );
  };

  const secondaryBtn: React.CSSProperties = {
    background: "var(--border-subtle)",
    color: "var(--text-muted)",
    borderRadius: 6,
    border: "none",
    cursor: "pointer",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            to="/reports"
            className="text-xs transition-colors duration-100"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            Reports
          </Link>
          <h1
            className="text-lg font-semibold mt-1"
            style={{ color: "var(--text-strong)" }}
          >
            {report.title}
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            {" · "}
            {sections.length} sections
            {opportunities && ` · ${opportunities.length} opportunities`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExport}
            aria-label="Download report"
            className="px-3 py-1.5 text-xs font-medium transition-opacity duration-100"
            style={secondaryBtn}
          >
            Download
          </button>
          {report.status === "reviewed" && (
            <button
              onClick={handleArchive}
              aria-label="Archive report"
              className="px-3 py-1.5 text-xs font-medium transition-opacity duration-100"
              style={secondaryBtn}
            >
              Archive
            </button>
          )}
          {report.status === "draft" && (
            <button
              onClick={() => updateReport.mutate({ status: "reviewed" })}
              aria-label="Mark report as reviewed"
              className="px-3 py-1.5 text-xs font-medium transition-opacity duration-100"
              style={{
                background: "var(--success)",
                color: "#0d1117",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
              }}
            >
              Mark reviewed
            </button>
          )}
        </div>
      </div>

      {report.summary && (
        <div
          className="border px-5 py-4 mb-6"
          style={{
            background: "var(--primary-muted)",
            borderColor: "var(--primary)",
            borderRadius: 8,
            borderLeftWidth: 3,
          }}
        >
          <p className="text-sm leading-relaxed" style={{ color: "var(--text)" }}>
            {report.summary}
          </p>
        </div>
      )}

      {sections.length > 2 && (
        <div
          className="border px-4 py-3 mb-6"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: 8,
          }}
        >
          <p className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>
            Contents
          </p>
          <ul className="space-y-1">
            {sections.map((section: any, i: number) => (
              <li key={i}>
                <a
                  href={`#section-${i}`}
                  className="text-sm transition-colors duration-100"
                  style={{ color: "var(--primary)" }}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(`section-${i}`)?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sections.map((section: any, i: number) => (
        <div
          key={i}
          id={`section-${i}`}
          className="border px-5 py-4 mb-4"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: 8,
          }}
        >
          <h2
            className="text-sm font-semibold mb-3"
            style={{ color: "var(--text-strong)" }}
          >
            {section.heading}
          </h2>
          <div className="report-content text-sm leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{section.content}</ReactMarkdown>
          </div>
        </div>
      ))}

      {opportunities && opportunities.length > 0 && (
        <div className="mt-8">
          <h2
            className="text-sm font-medium mb-3"
            style={{ color: "var(--text-muted)" }}
          >
            Opportunities ({opportunities.length})
          </h2>
          <div
            className="border overflow-hidden"
            style={{ borderColor: "var(--border)", borderRadius: 8 }}
          >
            {opportunities.map((opp: any, i: number) => (
              <div
                key={opp.id}
                className="px-5 py-4"
                style={{
                  background: "var(--surface)",
                  borderBottom: i < opportunities.length - 1 ? "1px solid var(--border)" : "none",
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-sm font-medium"
                      style={{ color: "var(--text-strong)" }}
                    >
                      {opp.title}
                    </p>
                    <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                      {opp.description}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      {opp.category && (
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
                      )}
                      {opp.confidence != null && (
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
                      )}
                      {opp.impact && (
                        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {opp.impact}
                        </span>
                      )}
                    </div>
                  </div>
                  {opp.status === "suggested" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() =>
                          updateOpp.mutate({ oppId: opp.id, data: { status: "accepted" } })
                        }
                        aria-label="Accept opportunity"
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
                        onClick={() =>
                          updateOpp.mutate({ oppId: opp.id, data: { status: "dismissed" } })
                        }
                        aria-label="Dismiss opportunity"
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
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <div className="mt-8">
          <h2
            className="text-sm font-medium mb-3"
            style={{ color: "var(--text-muted)" }}
          >
            Sources ({sources.length})
          </h2>
          <div
            className="border px-5 py-4"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
              borderRadius: 8,
            }}
          >
            <ul className="space-y-1.5">
              {sources.map((source: string, i: number) => (
                <li key={i} className="text-sm truncate" style={{ color: "var(--text-muted)" }}>
                  {source.startsWith("http") ? (
                    <a
                      href={source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors duration-100"
                      style={{ color: "var(--primary)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--secondary)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--primary)")}
                    >
                      {extractDomain(source)}
                    </a>
                  ) : (
                    source
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
