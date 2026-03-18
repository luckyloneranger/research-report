import { useState, useEffect, useRef, useMemo } from "react";
import { useResearchJobs, useCreateResearch, useRetryResearch } from "../hooks/useResearchJobs";
import { api } from "../api/client";
import { Link } from "react-router-dom";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import toast from "react-hot-toast";
import { SkeletonJobList } from "../components/Skeleton";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import type { ResearchJob } from "../types";

export default function ResearchLauncher() {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [topicError, setTopicError] = useState("");
  const topicRef = useRef<HTMLInputElement>(null);

  const shortcuts = useMemo(() => [
    {
      key: "n",
      handler: () => topicRef.current?.focus(),
      description: "Focus topic input",
    },
  ], []);

  useKeyboardShortcuts(shortcuts);
  const { data: jobsData, isLoading } = useResearchJobs();
  const jobs = jobsData?.data;
  const createResearch = useCreateResearch();
  const retryResearch = useRetryResearch();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setTopicError("Topic is required");
      topicRef.current?.focus();
      return;
    }
    setTopicError("");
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

  useEffect(() => {
    if (!activeJobId) {
      setElapsedMs(0); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeJobId]);

  function formatElapsed(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return min > 0 ? `${min}m ${sec}s` : `${sec}s`;
  }

  return (
    <div>
      <h1
        className="text-lg font-semibold mb-6"
        style={{ color: "var(--text-strong)" }}
      >
        New research
      </h1>

      <form
        onSubmit={handleSubmit}
        className="border p-5 mb-8"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border)",
          borderRadius: 8,
        }}
      >
        <div className="mb-4">
          <label
            className="block text-sm mb-2 font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            Topic
          </label>
          <input
            ref={topicRef}
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              if (topicError) setTopicError("");
            }}
            placeholder="e.g., AI agent frameworks comparison 2026"
            className="w-full px-3 py-2 border text-sm"
            style={{
              background: "var(--bg)",
              borderColor: "var(--border)",
              borderRadius: 6,
              color: "var(--text-strong)",
              outline: "none",
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "var(--border)";
              if (!topic.trim()) setTopicError("Topic is required");
            }}
          />
          {topicError && (
            <p className="text-xs mt-1" style={{ color: "var(--danger)" }}>{topicError}</p>
          )}
        </div>
        <div className="mb-4">
          <label
            className="block text-sm mb-2 font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            Context (optional)
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Focus areas, constraints, specific angles..."
            rows={3}
            className="w-full px-3 py-2 border text-sm resize-none"
            style={{
              background: "var(--bg)",
              borderColor: "var(--border)",
              borderRadius: 6,
              color: "var(--text-strong)",
              outline: "none",
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "var(--primary)")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
          />
        </div>
        <button
          type="submit"
          disabled={createResearch.isPending || !topic.trim()}
          className="px-4 py-2 text-sm font-medium transition-opacity duration-100 disabled:opacity-40"
          style={{
            background: "var(--primary)",
            color: "#0d1117",
            borderRadius: 6,
            border: "none",
            cursor: createResearch.isPending || !topic.trim() ? "default" : "pointer",
          }}
        >
          {createResearch.isPending ? "Starting..." : "Start research"}
        </button>
      </form>

      {liveStatus && (() => {
        const steps = [
          { key: "researching", label: "Researching" },
          { key: "generating", label: "Generating report" },
          { key: "reviewing", label: "Extracting opportunities" },
          { key: "completed", label: "Done" },
        ];
        const activeIndex = steps.findIndex((s) => s.key === liveStatus);

        return (
          <div
            className="px-4 py-3 mb-6 border"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
              borderRadius: 6,
            }}
          >
            <div className="flex items-center gap-1">
              {steps.map((step, i) => {
                const isDone = activeIndex > i;
                const isActive = activeIndex === i;
                const isPending = activeIndex < i;

                return (
                  <div key={step.key} className="flex items-center">
                    {i > 0 && (
                      <span
                        className="mx-1.5 text-xs"
                        style={{ color: isDone ? "var(--success)" : "var(--border)" }}
                      >
                        —
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full"
                        style={{
                          background: isDone
                            ? "var(--success)"
                            : isActive
                            ? "var(--primary)"
                            : "var(--border)",
                          ...(isActive ? { animation: "pulse 2s infinite" } : {}),
                        }}
                      />
                      <span
                        className="text-xs"
                        style={{
                          color: isDone
                            ? "var(--success)"
                            : isActive
                            ? "var(--primary)"
                            : isPending
                            ? "var(--text-muted)"
                            : "var(--text-muted)",
                          fontWeight: isActive ? 500 : 400,
                        }}
                      >
                        {step.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Progress bar */}
            <div className="mt-2 h-0.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <div className="h-full rounded-full progress-bar-indeterminate" style={{ background: "var(--primary)", width: "30%" }} />
            </div>
            {/* Time info */}
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                Deep research typically takes 3–10 minutes
              </span>
              <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {formatElapsed(elapsedMs)}
              </span>
            </div>
          </div>
        );
      })()}

      <h2
        className="text-sm font-medium mb-3"
        style={{ color: "var(--text-muted)" }}
      >
        Recent research
      </h2>

      {isLoading ? (
        <SkeletonJobList />
      ) : !jobs?.length ? (
        <EmptyState
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
          title="No research jobs yet"
          description="Submit a topic above to start your first deep research."
          action={
            <button
              onClick={() => topicRef.current?.focus()}
              className="px-3 py-1.5 text-xs font-medium"
              style={{ background: "var(--primary)", color: "#0d1117", borderRadius: 6, border: "none", cursor: "pointer" }}
            >
              Start researching
            </button>
          }
        />
      ) : (
        <div
          className="border overflow-hidden"
          style={{ borderColor: "var(--border)", borderRadius: 8 }}
        >
          {jobs.map((job: ResearchJob, i: number) => (
            <Link
              key={job.id}
              to={
                job.status === "completed" || job.status === "reviewing"
                  ? job.report_id
                    ? `/reports/${job.report_id}`
                    : "/reports"
                  : "#"
              }
              className="flex items-center justify-between px-4 py-3 transition-colors duration-100"
              style={{
                borderBottom: i < jobs.length - 1 ? "1px solid var(--border)" : "none",
                background: "var(--surface)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-raised)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
            >
              <div className="flex-1 min-w-0 mr-4">
                <p
                  className="text-sm font-medium truncate"
                  style={{ color: "var(--text-strong)" }}
                >
                  {job.topic}
                </p>
                {job.status === "failed" && job.error && (
                  <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                    {job.error}
                  </p>
                )}
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {new Date(job.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {job.status === "failed" && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      retryResearch.mutate(job.id, {
                        onSuccess: () => toast.success("Research retried"),
                        onError: () => toast.error("Retry failed"),
                      });
                    }}
                    className="text-xs px-2 py-0.5 font-medium transition-opacity duration-100"
                    aria-label="Retry research"
                    style={{
                      background: "var(--warning-muted)",
                      color: "var(--warning)",
                      borderRadius: 6,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Retry
                  </button>
                )}
                {job.status === "completed" && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTopic(job.topic);
                      setContext(job.context || "");
                      toast.success("Form pre-filled — edit and re-run");
                    }}
                    className="text-xs px-2 py-0.5 font-medium transition-opacity duration-100"
                    aria-label="Re-run research"
                    style={{
                      background: "var(--border-subtle)",
                      color: "var(--text-muted)",
                      borderRadius: 6,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Re-run
                  </button>
                )}
                <StatusBadge status={job.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
