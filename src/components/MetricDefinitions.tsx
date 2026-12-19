/** Data definition explanation — opened by the link below the metric cards.
 * 内容与 docs/metric_definitions.md 保持一致（六个指标字段）。 */
import { Dialog, Link } from "tdesign-react";
import { useState } from "react";

const DEFINITIONS: Array<{ field: string; definition: string }> = [
  { field: "播放量", definition: "所选窗口内、经栏目筛选且未删除节目的每日播放量总和。" },
  { field: "独立听众", definition: "每日去重听众在窗口内的聚合值。" },
  { field: "收听时长", definition: "所选窗口内每日收听秒数总和。" },
  { field: "平均完成率", definition: "窗口内 完成秒数合计 / 收听秒数合计；播放秒数为 0 的节目按 0 计入，永不除零。" },
  { field: "新增订阅", definition: "所选窗口内每日新增订阅总和。" },
  { field: "连接请求数", definition: "所选窗口内每日连接请求总和。" },
  { field: "环比", definition: "当前窗口值与等长的上一周期窗口比较；上一周期无数据时显示「—」。" },
  { field: "外部托管节目", definition: "外部托管，仅统计页面与外链点击。" },
];

export default function MetricDefinitions() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Link theme="primary" onClick={() => setOpen(true)} data-testid="metric-definitions-link">
        数据口径说明
      </Link>
      <Dialog
        header="播客单期指标口径说明"
        visible={open}
        onClose={() => setOpen(false)}
        footer={null}
        width={640}
      >
        <dl>
          {DEFINITIONS.map((d) => (
            <div key={d.field} style={{ marginBottom: 10 }}>
              <dt style={{ fontWeight: 600 }}>{d.field}</dt>
              <dd style={{ margin: "2px 0 0", color: "#555" }}>{d.definition}</dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </>
  );
}
