#!/usr/bin/env node
// Mobile HUD + performance audit for LDN19.
//
// Boots the game headlessly at phone portrait and landscape viewports with
// touch emulation, enumerates every HUD control, measures its size and
// position, flags overlaps and controls that fall out of the viewport,
// measures the walking-view occlusion, and samples frame time, draw calls,
// triangles and renderer.info across a short forward walk at representative
// camera positions (station spawn, Olympic Way crowd, Baker Street, Thames
// Walk). Writes a JSON report and prints a summary.
//
// Usage:
//   node tools/mobileAudit.mjs [--metal] [--frames 90]
//                              [--out /tmp/ldn19-mobile-audit] [--chrome PATH]
//                              [--viewports portrait,landscape,small-portrait,small-landscape]

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ---------- CLI ----------
function parseArgs(argv) {
  const opts = {
    out: path.join(os.tmpdir(), 'ldn19-mobile-audit'),
    frames: 90,
    metal: false,
    chrome: null,
    timeoutMs: 180000,
    viewports: 'portrait,landscape,small-portrait,small-landscape'
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--frames') opts.frames = Number(argv[++i]);
    else if (a === '--metal') opts.metal = true;
    else if (a === '--chrome') opts.chrome = argv[++i];
    else if (a === '--viewports') opts.viewports = argv[++i];
    else if (a === '--timeout') opts.timeoutMs = Number(argv[++i]);
  }
  return opts;
}

const VIEWPORTS = {
  // iPhone 12/13/14 class. Accounts for the dominant portrait phone target.
  'portrait':         { w: 390, h: 844 },
  // Same device rotated.
  'landscape':        { w: 844, h: 390 },
  // SE 1st-gen / small Android. Catches controls that rely on tall viewports.
  'small-portrait':   { w: 320, h: 568 },
  // SE 1st-gen rotated. Catches landscape panels wider than the viewport.
  'small-landscape':  { w: 568, h: 320 }
};

// Camera waypoints to sample. Each is a teleport destination id already
// available in BootScene.teleportDestinations() so no new scene logic runs.
const WAYPOINTS = [
  { id: 'street-station', label: 'Wembley Park station exit' },
  { id: 'street-olympic', label: 'Olympic Way (dense crowd)' },
  { id: 'street-ldo',     label: 'London Designer Outlet' },
  { id: 'street-baker',   label: 'Baker Street station exit' }
];

