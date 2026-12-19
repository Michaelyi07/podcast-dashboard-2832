/** Per-episode ranking table: sortable by plays / completion rate /
 * connection requests, paginated; sorting runs BEFORE pagination (via
 * selectRanking). 外部托管行标注订单原文中文口径（返工轮 1 修订）。 */
import { Table, Tag } from "tdesign-react";
import type { RankingEntry, RankingSortKey } from "../types";
import { HOSTED_MARKER_VERBATIM } from "../mocks/fixtures";

const HOSTED_MARKER = HOSTED_MARKER_VERBATIM; // 订单原文（客户返工信确认的中文口径）

interface Props {
  entries: RankingEntry[];
  total: number;
  sortKey: RankingSortKey;
  page: number;
  pageSize: number;
  onSort: (key: RankingSortKey) => void;
  onPage: (page: number) => void;
  onSelect: (episodeId: string) => void;
}

function pct(v: number): string {
  return `${(v * 100).toFixed(1)}%`;
}

const COLUMN_LABELS: Record<string, string> = {
  interview: "访谈",
  story: "故事",
  tutorial: "教程",
};

export default function RankingTable({
  entries,
  total,
  sortKey,
  page,
  pageSize,
  onSort,
  onPage,
  onSelect,
}: Props) {
  return (
    <Table
      data={entries}
      rowKey="episodeId"
      data-testid="ranking-table"
      columns={[
        {
          colKey: "title",
          title: "单期",
          cell: ({ row }) => (
            <a
              onClick={() => onSelect(row.episodeId)}
              style={{ cursor: "pointer" }}
              data-testid={`episode-link-${row.episodeId}`}
            >
              {row.title}
            </a>
          ),
        },
        { colKey: "column", title: "栏目", cell: ({ row }) => COLUMN_LABELS[row.column] ?? row.column },
        {
          colKey: "plays",
          title: sortKey === "plays" ? "播放量 ▼" : "播放量",
          cell: ({ row }) => row.plays.toLocaleString("zh-CN"),
        },
        {
          colKey: "completionRate",
          title: sortKey === "completionRate" ? "完成率 ▼" : "完成率",
          cell: ({ row }) =>
            row.externallyHosted ? (
              <Tag theme="warning">{HOSTED_MARKER}</Tag>
            ) : (
              pct(row.completionRate)
            ),
        },
        {
          colKey: "connectionRequests",
          title: sortKey === "connectionRequests" ? "连接请求数 ▼" : "连接请求数",
        },
      ]}
      pagination={{
        current: page,
        pageSize,
        total,
        showJumper: true,
        onChange: (info: { current: number }) => onPage(info.current),
      }}
    />
  );
}

export { HOSTED_MARKER };
