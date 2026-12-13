/** Detail drawer: daily series, source distribution bar, 10-tier retention
 * curve, and direct vs assisted conversion counts. */
import { Descriptions, Drawer, Tag, Typography } from "tdesign-react";
import * as echarts from "echarts";
import TrendChart from "./TrendChart";
import type { EpisodeRow } from "../types";
import { selectDrawer } from "../lib/metrics";

const { Text } = Typography;

export default function EpisodeDrawer({
  episode,
  onClose,
}: {
  episode: EpisodeRow | null;
  onClose: () => void;
}) {
  if (!episode) return null;
  const d = selectDrawer(episode);

  const dailyOption: echarts.EChartsOption = {
    title: { text: "Daily plays", left: "center", textStyle: { fontSize: 13 } },
    tooltip: { trigger: "axis" },
    grid: { top: 40, left: 48, right: 24, bottom: 28 },
    xAxis: { type: "category", data: d.daily.dates },
    yAxis: { type: "value" },
    series: [{ type: "line", name: "plays", data: d.daily.plays, smooth: true }],
  };

  const sourceOption: echarts.EChartsOption = {
    title: { text: "Source distribution", left: "center", textStyle: { fontSize: 13 } },
    tooltip: {},
    grid: { top: 40, left: 90, right: 24, bottom: 28 },
    xAxis: { type: "value" },
    yAxis: { type: "category", data: d.sources.map((s) => s.name) },
    series: [{ type: "bar", name: "count", data: d.sources.map((s) => s.count) }],
  };

  const retentionOption: echarts.EChartsOption = {
    title: { text: "10-tier retention curve", left: "center", textStyle: { fontSize: 13 } },
    tooltip: { trigger: "axis" },
    grid: { top: 40, left: 48, right: 24, bottom: 28 },
    xAxis: { type: "category", data: d.retention.map((r) => r.tier) },
    yAxis: { type: "value", max: 1, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
    series: [
      {
        type: "line",
        name: "retention",
        data: d.retention.map((r) => r.rate),
        smooth: true,
        areaStyle: { opacity: 0.15 },
      },
    ],
  };

  return (
    <Drawer
      header={`Episode detail — ${d.title}`}
      visible={true}
      onClose={onClose}
      size="720px"
      destroyOnClose
      data-testid="episode-drawer"
    >
      {d.externallyHosted && (
        <div style={{ marginBottom: 12 }}>
          <Tag theme="warning">Externally hosted — only page and external link clicks are counted.</Tag>
        </div>
      )}
      <Descriptions column={2} bordered>
        <Descriptions.DescriptionsItem label="Direct conversions">{d.directConversions}</Descriptions.DescriptionsItem>
        <Descriptions.DescriptionsItem label="Assisted conversions">{d.assistedConversions}</Descriptions.DescriptionsItem>
      </Descriptions>
      <div style={{ marginTop: 12 }}>
        <TrendChart option={dailyOption} height={220} ariaLabel="daily plays series" />
      </div>
      <div style={{ marginTop: 12 }}>
        <TrendChart option={sourceOption} height={200} ariaLabel="source distribution bar chart" />
      </div>
      <div style={{ marginTop: 12 }}>
        <TrendChart option={retentionOption} height={220} ariaLabel="10-tier retention curve" />
      </div>
      <Text theme="secondary">All series come from the mock fixtures for this episode.</Text>
    </Drawer>
  );
}