// ---------- Static server + Chrome + CDP (trimmed from tools/verify.mjs) ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safe = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
      const full = path.join(rootDir, safe);
      if (!full.startsWith(rootDir)) { res.writeHead(403); res.end('Forbidden'); return; }
      fs.readFile(full, (err, data) => {
        if (err) {
          res.writeHead(err.code === 'ENOENT' ? 404 : 500);
          res.end(err.code === 'ENOENT' ? 'Not found' : String(err));
          return;
        }
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function findChrome(explicit) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const cacheDirs = [
    path.join(os.homedir(), 'Library/Caches/ms-playwright'),
    path.join(os.homedir(), '.cache/ms-playwright')
  ];
  for (const base of cacheDirs) {
    if (!fs.existsSync(base)) continue;
    for (const entry of fs.readdirSync(base).sort().reverse()) {
      if (!entry.startsWith('chromium')) continue;
      const candidates = [
        path.join(base, entry, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'),
        path.join(base, entry, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        path.join(base, entry, 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        path.join(base, entry, 'chrome-linux/chrome'),
        path.join(base, entry, 'chrome-linux64/chrome')
      ];
      for (const c of candidates) if (fs.existsSync(c)) return c;
    }
  }
  throw new Error('No Chromium binary found; pass --chrome');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else p.resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) for (const fn of handlers) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    let list = this.listeners.get(method);
    if (!list) this.listeners.set(method, list = []);
    list.push(fn);
  }
  send(method, params = {}, timeoutMs = 30000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout after ${timeoutMs}ms: ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression, timeoutMs = 60000) {
    const res = await this.send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true
    }, timeoutMs);
    if (res.exceptionDetails) {
      const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Eval error: ${text}`);
    }
    return res.result?.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

async function launchBrowser(chromePath, width, height, metal) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ldn19-mobile-audit-'));
  const isShell = chromePath.includes('chrome-headless-shell');
  const args = [
    isShell ? '--headless' : '--headless=new',
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--disable-gpu-sandbox', '--ignore-gpu-blocklist', '--use-gl=angle',
    ...(metal ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--enable-webgl', '--enable-unsafe-webgpu',
    `--window-size=${width},${height}`, `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0', 'about:blank'
  ];
  const proc = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsEndpoint = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('Timed out waiting for Chromium DevTools endpoint')), 20000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited early with code ${code}: ${buf.slice(-500)}`));
    });
  });
  const port = new URL(wsEndpoint).port;
  const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.open();
  return {
    cdp,
    close: async () => {
      cdp.close();
      proc.kill('SIGTERM');
      await new Promise((r) => {
        const t = setTimeout(() => { proc.kill('SIGKILL'); r(); }, 2000);
        proc.once('exit', () => { clearTimeout(t); r(); });
      });
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  };
}

// ---------- Page-side probe: HUD layout + walking frame profile ----------
// Keep this as a single eval so we only pay the setup cost once per viewport.
const PAGE_PROBE = String.raw`
(async () => {
  const g = window.game;
  const s = g.scene;
  const r = g.renderer;
  const hud = document.getElementById('hud');

  // ------- 1. HUD layout: enumerate every direct child, measure, flag -------
  function describe(el) {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const hidden = el.hidden || style.display === 'none' || style.visibility === 'hidden' ||
                   rect.width === 0 || rect.height === 0;
    const cx = Math.max(0, Math.min(innerWidth - 1, rect.left + rect.width / 2));
    const cy = Math.max(0, Math.min(innerHeight - 1, rect.top + rect.height / 2));
    const under = hidden ? null : document.elementFromPoint(cx, cy);
    const reachable = !hidden && under != null && (under === el || el.contains(under) || under.contains(el));
    return {
      tag: el.tagName.toLowerCase(),
      cls: el.className,
      role: el.getAttribute('role'),
      label: el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 60) || null,
      hidden,
      rect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height,
              r: rect.right, b: rect.bottom },
      centre: { x: cx, y: cy },
      inViewport: !hidden && rect.left >= 0 && rect.top >= 0 &&
                  rect.right <= innerWidth && rect.bottom <= innerHeight,
      reachable,
      coveredBy: reachable || hidden ? null :
                 (under ? (under.className || under.tagName) : 'nothing'),
      minHit: Math.min(rect.width, rect.height)
    };
  }

  function overlapArea(a, b) {
    const w = Math.min(a.r, b.r) - Math.max(a.x, b.x);
    const h = Math.min(a.b, b.b) - Math.max(a.y, b.y);
    return (w > 0 && h > 0) ? w * h : 0;
  }

  async function snapshot(waypoint) {
    // The teleport dialog hides first so it never covers newly surfaced controls.
    if (s.teleport?.isOpen) s.teleport.setOpen(false);
    if (s.localMap?.isOpen) s.localMap.setOpen(false);
    s.teleportTo(waypoint);
    s.setSprint(false);
    // Let any async texture streaming and quality steps settle. Short because
    // this probe is for HUD layout only, not a steady-state profile.
    for (let i = 0; i < 8; i++) await new Promise(r => requestAnimationFrame(r));
    const controls = [...hud.children].map(describe);
    const visible = controls.filter(c => !c.hidden);
    const buttons = visible.filter(c => c.tag === 'button');
    // Pairwise overlaps between visible siblings. Flag >= 25 px^2 (a thumbnail
    // sliver of corner touching is acceptable).
    const overlaps = [];
    for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
      const area = overlapArea(visible[i].rect, visible[j].rect);
      if (area >= 25) overlaps.push({
        a: visible[i].cls || visible[i].tag,
        b: visible[j].cls || visible[j].tag,
        area: Math.round(area)
      });
    }
    // WCAG and Apple HIG both require about 44 CSS px on touch. Ignore items
    // that explicitly disable pointer events (readouts and captions).
    const tooSmall = buttons.filter(b => b.minHit < 44);
    const offscreen = visible.filter(c => !c.inViewport);
    const covered = buttons.filter(b => !b.reachable);
    // Walking view obstruction: fraction of the viewport that HUD elements
    // cover. Overlapping controls are counted once per pixel via a grid.
    const grid = new Uint8Array(40 * 40);
    const cellW = innerWidth / 40, cellH = innerHeight / 40;
    for (const c of visible) {
      const x0 = Math.max(0, Math.floor(c.rect.x / cellW));
      const y0 = Math.max(0, Math.floor(c.rect.y / cellH));
      const x1 = Math.min(39, Math.floor((c.rect.r - 1) / cellW));
      const y1 = Math.min(39, Math.floor((c.rect.b - 1) / cellH));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * 40 + x] = 1;
    }
    let obstructedCells = 0;
    for (let i = 0; i < grid.length; i++) obstructedCells += grid[i];
    const centreCovered = grid[19 * 40 + 19] || grid[19 * 40 + 20] ||
                          grid[20 * 40 + 19] || grid[20 * 40 + 20];
    return {
      controls, overlaps, tooSmall, offscreen, covered,
      obstructedFraction: obstructedCells / grid.length,
      centreCovered: !!centreCovered
    };
  }

  // ------- 2. HUD layout probe over several waypoints -------
  const waypoints = ${JSON.stringify(WAYPOINTS)};
  const layouts = {};
  for (const wp of waypoints) layouts[wp.id] = { label: wp.label, ...(await snapshot(wp.id)) };

  // Second pass at the station spawn with the map open, so we see map-era
  // overlaps too.
  s.teleportTo('street-station');
  for (let i = 0; i < 20; i++) await new Promise(r => requestAnimationFrame(r));
  s.localMap.setOpen(true);
  for (let i = 0; i < 12; i++) await new Promise(r => requestAnimationFrame(r));
  layouts['map-open'] = { label: 'Map open over station', ...(await (async () => {
    const snap = (await (async () => {
      const controls = [...hud.children].map(describe);
      const visible = controls.filter(c => !c.hidden);
      const buttons = visible.filter(c => c.tag === 'button');
      const overlaps = [];
      for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
        const area = overlapArea(visible[i].rect, visible[j].rect);
        if (area >= 25) overlaps.push({
          a: visible[i].cls || visible[i].tag,
          b: visible[j].cls || visible[j].tag, area: Math.round(area)
        });
      }
      const tooSmall = buttons.filter(b => b.minHit < 44);
      const offscreen = visible.filter(c => !c.inViewport);
      const covered = buttons.filter(b => !b.reachable);
      return { controls, overlaps, tooSmall, offscreen, covered,
               obstructedFraction: null, centreCovered: null };
    })());
    return snap;
  })()) };
  s.localMap.setOpen(false);
  for (let i = 0; i < 8; i++) await new Promise(r => requestAnimationFrame(r));

  // ------- 3. Walking-frame profile at each waypoint -------
  const frame = () => new Promise(resolve => {
    const before = r.info.render.frame;
    const start = performance.now();
    const poll = () => {
      if (r.info.render.frame !== before) resolve(performance.now() - start);
      else requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  });

  async function profile(waypointId, frames) {
    if (s.teleport?.isOpen) s.teleport.setOpen(false);
    if (s.localMap?.isOpen) s.localMap.setOpen(false);
    s.teleportTo(waypointId);
    s.setSprint(false);
    // Settle: give adaptive quality a chance to find a stable scale, but keep
    // it short because this script is about mobile ceilings, not warm peaks.
    for (let i = 0; i < 45; i++) await new Promise(r => requestAnimationFrame(r));
    const before = r.info.autoReset;
    r.info.autoReset = false;
    r.info.reset();
    const times = [];
    let scaleStart = g.quality.scale;
    s.keys.add('KeyW');
    for (let i = 0; i < frames; i++) times.push(await frame());
    s.keys.delete('KeyW');
    const perFrameCalls = r.info.render.calls / frames;
    const perFrameTris  = r.info.render.triangles / frames;
    const perFrameLines = r.info.render.lines / frames;
    const perFramePoints = r.info.render.points / frames;
    r.info.autoReset = before;
    r.info.reset();
    const sorted = times.slice().sort((a, b) => a - b);
    return {
      waypointId,
      frames,
      msMean: times.reduce((a, b) => a + b, 0) / frames,
      msMedian: sorted[Math.floor(frames / 2)],
      msP95: sorted[Math.ceil(frames * 0.95) - 1],
      msMax: sorted[sorted.length - 1],
      callsPerFrame: perFrameCalls,
      trianglesPerFrame: perFrameTris,
      linesPerFrame: perFrameLines,
      pointsPerFrame: perFramePoints,
      geometries: r.info.memory.geometries,
      textures: r.info.memory.textures,
      programs: r.info.programs?.length ?? 0,
      pixelRatio: r.getPixelRatio(),
      drawW: r.domElement.width,
      drawH: r.domElement.height,
      renderScale: g.quality.scale,
      renderScaleStart: scaleStart,
      qualityLevel: g.quality.profile.level,
      qualityMobile: g.quality.profile.mobile,
      qualityProfile: g.quality.name,
      distance: s.s,
      visibleAgents: s.population.agents.filter(a => a.char.group.visible).length,
      totalAgents: s.population.agents.length,
      visiblePets: s.population.pets.filter(p => p.pet.group.visible).length,
      shaderError: g._shaderError
    };
  }

  const profiles = [];
  for (const wp of waypoints) {
    try { profiles.push(await profile(wp.id, ${'${frames}'})); }
    catch (e) { profiles.push({ waypointId: wp.id, error: String(e?.message || e) }); }
  }

  return {
    inputMode: {
      coarsePointer: matchMedia('(any-pointer: coarse)').matches,
      touchEmulated: navigator.maxTouchPoints > 0,
      touchFlag: s.touch
    },
    windowBox: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
    layouts,
    profiles
  };
})()
`;

// ---------- Orchestrator ----------
async function runViewport(opts, name) {
  const { w, h } = VIEWPORTS[name];
  const probe = PAGE_PROBE.replace('${frames}', String(opts.frames));

  const { server, url } = await startStaticServer(ROOT);
  const chromePath = findChrome(opts.chrome);
  const browser = await launchBrowser(chromePath, w, h, opts.metal);
  const { cdp } = browser;

  const pageErrors = [];
  const consoleErrors = [];
  cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) =>
    pageErrors.push(exceptionDetails.exception?.description || exceptionDetails.text));
  cdp.on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type === 'error' || type === 'warning') {
      consoleErrors.push({ type, text: args.map(a => a.value ?? a.description).join(' ') });
    }
  });
  try {
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: w, height: h, deviceScaleFactor: 2, mobile: true,
      viewport: { x: 0, y: 0, width: w, height: h, scale: 1 }
    });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp.send('Emulation.setUserAgentOverride', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    });
    // The load screen's spawn set-up is skipped with the default pick so the
    // audit reaches the scene without a tap.
    await cdp.send('Page.navigate', { url: `${url}?quickstart=1` });
    // Wait for scene to boot.
    const bootStart = Date.now();
    let ready = false;
    while (Date.now() - bootStart < opts.timeoutMs) {
      try {
        ready = await cdp.eval('Boolean(window.game && window.game.scene && window.game.scene.interiors && window.game.scene.tube && window.game.scene.localMap && window.game.scene.teleport)', 5000);
        if (ready || pageErrors.length) break;
      } catch {}
      await new Promise(r => setTimeout(r, 300));
    }
    if (!ready) throw new Error(`Game did not boot in ${name} within ${opts.timeoutMs} ms (errors: ${JSON.stringify(pageErrors.slice(0,3))})`);
    process.stderr.write(`  booted in ${((Date.now() - bootStart) / 1000).toFixed(1)}s; probing HUD + frames…\n`);
    // Each waypoint has its own settle + warm + profile cost. Budget generously
    // or the eval disconnects mid-measurement and we get nothing.
    const perWaypointMs = 30000 + opts.frames * 1200;
    const totalEvalMs = perWaypointMs * (WAYPOINTS.length * 2 + 1) + 60000;
    const result = await cdp.eval(probe, totalEvalMs);
    return { viewport: name, size: { w, h }, pageErrors, consoleErrors, ...result };
  } finally {
    await browser.close();
    server.close();
  }
}

function summarise(report) {
  const lines = [];
  lines.push(`\n=== ${report.viewport}  (${report.size.w}x${report.size.h})  touch=${report.inputMode.touchFlag} ===`);
  for (const [waypoint, layout] of Object.entries(report.layouts)) {
    const tag = layout.label || waypoint;
    const visibleCount = layout.controls.filter(c => !c.hidden).length;
    const overlaps = layout.overlaps.length;
    const small = layout.tooSmall.length;
    const off = layout.offscreen.length;
    const cov = layout.covered.length;
    const obstructed = layout.obstructedFraction != null ?
      `, HUD covers ${(layout.obstructedFraction * 100).toFixed(1)}% of viewport${layout.centreCovered ? ' INCLUDING CENTRE' : ''}` : '';
    lines.push(`  [${waypoint}] ${tag}: ${visibleCount} controls, ${overlaps} overlaps, ${small} <44px, ${off} off-screen, ${cov} unreachable${obstructed}`);
    if (overlaps) for (const o of layout.overlaps.slice(0, 6)) lines.push(`      overlap ${Math.round(o.area)} px^2: ${o.a} ∩ ${o.b}`);
    if (small) for (const b of layout.tooSmall.slice(0, 6)) lines.push(`      <44px: ${b.cls || b.tag}  ${b.rect.w.toFixed(0)}x${b.rect.h.toFixed(0)}  label='${b.label || ''}'`);
    if (off) for (const c of layout.offscreen.slice(0, 6)) lines.push(`      off-screen: ${c.cls || c.tag}  (${c.rect.x.toFixed(0)},${c.rect.y.toFixed(0)} ${c.rect.w.toFixed(0)}x${c.rect.h.toFixed(0)})`);
    if (cov) for (const b of layout.covered.slice(0, 6)) lines.push(`      covered: ${b.cls || b.tag}  by '${b.coveredBy}'`);
  }
  lines.push(`  --- frame profile (${report.profiles[0]?.frames} forward-walk frames per waypoint) ---`);
  for (const p of report.profiles) {
    lines.push(`  [${p.waypointId}] mean=${p.msMean.toFixed(1)}ms  median=${p.msMedian.toFixed(1)}ms  p95=${p.msP95.toFixed(1)}ms  max=${p.msMax.toFixed(1)}ms`);
    lines.push(`              calls=${p.callsPerFrame.toFixed(0)}  tris=${(p.trianglesPerFrame/1000).toFixed(0)}k  geom=${p.geometries}  tex=${p.textures}  prog=${p.programs}`);
    lines.push(`              scale=${p.renderScale.toFixed(2)} (level ${p.qualityLevel})  draw=${p.drawW}x${p.drawH}  dpr=${p.pixelRatio}  agents visible=${p.visibleAgents}/${p.totalAgents}  pets=${p.visiblePets}`);
  }
  if (report.pageErrors.length) {
    lines.push(`  !! ${report.pageErrors.length} page error(s): ${JSON.stringify(report.pageErrors.slice(0, 3))}`);
  }
  if (report.consoleErrors.length) {
    lines.push(`  !! ${report.consoleErrors.length} console warning(s): ${JSON.stringify(report.consoleErrors.slice(0, 3).map(e => e.text))}`);
  }
  return lines.join('\n');
}

// ---------- Entry point ----------
const opts = parseArgs(process.argv.slice(2));
fs.mkdirSync(opts.out, { recursive: true });
const names = opts.viewports.split(',').map(s => s.trim()).filter(Boolean);
const reports = [];
for (const name of names) {
  if (!VIEWPORTS[name]) { console.error('Unknown viewport', name); process.exit(2); }
  process.stderr.write(`→ ${name} (${VIEWPORTS[name].w}x${VIEWPORTS[name].h})\n`);
  try {
    const report = await runViewport(opts, name);
    reports.push(report);
    fs.writeFileSync(path.join(opts.out, `${name}.json`), JSON.stringify(report, null, 2));
    console.log(summarise(report));
  } catch (err) {
    reports.push({ viewport: name, size: VIEWPORTS[name], failed: String(err?.stack || err) });
    console.log(`\n=== ${name}: FAILED ===\n${err?.stack || err}`);
  }
}
fs.writeFileSync(path.join(opts.out, 'mobile-audit.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  opts, reports
}, null, 2));
process.stderr.write(`\nWrote ${opts.out}/mobile-audit.json\n`);
