#!/usr/bin/env node
// Repeatable visual bar runner for the Phase VII benchmark walk and the
// existing district audit views. It delegates captures to tools/verify.mjs in
// forward mode (no second post-processing stack), then records a matched
// manifest with draw calls, triangles, frame timing and baseline deltas.
//
// Usage:
//   node tools/visualBar.mjs --metal --strict --out /tmp/ldn19-bar
//   node tools/visualBar.mjs --metal --districts --out /tmp/ldn19-bar-all
//   node tools/visualBar.mjs --metal --baseline /tmp/ldn19-bar-before/report.json --out /tmp/ldn19-bar-after

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Controlled Phase VII route: Reuters Plaza, six world clocks, the Jubilee
// entrance, both moving lanes, the B1 ramp, the concourse and the two
// distinctive shopfronts. Same gameplay camera and forward renderer as verify.
export const BENCHMARK_VIEWS = [
  'wharf', 'wharf-clocks', 'wharf-landing', 'wharf-ramp', 'wharf-ramp-up',
  'wharf-rain', 'wharf-night', 'wharf-mall', 'wharf-mall-rain',
  'wharf-shop-florist', 'wharf-shop-tailor'
];

// Existing routes and interiors audited in docs/DISTRICT_AUDIT.md before any
// extension work. Captured only with --districts so the benchmark stays small.
export const DISTRICT_VIEWS = [
  'campus', 'm35', 'studio', 'campus-library', 'campus-cafe', 'campus-teaching',
  'campus-stairs-up', 'campus-stairs-down', 'campus-lecture-entry', 'campus-lecture',
  'arena-square', 'night-arena', 'arena-foyer', 'arena-bowl',
  'outlet-front', 'night-outlet', 'outlet-arcade', 'outlet-gallery',
  'outlet-dining', 'outlet-cinema-lobby', 'outlet-cinema'
];

