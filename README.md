# 播客内容看板 (S6-POD-043)

工作台页面 `/podcast/dashboard`（React 18 + TypeScript + TDesign），含指标趋势、单期排行与留存曲线。图表由**本地包依赖**打包——构建产物零外部 CDN 引用（AC3 闸）。界面文案全部为中文（返工轮 1 修订：时间区间「近 7 天 / 近 30 天 / 自定义」、外部托管标注按订单原文）。

全部数据为虚构 mock 数据；无真实个人/企业信息；仓库不出现客户名称。S2-IAM（身份、角色与数据范围）走接口桩：页面用固定 mock 数据集渲染，不做任何认证调用（替换点见下文）。

## 仓库内容

| 路径 | 内容 |
|---|---|
| `src/main.tsx` | 入口：引入 `tdesign-react/es/style/index.css` 全量样式（返工轮 1 修复点）+ React 挂载 |
| `src/pages/PodcastDashboard.tsx` | 看板页：时间范围选择器（近 7 天/近 30 天/自定义）+ 栏目筛选、6 张指标卡（各带环比）、每日双序列趋势折线、可排序分页排行表、详情抽屉 |
| `src/lib/metrics.ts` | 纯 select 逻辑：`selectMetrics` / `selectDaily` / `selectRanking` / `selectDrawer`——每次范围/筛选切换都从 mock 行重算（不缓存 props） |
| `src/mocks/fixtures.ts` | 确定性虚构 fixtures：上一周期窗口（2029-12-02..2029-12-31，850/天，供环比）+ 7d/30d/custom 窗口（断言总量：近 7 天 7000 播放、近 30 天 28000） |
| `src/components/` | MetricCards（卡片区下方带数据口径说明链接）、TrendChart（echarts 本地依赖）、RankingTable（外部托管行标注订单原文中文口径）、EpisodeDrawer（每日序列、来源分布条形图、10 档留存曲线、直连/助推转化数）、MetricDefinitions 弹窗 |
| `tests/` | Jest 单元测试：范围切换（AC1）、完成率排序（AC2）、环比有值（返工轮 1 断言）、custom 空区间边界、软删排除、栏目筛选、并列决胜与零播放边界 |
| `evidence/` | `screen_recording.webm`（AC1 录屏：近 7 天→近 30 天切换、抽屉开/关）、`screenshot_full_7d.png`、`screenshot_full_30d.png`、`screenshot_drawer.png`、`grep_dist_log.txt`（AC3 grep 闸原始输出）、`jest_run.txt` |
| `tools/verify_gates.mjs` | 逐 AC 门闸（fail-closed） |
| `tools/record_demo.py` | 生成录屏+截图的 Playwright 录制脚本（可复现） |
| `docs/metric_definitions.md` | 指标口径说明（与应用内口径弹窗一致） |

## 运行方式

需要 Node 18+（实测 v22.23.4）。依赖全部来自 `package.json`（本地包；无 CDN、无境外 SDK）。

```bash
npm install          # 安装本地依赖
npm run dev          # 开发服务器
npm run build        # 生产构建 -> dist/（tsc + vite build）
npm test             # Jest 单元测试（17 条）

# 逐 AC 门闸（AC1/AC2 jest 子集 + AC3 dist grep，fail-closed）
node tools/verify_gates.mjs

# 复现 AC1 录屏 + 截图（vite preview + playwright）
npm run build
npm run preview -- --port 4199 --strictPort     # 终端 A
python tools/record_demo.py 4199                # 终端 B（playwright + chromium）
```

## 口径说明（订单留有余地处的实现选择）

- 「近 7/30 天」锚定 mock 数据集终点日期（`DATA_END`，2030-01-30），数值确定且可追溯到 fixtures。
- 环比 = 当前窗口值与等长的上一周期窗口比较；mock 数据集包含上一周期（2029-12-02..2029-12-31，850/天）记录，两个默认窗口下 6 张卡的环比均有实际数值（返工轮 1）。
- 独立听众 = 窗口内每日去重听众之和。
- 平均完成率 = 窗口内 完成秒数合计 / 收听秒数合计；播放秒数为 0 的节目按 0 计入（永不除零）并排末位。
- 排行：先排序后分页；并列按 episode_id 决胜保证分页稳定。
- 外部托管节目在完成率列显示订单原文标注「外部托管，仅统计页面与外链点击」（返工轮 1 按客户返工信确认的中文口径）；其真实（为零）的播放数据如实保留——不做虚构。

## 集成点（stub 对接点）

| 依赖 | 桩形态 | 替换点 |
|---|---|---|
| S2-IAM（身份/角色/数据范围） | 页面从 `src/mocks/fixtures.ts` 渲染，无认证调用 | 将 `src/pages/PodcastDashboard.tsx` 的 mock 导入替换为真实 IAM 范围查询接口；`src/lib/metrics.ts` 的纯 select 函数接受任意行列表 |
| 图表 | `echarts` npm 包（本地依赖，打包） | 全仓库无外部 script 标签 |

## 测试结果（真实运行）

- `npx jest` → **17 passed**（原始输出 `evidence/jest_run.txt`）
- `node tools/verify_gates.mjs` → **ALL GATES: PASS**
- `npm run build` → dist/ 构建成功；AC3 grep 闸 → 零外部资源引用（原始输出 `evidence/grep_dist_log.txt`）
- AC1 录屏：`evidence/screen_recording.webm`（近 7 天 → 近 30 天切换：播放量 7,000 → 28,000，卡片与趋势图即时重算；抽屉开/关后切回近 7 天）
