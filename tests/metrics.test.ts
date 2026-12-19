/** AC1 unit assertions - range switching recomputes from mock rows. */
import { MOCK_EPISODES } from "../src/mocks/fixtures";
import { selectDaily, selectMetrics } from "../src/lib/metrics";

describe("range switching recomputes metric cards from mock data", () => {
  const last7 = selectMetrics(MOCK_EPISODES, "7d");
  const last30 = selectMetrics(MOCK_EPISODES, "30d");

  test("play count changes 7000 (7d) -> 28000 (30d)", () => {
    const plays7 = last7.find((m) => m.key === "plays")!;
    const plays30 = last30.find((m) => m.key === "plays")!;
    expect(plays7.value).toBe(7000);
    expect(plays30.value).toBe(28000);
  });

  test("all six metric cards recompute between ranges", () => {
    for (const key of [
      "plays",
      "uniqueListeners",
      "listeningSeconds",
      "avgCompletionRate",
      "newSubscriptions",
      "connectionRequests",
    ] as const) {
      const v7 = last7.find((m) => m.key === key)!.value;
      const v30 = last30.find((m) => m.key === key)!.value;
      expect(v7).not.toEqual(v30);
    }
  });

  test("unique listeners (7d) = 4200, derived from the same daily rows", () => {
    expect(last7.find((m) => m.key === "uniqueListeners")!.value).toBe(4200);
  });

  test("period-over-period delta uses the previous equally long window (7d vs 6600 -> 6.1%)", () => {
    expect(last7.find((m) => m.key === "plays")!.deltaPct).toBeCloseTo(6.1, 1);
  });

  test("rework round 1: every 7d card has a real period-over-period value (no '-')", () => {
    for (const m of last7) expect(m.deltaPct).not.toBeNull();
  });

  test("rework round 1: 30d window has previous-window data -> all six deltas are real numbers", () => {
    // previous 30d window (2029-12-02..2029-12-31) = 850/day * 30 = 25500 plays
    for (const m of last30) expect(m.deltaPct).not.toBeNull();
    expect(last30.find((m) => m.key === "plays")!.deltaPct).toBeCloseTo(9.8, 1); // (28000-25500)/25500
  });

  test("soft-deleted episode rows are excluded from every aggregation", () => {
    // ep-0006 carries share 0.5; including it would break the exact totals above.
    const plays30 = last30.find((m) => m.key === "plays")!.value;
    expect(plays30).toBe(28000); // exact fixture total without ep-0006
  });

  test("column filter narrows the aggregation", () => {
    const interview7 = selectMetrics(MOCK_EPISODES, "7d", { column: "interview" });
    // E1 (40%) + E4 (8%) of 1000/day = 480/day * 7 = 3360
    expect(interview7.find((m) => m.key === "plays")!.value).toBe(3360);
  });
});

describe("range switching recomputes the daily trend series", () => {
  test("series length 7 (7d) vs 30 (30d) with different values", () => {
    const s7 = selectDaily(MOCK_EPISODES, "7d");
    const s30 = selectDaily(MOCK_EPISODES, "30d");
    expect(s7.dates.length).toBe(7);
    expect(s30.dates.length).toBe(30);
    expect(s7.plays.reduce((a, b) => a + b, 0)).toBe(7000);
    expect(s30.plays.reduce((a, b) => a + b, 0)).toBe(28000);
    expect(s7.plays).not.toEqual(s30.plays.slice(0, 7));
  });

  test("custom range with zero rows renders 0 and an EMPTY series, never NaN", () => {
    const metrics = selectMetrics(MOCK_EPISODES, "custom", {
      custom: { start: "2031-02-01", end: "2031-02-07" },
    });
    for (const m of metrics) {
      expect(m.value).toBe(0);
      expect(Number.isNaN(m.value)).toBe(false);
      expect(m.deltaPct).toBe(0); // cur 0 and prev 0
    }
    const series = selectDaily(MOCK_EPISODES, "custom", {
      custom: { start: "2031-02-01", end: "2031-02-07" },
    });
    expect(series.dates).toEqual([]);
    expect(series.plays).toEqual([]);
    expect(series.listeners).toEqual([]);
  });

  test("custom range inside the data window sums only that window", () => {
    const series = selectDaily(MOCK_EPISODES, "custom", {
      custom: { start: "2030-01-24", end: "2030-01-26" },
    });
    expect(series.dates).toEqual(["2030-01-24", "2030-01-25", "2030-01-26"]);
    expect(series.plays).toEqual([1000, 1000, 1000]);
  });
});
