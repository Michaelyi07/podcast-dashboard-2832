/** 详情抽屉：每日序列、来源分布条形图、10 档留存曲线、直连/助推转化数。 */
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
    title: { text: "每日播放量", left: "center", textStyle: { fontSize: 13 } },
    tooltip: { trigger: "axis" },
    grid: { top: 40, left: 48, right: 24, bottom: 28 },
    xAxis: { type: "category", data: d.daily.dates },
    yAxis: { type: "value" },
    series: [{ type: "line", name: "播放量", data: d.daily.plays, smooth: true }],
  };

  const sourceOption: echarts.EChartsOption = {
    title: { text: "来源分布", left: "center", textStyle: { fontSize: 13 } },
    tooltip: {},
    grid: { top: 40, left: 90, right: 24, bottom: 28 },
    xAxis: { type: "value" },
    yAxis: { type: "category", data: d.sources.map((s) => s.name) },
    series: [{ type: "bar", name: "次数", data: d.sources.map((s) => s.count) }],
  };

  const retentionOption: echarts.EChartsOption = {
    title: { text: "10 档留存曲线", left: "center", textStyle: { fontSize: 13 } },
    tooltip: { trigger: "axis" },
    grid: { top: 40, left: 48, right: 24, bottom: 28 },
    xAxis: { type: "category", data: d.retention.map((r) => r.tier) },
    yAxis: { type: "value", max: 1, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
    series: [
      {
        type: "line",
        name: "留存率",
        data: d.retention.map((r) => r.rate),
        smooth: true,
        areaStyle: { opacity: 0.15 },
      },
    ],
  };

  return (
    <Drawer
      header={`单期详情 — ${d.title}`}
      visible={true}
      onClose={onClose}
      size="720px"
      destroyOnClose
      data-testid="episode-drawer"
    >
      {d.externallyHosted && (
        <div style={{ marginBottom: 12 }}>
          <Tag theme="warning">外部托管，仅统计页面与外链点击</Tag>
        </div>
      )}
      <Descriptions column={2} bordered>
        <Descriptions.DescriptionsItem label="直连转化数">{d.directConversions}</Descriptions.DescriptionsItem>
        <Descriptions.DescriptionsItem label="助推转化数">{d.assistedConversions}</Descriptions.DescriptionsItem>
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
      <Text theme="secondary">全部序列均来自该期的 mock 数据。</Text>
    </Drawer>
  );
}
