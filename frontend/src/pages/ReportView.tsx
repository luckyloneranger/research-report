import { useParams, Link } from "react-router-dom";
import { useReport, useUpdateReport } from "../hooks/useReports";
import { api } from "../api/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function ReportView() {
  const { id } = useParams<{ id: string }>();
  const { data: report, isLoading } = useReport(id!);
  const updateReport = useUpdateReport(id!);
  const queryClient = useQueryClient();

  const { data: opportunities } = useQuery({
    queryKey: ["opportunities", { report_id: id }],
    queryFn: () => api.listOpportunities({ report_id: id! }),
    enabled: !!id,
  });

  const updateOpp = useMutation({
    mutationFn: ({ oppId, data }: { oppId: string; data: any }) =>
      api.updateOpportunity(oppId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });

  if (isLoading) return <p className="text-gray-500">Loading report...</p>;
  if (!report) return <p className="text-red-500">Report not found.</p>;

  const sections = report.content?.sections || [];
  const sources = report.content?.sources || [];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <Link to="/reports" className="text-blue-600 hover:underline text-sm">
            Back to Reports
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">
            {report.title}
          </h1>
        </div>
        {report.status === "draft" && (
          <button
            onClick={() => updateReport.mutate({ status: "reviewed" })}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            Mark as Reviewed
          </button>
        )}
      </div>

      {report.summary && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h2 className="font-semibold text-blue-900">Executive Summary</h2>
          <p className="mt-2 text-blue-800">{report.summary}</p>
        </div>
      )}

      {sections.map((section: any, i: number) => (
        <div key={i} className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold text-gray-900">
            {section.heading}
          </h2>
          <div className="mt-3 text-gray-700 whitespace-pre-wrap">
            {section.content}
          </div>
        </div>
      ))}

      {opportunities && opportunities.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Highlighted Opportunities
          </h2>
          <div className="grid gap-4">
            {opportunities.map((opp: any) => (
              <div
                key={opp.id}
                className="bg-amber-50 border border-amber-200 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-amber-900">{opp.title}</h3>
                    <p className="mt-1 text-amber-800">{opp.description}</p>
                    <div className="mt-2 flex gap-2">
                      {opp.category && (
                        <span className="text-xs bg-amber-200 text-amber-900 px-2 py-1 rounded">
                          {opp.category}
                        </span>
                      )}
                      {opp.confidence && (
                        <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                          {Math.round(opp.confidence * 100)}% confidence
                        </span>
                      )}
                      {opp.impact && (
                        <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                          {opp.impact} impact
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {opp.status === "suggested" && (
                      <>
                        <button
                          onClick={() =>
                            updateOpp.mutate({
                              oppId: opp.id,
                              data: { status: "accepted" },
                            })
                          }
                          className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() =>
                            updateOpp.mutate({
                              oppId: opp.id,
                              data: { status: "dismissed" },
                            })
                          }
                          className="text-xs bg-gray-400 text-white px-3 py-1 rounded hover:bg-gray-500"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold text-gray-900">Sources</h2>
          <ul className="mt-3 list-disc list-inside text-gray-700">
            {sources.map((source: string, i: number) => (
              <li key={i}>{source}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
