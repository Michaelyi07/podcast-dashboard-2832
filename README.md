# Podcast Content Dashboard (S6-POD-043)

Workbench page `/podcast/dashboard` (React 18 + TypeScript + TDesign), with
metric trend, per-episode ranking and retention curve. Charting is bundled
from **local package dependencies only** — the build output contains no
external CDN references (AC3 gate).

All data is fictional mock data; no real personal or enterprise information;
no client name appears in this repository. S2-IAM (identity, roles and data
scoping) is consumed through an interface stub: the page renders with a fixed
mock dataset and performs no authentication calls (swap point documented
below).

## What is inside

| Path | Content |
|---|---|
| `src/pages/PodcastDashboard.tsx` | The dashboard page: range selector (last 7 days / last 30 days / custom) + column filter, 6 metric cards with period-over-period comparison, daily two-series trend line, sortable paginated ranking table, detail drawer |
| `src/lib/metrics.ts` | Pure select logic: `selectMetrics` / `selectDaily` / `selectRanking` / `selectDrawer` — every range or filter switch recomputes from the mock rows (never cached props) |
| `src/mocks/fixtures.ts` | Deterministic fictional fixtures for 7d/30d/custom windows (asserted totals: 7000 plays in the last 7 days, 28000 in the last 30 days) |
| `src/components/` | MetricCards (with the data-definition link below the cards), TrendChart (echarts, local dep), RankingTable (verbatim externally-hosted marker), EpisodeDrawer (daily series, source distribution bar, 10-tier retention curve, direct vs assisted conversions), MetricDefinitions dialog |
| `tests/` | Jest unit tests: range switching (AC1), completion-rate ranking (AC2), custom-empty-range boundary, soft-delete exclusion, column filter, tie-break and zero-play boundaries |
| `evidence/` | `screen_recording.webm` (AC1 recording: 7d → 30d switch, drawer open/close), `screenshot_full_7d.png`, `screenshot_full_30d.png`, `screenshot_drawer.png`, `grep_dist_log.txt` (AC3 grep gate raw output) |
| `tools/verify_gates.mjs` | Per-AC gates (fail-closed) |
| `tools/record_demo.py` | Playwright recorder used to produce the video + screenshots (reproducible) |
| `docs/metric_definitions.md` | Metric definitions (mirrors the in-app definition dialog) |

## How to run

Requires Node 18+ (tested with v22.23.4). All dependencies are installed from
`package.json` (local packages; no CDN, no overseas SDK).

```bash
npm install          # install local dependencies
npm run dev          # dev server
npm run build        # production build -> dist/ (tsc + vite build)
npm test             # Jest unit tests (16 tests)

# per-AC gates (AC1/AC2 jest subsets + AC3 dist grep, fail-closed)
node tools/verify_gates.mjs

# reproduce the AC1 recording + screenshots (vite preview + playwright)
npm run build
npm run preview -- --port 4199 --strictPort     # terminal A
python tools/record_demo.py 4199                # terminal B (playwright + chromium)
```

## 口径说明（implementation choices where the ticket leaves room）

- "Last 7/30 days" is anchored to the mock dataset's end date (`DATA_END`,
  2030-01-30) so the values are deterministic and traceable to the fixtures.
- Unique listeners = sum of daily deduplicated listeners over the window.
- Average completion rate = SUM(finishedSeconds) / SUM(listeningSeconds) over
  the window; episodes with zero playback seconds contribute rate 0 (no
  division by zero) and sort last.
- Ranking: sorted BEFORE pagination; ties broken by episode_id for stable
  pages.
- Externally hosted episodes show the verbatim marker "Externally hosted —
  only page and external link clicks are counted." in the completion-rate
  column; their real (zero) playback numbers are kept — nothing fabricated.

## 集成点（stub 对接点）

| Dependency | Stub shape | Swap point |
|---|---|---|
| S2-IAM (identity/roles/data scoping) | page renders from `src/mocks/fixtures.ts` with no auth calls | replace the mock import in `src/pages/PodcastDashboard.tsx` with the real IAM-scoped query interface; the pure selectors in `src/lib/metrics.ts` accept any row list |
| Charting | `echarts` npm package (local dependency, bundled) | no external script tags anywhere |

## Test results (real run)

- `npx jest` → **16 passed** (raw output in `evidence/jest_run.txt`)
- `node tools/verify_gates.mjs` → **ALL GATES: PASS**
- `npm run build` → dist/ built; AC3 grep gate → zero external resource
  references (raw output in `evidence/grep_dist_log.txt`)
- AC1 recording: `evidence/screen_recording.webm` (7d → 30d switch: Play
  count 7,000 → 28,000, cards and trend chart recompute)
