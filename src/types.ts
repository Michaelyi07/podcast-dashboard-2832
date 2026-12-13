/** Shared domain types for the podcast content dashboard. */
export type ColumnKey = "interview" | "story" | "tutorial";
export type RangeKey = "7d" | "30d" | "custom";

export interface CustomRange {
  start: string; // YYYY-MM-DD inclusive
  end: string; // YYYY-MM-DD inclusive
}

export interface DailyRow {
  date: string; // YYYY-MM-DD
  plays: number;
  uniqueListeners: number;
  listeningSeconds: number;
  finishedSeconds: number;
  newSubscriptions: number;
  connectionRequests: number;
}

export interface SourceShare {
  name: string;
  count: number;
}

export interface RetentionTier {
  tier: string; // "D1".."D10"
  rate: number; // 0..1
}

export interface EpisodeRow {
  episodeId: string;
  title: string;
  column: ColumnKey;
  publishedAt: string;
  /** soft delete per unified conventions: non-null = excluded from everything */
  deletedAt: string | null;
  externallyHosted: boolean;
  daily: DailyRow[];
  sources: SourceShare[];
  retention: RetentionTier[]; // 10 tiers
  directConversions: number;
  assistedConversions: number;
}

export interface MetricCardValue {
  key:
    | "plays"
    | "uniqueListeners"
    | "listeningSeconds"
    | "avgCompletionRate"
    | "newSubscriptions"
    | "connectionRequests";
  label: string;
  value: number;
  /** period-over-period ratio vs the previous equally long window; null when no previous data */
  deltaPct: number | null;
}

export interface DailySeries {
  dates: string[];
  plays: number[];
  listeners: number[];
}

export type RankingSortKey = "plays" | "completionRate" | "connectionRequests";

export interface RankingEntry {
  episodeId: string;
  title: string;
  column: ColumnKey;
  externallyHosted: boolean;
  plays: number;
  completionRate: number;
  connectionRequests: number;
}
