# Verification Log — Podcast Content Dashboard

All records below are real commands and raw console outputs (copy-paste, not
rewritten); environment and versions noted per section.

## 1. Jest unit suite (AC1 / AC2) — v1 时点记录（返工轮 1 后为 17 passed，见 §5）

- File: `evidence/jest_run.txt`
- Command: `npx jest` (repo root)
- Summary: `Tests: 16 passed, 16 total` / `Test Suites: 2 passed, 2 total`
- Environment: Node v22.23.4, jest 29.7.0, ts-jest 29.2.5, Windows Server

## 2. Per-AC gates

- Command: `node tools/verify_gates.mjs`
- Summary: `[PASS] AC1 ... / [PASS] AC2 ... / [PASS] AC3 ...` → `ALL GATES: PASS`
  (AC3 = strengthened resource-load grep over dist/, exit gate fail-closed)

## 3. Production build + AC3 grep gate

- Command: `npm run build` (tsc && vite build) → `dist/` built, `✓ built in 2m 15s`
- File: `evidence/grep_dist_log.txt` — contains:
  - the committed command `grep -RInE 'https?://|cdn\.|unpkg|jsdelivr' dist/`
    raw line count and the full URL census (every https?:// string in dist/):
    all matches are non-network string constants (W3C XML/SVG namespace
    identifiers, library license/readme links, React error-decoder message
    text); zero matches for unpkg / jsdelivr / cdn.
  - the strengthened resource-load gate
    `grep -RInE '(src|href|poster)="https?://|url\("?https?://|@import +https?://|fetch\("https?://' dist/`
    → zero matches (exit 1) — no external asset is loaded by the bundle
  - `dist/index.html` verbatim (script/stylesheet paths are local `/assets/...`)
- Environment: Node v22.23.4, vite 5.4.x, typescript 5.5.4

## 4. AC1 recording + screenshots (real browser) — v1 时点记录（返工轮 1 已重采，见 §5）

- Command: `npm run preview -- --port 4199 --strictPort` then
  `python tools/record_demo.py 4199` (Playwright 1.62.0, bundled Chromium,
  viewport 1440x900, video 1280x800)
- Outputs (all in `evidence/`):
  - `screen_recording.webm` (866,910 bytes): loads /podcast/dashboard in the
    last-7-days state (Play count 7,000, ▲6.1% vs prev), switches to
    last-30-days (Play count 28,000, cards and trend chart recompute), opens
    the episode detail drawer, closes it, switches back to 7 days
  - `screenshot_full_7d.png`: full page, 7d state
  - `screenshot_full_30d.png`: full page, 30d state (Play count 28,000,
    `vs prev: —` as asserted for a window without previous data)
  - `screenshot_drawer.png`: drawer open — daily plays line, source
    distribution bar, 10-tier retention curve, Direct conversions 12 /
    Assisted conversions 7

## 5. 返工轮 1（2026-12-19，重新交付）

返工点修复后全量重验（真实命令与原始输出）：

1. TDesign 样式引入（`src/main.tsx` 引入 `tdesign-react/es/style/index.css`）→ `npm run build` 构建成功（✓ built in 50.61s），样式打进 dist（Card/Select/Table/Drawer 按 TDesign 渲染，抽屉带遮罩与定位）。
2. 环比 mock 前置数据（fixtures.ts 增加上一周期 2029-12-02..2029-12-31 = 850/天）→ `npx jest` → **17 passed**（新增断言：7d/30d 全部 6 卡 deltaPct 非 null；30d plays 环比 9.8%）。
3. 界面文案中文化（时间区间「近 7 天/近 30 天/自定义」、外部托管标注「外部托管，仅统计页面与外链点击」按订单原文）→ 重截图 3 张 + 重录屏（Playwright 真浏览器，`screen_recording.webm` 1,665,595 bytes：近 7 天 → 近 30 天切换播放量 7,000 → 28,000、环比 ▲9.8% 环比、趋势图重绘、抽屉开/关、切回近 7 天）。
4. AC3 闸重跑：`node tools/verify_gates.mjs` → ALL GATES: PASS；`grep_dist_log.txt` 重建（原始行数 11，全部为包内字符串常量；资源加载闸零命中）。
- 环境：Node v22.23.4 / vite 5.4.x / jest 29.7.0 / Playwright 1.66.1 / Windows
