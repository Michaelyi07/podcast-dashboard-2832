/** Pure metric/select logic — every card, chart, table and the drawer derive
 * from these functions so a range/column switch always RECOMPUTES (never
 * reuses cached props) and every value is traceable to the mock rows.
 */
import type {
  CustomRange,
  DailySeries,
  DailyRow,
  EpisodeRow,
  MetricCardValue,
  RankingEntry,
  RankingSortKey,
} from "../types";
import { DATA_END, addDays } from "../mocks/fixtures";

/** Window of a range relative to the mock dataset anchor (DATA_END = "today").
 * Returns [start, end] inclusive ISO dates plus the previous window for 环比. */
export function resolveWindow(
  rangeKey: "7d" | "30d" | "custom",
  custom?: CustomRange
): { start: string; end: string; prevStart: string; prevEnd: string } {
  if (rangeKey === "custom") {
    if (!custom) throw new Error("custom range requires start/end");
    const days =
      Math.round((Date.parse(custom.end + "T00:00:00Z") - Date.parse(custom.start + "T00:00:00Z")) / 86400000) + 1;
    return {
      start: custom.start,
      end: custom.end,
      prevStart: addDays(custom.start, -days),
      prevEnd: addDays(custom.start, -1),
    };
  }
  const days = rangeKey === "7d" ? 7 : 30;
  const start = addDays(DATA_END, -(days - 1));
  return { start, end: DATA_END, prevStart: addDays(start, -days), prevEnd: addDays(start, -1) };
}

function activeEpisodes(rows: EpisodeRow[], column?: string | null): EpisodeRow[] {
  return rows.filter(
    (r) => r.deletedAt === null && (column == null || column === "" || r.column === column)
  );
}

function flatten(episodes: EpisodeRow[], start: string, end: string): DailyRow[] {
  const out: DailyRow[] = [];
  for (const ep of episodes) {
    for (const row of ep.daily) {
      if (row.date >= start && row.date <= end) out.push(row);
    }
  }
  return out;
}

function sum(rows: DailyRow[], pick: (r: DailyRow) => number): number {
  return rows.reduce((acc, r) => acc + pick(r), 0);
}

export function completionRate(rows: DailyRow[]): number {
  const played = sum(rows, (r) => r.listeningSeconds);
  if (played <= 0) return 0; // no division-by-zero; zero-play rows rate 0
  return sum(rows, (r) => r.finishedSeconds) / played;
}

const EMPTY: Omit<MetricCardValue, "key" | "label" | "deltaPct"> = { value: 0 };

/** Six metric cards for the window; recomputed on every call (range switch =
 * new call). deltaPct compares the previous equally long window; null when
 * the previous window has no plays at all. */
export function selectMetrics(
  rows: EpisodeRow[],
  rangeKey: "7d" | "30d" | "custom",
  options?: { column?: string | null; custom?: CustomRange }
): MetricCardValue[] {
  const { start, end, prevStart, prevEnd } = resolveWindow(rangeKey, options?.custom);
  const eps = activeEpisodes(rows, options?.column);
  const cur = flatten(eps, start, end);
  const prev = flatten(eps, prevStart, prevEnd);

  const prevPlays = sum(prev, (r) => r.plays);
  const pct = (curVal: number, prevVal: number | null): number | null => {
    if (prevVal === null || prevVal <= 0) return curVal === 0 ? 0 : null;
    return Number((((curVal - prevVal) / prevVal) * 100).toFixed(1));
  };

  const curPlayed = sum(cur, (r) => r.listeningSeconds);
  const curRate = completionRate(cur);
  const prevRate = completionRate(prev);

  const cards: MetricCardValue[] = [
    { key: "plays", label: "Play count", value: sum(cur, (r) => r.plays), deltaPct: pct(sum(cur, (r) => r.plays), prevPlays) },
    { key: "uniqueListeners", label: "Unique listeners", value: sum(cur, (r) => r.uniqueListeners), deltaPct: pct(sum(cur, (r) => r.uniqueListeners), prevPlays > 0 ? sum(prev, (r) => r.uniqueListeners) : null) },
    { key: "listeningSeconds", label: "Total listening duration (s)", value: curPlayed, deltaPct: pct(curPlayed, prevPlays > 0 ? sum(prev, (r) => r.listeningSeconds) : null) },
    { key: "avgCompletionRate", label: "Average completion rate", value: Number(curRate.toFixed(4)), deltaPct: pct(curRate, prevPlays > 0 ? prevRate : null) },
    { key: "newSubscriptions", label: "New subscriptions", value: sum(cur, (r) => r.newSubscriptions), deltaPct: pct(sum(cur, (r) => r.newSubscriptions), prevPlays > 0 ? sum(prev, (r) => r.newSubscriptions) : null) },
    { key: "connectionRequests", label: "Connection requests", value: sum(cur, (r) => r.connectionRequests), deltaPct: pct(sum(cur, (r) => r.connectionRequests), prevPlays > 0 ? sum(prev, (r) => r.connectionRequests) : null) },
  ];
  return cards.map((m) => ({ ...EMPTY, ...m }));
}

