export type ResearchJobStatus = "pending" | "researching" | "generating" | "reviewing" | "completed" | "failed";
export type ReportStatus = "draft" | "reviewed" | "archived";
export type OpportunityStatus = "suggested" | "accepted" | "dismissed" | "in_progress" | "acted_on";
export type OpportunityImpact = "low" | "medium" | "high";

export interface ResearchJob {
  id: string;
  topic: string;
  context: string | null;
  status: ResearchJobStatus;
  research_plan: Record<string, unknown> | null;
  error: string | null;
  report_id: string | null;
  celery_task_id: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportSection {
  heading: string;
  content: string;
}

export interface ReportContent {
  sections: ReportSection[];
  sources: string[];
}

export interface Report {
  id: string;
  research_job_id: string;
  title: string;
  summary: string | null;
  content: ReportContent | null;
  metadata: Record<string, unknown> | null;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  report_id: string;
  title: string;
  description: string;
  category: string | null;
  confidence: number | null;
  impact: OpportunityImpact | null;
  tags: string[] | null;
  status: OpportunityStatus;
  notes: string | null;
  deadline: string | null;
  outcome: string | null;
  created_at: string;
  updated_at: string;
}

export interface OpportunityCreate {
  report_id: string;
  title: string;
  description: string;
  category?: string;
  confidence?: number;
  impact?: OpportunityImpact;
  tags?: string[];
}

export interface OpportunityUpdate {
  status?: OpportunityStatus;
  tags?: string[];
  notes?: string;
  impact?: OpportunityImpact;
  deadline?: string;
  outcome?: string;
}

export interface ReportUpdate {
  title?: string;
  summary?: string;
  content?: Record<string, unknown>;
  status?: ReportStatus;
}

export interface BulkUpdateRequest {
  opp_ids: string[];
  status?: OpportunityStatus;
  impact?: OpportunityImpact;
  tags?: string[];
}
