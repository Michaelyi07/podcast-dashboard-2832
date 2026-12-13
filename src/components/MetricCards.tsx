/** Six metric cards with period-over-period comparison, plus the data
 * definition link placed BELOW the cards (per the ticket scope). */
import { Card, Col, Row, Tag, Typography } from "tdesign-react";
import type { MetricCardValue } from "../types";
import MetricDefinitions from "./MetricDefinitions";

const { Text } = Typography;

function fmt(v: number, key: MetricCardValue["key"]): string {
  if (key === "avgCompletionRate") return `${(v * 100).toFixed(1)}%`;
  return v.toLocaleString("en-US");
}

function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <Tag theme="default">vs prev: —</Tag>;
  const theme = pct > 0 ? "danger" : pct < 0 ? "success" : "default";
  const arrow = pct > 0 ? "▲" : pct < 0 ? "▼" : "＝";
  return (
    <Tag theme={theme}>
      {arrow} {Math.abs(pct).toFixed(1)}% vs prev
    </Tag>
  );
}

export default function MetricCards({ metrics }: { metrics: MetricCardValue[] }) {
  return (
    <>
      <Row gutter={[16, 16]} data-testid="metric-cards">
        {metrics.map((m) => (
          <Col span={4} key={m.key}>
            <Card title={m.label} bordered data-testid={`card-${m.key}`}>
              <div style={{ fontSize: 26, fontWeight: 600 }} data-testid={`value-${m.key}`}>
                {fmt(m.value, m.key)}
              </div>
              <Delta pct={m.deltaPct} />
            </Card>
          </Col>
        ))}
      </Row>
      <div style={{ marginTop: 8 }}>
        <MetricDefinitions />
        <Text theme="secondary" style={{ marginLeft: 8 }}>
          All values recompute from the mock fixtures when the range or column filter changes.
        </Text>
      </div>
    </>
  );
}
