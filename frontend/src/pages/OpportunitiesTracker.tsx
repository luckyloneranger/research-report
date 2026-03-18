import { useState } from "react";
import { useOpportunities, useUpdateOpportunity } from "../hooks/useOpportunities";
import { Link } from "react-router-dom";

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

  const confidenceBar = (confidence: number) => {
    const width = Math.round(confidence * 100);
    return (
      <div className="w-24 bg-gray-200 rounded-full h-2">
        <div
          className="bg-blue-600 h-2 rounded-full"
          style={{ width: `${width}%` }}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Opportunities Tracker</h1>

      <div className="flex gap-4 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={impactFilter}
          onChange={(e) => setImpactFilter(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm"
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
          className="border rounded-md px-3 py-2 text-sm"
        />
      </div>

      {isLoading ? (
        <p className="text-gray-500">Loading opportunities...</p>
      ) : opportunities?.length === 0 ? (
        <p className="text-gray-500">No opportunities found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white rounded-lg shadow">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Confidence
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Impact
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {opportunities?.map((opp: any) => (
                <tr key={opp.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900">{opp.title}</p>
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {opp.description}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                      {opp.category || "\u2014"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {opp.confidence ? (
                      <div className="flex items-center gap-2">
                        {confidenceBar(opp.confidence)}
                        <span className="text-xs text-gray-500">
                          {Math.round(opp.confidence * 100)}%
                        </span>
                      </div>
                    ) : (
                      "\u2014"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs">{opp.impact || "\u2014"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={opp.status}
                      onChange={(e) =>
                        updateOpp.mutate({
                          id: opp.id,
                          data: { status: e.target.value },
                        })
                      }
                      className="text-xs border rounded px-2 py-1"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/reports/${opp.report_id}`}
                      className="text-blue-600 hover:underline text-xs"
                    >
                      View Report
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
