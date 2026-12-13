/** Workbench page /podcast/dashboard (S6-POD-043).
 * Top: range selector (7d / 30d / custom) + column filter.
 * Cards: 6 metrics with period-over-period, recomputed on every switch.
 * Middle: daily two-series trend line. Bottom: sortable paginated ranking
 * table with detail drawer. Data-definition link below the cards. */
import { useMemo, useState } from "react";
import { Card, DateRangePicker, Row, Select, Space, Typography } from "tdesign-react";
import type { CustomRange, RankingSortKey, RangeKey } from "../types";
import { selectDaily, selectMetrics, selectRanking } from "../lib/metrics";
import { MOCK_EPISODES } from "../mocks/fixtures";
import MetricCards from "../components/MetricCards";
import TrendChart from "../components/TrendChart";
import RankingTable from "../components/RankingTable";
import EpisodeDrawer from "../components/EpisodeDrawer";
import * as echarts from "echarts";

const { Title } = Typography;

const COLUMN_OPTIONS = [
  { value: "", label: "All columns" },
  { value: "interview", label: "Interview" },
  { value: "story", label: "Story" },
  { value: "tutorial", label: "Tutorial" },
];

export default function PodcastDashboard() {
  const [rangeKey, setRangeKey] = useState<RangeKey>("7d");
  const [custom, setCustom] = useState<CustomRange>({ start: "2030-01-24", end: "2030-01-30" });
  const [column, setColumn] = useState<string>("");
  const [sortKey, setSortKey] = useState<RankingSortKey>("completionRate");
  const [page, setPage] = useState(1);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);

  // every switch hits the pure selectors again — recomputed, never cached
  const metrics = useMemo(
    () => selectMetrics(MOCK_EPISODES, rangeKey, { column, custom }),
    [rangeKey, column, custom]
  );
  const daily = useMemo(
    () => selectDaily(MOCK_EPISODES, rangeKey, { column, custom }),
    [rangeKey, column, custom]
  );
  const ranking = useMemo(
    () => selectRanking(MOCK_EPISODES, rangeKey, sortKey, page, 3, { column, custom }),
    [rangeKey, column, custom, sortKey, page]
  );
  const selectedEpisode = MOCK_EPISODES.find((e) => e.episodeId === selectedEpisodeId) ?? null;

  const trendOption: echarts.EChartsOption = {
    title: { text: "Daily trend: plays vs unique listeners", left: "center", textStyle: { fontSize: 14 } },
    tooltip: { trigger: "axis" },
    legend: { bottom: 0, data: ["plays", "unique listeners"] },
    grid: { top: 40, left: 56, right: 24, bottom: 48 },
    xAxis: { type: "category", data: daily.dates },
    yAxis: { type: "value" },
    series: [
      { name: "plays", type: "line", data: daily.plays, smooth: true },
      { name: "unique listeners", type: "line", data: daily.listeners, smooth: true },
    ],
  };

  const emptySeries = daily.dates.length === 0;

  return (
    <div style={{ padding: 24 }} data-testid="podcast-dashboard">
      <Title level="h4">Podcast content dashboard</Title>

      <Space style={{ marginBottom: 16 }} size="medium">
        <div data-testid="range-selector">
        <Select
          value={rangeKey}
          onChange={(v) => {
            setRangeKey(v as RangeKey);
            setPage(1);
          }}
          options={[
            { value: "7d", label: "Last 7 days" },
            { value: "30d", label: "Last 30 days" },
            { value: "custom", label: "Custom range" },
          ]}
          style={{ width: 180 }}
        />
        </div>
        {rangeKey === "custom" && (
          <DateRangePicker
            value={[custom.start, custom.end]}
            onChange={(v) => {
              const pair = v as [string, string];
              if (pair && pair[0] && pair[1]) setCustom({ start: pair[0], end: pair[1] });
              setPage(1);
            }}
            clearable={false}
          />
        )}
        <div data-testid="column-filter">
        <Select
          value={column}
          onChange={(v) => {
            setColumn(v as string);
            setPage(1);
          }}
          options={COLUMN_OPTIONS}
          style={{ width: 160 }}
        />
        </div>
      </Space>

      <MetricCards metrics={metrics} />

      <Card title={emptySeries ? "Daily trend (no data in this range)" : "Daily trend"} bordered style={{ marginTop: 24 }}>
        {emptySeries ? (
          <Typography.Text theme="secondary">0 rows in this range — empty series, nothing to plot.</Typography.Text>
        ) : (
          <TrendChart option={trendOption} height={340} ariaLabel="daily two-series trend" />
        )}
      </Card>

      <Card
        title="Per-episode ranking (sorted before pagination)"
        bordered
        style={{ marginTop: 24 }}
      >
        <Space style={{ marginBottom: 12 }}>
          <Select
            value={sortKey}
            onChange={(v) => {
              setSortKey(v as RankingSortKey);
              setPage(1);
            }}
            options={[
              { value: "plays", label: "Sort by plays" },
              { value: "completionRate", label: "Sort by completion rate" },
              { value: "connectionRequests", label: "Sort by connection requests" },
            ]}
            style={{ width: 260 }}
            data-testid="ranking-sort"
          />
        </Space>
        <RankingTable
          entries={ranking.entries}
          total={ranking.total}
          sortKey={sortKey}
          page={page}
          pageSize={3}
          onSort={setSortKey}
          onPage={setPage}
          onSelect={setSelectedEpisodeId}
        />
      </Card>

      <EpisodeDrawer episode={selectedEpisode} onClose={() => setSelectedEpisodeId(null)} />
    </div>
  );
}
