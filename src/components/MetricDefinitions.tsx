/** Data definition explanation — opened by the link below the metric cards.
 * Content mirrors docs/metric_definitions.md (six metric fields). */
import { Dialog, Link } from "tdesign-react";
import { useState } from "react";

const DEFINITIONS: Array<{ field: string; definition: string }> = [
  { field: "Play count", definition: "SUM(daily.plays) over the selected window across non-deleted episodes after the column filter." },
  { field: "Unique listeners", definition: "SUM(daily.uniqueListeners); daily deduplicated listeners aggregated across the window." },
  { field: "Total listening duration", definition: "SUM(daily.listeningSeconds) in seconds over the selected window." },
  { field: "Average completion rate", definition: "SUM(finishedSeconds) / SUM(listeningSeconds) over the window; episodes with zero playback seconds contribute rate 0 and never divide by zero." },
  { field: "New subscriptions", definition: "SUM(daily.newSubscriptions) over the selected window." },
  { field: "Connection requests", definition: "SUM(daily.connectionRequests) over the selected window." },
  { field: "Period-over-period", definition: "Current window value compared with the previous equally long window; '-' when the previous window has no data." },
  { field: "Externally hosted episodes", definition: "Externally hosted — only page and external link clicks are counted." },
];

export default function MetricDefinitions() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Link theme="primary" onClick={() => setOpen(true)} data-testid="metric-definitions-link">
        Data definitions
      </Link>
      <Dialog
        header="Podcast episode metric definitions"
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
