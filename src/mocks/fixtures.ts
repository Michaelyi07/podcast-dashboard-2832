/** Fictional mock fixtures (previous 30d window + 7d / 30d / custom windows).
 *
 * Deterministic generator — no Date.now(), evergreen dates only.
 * Daily totals are constructed so the committed assertions hold exactly:
 *   sum(plays, last 7 days)  = 7000
 *   sum(plays, last 30 days) = 28000
 *   sum(plays, previous 30d window) = 850/day * 30 = 25500 (period-over-period
 *   comparison has real values; rework round 1 added this window)
 *
 * Day totals (all episodes except the soft-deleted one):
 *   previous window (2029-12-02..2029-12-31) -> 850/day (25500 over 30 days),
 *   days 01..22 -> 900/day (19800), day 23 -> 1200 (cumulative 21000),
 *   days 24..30 -> 1000/day (7000)  => 30-day total 28000.
 *
 * Per-episode share of each day total: E1 40%, E2 30%, E3 20%, E4 8%,
 * E5 2% (E5 is externally hosted: page plays are counted, playback
 * duration/completion is NOT fabricated for it).
 */
import type { ColumnKey, DailyRow, EpisodeRow, RetentionTier, SourceShare } from "../types";

export const PREV_START = "2029-12-02"; // previous 30d window start (2029-12-02..2029-12-31)
export const DATA_START = "2030-01-01";
export const DATA_END = "2030-01-30"; // "today" anchor of the mock dataset

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso + "T00:00:00Z") + days * DAY_MS).toISOString().slice(0, 10);
}

/** Inclusive list of dates from start to end. */
export function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}

interface EpisodeSpec {
  episodeId: string;
  title: string;
  column: ColumnKey;
  share: number;
  completionRatio: number; // finishedSeconds = plays * 240 * ratio (0 for externally hosted)
  externallyHosted?: boolean;
  deletedAt?: string | null;
  sources: SourceShare[];
  directConversions: number;
  assistedConversions: number;
}

const SPECS: EpisodeSpec[] = [
  {
    episodeId: "ep-0001", title: "创始人访谈：从场地运营方到产业资源平台",
    column: "interview", share: 0.4, completionRatio: 0.8,
    sources: [{ name: "节目页", count: 620 }, { name: "推荐位", count: 310 }, { name: "搜索", count: 70 }],
    directConversions: 12, assistedConversions: 7,
  },
  {
    episodeId: "ep-0002", title: "会员故事：第一批 100 个连接",
    column: "story", share: 0.3, completionRatio: 0.65,
    sources: [{ name: "节目页", count: 450 }, { name: "推荐位", count: 260 }, { name: "搜索", count: 90 }],
    directConversions: 9, assistedConversions: 5,
  },
  {
    episodeId: "ep-0003", title: "教程：写一份能转化的商机简报",
    column: "tutorial", share: 0.2, completionRatio: 0.5,
    sources: [{ name: "节目页", count: 380 }, { name: "推荐位", count: 180 }, { name: "搜索", count: 140 }],
    directConversions: 6, assistedConversions: 4,
  },
  {
    episodeId: "ep-0004", title: "访谈：会员为什么续费",
    column: "interview", share: 0.08, completionRatio: 0.35,
    sources: [{ name: "节目页", count: 200 }, { name: "推荐位", count: 120 }, { name: "搜索", count: 40 }],
    directConversions: 3, assistedConversions: 2,
  },
  {
    episodeId: "ep-0005", title: "外部托管嘉宾节目",
    column: "story", share: 0.02, completionRatio: 0, externallyHosted: true,
    sources: [{ name: "节目页", count: 80 }, { name: "推荐位", count: 20 }, { name: "搜索", count: 10 }],
    directConversions: 1, assistedConversions: 1,
  },
  {
    episodeId: "ep-0006", title: "软删草稿节目",
    column: "tutorial", share: 0.5, completionRatio: 0.7,
    deletedAt: "2030-01-05T00:00:00Z",
    sources: [{ name: "episode_page", count: 0 }],
    directConversions: 0, assistedConversions: 0,
  },
];

function retention10(ratio: number): RetentionTier[] {
  // 10 tiers D1..D10, deterministic decay from the episode's completion ratio
  return Array.from({ length: 10 }, (_, i) => ({
    tier: `D${i + 1}`,
    rate: Number((ratio * Math.pow(0.82, i)).toFixed(4)),
  }));
}

function dailyRows(share: number, completionRatio: number, deletedAt: string | null): DailyRow[] {
  // 生成 2029-12-02..2030-01-30：前置 30 天窗口（850/day）供环比使用，
  // 当前窗口（01-01..01-30）保持 v1 的精确总量不变
  return dateRange(PREV_START, DATA_END).map((date) => {
    const isPrevWindow = date < DATA_START;
    const dayIndex = Number(date.slice(8, 10));
    let dayTotal: number;
    if (isPrevWindow) dayTotal = 850;
    else if (dayIndex <= 22) dayTotal = 900;
    else if (dayIndex === 23) dayTotal = 1200;
    else dayTotal = 1000;
    const plays = Math.round(dayTotal * share);
    const listeningSeconds = plays * 240;
    // recent week decays 10% (viewer drop-off) so 7d vs 30d completion rates differ
    const effectiveRatio = !isPrevWindow && dayIndex >= 24 ? completionRatio * 0.9 : completionRatio;
    const finishedSeconds = Math.round(listeningSeconds * effectiveRatio);
    return {
      date,
      plays,
      uniqueListeners: Math.floor(plays * 0.6),
      listeningSeconds,
      finishedSeconds,
      newSubscriptions: Math.floor(plays * 0.02),
      connectionRequests: Math.floor(plays * 0.05),
    };
  });
}

export const MOCK_EPISODES: EpisodeRow[] = SPECS.map((spec) => ({
  episodeId: spec.episodeId,
  title: spec.title,
  column: spec.column,
  publishedAt: DATA_START,
  deletedAt: spec.deletedAt ?? null,
  externallyHosted: spec.externallyHosted ?? false,
  daily: dailyRows(spec.share, spec.completionRatio, spec.deletedAt ?? null),
  sources: spec.sources,
  retention: retention10(spec.completionRatio),
  directConversions: spec.directConversions,
  assistedConversions: spec.assistedConversions,
}));

// 外部托管标注：按订单原文中文口径（返工轮 1 修订，客户返工信书面确认）：
// 「外部托管，仅统计页面与外链点击」
export const HOSTED_MARKER_VERBATIM =
  "外部托管，仅统计页面与外链点击";
