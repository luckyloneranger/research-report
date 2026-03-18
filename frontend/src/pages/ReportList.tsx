import { Link } from "react-router-dom";
import { useReports } from "../hooks/useReports";

export default function ReportList() {
  const { data: reports, isLoading } = useReports();

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-yellow-100 text-yellow-800",
      reviewed: "bg-green-100 text-green-800",
      archived: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
      {isLoading ? (
        <p className="text-gray-500">Loading reports...</p>
      ) : reports?.length === 0 ? (
        <p className="text-gray-500">No reports yet. Start a research job first.</p>
      ) : (
        <div className="grid gap-4">
          {reports?.map((report: any) => (
            <Link
              key={report.id}
              to={`/reports/${report.id}`}
              className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {report.title}
                  </h2>
                  <p className="mt-1 text-gray-600 line-clamp-2">
                    {report.summary}
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    {new Date(report.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge(report.status)}`}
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
