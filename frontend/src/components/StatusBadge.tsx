import * as Tooltip from "@radix-ui/react-tooltip";
import { statusStyle } from "../utils/status";

const STATUS_DESCRIPTIONS: Record<string, string> = {
  pending: "Waiting to start research",
  researching: "Gemini is researching this topic...",
  generating: "Generating structured report from research",
  reviewing: "Extracting opportunities from the report",
  completed: "Research complete — view the report",
  failed: "Research failed — retry or check the error",
  draft: "Report not yet reviewed",
  reviewed: "Report has been reviewed",
  archived: "Report archived",
  suggested: "AI-suggested opportunity — accept or dismiss",
  accepted: "Opportunity accepted for tracking",
  dismissed: "Opportunity dismissed",
  in_progress: "Opportunity is being acted on",
  acted_on: "Opportunity has been completed",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const description = STATUS_DESCRIPTIONS[status];
  const displayText = status.replace(/_/g, " ");

  return (
    <Tooltip.Root delayDuration={300}>
      <Tooltip.Trigger asChild>
        <span
          className={`text-xs font-medium px-2 py-0.5 ${className}`}
          style={{ borderRadius: 4, cursor: "default", ...statusStyle(status) }}
        >
          {displayText}
        </span>
      </Tooltip.Trigger>
      {description && (
        <Tooltip.Portal>
          <Tooltip.Content
            side="top"
            sideOffset={4}
            className="text-xs px-2.5 py-1.5"
            style={{
              background: "var(--surface-raised)",
              color: "var(--text)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              maxWidth: 220,
              zIndex: 2000,
            }}
          >
            {description}
            <Tooltip.Arrow style={{ fill: "var(--surface-raised)" }} />
          </Tooltip.Content>
        </Tooltip.Portal>
      )}
    </Tooltip.Root>
  );
}