/** Daily two-series trend (plays, unique listeners) for the window.
 * Zero active rows in the window -> an EMPTY series (committed boundary:
 * "custom range with zero rows renders 0 and an empty series, never NaN"). */
export function selectDaily(
  rows: EpisodeRow[],
  rangeKey: "7d" | "30d" | "custom",
  options?: { column?: string | null; custom?: CustomRange }
): DailySeries {
  const { start, end } = resolveWindow(rangeKey, options?.custom);
  const eps = activeEpisodes(rows, options?.column);
  if (flatten(eps, start, end).length === 0) {
    return { dates: [], plays: [], listeners: [] };
  }
  const dates: string[] = [];
  const plays: number[] = [];
  const listeners: number[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const rowsOfDay = flatten(eps, d, d);
    dates.push(d);
    plays.push(sum(rowsOfDay, (r) => r.plays));
    listeners.push(sum(rowsOfDay, (r) => r.uniqueListeners));
  }
  return { dates, plays, listeners };
}

/** Comparator: completionRate = finishedSec / playedSec, ties broken by
 * episode_id for stable pagination; playedSec=0 -> rate 0, sorts last. */
export function compareRanking(
  a: RankingEntry,
  b: RankingEntry,
  sortKey: RankingSortKey
): number {
  const val = (e: RankingEntry): number =>
    sortKey === "plays" ? e.plays : sortKey === "connectionRequests" ? e.connectionRequests : e.completionRate;
  const diff = val(b) - val(a); // descending
  if (diff !== 0) return diff;
  return a.episodeId < b.episodeId ? -1 : a.episodeId > b.episodeId ? 1 : 0;
}

export function toRankingEntries(
  rows: EpisodeRow[],
  rangeKey: "7d" | "30d" | "custom",
  options?: { column?: string | null; custom?: CustomRange }
): RankingEntry[] {
  const { start, end } = resolveWindow(rangeKey, options?.custom);
  const eps = activeEpisodes(rows, options?.column);
  return eps.map((ep) => {
    const cur = flatten([ep], start, end);
    return {
      episodeId: ep.episodeId,
      title: ep.title,
      column: ep.column,
      externallyHosted: ep.externallyHosted,
      plays: sum(cur, (r) => r.plays),
      completionRate: Number(completionRate(cur).toFixed(4)),
      connectionRequests: sum(cur, (r) => r.connectionRequests),
    };
  });
}

/** Sorted BEFORE pagination (committed order of operations). */
export function selectRanking(
  rows: EpisodeRow[],
  rangeKey: "7d" | "30d" | "custom",
  sortKey: RankingSortKey,
  page: number,
  pageSize: number,
  options?: { column?: string | null; custom?: CustomRange }
): { entries: RankingEntry[]; total: number } {
  const sorted = toRankingEntries(rows, rangeKey, options).sort((a, b) => compareRanking(a, b, sortKey));
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize);
  return { entries: slice, total: sorted.length };
}

/** Drawer payload: daily series, source distribution, 10-tier retention,
 * direct vs assisted conversion counts. Externally hosted episodes return
 * their real (possibly zero) numbers — never fabricated completion data. */
export function selectDrawer(ep: EpisodeRow) {
  return {
    episodeId: ep.episodeId,
    title: ep.title,
    externallyHosted: ep.externallyHosted,
    daily: { dates: ep.daily.map((r) => r.date), plays: ep.daily.map((r) => r.plays) },
    sources: ep.sources,
    retention: ep.retention, // 10 tiers
    directConversions: ep.directConversions,
    assistedConversions: ep.assistedConversions,
  };
}
