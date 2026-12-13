# Metric Definitions — Podcast Episode Dashboard

Mirrors the in-app "Data definitions" dialog opened from the link below the
metric cards. All values recompute from the mock fixtures when the range or
column filter changes.

| Field | Definition |
|---|---|
| Play count | `SUM(daily.plays)` over the selected window across non-deleted episodes after the column filter |
| Unique listeners | `SUM(daily.uniqueListeners)`; daily deduplicated listeners aggregated across the window |
| Total listening duration (s) | `SUM(daily.listeningSeconds)` in seconds over the selected window |
| Average completion rate | `SUM(finishedSeconds) / SUM(listeningSeconds)` over the window; episodes with zero playback seconds contribute rate 0 and never divide by zero |
| New subscriptions | `SUM(daily.newSubscriptions)` over the selected window |
| Connection requests | `SUM(daily.connectionRequests)` over the selected window |
| Period-over-period | Current window value compared with the previous equally long window; `-` when the previous window has no data |
| Externally hosted episodes | Externally hosted — only page and external link clicks are counted. |

Additional conventions:

- "Last 7 / 30 days" is anchored to the mock dataset end date (2030-01-30) so
  every number is deterministic and traceable to the fixtures.
- Ranking: completion rate = finished seconds / played seconds; sorting runs
  before pagination; ties broken by episode_id.
- Detail drawer: daily plays series, source distribution bar chart, 10-tier
  retention curve (D1..D10), and direct vs assisted conversion counts.
