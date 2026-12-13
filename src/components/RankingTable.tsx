/** Per-episode ranking table: sortable by plays / completion rate /
 * connection requests, paginated; sorting runs BEFORE pagination (via
 * selectRanking). Externally hosted rows carry the verbatim marker. */
import { Table, Tag } from "tdesign-react";
import type { RankingEntry, RankingSortKey } from "../types";
import { HOSTED_MARKER_VERBATIM } from "../mocks/fixtures";

const HOSTED_MARKER = HOSTED_MARKER_VERBATIM; // verbatim ticket wording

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
          title: "Episode",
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
        { colKey: "column", title: "Column" },
        {
          colKey: "plays",
          title: sortKey === "plays" ? "Plays ▼" : "Plays",
          cell: ({ row }) => row.plays.toLocaleString("en-US"),
        },
        {
          colKey: "completionRate",
          title: sortKey === "completionRate" ? "Completion rate ▼" : "Completion rate",
          cell: ({ row }) =>
            row.externallyHosted ? (
              <Tag theme="warning">{HOSTED_MARKER}</Tag>
            ) : (
              pct(row.completionRate)
            ),
        },
        {
          colKey: "connectionRequests",
          title: sortKey === "connectionRequests" ? "Connection requests ▼" : "Connection requests",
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
