// Per-AC verification gates (fail-closed). AC1/AC2 = Jest subsets; AC3 =
// Node-native scan of dist/ for external resource loads (zero = pass).
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function run(cmd) {
  try {
    const out = execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { ok: true, output: out };
  } catch (e) {
    const err = e;
    return { ok: false, output: (err.stdout || "") + (err.stderr || err.message) };
  }
}

// Finds any external RESOURCE reference (script/link/img src=, href=, url(),
// @import, fetch) with an absolute http(s) URL. Non-network string constants
// (license links, namespace identifiers) are not resource loads and do not
// match this pattern.
const EXTERNAL_RESOURCE = /(src|href|poster)\s*=\s*["']https?:\/\/|url\(\s*["']?https?:\/\/|@import\s+["']?https?:\/\/|fetch\(\s*["']https?:\/\//i;

function scanDist() {
  const dist = path.join(ROOT, "dist");
  const hits = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (/\.(html|css|js|mjs|json|svg)$/.test(name)) {
        const lines = fs.readFileSync(full, "utf8").split("\n");
        lines.forEach((line, i) => {
          if (EXTERNAL_RESOURCE.test(line)) hits.push(`${path.relative(ROOT, full)}:${i + 1}`);
        });
      }
    }
  };
  walk(dist);
  return hits;
}

const GATES = [
  {
    name: "AC1: metric cards and trend chart change with the range (7d vs 30d unit assertions)",
    check: () => run("npx jest tests/metrics.test.ts"),
  },
  {
    name: "AC2: ranking table sorted by completion rate produces correct results (unit test)",
    check: () => run("npx jest tests/ranking.test.ts"),
  },
  {
    name: "AC3: no external CDN/resource references in dist/ (fail-closed scan)",
    check: () => {
      const hits = scanDist();
      if (hits.length === 0) return { ok: true, output: "zero external resource references in dist/" };
      return { ok: false, output: "EXTERNAL REFERENCES FOUND:\n" + hits.join("\n") };
    },
  },
];

let allOk = true;
for (const gate of GATES) {
  const r = gate.check();
  allOk = allOk && r.ok;
  const tail = r.output.trim().split("\n").slice(-1)[0];
  console.log(`[${r.ok ? "PASS" : "FAIL"}] ${gate.name}`);
  console.log(`       ${tail}`);
}
console.log("ALL GATES:", allOk ? "PASS" : "FAIL");
process.exit(allOk ? 0 : 1);