function parseArgs(argv) {
  const opts = {
    out: '/tmp/ldn19-visual-bar',
    chrome: null, metal: false, touch: false, districts: false,
    baseline: null, width: 960, height: 540, timeout: 360000
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--chrome') opts.chrome = argv[++i];
    else if (a === '--baseline') opts.baseline = path.resolve(argv[++i]);
    else if (a === '--width') opts.width = Number(argv[++i]);
    else if (a === '--height') opts.height = Number(argv[++i]);
    else if (a === '--timeout') opts.timeout = Number(argv[++i]);
    else if (a === '--metal') opts.metal = true;
    else if (a === '--touch') opts.touch = true;
    else if (a === '--districts') opts.districts = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node tools/visualBar.mjs [--out DIR] [--baseline report.json] [--districts] [--metal] [--touch] [--width N] [--height N] [--chrome PATH] [--timeout MS]');
      process.exit(0);
    } else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function gitInfo() {
  const run = args => {
    const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const status = run(['status', '--porcelain']);
  return {
    revision: run(['rev-parse', 'HEAD']),
    dirty: status ? status.split('\n').length : 0
  };
}

function readReport(file) {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const opts = parseArgs(process.argv.slice(2));
const views = [...BENCHMARK_VIEWS, ...(opts.districts ? DISTRICT_VIEWS : [])];
fs.mkdirSync(opts.out, { recursive: true });

const verifyArgs = [
  path.join(__dirname, 'verify.mjs'),
  '--mode', 'forward',
  '--strict',
  '--width', String(opts.width),
  '--height', String(opts.height),
  '--timeout', String(opts.timeout),
  '--views', views.join(','),
  '--out', opts.out
];
if (opts.metal) verifyArgs.push('--metal');
if (opts.touch) verifyArgs.push('--touch');
if (opts.chrome) verifyArgs.push('--chrome', opts.chrome);

console.log('visual bar:', views.length, 'views · forward mode ·',
  `${opts.width}x${opts.height}${opts.touch ? ' · touch layout' : ''} · out=${opts.out}`);
const run = spawnSync(process.execPath, verifyArgs, { cwd: ROOT, stdio: 'inherit' });
if (run.error) throw run.error;

const reportFile = path.join(opts.out, 'report.json');
const report = readReport(reportFile);
if (!report) {
  console.error('visual bar: verify.mjs produced no report.json');
  process.exit(1);
}
const baseline = opts.baseline ? readReport(opts.baseline) : null;
const baseById = new Map((baseline?.captures ?? []).map(c => [c.id, c]));

const problems = [];
if (report.consoleErrors?.length) problems.push(`console errors: ${report.consoleErrors.length}`);
if (report.pageErrors?.length) problems.push(`page errors: ${report.pageErrors.length}`);
if (report.failedRequests?.length) problems.push(`failed requests: ${report.failedRequests.length}`);
const captures = new Map((report.captures ?? []).map(c => [c.id, c]));
for (const id of views) {
  const cap = captures.get(id);
  if (!cap) { problems.push(`missing capture: ${id}`); continue; }
  if (cap.mode !== 'forward') problems.push(`${id}: expected forward mode, got ${cap.mode}`);
  if (cap.shaderError) problems.push(`${id}: shader error`);
  if (cap.drawW !== opts.width || cap.drawH !== opts.height) problems.push(`${id}: viewport drifted`);
  if (!cap.screenshot || !fs.existsSync(cap.screenshot)) problems.push(`${id}: capture file missing`);
}

const rows = views.map(id => {
  const cap = captures.get(id);
  if (!cap) return { id, missing: true };
  const base = baseById.get(id);
  const row = {
    id,
    mode: cap.mode,
    gameplayFov: cap.cameraInfo?.gameplayFov ?? null,
    fov: cap.cameraInfo?.fov ?? null,
    draw: [cap.drawW, cap.drawH],
    calls: cap.calls,
    triangles: cap.triangles,
    frameMs: cap.frameMs,
    p95Ms: cap.p95Ms,
    screenshot: path.basename(cap.screenshot)
  };
  if (base) row.delta = {
    calls: cap.calls - base.calls,
    triangles: cap.triangles - base.triangles,
    frameMs: Number((cap.frameMs - base.frameMs).toFixed(2)),
    p95Ms: Number((cap.p95Ms - base.p95Ms).toFixed(2))
  };
  return row;
});

const manifest = {
  bar: 'phase-vii-visual-bar',
  version: 1,
  route: 'Reuters Plaza → six clocks → Jubilee entrance → B1 escalator/ramp → Jubilee Place shopfronts',
  renderMode: 'forward',
  viewport: { width: opts.width, height: opts.height, touch: opts.touch },
  timestamp: report.timestamp ?? new Date().toISOString(),
  git: gitInfo(),
  contract: {
    matchedCamera: 'gameplay FOV, fixed verify camera, same mode and viewport',
    browserErrors: 'none',
    shaderErrors: 'none',
    offline: true,
    secondPostProcessStack: false
  },
  checks: {
    total: report.checks?.length ?? 0,
    failed: (report.checks ?? []).filter(c => c.status === 'fail').length,
    warned: (report.checks ?? []).filter(c => c.status === 'warn').length
  },
  baseline: opts.baseline ?? null,
  rows,
  problems
};
fs.writeFileSync(path.join(opts.out, 'visual-bar.json'), JSON.stringify(manifest, null, 2) + '\n');

console.log('\nview'.padEnd(22), 'mode'.padEnd(8), 'calls'.padStart(6), 'tris'.padStart(10),
  'ms'.padStart(7), 'p95'.padStart(7), 'Δcalls'.padStart(8));
for (const row of rows) {
  if (row.missing) { console.log(row.id.padEnd(22), 'MISSING'); continue; }
  console.log(
    row.id.padEnd(22), row.mode.padEnd(8), String(row.calls).padStart(6),
    String(row.triangles).padStart(10), row.frameMs.toFixed(1).padStart(7),
    row.p95Ms.toFixed(1).padStart(7), String(row.delta?.calls ?? '–').padStart(8)
  );
}
console.log('\nmanifest:', path.join(opts.out, 'visual-bar.json'));
if (problems.length || run.status !== 0) {
  console.error(`visual bar FAILED (${problems.join('; ') || `verify exit ${run.status}`})`);
  process.exit(1);
}
console.log(`visual bar PASSED: ${rows.length} matched forward captures, 0 browser errors, 0 shader errors`);
