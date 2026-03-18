import { Link } from "react-router-dom";
import { useReports } from "../hooks/useReports";
import { statusStyle } from "../utils/status";

export default function ReportList() {
  const { data: reports, isLoading } = useReports();

  return (
    <div>
      <h1
        className="text-lg font-semibold mb-6"
        style={{ color: "var(--text-strong)" }}
      >
        Reports
      </h1>

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading reports...</p>
      ) : !reports?.length ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No reports yet. Start a research job first.
        </p>
      ) : (
        <div
          className="border overflow-hidden"
          style={{ borderColor: "var(--border)", borderRadius: 8 }}
        >
          {reports.map((report: any, i: number) => (
            <Link
              key={report.id}
              to={`/reports/${report.id}`}
              className="block px-5 py-4 transition-colors duration-100"
              style={{
                borderBottom: i < reports.length - 1 ? "1px solid var(--border)" : "none",
                background: "var(--surface)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-raised)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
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
                </div>
                <span
                  className="text-xs font-medium px-2 py-0.5 shrink-0 mt-0.5"
                  style={{ borderRadius: 4, ...statusStyle(report.status) }}
                >
                  {report.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
