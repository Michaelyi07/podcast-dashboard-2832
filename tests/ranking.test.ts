/** AC2 unit assertions — completion-rate ranking correctness. */
import { MOCK_EPISODES } from "../src/mocks/fixtures";
import { compareRanking, selectRanking, toRankingEntries } from "../src/lib/metrics";
import type { EpisodeRow, RankingEntry } from "../src/types";

function entry(partial: Partial<RankingEntry> & { episodeId: string }): RankingEntry {
  return {
    title: partial.episodeId,
    column: "interview",
    externallyHosted: false,
    plays: 0,
    completionRate: 0,
    connectionRequests: 0,
    ...partial,
  };
}

function rowWithRate(episodeId: string, played: number, finished: number, column = "interview"): EpisodeRow {
  const listeningSeconds = played;
  const finishedSeconds = finished;
  return {
    episodeId,
    title: episodeId,
    column: column as EpisodeRow["column"],
    publishedAt: "2030-01-01",
    deletedAt: null,
    externallyHosted: false,
    daily: [
      {
        date: "2030-01-30",
        plays: 1,
        uniqueListeners: 1,
        listeningSeconds,
        finishedSeconds,
        newSubscriptions: 0,
        connectionRequests: 0,
      },
    ],
    sources: [],
    retention: [],
    directConversions: 0,
    assistedConversions: 0,
  };
}

describe("ranking table sorted by completion rate produces correct results", () => {
  test("fixture episodes order exactly by completion rate (E1 0.8 > E2 0.65 > E3 0.5 > E4 0.35 > E5 0)", () => {
    const sorted = toRankingEntries(MOCK_EPISODES, "30d").sort((a, b) => compareRanking(a, b, "completionRate"));
    expect(sorted.map((e) => e.episodeId)).toEqual([
      "ep-0001",
      "ep-0002",
      "ep-0003",
      "ep-0004",
      "ep-0005",
    ]);
  });

  test("sorting runs BEFORE pagination: page 2 continues the exact order", () => {
    const page1 = selectRanking(MOCK_EPISODES, "30d", "completionRate", 1, 3);
    const page2 = selectRanking(MOCK_EPISODES, "30d", "completionRate", 2, 3);
    expect(page1.entries.map((e) => e.episodeId)).toEqual(["ep-0001", "ep-0002", "ep-0003"]);
    expect(page2.entries.map((e) => e.episodeId)).toEqual(["ep-0004", "ep-0005"]);
    expect(page2.total).toBe(5);
  });

  test("tie on completion rate is broken by episode_id (stable pagination)", () => {
    const a = entry({ episodeId: "ep-000a", completionRate: 0.5 });
    const b = entry({ episodeId: "ep-000b", completionRate: 0.5 });
    expect(compareRanking(a, b, "completionRate")).toBeLessThan(0);
    expect(compareRanking(b, a, "completionRate")).toBeGreaterThan(0);
    expect(compareRanking(a, a, "completionRate")).toBe(0);
  });

  test("playedSec=0 yields rate 0 and sorts last (no division-by-zero)", () => {
    const rows = [
      rowWithRate("ep-0003", 1000, 500), // rate 0.5
      rowWithRate("ep-0004", 1000, 300), // rate 0.3
      rowWithRate("ep-0009", 0, 0), // playedSec=0 -> rate 0
    ];
    const sorted = toRankingEntries(rows, "7d").sort((a, b) => compareRanking(a, b, "completionRate"));
    expect(sorted.map((e) => e.episodeId)).toEqual(["ep-0003", "ep-0004", "ep-0009"]);
    expect(sorted[2].completionRate).toBe(0);
  });

  test("externally hosted rows keep their marker and are not given fabricated completion data", () => {
    const entries = toRankingEntries(MOCK_EPISODES, "30d");
    const hosted = entries.find((e) => e.episodeId === "ep-0005")!;
    expect(hosted.externallyHosted).toBe(true);
    expect(hosted.completionRate).toBe(0); // real value from zero-duration rows, not invented
    expect(hosted.plays).toBeGreaterThan(0); // page plays ARE counted
  });

  test("sorting by plays and connection requests also works (table sort keys)", () => {
    const byPlays = toRankingEntries(MOCK_EPISODES, "30d").sort((a, b) => compareRanking(a, b, "plays"));
    expect(byPlays[0].episodeId).toBe("ep-0001");
    const byReqs = toRankingEntries(MOCK_EPISODES, "30d").sort((a, b) =>
      compareRanking(a, b, "connectionRequests")
    );
    expect(byReqs[0].episodeId).toBe("ep-0001");
  });
});
