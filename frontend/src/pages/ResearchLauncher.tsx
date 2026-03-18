import { useState, useEffect } from "react";
import { useResearchJobs, useCreateResearch } from "../hooks/useResearchJobs";
import { api } from "../api/client";

export default function ResearchLauncher() {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const { data: jobs, isLoading } = useResearchJobs();
  const createResearch = useCreateResearch();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    const result = await createResearch.mutateAsync({
      topic: topic.trim(),
      context: context.trim() || undefined,
    });
    setActiveJobId(result.id);
    setTopic("");
    setContext("");
  };

  useEffect(() => {
    if (!activeJobId) return;
    const eventSource = api.researchEvents(activeJobId);
    eventSource.addEventListener("status", (e) => {
      const data = JSON.parse(e.data);
      setLiveStatus(data.status);
    });
    eventSource.addEventListener("done", () => {
      eventSource.close();
      setActiveJobId(null);
      setLiveStatus(null);
    });
    eventSource.onerror = () => {
      eventSource.close();
    };
    return () => eventSource.close();
  }, [activeJobId]);

  const statusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      researching: "bg-blue-100 text-blue-800",
      generating: "bg-purple-100 text-purple-800",
      reviewing: "bg-green-100 text-green-800",
      completed: "bg-green-200 text-green-900",
      failed: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Research Launcher</h1>
        <p className="mt-1 text-gray-600">
          Start a new deep research investigation on any topic.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Topic</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., AI agent frameworks comparison 2026"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Context (optional)
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Focus areas, constraints, specific angles..."
            rows={3}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
          />
        </div>
        <button
          type="submit"
          disabled={createResearch.isPending || !topic.trim()}
          className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {createResearch.isPending ? "Starting..." : "Start Research"}
        </button>
      </form>

      {liveStatus && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">
            Research in progress: <strong>{liveStatus}</strong>
          </p>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Research</h2>
        {isLoading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="space-y-3">
            {jobs?.map((job: any) => (
              <div
                key={job.id}
                className="bg-white p-4 rounded-lg shadow flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900">{job.topic}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(job.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(job.status)}`}
                >
                  {job.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
