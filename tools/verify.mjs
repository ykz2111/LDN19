#!/usr/bin/env node
// M0 headless verification harness for LDN19 (zero runtime dependencies).
// Serves the repo over 127.0.0.1, launches cached Playwright Chromium with
// SwiftShader WebGL2 (or Metal on macOS) via CDP (Node built-in WebSocket), captures a deterministic
// camera rail, collects multi-pass renderer.info stats, and runs runtime +
// static geometry/state assertions.
//
// Usage:
//   node tools/verify.mjs [--out /tmp/ldn19-verify] [--mode both|postfx|forward]
//                         [--width 1280] [--height 720] [--views a,b]
//                         [--metal] [--touch] [--journey] [--inspect] [--no-screenshots] [--strict] [--chrome /path/to/chrome]

import { playJourney } from './journey.mjs';
import { DOORS, DOOR_HALF, WALLS, HALF_CAR, legSeconds, carOffset, PLATFORM_LENGTH, serviceIndices, NORTH_GREENWICH_INDEX } from '../src/railPlan.js';
import { OUTLET_UNITS } from '../src/outletPlan.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function parseArgs(argv) {
  const opts = {
    lenses: new Map(),
    out: path.join(os.tmpdir(), 'ldn19-verify'),
    mode: 'both',
    width: 1280,
    height: 720,
    views: null,
    screenshots: true,
    strict: false,
    chrome: null,
    timeoutMs: 60000
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--mode') opts.mode = argv[++i];
    else if (a === '--backend') opts.backend = argv[++i];
    else if (a === '--width') opts.width = Number(argv[++i]);
    else if (a === '--height') opts.height = Number(argv[++i]);
    else if (a === '--views') opts.views = new Set(argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    else if (a === '--no-screenshots') opts.screenshots = false;
    else if (a === '--motion') opts.motion=true;
    else if (a === '--cinematic-fov') {
      const [id,value,...extra]=(argv[++i]??'').split('=');
      const fov=Number(value);
      if(extra.length || !VIEWS.some(v=>v.id===id) || !(fov>0 && fov<180))
        throw Error('Expected --cinematic-fov VIEW=DEGREES (0 < degrees < 180)');
      opts.lenses.set(id,fov);
    }
    else if (a === '--profile') opts.profile = true;
    else if (a === '--journey') opts.journey = true;
    else if (a === '--inspect') opts.inspect = true;
    else if (a === '--touch') opts.touch = true;
    else if (a === '--metal') opts.metal = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--chrome') opts.chrome = argv[++i];
    else if (a === '--timeout') opts.timeoutMs = Number(argv[++i]);
  }
  if (opts.backend && !['webgpu','webgl'].includes(opts.backend)) throw Error('Expected --backend webgpu|webgl');
  if (!['both', 'postfx', 'forward'].includes(opts.mode)) {
    throw new Error(`Invalid --mode "${opts.mode}" (expected both|postfx|forward)`);
  }
  if(opts.motion && (opts.inspect || opts.mode==='forward' || !opts.screenshots))
    throw Error('--motion requires postfx and screenshots');
  for(const id of opts.lenses.keys()){
    if((opts.views && !opts.views.has(id)) || (!opts.motion && VIEWS.find(v=>v.id===id).motionOnly))
      throw Error('Cinematic lens targets an inactive view: '+id);
  }
  return opts;
}

function findChrome(explicit) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const cacheDirs = [
    path.join(os.homedir(), 'Library/Caches/ms-playwright'),
    path.join(os.homedir(), '.cache/ms-playwright')
  ];
  for (const base of cacheDirs) {
    if (!fs.existsSync(base)) continue;
    const entries = fs.readdirSync(base).sort().reverse();
    for (const entry of entries) {
      if (!entry.startsWith('chromium')) continue;
      const candidates = [
        path.join(base, entry, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'),
        path.join(base, entry, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        path.join(base, entry, 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        path.join(base, entry, 'chrome-linux/chrome'),
        path.join(base, entry, 'chrome-linux64/chrome')
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  for (const sys of [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ]) {
    if (fs.existsSync(sys)) return sys;
  }
  throw new Error('Could not find Chromium/Chrome binary. Pass --chrome /path/to/binary.');
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safe = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
      const full = path.join(rootDir, safe);
      if (!full.startsWith(rootDir)) {
        res.writeHead(403); res.end('Forbidden'); return;
      }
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
  send(method, params = {}, timeoutMs = 15000) {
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
  async eval(expression, timeoutMs = this.timeoutMs ?? 60000) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    }, timeoutMs);
    if (res.exceptionDetails) {
      const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Eval error: ${text}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function launchBrowser(chromePath, width, height, metal) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ldn19-chrome-'));
  const isShell = chromePath.includes('chrome-headless-shell');
  const args = [
    isShell ? '--headless' : '--headless=new',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    ...(metal ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--enable-webgl',
    '--enable-unsafe-webgpu',
    `--window-size=${width},${height}`,
    `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0',
    'about:blank'
  ];
  const proc = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsEndpoint = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('Timed out waiting for Chromium DevTools endpoint')), 15000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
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
  if (!pageTarget?.webSocketDebuggerUrl) {
    proc.kill('SIGKILL');
    throw new Error('No debuggable page target returned by Chromium');
  }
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

// Static checks against live source files (fast, complements runtime checks).
function runStaticChecks() {
  const checks = [];
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

  // 1. Tube carriage wall intervals vs DOOR_Z
  {
    const solidLength = WALLS.reduce((length,[a,b]) => length+b-a,0);
    const clear = WALLS.every(([a,b]) => b>a && DOORS.every(s => b<=s-DOOR_HALF || a>=s+DOOR_HALF));
    checks.push({
      id: 'tube-carriage-door-overlap', kind: 'static',
      status: clear && Math.abs(solidLength + DOORS.length*2*DOOR_HALF - HALF_CAR*2)<1e-6 ? 'pass':'fail',
      file: 'src/railPlan.js', detail: 'Windows and walls stop at the four apertures.'
    });
    const fits = [7,8].every(n=>Array.from({length:n},(_,i)=>carOffset(i,n)).every(offset=>
      DOORS.every(s=>Math.abs(offset+s)+DOOR_HALF<PLATFORM_LENGTH/2)));
    checks.push({ id:'platform-clearance',kind:'static',file:'src/railPlan.js',
      status:fits?'pass':'fail',detail:'All doors open within the platform length for both stock types.' });
    const duration = (route, met) => route.slice(1).reduce((t,next,i)=> t+legSeconds(route[i],next,met),0);
    checks.push({
      id:'tube-durations', kind:'static', file:'src/railPlan.js',
      status:duration([0,6,9],true)===28 && duration([9,8,7,6,5,4,3,2,1,0],false)===37 &&
        duration(serviceIndices(false),false)===77?'pass':'fail',
      detail:'Compressed running times exclude dwells (Met 28 s, Wembley-Baker 37 s, full Jubilee 77 s).'
    });
  }

  // 2. PostFX sky threshold, jittered tColor UV, and non-MSAA target
  {
    const pfx = read('src/postfx.js');
    const hasCutoff = pfx.includes('bool sky = depth >= 0.9999;');
    const unshiftedColor = pfx.includes('texture2D(tColor, uv).rgb');
    const hasSamples = /samples\s*:/.test(pfx);
    const skyCutoffStreet = (3200 / (3200 - 0.1)) * 0.1 / (1 - 0.9999 * (3200 - 0.1) / 3200);
    const skyCutoffSuite = (3200 / (3200 - 0.045)) * 0.045 / (1 - 0.9999 * (3200 - 0.045) / 3200);
    checks.push({
      id: 'postfx-sky-depth-cutoff',
      kind: 'static',
      status: hasCutoff ? 'fail' : 'pass',
      file: 'src/postfx.js:92',
      detail: hasCutoff
        ? `depth >= 0.9999 misclassifies geometry as sky beyond ~${skyCutoffStreet.toFixed(1)} m outdoors (~${skyCutoffSuite.toFixed(1)} m in suites).`
        : 'Sky depth threshold updated.'
    });
    checks.push({
      id: 'postfx-tcolor-jitter-alignment',
      kind: 'static',
      status: unshiftedColor ? 'fail' : 'pass',
      file: 'src/postfx.js:115,137-140',
      detail: unshiftedColor
        ? 'tColor and neighbourhood taps sample unshifted uv while viewPosition/ndcToUv apply uJitter.'
        : 'tColor lookup accounts for jitter.'
    });
    checks.push({
      id: 'postfx-render-target-msaa',
      kind: 'static',
      status: hasSamples ? 'pass' : 'fail',
      file: 'src/postfx.js:183-199',
      detail: hasSamples
        ? 'Scene WebGLRenderTarget declares MSAA samples.'
        : 'Scene WebGLRenderTarget omits samples (0× MSAA), bypassing main.js antialias: true.'
    });
  }

  // 2b. C2 module graph and feature owners present
  {
    const required = [
      'src/cityLighting.js', 'src/cityShadows.js', 'src/irradianceGrid.js', 'src/contactLight.js',
      'src/atmosphere.js', 'src/atmosphereFields.js', 'src/weatherNodes.js', 'src/nativeRenderer.js',
      'src/nativeLighting.js', 'src/nativeGrade.js', 'src/cityTextures.js', 'src/assetLoader.js',
      'src/heroProps.js', 'src/crowdSkin.js', 'src/crowdMotion.js', 'src/wharfEscalator.js',
      'src/finish.js', 'tools/playground.html',
      'vendor/three/three.webgpu.min.js', 'vendor/three/three.tsl.min.js', 'vendor/three/three.core.js',
      'vendor/three/addons/tsl/display/TRAANode.js', 'vendor/three/addons/tsl/display/BloomNode.js',
      'vendor/three/addons/tsl/display/GTAONode.js', 'vendor/three/addons/csm/CSMShadowNode.js',
      'vendor/three/loaders/GLTFLoader.js', 'vendor/three/libs/meshopt_decoder.module.js',
      'assets/models/modular_street_seating.glb', 'assets/models/planter_box_02.glb',
      'assets/models/SOURCES.md', 'assets/textures/city/SOURCES.md'
    ];
    const missing = required.filter(file => !fs.existsSync(path.join(ROOT, file)));
    checks.push({
      id: 'c2-module-graph', kind: 'static', file: 'src/nativeRenderer.js',
      status: missing.length === 0 ? 'pass' : 'fail',
      detail: missing.length === 0
        ? 'Dual-backend, C2.2–C2.6 modules, vendored decoders, GLBs and playground sources resolve.'
        : 'Missing C2 dependency file(s): ' + missing.join(', ')
    });
    const post = read('src/postfx.js');
    checks.push({
      id: 'c2-city-lighting-owner', kind: 'static', file: 'src/cityLighting.js',
      status: post.includes("from './cityLighting.js'") &&
        fs.readFileSync(path.join(ROOT, 'src/cityLighting.js'), 'utf8').includes('CityShadow') &&
        fs.readFileSync(path.join(ROOT, 'src/cityLighting.js'), 'utf8').includes('createIrradianceGrid')
        ? 'pass' : 'fail',
      detail: 'postfx delegates CSM/GTAO/GI ownership to cityLighting (CityShadow + irradiance grid + horizon buffer).'
    });
    const native = read('src/nativeRenderer.js');
    checks.push({
      id: 'c2-native-pipeline', kind: 'static', file: 'src/nativeRenderer.js',
      status: native.includes('crossorigin') ? 'fail' : (native.includes('TRAANode') || native.includes('traa')) &&
        native.includes('BloomNode') && native.includes('nativeLighting') && native.includes('nativeAtmosphere') &&
        native.includes('nativeGrade') ? 'pass' : 'fail',
      detail: 'WebGPU pipeline wires TSL TRAANode, BloomNode, native lighting (CSM + GTAO), atmosphere and grade.'
    });
    const loader = read('src/assetLoader.js');
    checks.push({
      id: 'c2-asset-loader-paths', kind: 'static', file: 'src/assetLoader.js',
      status: !loader.includes('three/addons/loaders/') && loader.includes('../vendor/three/loaders/GLTFLoader.js') &&
        loader.includes('MeshoptDecoder') && !loader.includes('DRACOLoader.js') ? 'pass' : 'fail',
      detail: 'GLTFLoader/KTX2/Meshopt resolve to vendored files; no missing DRACOLoader import remains.'
    });
    const playground = read('tools/playground.html');
    checks.push({
      id: 'c2-finish-playground', kind: 'static', file: 'tools/playground.html',
      status: playground.includes('createPostFX') && playground.includes('postfx.finish.settings') &&
        playground.includes('postfx.views') && playground.includes('setView') ? 'pass' : 'fail',
      detail: 'C2.6 playground drives the live finish settings, bloom/eye-adaptation and city diagnostic views.'
    });
  }

  // 3. Buried station bollards
  {
    const furn = read('src/furniture.js');
    const hasBuried = furn.includes('bollard(9.5, x)');
    checks.push({
      id: 'station-buried-bollards',
      kind: 'static',
      status: hasBuried ? 'fail' : 'pass',
      file: 'src/furniture.js:387',
      detail: hasBuried
        ? 'bollard(9.5, x) places bollards at y=0 beneath the raised station stairs (stationGround(9.5) ≈ 2.5 m).'
        : 'No bollard(9.5, x) detected.'
    });
  }

  // 4. Compare fixed staging coordinates with every generated outlet slot.
  {
    const occupied = new Map();
    const errors = [];
    function register(label, x, z = 0) {
      const key = `[${Number(x)}, ${Number(z)}]`;
      if (occupied.has(key)) errors.push(`${label} overlaps ${occupied.get(key)} at ${key}`);
      else occupied.set(key, label);
    }

    const interiors = read('src/interiors.js');
    for (const file of ['interiors', 'marketRooms', 'studentRooms', 'scapeStudio', 'feldaEnsuite', 'novotelRoom']) {
      const source = file === 'interiors' ? interiors : read(`src/${file}.js`);
      const pattern = file === 'interiors' || file === 'marketRooms'
        ? /origin\s*:\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]/g
        : /origin\s*:\s*(-?[\d.]+)/g;
      const matches = [...source.matchAll(pattern)];
      const declared = source.match(/\borigin\s*:/g)?.length ?? 0;
      // interiors.js also declares one computed origin for the outlet loop below.
      if (!matches.length || declared !== matches.length + (file === 'interiors' ? 1 : 0)) {
        errors.push(`Missing or unsupported origin declaration in ${file}.js`);
      }
      for (const match of matches) {
        const line = source.slice(0, match.index).split('\n').length;
        register(`${file}.js:${line}`, match[1], match[2]);
      }
    }

    const outlet = interiors.match(/origin\s*:\s*\[\s*(\d+)\s*\+\s*index\s*\*\s*(\d+)\s*,\s*(-?\d+)\s*\]/);
    if (!outlet) errors.push('Cannot determine outlet origin formula');
    else OUTLET_UNITS.forEach((unit, index) => register(unit.id, Number(outlet[1]) + index * Number(outlet[2]), outlet[3]));

    checks.push({
      id: 'interior-origin-collision',
      kind: 'static',
      status: errors.length ? 'fail' : 'pass',
      file: 'src/interiors.js',
      detail: errors.join('; ') || `All ${occupied.size} staging origins are distinct.`
    });
  }

  // 5. Sun angle check
  {
    const tex = read('src/textures.js');
    const mAz = tex.match(/const azimuth = night \? .*? : Math\.PI \* ([\d.]+)/);
    const mEl = tex.match(/const elevation = night \? .*? : Math\.PI \* ([\d.]+)/);
    if (mAz && mEl) {
      const azDeg = Number(mAz[1]) * 180;
      const elDeg = Number(mEl[1]) * 180;
      const isSummerHigh = elDeg > 25;
      checks.push({
        id: 'sun-elevation-nov2019',
        kind: 'static',
        status: isSummerHigh ? 'warn' : 'pass',
        file: 'src/textures.js:1287-1288',
        detail: `Daytime sun azimuth=${azDeg.toFixed(1)}° (from +Z north/+X west), elevation=${elDeg.toFixed(1)}° (${isSummerHigh ? 'too high for early-Nov London; target ~16–20°' : 'consistent with late-autumn sun'}).`
      });
    }
  }

  // 6. BOXPARK interior depth vs exterior
  {
    const mr = read('src/marketRooms.js');
    const bp = mr.match(/boxpark:\s*\{[^}]*width:\s*([\d.]+),\s*depth:\s*([\d.]+)[^}]*rot:\s*([-\w./\s]+)/s);
    const olympic = read('src/olympic2019.js');
    const bpExt = olympic.match(/const bp\s*=\s*\{\s*x0:\s*([\d.]+),\s*x1:\s*([\d.]+),\s*s0:\s*([\d.]+),\s*s1:\s*([\d.]+)/);
    if (bp && bpExt) {
      const intDepth = Number(bp[2]);
      const extSpanX = Number(bpExt[2]) - Number(bpExt[1]);
      const rotated = bp[3].includes('PI / 2');
      const overflow = rotated && intDepth > extSpanX;
      checks.push({
        id: 'boxpark-interior-envelope',
        kind: 'static',
        status: overflow ? 'fail' : 'pass',
        file: 'src/marketRooms.js:20 & src/olympic2019.js',
        detail: overflow
          ? `BOXPARK rotated interior depth (${intDepth} m along world X) exceeds exterior X span (${extSpanX.toFixed(1)} m) by ${(intDepth - extSpanX).toFixed(1)} m.`
          : `BOXPARK interior depth ${intDepth} m fits exterior span ${extSpanX.toFixed(1)} m.`
      });
    }
  }

  return checks;
}

const VIEWS = [
  {id:'pom-paving',motionOnly:true,type:'street',x:0,s:230,yaw:0,pitch:-.42},
  {id:'cloud-deck',motionOnly:true,type:'street',x:0,s:230,yaw:0,pitch:.85,overcast:true},
  {id:'thames-clock',type:'street',x:-11105,s:6820.32,yaw:1.39,pitch:.28,compare:true},
  {id:'fidelity-clock-night',type:'street',x:-11105,s:6820.32,yaw:1.39,pitch:.42,evening:true},
  {id:'fidelity-market',type:'street',x:-13270,s:6220,yaw:Math.PI,pitch:.13,compare:true},
  {id:'fidelity-london-platform',type:'tube',stop:15,yaw:-.52,pitch:.12},
  {id:'fidelity-northwick',type:'teleport',dest:'west-0-0',compare:true},
  {id:'fidelity-regent',type:'teleport',dest:'regent-1',compare:true},
  {id:'thames-eye',type:'street',x:-11125,s:6420,yaw:-1.22,pitch:.24},
  {id:'thames-tower',type:'street',x:-14400,s:6088,yaw:-2.0,pitch:.1,compare:true},
  {id:'thames-snow',type:'street',x:-12790,s:5890,yaw:0,pitch:.23,winter:true},
  {id:'thames-glass',type:'street',x:-14580,s:6051,yaw:Math.PI,pitch:-.5,glass:true},
  {id:'thames-rain',type:'street',x:-14400,s:6088,yaw:-2,pitch:.1,rain:true},
  {id:'thames-night',type:'street',x:-14580,s:6145,yaw:Math.PI,pitch:.22,evening:true},
  ...['felda','scape','raffles'].map(id => ({
    id:'night-'+id, type:'teleport', dest:id+'-court', evening:true
  })),
  { id:'night-boxpark', type:'street', x:4, s:269.7, yaw:Math.PI/2, pitch:.1, evening:true },
  { id:'night-steps', type:'street', x:0, s:0, yaw:0, pitch:.04, evening:true },
  { id:'night-fulton', type:'street', x:0, s:230, yaw:Math.PI/2, pitch:.04, evening:true },
  { id:'night-arena', type:'street', x:86, s:574, yaw:-Math.PI/2, pitch:.04, evening:true },
  { id:'night-outlet', type:'street', x:342, s:662, yaw:-Math.PI/2, pitch:.08, evening:true },
  { id:'wharf', type:'street', x:0,s:4085,yaw:Math.PI,pitch:.24,level:0,compare:true },
  { id:'wharf-landing', type:'street', x:1,s:4070,yaw:Math.PI,pitch:-.55,level:0 },
  { id:'wharf-rain', type:'street', x:0,s:4085,yaw:Math.PI,pitch:.24,level:0,rain:true,groundState:{film:.95,puddles:.7} },
  { id:'wharf-night', type:'street', x:0,s:4085,yaw:Math.PI,pitch:.24,level:0,evening:true },
  { id:'wharf-clocks', type:'street', x:36,s:4055,yaw:Math.PI,pitch:.12,level:0 },
  { id:'wharf-mall', type:'street', x:-40,s:4040,yaw:Math.PI,level:-5,compare:true },
  ...['books','florist','cafe','tailor','deli','opticians','jewellery'].map((trade,i)=>({
    id:'wharf-shop-'+trade,type:'street',x:-40,s:4000+[20,30,0,30,-20,-30,0][i],
    yaw:(i===3||i===6?-1:1)*Math.PI/2,level:-5,noFascia:true,compare:true
  })),
  { id:'wharf-mall-bare', type:'street', x:-40,s:4040,yaw:Math.PI,level:-5,noFascia:true,compare:true },
  { id:'wharf-ramp', type:'street', x:-1.4,s:4061.25,yaw:Math.PI,pitch:-.42,level:-2.5,compare:true },
  { id:'wharf-ramp-up', type:'street', x:1.4,s:4061.25,yaw:0,pitch:.32,level:-2.5,evening:true },
  { id:'wharf-mall-rain', type:'street', x:-40,s:4040,yaw:Math.PI,level:-5,rain:true,noFascia:true,compare:true },
  { id:'outlet-front',type:'street',x:382.5,s:659,yaw:0,pitch:.22,compare:true },
  { id:'night-baker', type:'street', x:84, s:2460, yaw:Math.PI, pitch:.1, evening:true },
  { id:'night-station', type:'street', x:6, s:2550, yaw:Math.PI-.39, pitch:.1, evening:true },
  { id: 'bollard-pair', label: 'Olympic Way crossing bollard pair', type: 'street', x: 15.7, s: 227, yaw: Math.PI, pitch: -.18 },
  { id: 'asset-trial', label: 'Two generated figures at Baker Street', type: 'street', x: -47, s: 2550, yaw: Math.PI, pitch: -.08 },
  { id: 'marylebone', label: 'Tussauds and former planetarium', type: 'street', x: -40, s: 2589, yaw: Math.PI+0.46, pitch: 0.2 },
  { id: 'holmes', label: 'Station forecourt', type: 'street', x: 6, s: 2550, yaw: Math.PI-0.39, pitch: 0.12 },
  { id: 'museum', label: '221B Baker Street', type: 'street', x: 83, s: 2393, yaw: Math.PI/2, pitch: 0.26 },
  { id:'gate',type:'street',x:56,s:2300,yaw:-2.75,pitch:.055,compare:true },
  { id:'bridge',type:'street',x:8,s:2293,yaw:-2.25,pitch:.10,compare:true },
  { id:'park-birds',type:'street',x:-11.35,s:2278.35,yaw:-.26,pitch:-.36,compare:true },
  { id:'park-swan',type:'street',x:-90,s:2358,yaw:.18,pitch:-.31,compare:true },
  { id:'park-bank',type:'street',x:-83,s:2352,yaw:.7,pitch:-.22,compare:true },
  { id:'lake',type:'street',x:-84,s:2336,yaw:.78,pitch:.07 },
  { id:'roses',type:'street',x:-325,s:1995,yaw:-1.45,pitch:.1 },
  { id:'terrace',type:'street',x:92,s:2245,yaw:2.13,pitch:.2 },
  { id:'york',type:'street',x:-277,s:2359,yaw:0,pitch:.04 },
  { id:'park-rain',type:'street',x:-13,s:2275,yaw:2.5,pitch:.14,rain:true },
  { id:'park-snow',type:'street',x:8,s:2293,yaw:-2.25,pitch:.1,winter:true,evening:true },
  { id: 'park', label: 'Park approach', type: 'street', x: 74, s: 2398, yaw: Math.PI, pitch: 0.09 },
  { id: 'm35', label: 'M35 ramp', type: 'street', x: -24, s: 2584, yaw: 0, pitch: 0.19 },
  { id: 'escape', label: 'Westminster east stair', type: 'street', x: -61, s: 2572, yaw: -0.46, pitch: 0.36 },
  { id: 'campus', label: '35 Marylebone Road', type: 'street', x: -24, s: 2555, yaw: 0, pitch: 0.22 },
  { id: 'traffic-car', label: 'Parked UK car and Marylebone traffic', type: 'street', x: -38, s: 2586, yaw: 2.42, pitch: 0.04 },
  { id: 'street-posters', label: 'Marylebone street posters', type: 'street', x: -45, s: 2584, yaw: 0, pitch: 0.02 },
  { id: 'station-front',type:'street',x:0,s:30,yaw:Math.PI,pitch:.16,compare:true },
  { id: 'station-hall',type:'teleport',dest:'station-interior',compare:true },
  { id: 'north-end',type:'street',x:-12,s:27,yaw:-.96,pitch:.08 },
  { id: 'felda-exterior',type:'street',x:-152,s:145,yaw:.91,pitch:.22 },
  { id: 'scape-exterior',type:'street',x:-121,s:236,yaw:2.55,pitch:.22 },
  { id: 'arena-square',type:'street',x:106,s:575,yaw:1.75,pitch:.11 },
  { id: 'stadium-front',type:'street',x:0,s:553,yaw:0,pitch:.27 },
  { id: 'stadium-gate',type:'street',x:0,s:638,yaw:0,pitch:.13 },
  { id: 'felda-lobby',type:'teleport',dest:'felda-reception' },
  { id: 'scape-lobby',type:'teleport',dest:'scape-reception' },
  { id: 'raffles-lobby',type:'teleport',dest:'raffles-reception' },
  { id: 'felda-court',type:'teleport',dest:'felda-court' },
  { id: 'scape-court',type:'teleport',dest:'scape-court' },
  { id: 'raffles-hub',type:'teleport',dest:'raffles-block-a',pose:[0,1.3,1,.05] },
  { id: 'felda-kitchen',type:'teleport',dest:'felda-ensuite',pose:[10.8,-.8,.36,.08] },
  { id: 'roommate',type:'teleport',dest:'felda-ensuite',pose:[1.85,1.9,.26,-.12] },
  ...['dry','after-rain','after-snow'].map((id,i)=>({
    id,type:'street',x:3,s:58,yaw:0,pitch:-.32,groundState:[
      0,{film:.89,puddles:.63},{snow:.46,ice:.14,film:.08}
    ][i]
  })),
  { id: 'snow-day',type:'street',x:3,s:58,yaw:0,pitch:-.19,winter:true,compare:true },
  { id: 'snow-road',type:'street',x:-114,s:232,yaw:2.4,pitch:.09,winter:true },
  { id: 'snow-baker',type:'street',x:6,s:2550,yaw:Math.PI-.39,pitch:.1,winter:true,evening:true },
  { id: 'o2', type:'teleport', dest:'greenwich' },
  { id: 'o2-stage', type:'teleport', dest:'greenwich', pose:[0,140,0,-.08] },
  { id: 'pitch', type:'teleport', dest:'stadium-pitch' },
  { id: 'felda-common', type:'teleport', dest:'felda-common', pose:[.2,1,-.54,.12] },
  { id: 'post-room', type:'teleport', dest:'felda-common', pose:[-2.6,9.3,-.67,.04] },
  { id: 'scape-games', type:'teleport', dest:'scape-common' },
  { id: 'scape-cinema', type:'teleport', dest:'scape-common', pose:[0,7.6,0,.03] },
  { id: 'winter', type:'street', x:0, s:0, yaw:0, pitch:.04, evening:true, winter:true },
  { id: 'felda-hall', type:'teleport', dest:'felda-ensuite', pose:[-.7,-.94,1.52,.04] },
  { id: 'raffles-kitchen', type:'teleport', dest:'raffles-bronze-ensuite', pose:[10.8,-.8,.36,.08] },
  { id: '01-station-landing-day', label: 'Station landing (day)', type: 'street', x: 0, s: 0, yaw: 0, pitch: 0.04, evening: false, compare: true },
  { id: '02-olympic-way-mid-day', label: 'Olympic Way mid (day)', type: 'street', x: 0, s: 230, yaw: 0, pitch: 0.05, evening: false, compare: true },
  { id: '03-olympic-way-mid-evening', label: 'Olympic Way mid (evening)', type: 'street', x: 0, s: 230, yaw: 0, pitch: 0.05, evening: true, compare: true },
  { id: '04-boxpark-exterior', label: 'BOXPARK Wembley exterior', type: 'street', x: 4, s: 269.7, yaw: Math.PI / 2, pitch: 0.08, evening: false },
  { id: '05-novotel-butlers', label: 'Novotel & Butlers frontage', type: 'street', x: -8, s: 205, yaw: -Math.PI / 2, pitch: 0.06, evening: false },
  { id: '06-civic-sainsburys', label: 'Civic Centre & Sainsbury’s', type: 'street', x: 64, s: 426, yaw: Math.PI / 2, pitch: 0.06, evening: false },
  { id: '07-raffles-exit-left', label: 'Raffles exit looking left (west → Quadrant Ct)', type: 'street', x: 293, s: 576, yaw: Math.PI / 2, pitch: 0.02, evening: false },
  { id: '08-raffles-exit-right', label: 'Raffles exit looking right (east → Béton)', type: 'street', x: 293, s: 576, yaw: -Math.PI / 2, pitch: 0.02, evening: false },
  { id: '09-beton-tesco', label: 'Béton / Tesco Express (post-2019)', type: 'street', x: 146, s: 602, yaw: 0.45, pitch: 0.04, evening: false },
  { id: '10-ldo-row', label: 'London Designer Outlet row', type: 'street', x: 215, s: 576, yaw: 0, pitch: 0.05, evening: false },
  { id: '11-boxpark-interior', label: 'BOXPARK interior', type: 'teleport', dest: 'boxpark-interior', evening: false },
  { id: '12-raffles-court', label: 'Raffles House courtyard', type: 'teleport', dest: 'raffles-court', evening: false },
  { id: 'foyer', type:'teleport', dest:'westminster-interior', pose:[0,8,0,.07] },
  { id: 'garden', type:'teleport', dest:'campus-platform-interior', pose:[5.8,18.3,-.4,.15] },
  { id: 'campus-winter', type:'teleport', dest:'campus-platform-interior', pose:[3,22,-.63,.09], evening:true, winter:true },
  { id: 'm35-winter', type:'street', x:-24,s:2584,yaw:.25,pitch:.16,evening:true,winter:true },
  { id: 'campus-model', type:'teleport', dest:'westminster-interior', pose:[7.55,4.5,.36,-.17] },
  { id: 'campus-robot', type:'teleport', dest:'campus-p1-interior', pose:[9.5,11.3,0,.04] },
  { id: 'campus-print', type:'teleport', dest:'campus-p1-interior', pose:[-9,21,-.57,-.2] },
  { id: 'campus-library', type:'teleport', dest:'campus-1-interior', pose:[-2.3,23.5,-1.47,-.08] },
  { id: 'campus-cafe', type:'teleport', dest:'campus-2-interior', pose:[8.35,18.8,0,-.12] },
  { id: 'campus-teaching', type:'teleport', dest:'campus-3-interior', pose:[1.2,7.8,1.48,-.08] },
  { id: 'campus-stairs-up', type:'teleport', dest:'campus-1-interior', pose:[1.2,2,Math.PI/2,.04] },
  { id: 'campus-stairs-down', type:'teleport', dest:'campus-2-interior', pose:[-4.1,2,-Math.PI/2,-.53] },
  { id: 'campus-lecture-entry', type:'teleport', dest:'campus-3-interior', pose:[0,26,0,.03] },
  { id: 'campus-lecture', type:'teleport', dest:'campus-3-interior', pose:[0,32.4,0,-.08] },
  // District route and interior audit views (campus 1F-3F, arena, outlet, cinema).
  { id: 'arena-foyer', label: 'SSE Arena foyer (estimated)', type:'teleport', dest:'wembley-arena-interior', pose:[0,3,0,.02] },
  { id: 'arena-bowl', label: 'SSE Arena auditorium (estimated)', type:'teleport', dest:'wembley-arena-interior', room:'wembley-arena-bowl', pose:[0,4,0,.06] },
  { id: 'outlet-arcade', label: 'LDO ground arcade (estimated)', type:'teleport', dest:'outlet-arcade-interior', pose:[0,10,0,.02] },
  { id: 'outlet-gallery', label: 'LDO upper gallery (estimated)', type:'teleport', dest:'outlet-arcade-interior', room:'outlet-gallery', pose:[0,9,0,.02] },
  { id: 'outlet-dining', label: 'LDO dining terrace (estimated)', type:'teleport', dest:'outlet-arcade-interior', room:'outlet-dining', pose:[0,12,0,.02] },
  { id: 'outlet-cinema-lobby', label: 'LDO Level 4 cinema lobby & concessions (estimated)', type:'teleport', dest:'outlet-arcade-interior', room:'outlet-cinema-lobby', pose:[0,8,0,.02] },
  { id: 'outlet-cinema', label: 'LDO Level 4 cinema auditorium (estimated)', type:'teleport', dest:'outlet-arcade-interior', room:'outlet-cinema', pose:[0,3.5,0,.04] },
  { id: 'studio', type:'teleport', dest:'westminster-studio-interior', pose:[0,1.8,-.25,.17], compare:true },
  { id: 'lab', type:'teleport', dest:'westminster-studio-interior', pose:[15,5,.82,-.06] },
  { id: 'gallery', type:'teleport', dest:'westminster-studio-interior', pose:[-10.2,12.5,1.94,-.24,3.6] },
  { id: 'p3', type:'teleport', dest:'ambika-interior', pose:[0,3,.04,.16], compare:true },
  { id: '13-tube-platform', label: 'Tube platform', type: 'tube', mode: 'platform', compare: true },
  { id: '14-tube-carriage', type: 'tube', mode: 'carriage' },
  { id:'s8', type:'tube', met:true, mode:'carriage' },
  { id:'finchley', type:'tube', stop:6 },
  { id:'interchange', type:'tube', mode:'challenge' },
  { id:'depot', type:'tube', stop:1, yaw:1.55, pitch:.1 },
  { id:'baker-met', type:'tube', stop:9, met:true, compare:true },
  { id:'baker-jub', type:'tube', stop:9, compare:true },
  { id:'baker-arrival', type:'tube', stop:9, arrival:true, yaw:1.15, pitch:.14 },
  { id:'swiss', type:'tube', stop:7, yaw:-.41, pitch:.19 },
  { id:'westminster-jub', type:'tube', stop:12, yaw:-.52, pitch:.12 },
  { id:'canary-wharf-jub', type:'tube', stop:18, yaw:-.48, pitch:.14 },
  { id:'north-greenwich-jub', type:'tube', stop:19, yaw:-.5, pitch:.14 },
  { id:'o2-station', type:'teleport', dest:'greenwich', pose:[0,6,-1.12,.12] },
  { id:'vaults', type:'tube', stop:9, mode:'heritage' },
  { id:'escalators', type:'tube', stop:9, mode:'exit' }
];

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.out, { recursive: true });

  const staticChecks = runStaticChecks();
  if(process.argv.includes('--static-only')){
    const failed=staticChecks.filter(c=>c.status==='fail');
    console.log(`${staticChecks.length} static checks`,failed);
    if(failed.length)process.exitCode=1;
    return;
  }
  const chromePath = findChrome(opts.chrome);
  const { server, url } = await startStaticServer(ROOT);
  const browser = await launchBrowser(chromePath, opts.width, opts.height, opts.metal);
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    const { cdp } = browser;
    cdp.timeoutMs = opts.timeoutMs;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: opts.width,
      height: opts.height,
      deviceScaleFactor: 1,
      mobile: false
    });

    cdp.on('Runtime.consoleAPICalled', (p) => {
      const text = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      if (p.type === 'error') {
        consoleErrors.push(text);
        console.error(`[browser:error] ${text}`);
      } else if (p.type === 'warning') {
        console.error(`[browser:warn] ${text}`);
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      const text = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Unknown exception';
      pageErrors.push(text);
      console.error(`[browser:exception] ${text}`);
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry?.level === 'error') {
        const text = `[log] ${p.entry.text}`;
        consoleErrors.push(text);
        console.error(`[browser:log-error] ${text}`);
      }
    });
    cdp.on('Network.loadingFailed', (p) => {
      failedRequests.push({ url: p.requestId, errorText: p.errorText, type: p.type });
    });
    cdp.on('Network.responseReceived', (p) => {
      const { response } = p;
      if (response.status === 404 || response.status >= 500) {
        console.error(`[PROBE NET ${response.status}] ${response.url} type=${response.resourceType}`);
      }
    });

    // Keep comparisons local and deterministic. No remote media is required
    // for the built-in Web Audio ambience, announcements or movement sounds.
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `
      const mediaSrc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');
      Object.defineProperty(HTMLMediaElement.prototype,'src',{ ...mediaSrc, set(src) {
        const url = new URL(src, location.href);
        if (url.protocol.startsWith('http') && url.origin !== location.origin) return;
        mediaSrc.set.call(this,src);
      } });
    ` });
    if (opts.touch) await cdp.send('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:5});
    // quickstart skips the load screen's spawn set-up with its default pick, so
    // the harness measures the same world without a hand on the controls.
    const query = new URLSearchParams({ quickstart: '1' });
    if (opts.backend) query.set('backend', opts.backend);
    await cdp.send('Page.navigate', { url: `${url}?${query}` });

    // Wait for game scene initialization
    const bootStart = Date.now();
    let ready = false;
    while (Date.now() - bootStart < opts.timeoutMs) {
      try {
        ready = await cdp.eval(`Boolean(window.game && window.game.scene && window.game.scene.interiors && window.game.scene.tube)`, 5000);
        if (ready || pageErrors.length) break;
      } catch (e) {
        if (pageErrors.length > 0) break;
      }
      await new Promise(r => setTimeout(r, 300));
    }
    if (!ready) {
      throw new Error(
        `Timed out waiting for window.game after ${opts.timeoutMs} ms\n` +
        `Console errors (${consoleErrors.length}): ${JSON.stringify(consoleErrors.slice(0, 10))}\n` +
        `Page errors (${pageErrors.length}): ${JSON.stringify(pageErrors.slice(0, 10))}\n` +
        `Failed requests (${failedRequests.length}): ${JSON.stringify(failedRequests.slice(0, 10))}`
      );
    }
    const bootMs = Date.now() - bootStart;

    // Install multi-pass renderer.info accumulator inside page (does not modify repo).
    await cdp.eval(`(() => {
      const g = window.game;
      const r = g.renderer;
      const origRender = r.render.bind(r);
      const onError = r.debug.onShaderError;
      let compilationFailed = g._shaderError;
      r.debug.onShaderError = (...args) => { compilationFailed = true; onError?.(...args); };
      const origAutoReset = r.info.autoReset;
      window.__verify = {
        framePasses: 0,
        captureNext: false,
        setRenderMode(mode) {
          // SceneManager.run() closes over "const post = this.postfx" at startup,
          // so toggle its live _shaderError gate to actually bypass postfx.
          g._shaderError = mode === 'forward';
          if (mode === 'forward') {
            r.toneMappingExposure = 1;
          }
          g.postfx?.reset();
        },
        waitFrames(n = 3) {
          return new Promise(resolve => {
            let count = 0;
            function tick() {
              if (++count >= n) resolve(true);
              else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });
        },
        measureFrame() {
          return new Promise(resolve => {
            let t0;
            const groups = {};
            const draw = r.renderBufferDirect;
            if (${!!opts.profile} && draw) {
              r.renderBufferDirect = function(camera, scene, geo, mat, object, group) {
                if (!window.__verify.captureNext) return draw.call(this,camera,scene,geo,mat,object,group);
                let root=object;
                while (root.parent && !root.parent.isScene) root=root.parent;
                const tag = root.name || object.name || mat.name || mat.map?.name ||
                  (root === object ? (object.isInstancedMesh ? 'Instances' : 'Mesh') : 'Group '+root.id);
                const key = (camera === g.camera ? '' : camera.isOrthographicCamera ? 'Other or shadows · ' : 'Other · ')+tag;
                const bucket = groups[key] ??= {calls:0,triangles:0};
                const before=r.info.render.triangles;
                draw.call(this,camera,scene,geo,mat,object,group);
                bucket.calls++;
                bucket.triangles += r.info.render.triangles - before;
              };
            }
            window.__verify.framePasses = 0;
            requestAnimationFrame(() => {
              t0 = performance.now();
              r.info.autoReset = false;
              r.info.reset();
              window.__verify.captureNext = true;
              requestAnimationFrame(() => {
                const t1 = performance.now();
                window.__verify.captureNext = false;
                r.info.autoReset = origAutoReset;
                r.renderBufferDirect = draw;
                const sz = g._drawSize ? r.getDrawingBufferSize(g._drawSize) : { x: r.domElement.width, y: r.domElement.height };
                resolve({
                  profile: ${!!opts.profile} ? groups : undefined,
                  frameMs: +(t1 - t0).toFixed(2),
                  calls: r.info.render.drawCalls ?? r.info.render.calls,
                  triangles: r.info.render.triangles,
                  lines: r.info.render.lines,
                  points: r.info.render.points,
                  passes: window.__verify.framePasses,
                  drawW: sz.x, drawH: sz.y,
                  geometries: r.info.memory.geometries,
                  textures: r.info.memory.textures,
                  programs: r.info.programs?.length ?? r.info.memory.programs ?? 0,
                  shaderError: compilationFailed,
                  postfxActive: !!g.postfx && !g._shaderError
                });
              });
            });
          });
        }
      };
      // Count all renderer invocations between consecutive animation frames,
      // including optional bloom and resolve passes.
      r.render = function(...args) {
        if (window.__verify.captureNext) window.__verify.framePasses++;
        return origRender(...args);
      };
      return true;
    })()`, opts.timeoutMs);

    const journeyChecks = opts.journey ? await playJourney(cdp, opts) : [];
    // Runtime geometry & state checks
    const runtimeChecks = await cdp.eval(`(async () => {
      const checks = [];
      const g = window.game;
      const s = g.scene;
      s.root.updateMatrixWorld(true);

      // 1. Shader errors
      checks.push({
        id: 'webgl-shader-error',
        kind: 'runtime',
        status: g._shaderError ? 'fail' : 'pass',
        detail: g._shaderError ? 'renderer.debug.onShaderError fired; composite fell back to direct render.' : 'Zero shader compilation/link errors.'
      });

      const pavingScan=s.world.surfaces.materials.paving.map;
      const mipLevels=pavingScan.mipmaps.length;
      const complete=pavingScan.isCompressedTexture &&
        mipLevels===1+Math.floor(Math.log2(pavingScan.image.width));
      checks.push({id:'city-paving-mips',kind:'runtime',status:complete?'pass':'warn',
        detail:complete?'Local KTX2 paving has a complete mip chain.':'Paving fallback active or missing mip levels.'});

      // 2. Non-finite transforms across scene graph & InstancedMeshes
      let badTransforms = 0;
      const badNames = [];
      s.root.traverse(obj => {
        const m = obj.matrixWorld?.elements;
        if (m && Array.from(m).some(v => !Number.isFinite(v))) {
          badTransforms++;
          if (badNames.length < 8) badNames.push(obj.name || obj.type);
        }
        if (obj.isInstancedMesh && obj.instanceMatrix?.array) {
          const arr = obj.instanceMatrix.array;
          for (let i = 0; i < obj.count * 16; i++) {
            if (!Number.isFinite(arr[i])) {
              badTransforms++;
              if (badNames.length < 8) badNames.push(\`\${obj.name || 'InstancedMesh'}[i=\${Math.floor(i/16)}]\`);
              break;
            }
          }
        }
      });
      checks.push({
        id: 'finite-world-transforms',
        kind: 'runtime',
        status: badTransforms === 0 ? 'pass' : 'fail',
        detail: badTransforms === 0
          ? 'All scene-graph and InstancedMesh transforms are finite.'
          : \`Found \${badTransforms} non-finite transform(s): \${badNames.join(', ')}\`
      });

      // 3. Station stairs ground continuity (s = -2..20)
      let maxJump = 0, jumpAt = null, prevY = s.groundAt(0, -2);
      for (let z = -1.75; z <= 20; z += 0.25) {
        const y = s.groundAt(0, z);
        const jump = Math.abs(y - prevY);
        if (jump > maxJump) { maxJump = jump; jumpAt = z; }
        prevY = y;
      }
      checks.push({
        id: 'station-stairs-continuity',
        kind: 'runtime',
        status: maxJump <= 0.35 ? 'pass' : 'fail',
        detail: \`Max step height delta on station stairs (0.25 m sample) = \${maxJump.toFixed(3)} m at s=\${jumpAt}.\`,
      });

      // 4. Substantial wall AABB overlap check (skipping tiny pole/trim overlaps)
      const walls = s.walls || [];
      const overlaps = [];
      for (let i = 0; i < walls.length; i++) {
        const [ax0, ax1, as0, as1] = walls[i];
        const aArea = (ax1 - ax0) * (as1 - as0);
        if (aArea < 4) continue;
        for (let j = i + 1; j < walls.length; j++) {
          const [bx0, bx1, bs0, bs1] = walls[j];
          const bArea = (bx1 - bx0) * (bs1 - bs0);
          if (bArea < 4) continue;
          const ox = Math.min(ax1, bx1) - Math.max(ax0, bx0);
          const os = Math.min(as1, bs1) - Math.max(as0, bs0);
          if (ox > 0.5 && os > 0.5) {
            overlaps.push({ i, j, overlapX: +ox.toFixed(2), overlapS: +os.toFixed(2), area: +(ox * os).toFixed(1) });
          }
        }
      }
      checks.push({
        id: 'wall-aabb-overlaps',
        kind: 'runtime',
        status: overlaps.length === 0 ? 'pass' : 'warn',
        detail: overlaps.length === 0
          ? \`Checked \${walls.length} wall AABBs; zero major (>0.5 m) overlaps.\`
          : \`Found \${overlaps.length} wall AABB overlap(s) >0.5 m: \${overlaps.slice(0, 5).map(o => \`(\${o.overlapX}×\${o.overlapS}m)\`).join(', ')}\`,
        data: overlaps.slice(0, 20)
      });

      // 5. Night furniture-shadow leak after exiting a room
      let shadowLeak = null;
      if (s.furniture?.shadows) {
        s.setEvening(true);
        s.teleportTo('boxpark-interior', s.teleport.destination('boxpark-interior'));
        s.leaveBuilding();
        s.update(0.016);
        shadowLeak = s.furniture.shadows.visible === true;
        s.setEvening(false);
        s.teleportTo('street-station', s.teleport.destination('street-station'));
        checks.push({
          id: 'night-furniture-shadow-leak',
          kind: 'runtime',
          status: shadowLeak ? 'fail' : 'pass',
          detail: shadowLeak
            ? 'furniture.shadows.visible flipped back to true after exiting BOXPARK at night.'
            : 'furniture.shadows remained hidden after exiting BOXPARK at night.'
        });
      }

      // 6. Tube platform lighting isolation & sign attachment
      s.s = 0;
      s.tube.update(0, 0, 0);
      s.tube.act(0);
      s.update(0.016);
      const sunLights = [];
      s.root.traverse(o => { if (o.isDirectionalLight) sunLights.push({ visible: o.visible, intensity: o.intensity }); });
      const platformHasSun = sunLights.some(l => l.visible && l.intensity > 0.1);
      const platformHasFog = !!s.root.fog;
      let tubeSigns = 0;
      if (s.tube.world) {
        s.tube.world.traverse(o => { if (o.isMesh && o.geometry?.type === 'PlaneGeometry') tubeSigns++; });
      }
      checks.push({
        id: 'tube-platform-lighting-isolated',
        kind: 'runtime',
        status: (platformHasSun || platformHasFog) ? 'fail' : 'pass',
        detail: \`On Tube platform: directionalSunVisible=\${platformHasSun}, sceneFogActive=\${platformHasFog}.\`
      });
      checks.push({
        id: 'tube-runtime-signs-attached',
        kind: 'runtime',
        status: tubeSigns > 5 ? 'pass' : 'fail',
        detail: \`Found \${tubeSigns} PlaneGeometry sign/window mesh(es) under Tube world (expected >5 for station roundels, boards & adverts).\`
      });
      s.tube.exitToStreet();
      s.teleportTo('street-station', s.teleport.destination('street-station'));

      const check = (id, passed, detail) => checks.push({
        id, kind: 'runtime', status: passed ? 'pass' : 'fail', detail
      });
      const lamps = s.furniture.lamps;
      const pool = s.root.children.filter(o => o.name==='street-lantern');
      const spill = s.root.getObjectByName('night-pavement-spill');
      const routes = [[0,0],[0,230],[85,574],[0,624],[384,663],[84,2460],[18,2540]];
      check('night-route-coverage', routes.every(([x,z]) =>
        lamps.some(([a,b]) => Math.hypot(a-x,b-z)<21)),
        lamps.length+' fixed lamps across Wembley and Marylebone');
      s.setEvening(true);
      s.update(.016);
      check('night-street-lights', spill?.parent.visible && pool.some(l => l.intensity>0),
        'Station landing has active pavement spill and real-time lighting.');
      s.setEvening(false);
      s.update(.016);
      check('day-street-lights', !spill?.parent.visible && pool.every(l => l.intensity===0),
        'Street lighting turns off in daylight.');
      const groundWeather = s.world.groundWeather;
      const beforeWeather = groundWeather.snapshot();
      const savedForecast = s.weatherIndex;
      const savedSeason = s.festive.enabled;
      const originalSeason = s.season;
      for(let n=0;n<4 && s.season!=='christmas';n++)s.cycleSeason();
      const winterOn = s.festive.enabled && s.festiveButton.getAttribute('aria-pressed')==='true';
      s.cycleWeather();
      const staysOn = s.festive.enabled;
      s.cycleSeason();
      check('winter-switch',winterOn && staysOn && !s.festive.enabled,
        'Christmas enables all decorations, changing the forecast keeps them, leaving winter clears them.');
      for(let n=0;n<4 && s.season!==originalSeason;n++)s.cycleSeason();
      s.weatherIndex = savedForecast; s.weatherLabel(); s.setFestive(savedSeason);
      const simulate = (index, place, seconds) => {
        s.weatherIndex = (index + 4) % 5;
        s.cycleWeather();
        s.world.updateLighting(seconds, place);
        return groundWeather.snapshot();
      };
      s.world.restoreWeatherCoverage(0);
      const rainfall = simulate(2, 'street', 60);
      const shelter = simulate(0, 'lobby', 8);
      check('persistent-rain', rainfall.film > .9 && shelter.film < rainfall.film &&
        shelter.puddles > rainfall.puddles * .8, JSON.stringify(shelter));
      const snowfall = simulate(4, 'street', 60);
      const thaw = simulate(0, 'street', 8);
      check('persistent-snow', snowfall.snow > .4 && snowfall.snow < .55 &&
        thaw.snow < snowfall.snow && thaw.snow > .43 && groundWeather.slip > .2, JSON.stringify(thaw));
      simulate(savedForecast, 'street', 0);
      s.setFestive(savedSeason);
      s.world.restoreWeatherCoverage(beforeWeather);
      const flights = Array.from({length: 199}, (_, i) => 574 + (i + 1) / 4);
      check('olympic-steps', flights.every(t => !s.allowed(0,t) && s.allowed(-5.5,t) && s.allowed(5.5,t)),
        'Centre blocked and both stair lanes clear at 25 cm intervals.');
      const map = s.localMap;
      map.update(0, 560, 0);
      map.selectDestination('podium');
      const path = map.route.points;
      const clear = path.slice(1).every((end, i) => {
        const start = path[i], dx = end.x - start.x, ds = end.s - start.s;
        const steps = Math.ceil(Math.hypot(dx, ds) * 4);
        for (let j = 1; j <= steps; j++) {
          if (!s.allowed(start.x + dx*j/steps, start.s + ds*j/steps)) return false;
        }
        return true;
      });
      check('podium-route', clear && path.at(-1)?.s === 626, JSON.stringify(path));
      const route=[[0,0],[0,21],[-7,21],[-7,44],[-42,45],[-92,77],[-117,109],[-137,138],[-144,149],[-144,155],[-139.7,155],[-144,155],[-151,171],[-149,190],[-149,234],[-113.3,231],[-113.3,225]];
      const obstructions=[];
      route.slice(1).forEach(([x,z],i)=>{
        const [u,v]=route[i], steps=Math.ceil(Math.hypot(u-x,v-z)*4);
        for(let j=1;j<=steps;j++){
          const a=u+(x-u)*j/steps,b=v+(z-v)*j/steps;
          if(!s.allowed(a,b)){obstructions.push([a,b]);break;}
        }
      });
      check('residence-route',!obstructions.length,JSON.stringify(obstructions));
      for(const flat of ['felda-ensuite','raffles-bronze-ensuite']){
        s.teleportTo(flat);
        const I=s.interiors;
        const leaf=I.active.doors.find(d=>d.name.endsWith('-A')&&d.name.startsWith('fire-door'));
        const doorX=leaf.hingeX+leaf.dirX*leaf.width/2;
        I.walkSuite(doorX-I.x,0);
        I.walkSuite(0,-.9-I.s);
        const hall=I.currentZone.includes('Hallway');
        s.interact();
        I.active.updateDoors?.(.4);
        const shut=!leaf.open&&I.activeId===flat;
        s.interact();
        I.active.updateDoors?.(.4);
        I.walkSuite(I.active.spec.bounds.maxX-4-I.x,0);
        check(flat+'-route',hall&&shut&&leaf.open&&I.currentZone.includes('Kitchen'),I.currentZone);
      }
      s.teleportTo('greenwich');
      s.interiors.walkRoom(0,148);
      check('arena-entrance',s.interiors.s>149,'Walk through the entrance and avenue to the floor.');
      s.teleportTo('street-stadium');
      s.s=655;
      s.interact();
      const pitchVisit=s.s>750&&s.y<0&&s.allowed(s.x,s.s);
      s.interact();
      check('pitch-return',pitchVisit&&s.s===626,'Pitch and stadium podium in both directions.');
      s.teleportTo('street-station');
      const streetPosters=s.root.getObjectByName('Street posters and advertising');
      check('street-posters',streetPosters?.children.length>=10,
        'Original framed campaigns are present at Wembley and Marylebone.');
      const parked=s.traffic.items.find(car=>car.parked&&car.s<100);
      let triangles=0;
      parked.group.traverse(object=>{if(object.isMesh){const geometry=object.geometry;triangles+=geometry.index?geometry.index.count/3:geometry.attributes.position.count/3;}});
      s.x=parked.x;s.s=parked.s;s.y=s.groundAt(s.x,s.s);
      s.tube.update(0,0,0);
      const offered=s.tube.actions[0].hidden===false;
      const mounted=s.toggleCar(),start=s.traffic.x;
      s.tube.act(0); // A key press can precede the next HUD refresh.
      const driving=s.tube.mode==='street' && s.traffic.mounted;
      if(!driving) s.tube.exitToStreet();
      s.tube.update(0,0,0);
      check('car-blocks-tube',offered && driving && s.tube.actions[0].hidden,
        'Bridge Road drivers must leave the car before entering the Tube.');
      s.traffic.update(1,1,0,0,{x:s.x,s:s.s,car:true});
      const moved=s.traffic.x>start+.2;
      const left=s.toggleCar();
      check('drivable-uk-car',mounted&&moved&&left&&!s.traffic.mounted&&triangles>5000,
        'Parked car mounted, moved '+(s.traffic.items[0].x-start).toFixed(2)+' m, dismounted; '+Math.round(triangles)+' model triangles.');
      s.teleportTo('street-station');
      map.update(18,2544,0);
      const failures = [];
      const stops = map.destinations;
      if (map.zone && stops.length === 13) {
        const banks=[{id:'east-bank',x:-24,s:2278},{id:'west-bank',x:3,s:2278},{id:'york-bank',x:-303,s:2383}];
        for (const from of [...stops,...banks]) {
          map.update(from.x, from.s, 0);
          for (const to of stops) {
            map.selectDestination(to.id);
            if(!map.route){failures.push([from.id,to.id,'missing route']);continue;}
            const points = map.route.points;
            for (let i = 1; i < points.length; i++) {
              const a = points[i-1], b = points[i];
              const n = Math.max(1, Math.ceil(Math.hypot(b.x-a.x,b.s-a.s)*4));
              let previousY = s.groundAt(a.x,a.s);
              for (let j = 0; j <= n; j++) {
                const x = a.x+(b.x-a.x)*j/n, z = a.s+(b.s-a.s)*j/n;
                const y = s.groundAt(x,z);
                if (!s.allowed(x,z) || !Number.isFinite(y) || Math.abs(y)>1 || Math.abs(y-previousY)>.06) {
                  failures.push([from.id,to.id,x,z]);
                  break;
                }
                previousY=y;
              }
            }
          }
        }
      } else failures.push('Missing Zone 1 stops');
      check('marylebone-routes', !failures.length, JSON.stringify(failures.slice(0,5)));
      for(const [id,target,from,to] of [['main-gate',354,'baker-main','park'],['side-gate',278,'baker-west','park'],['main-bridge',464,'baker-main','bridge']]){
        const start=stops.find(p=>p.id===from);
        map.update(start.x,start.s,0);
        map.selectDestination(to);
        const length=map.route.distance;
        check(id,Math.abs(length/target-1)<=.05,length.toFixed(2)+' m');
      }
      check('lake-barrier',!s.allowed(-11,2282)&&s.allowed(-10.5,2277.5)&&s.groundAt(-10.5,2277.5)>.85,'Water blocked, bridge elevated.');
      for(let visit=0;visit<2;visit++){
        s.teleportTo('street-gardens');s.update(0);s.update(0);
        const here=s.allowed(s.x,s.s)&&s.localMap.zone===true&&s.root.getObjectByName('bakerStreetAndWestminsterUni').visible;
        if(!visit){
          const foliage=s.root.getObjectByName('Park foliage detail');
          const water=s.root.getObjectByName('RegentsBoatingLake');
          check('park-foliage',foliage?.isInstancedMesh && foliage.material.alphaTest>0 &&
            foliage.material.map?.isCanvasTexture && foliage.material.vertexColors,
            'Streamed autumn sprays have alpha-cut foliage and per-vertex pigmentation.');
          check('park-basin',water?.material.uniforms.uWaterY.value<0 &&
            s.root.getObjectByName('Regents lake basin')?.isMesh &&
            water.material.uniforms.uWakeParam.value.filter(v=>v.w>0).length===7,
            'Lake sits below the lawn with a sculpted bed and seven active wakes.');
        }
        s.teleportTo('street-station');s.update(0);s.update(0);
        check('park-return-'+visit,here&&!s.root.getObjectByName('bakerStreetAndWestminsterUni').visible,'Garden streaming and Wembley return');
      }
      s.teleportTo('street-baker');
      const entries = stops.filter(stop => stop.type === 'station');
      check('baker-entrances', entries.length === 3 && entries.every(entry => {
        s.x = entry.x; s.s = entry.s; s.tube.update(0,0,0);
        if (s.tube.actions[0].hidden) return false;
        s.tube.act(0);
        const arrived = s.tube.mode === 'platform' && s.tube.back && s.tube.stop > 0;
        s.tube.act(2);
        if (s.tube.mode !== 'exit') return false;
        s.tube.update(5,0,0);
        return arrived && s.tube.mode === 'street' && s.x === 18 && s.s === 2544;
      }), 'All three station approaches offer Tube access.');
      s.teleportTo('street-station',s.teleport.destination('street-station'));
      map.update(0,0,0);
      check('district-switch', !map.zone && !map.destination && !map.route &&
        map.destinations.some(d => d.id === 'podium'), 'Wembley destinations restored without stale routes.');
      s.teleportTo('street-westminster');
      const heights = Array.from({length: 29}, (_, i) => s.groundAt(-24,2589+i/4));
      check('m35-ramp', heights[0] < 0.06 && heights.at(-1) > 0.4 &&
        heights.every((y,i) => s.allowed(-24,2589+i/4) &&
          (!i || (y >= heights[i-1] && y-heights[i-1] < 0.02))), 'Ramp is clear and rises smoothly to foyer level.');
      s.interact();
      const rooms = s.interiors;
      const foyer = rooms.activeId === 'westminster';
      check('m35-threshold', foyer && heights.every((_,i) =>
        rooms.nearDoor(-24,2592+i/4)?.id === 'westminster') &&
        rooms.walkable(0,9.4) && [-1.925,1.925].every(x => !rooms.walkable(x,9.4)),
        'Entrance stays active through the recessed landing. Only the centre gate is open.');
      if (foyer) rooms.walkRoom(0,14);
      if (foyer) {
        const menu=()=>document.querySelector('.level-directory');
        const current=()=>menu()?.querySelector('[aria-current="location"]')?.textContent;
        s.usePublicAccess();
        const groundCurrent=menu()?.querySelectorAll('.level-stop').length===8 && /M35/.test(current());
        Array.from(menu()?.querySelectorAll('button')??[]).find(b=>b.textContent.includes('Computer gallery'))?.click();
        const gallery=rooms.floorY===3.6 && rooms.nearLift?.group==='campus';
        s.usePublicAccess();
        check('campus-directory',groundCurrent && gallery && /Computer gallery/.test(current()),
          'Directory reports the current landing, including the 5F deck.');
        s.levelMenu?.close();
        s.teleportTo('campus-1-interior');
        const crossStairs=(direction,code,button)=>{
          rooms.walkRoom(10*direction,0);
          if(!rooms.nearLift?.stair || rooms.nearLift.code!==code)return false;
          if(button)s.liftButton.click();
          else for(const event of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(event,{code:'KeyE',bubbles:true}));
          if(rooms.campusStop?.code!==code || rooms.nearLift || s.levelMenu)return false;
          rooms.walkRoom(-rooms.x,0);
          return rooms.floorY===0 && rooms.nearLift?.group==='campus';
        };
        const climbed=crossStairs(1,'2F',false) && crossStairs(1,'3F',true);
        rooms.walkRoom(0,34);
        const lecture=rooms.currentZone==='Lecture room' && rooms.s>35.9;
        rooms.walkRoom(0,2-rooms.s);
        const descended=crossStairs(-1,'2F',true) && crossStairs(-1,'1F',false);
        check('campus-stairs-lecture',climbed && lecture && descended,
          'Both stair doors work by key and arrow, the lecture aisle returns to the lifts.');
        s.teleportTo('westminster-interior');rooms.walkRoom(0,14);
      }
      const studio = foyer && s.takeWestminsterLift() && rooms.activeId === 'westminster-studio';
      if (studio) {
        rooms.walkRoom(0,3.7);
        rooms.walkRoom(-10.2,0);
        rooms.walkRoom(0,7);
        const up = rooms.cameraPosition().y === 3.6;
        rooms.walkRoom(6,0);
        rooms.walkRoom(0,-4);
        const guard = rooms.s > 11.5 && rooms.floorY === 3.6;
        rooms.walkRoom(-6,0);
        rooms.walkRoom(0,5.3-rooms.s);
        check('gallery-stairs', up && guard && rooms.floorY === 0 && rooms.s < 5.5,
          JSON.stringify({up,guard,x:rooms.x,s:rooms.s,y:rooms.floorY}));
        rooms.walkRoom(28,0);
        rooms.walkRoom(0,5);
        check('cat-lab', rooms.x>17 && rooms.s>7 && rooms.s<8 && !rooms.walkable(14,9),
          JSON.stringify({x:rooms.x,s:rooms.s,bench:!rooms.walkable(18,9)}));
        rooms.walkRoom(0,5.3-rooms.s);
        rooms.walkRoom(-rooms.x,0);
        rooms.walkRoom(0,-3.7);
      }
      let campusConcrete;
      const returned = studio && s.takeWestminsterLift() && rooms.activeId === 'westminster';
      if (returned) {
        rooms.walkRoom(5.8,0);
        rooms.walkRoom(0,6.2);
        const garden = rooms.inCourtyard && !rooms.walkable(8,23) && !rooms.nearLift;
        rooms.walkRoom(0,-6.2);
        rooms.walkRoom(-9.2,0);
        rooms.walkRoom(0,2);
        check('podium-garden', garden && !rooms.inCourtyard, 'Cross rear threshold and return past planters.');
        const p3 = s.takeWestminsterLift() && rooms.activeId==='ambika';
        if (p3) {
          rooms.active.group.traverse(o=>{ if(o.material?.name==='concrete_floor_02') campusConcrete=o.material; });
          rooms.walkRoom(0,44);
        }
        const aisle = rooms.s>45 && !rooms.walkable(6.5,20) && !rooms.walkable(-6.5,20);
        if (p3) rooms.walkRoom(0,-44);
        check('ambika', p3 && aisle && s.takeWestminsterLift() && rooms.activeId==='westminster',
          'Cross the exhibition, check guarded pits, return to M35.');
      }
      if (rooms.active) s.leaveBuilding();
      check('m35-return', returned && s.allowed(s.x,s.s) && Math.abs(s.x+24)<1,
        'Walk the foyer, take the studio lift both ways and return to the ramp.');
      s.teleportTo('street-station');
      const tube=s.tube;
      const { Raycaster, Vector3 }=await import('three');
      tube.world.updateMatrixWorld(true);
      const deep=tube.layers.jub.getObjectsByProperty('name','Island vault');
      const jle=tube.layers.jub.getObjectsByProperty('name','JLE vault');
      const old=tube.layers.archive.getObjectByName('Fowler barrel vault');
      function overhead(mesh,x,s,height) {
        const ray=new Raycaster(new Vector3(x,1.56,-s),new Vector3(0,1,0));
        const hit=ray.intersectObject(mesh,false)[0];
        return hit && Math.abs(hit.point.y-height)<.06;
      }
      check('tube-vaults',deep.length===10 && jle.length===16 &&
        deep.every(mesh=>[-70,0,70].every(d=>overhead(mesh,mesh.position.x,-mesh.position.z-85+d,6.91))) &&
        jle.every(mesh=>[-70,0,70].every(d=>overhead(mesh,mesh.position.x,-mesh.position.z-85+d,8.0))) &&
        [-40,0,40].every(d=>overhead(old,0,d,9.07)),
        'Single-sided intrados covers every deep (10), JLE (16) and Fowler vault.');
      const embedded=tube.stock.every(({car,doors})=>car.children.filter(o=>o.name.startsWith('Car ')).length===car.userData.count &&
        doors.every(d=>d.leaves.every(leaf=>leaf.mesh.parent===car)));
      check('stock-assemblies',embedded,'Each moving group and all cars belong to the correct train.');

      function depart() {
        tube.act(0);
        tube.update(2,0,0);
        tube.update(.76,0,0);
      }
      function ride(met,back) {
        if (met) {
          s.teleportTo(back?'street-baker':'street-station');
          tube.update(0,0,0); tube.act(0);
          if (tube.met!==met) tube.act(1);
        } else if (back) {
          s.teleportTo('greenwich');
          s.update(0);
          tube.act(0);
        } else {
          s.teleportTo('street-station');
          tube.update(0,0,0); tube.act(0);
          if (tube.met) tube.act(1);
        }
        const names=[tube.stop], expect=met?[0,6,9]:Array.from({length:20},(_,i)=>i);
        if (back) expect.reverse();
        const facing=Math.abs(s.yaw)===.45;
        depart();
        const stock=tube.car.userData;
        const closed=tube.doors.every(door=>door.leaves.every(leaf=>leaf.mesh.position.z===leaf.baseZ));
        s.yaw=0;
        for(let i=0;i<100;i++) tube.update(.04,0,1);
        const limit=met?tube.local>10:tube.local===9;
        for(let i=0;i<22;i++) {
          tube.update(21,0,0);
          if(tube.mode!=='arrived') break;
          names.push(tube.stop);
          if(!tube.continuous) break;
          depart();
        }
        const arrival=tube.currentPlatform;
        tube.act(0); tube.update(2.1,0,0);
        const platform=tube.mode==='platform' && tube.currentPlatform===arrival;
        if(met && !back) {
          tube.act(3); tube.update(.05,0,1);
          if (!tube.layers.archive.visible || tube.car.visible) return false;
          tube.act(3);
        }
        const expectedArrival = met ? (back?2:3) : (back?3:3);
        tube.act(2);
        if(!back) tube.update(5.1,0,0);
        if(back){
          if(s.interiors.activeId!=='station')return false;
          s.interact();
        }
        const arrivedDistrict = back
          ? (!s.interiors.active && s.allowed(s.x,s.s) && s.s===0)
          : met
            ? (!s.interiors.active && s.allowed(s.x,s.s) && s.s===2544)
            : (s.interiors.activeId==='greenwich');
        if (s.interiors.active) s.leaveBuilding();
        return facing && limit && closed && stock.count===(met?8:7) && stock.width===(met?2.92:2.63)
          && names.join()===expect.join() && arrival===expectedArrival
          && platform && tube.mode==='street' && arrivedDistrict;
      }
      for(const met of [true,false]) for(const back of [false,true]) {
        check('tube-'+(met?'met':'jubilee')+(back?'-north':'-south'),ride(met,back),
          'Check boarding, stock, aisle, full service pattern, arrival platform and district exit.');
      }
      // Verify functioning station exits & re-entries across all new districts.
      {
        const {nearbyStation}=await import('./src/tube.js');
        const exitsOk = [
          ...[10,11,16,17].map(idx=>[idx,()=>{
            const x=s.x, s0=s.s;
            if(nearbyStation(s)!==idx)return false;
            for(let deg=0;deg<360;deg+=5){
              const a=deg*Math.PI/180,dx=Math.cos(a),ds=Math.sin(a);
              let clear=true;
              for(let step=1;step<=32;step++){
                const d=step<=16?step:32-step;
                s.x=x+dx*d;s.s=s0+ds*d;
                if(!s.allowed(s.x,s.s) || (step===16 && nearbyStation(s)!==null)){clear=false;break;}
              }
              if(clear){s.x=x;s.s=s0;return nearbyStation(s)===idx;}
            }
            s.x=x;s.s=s0;
            return false;
          }]),
          [12, () => s.x < -10000 && s.allowed(s.x, s.s)], // Westminster
          [13, () => s.x < -10000 && s.allowed(s.x, s.s)], // Waterloo
          [14, () => s.x < -10000 && s.allowed(s.x, s.s)], // Southwark
          [15, () => s.x < -10000 && s.allowed(s.x, s.s)], // London Bridge
          [18, () => s.s === 4051 && s.y === -5 && s.allowed(s.x, s.s)], // Canary Wharf B1
          [19, () => s.interiors.activeId === 'greenwich'] // North Greenwich -> The O2
        ].every(([stopIdx, verifyExit]) => {
          tube.enterAt(stopIdx, { met: false });
          const pedOk = tube.layers.pedDoors.root.visible || stopIdx < 12;
          tube.update(0, 0, 0);
          const pedAfter = stopIdx >= 12 ? tube.layers.pedDoors.root.visible : true;
          tube.act(2);
          tube.update(5.1, 0, 0);
          s.update(0);
          const outOk = tube.mode === 'street' && verifyExit();
          // Re-enter the Tube directly from that station exit!
          tube.act(0);
          const backIn = tube.mode === 'platform' && tube.stop === stopIdx && !tube.met;
          tube.exitToStreet(false);
          if (s.interiors.active) s.leaveBuilding();
          return pedAfter && outOk && backIn;
        });
        check('tube-district-exits', exitsOk,
          'Functioning exits and re-entries at Westminster, Waterloo, Southwark, London Bridge, Canary Wharf and The O2 (North Greenwich).');
      }
      for(const back of [false,true]) {
        tube.enterAt(back?7:0,{met:!back,back});
        depart(); tube.update(19,0,0);
        tube.act(1); tube.update(2.1,0,0);
        const island=tube.x, from=tube.car;
        tube.act(1);
        tube.update(0,0,0);
        const across=tube.stop===6 && tube.met===back && tube.back===back && tube.x===island &&
          from.visible && tube.car.visible && Math.abs(from.position.x-tube.car.position.x)===8 && tube.nextStationIndex===(back?0:7);
        tube.act(1);
        const reverseChange=tube.met!==back && tube.back===back && tube.nextStationIndex===(back?5:9);
        tube.act(1);
        depart(); tube.update(19,0,0);
        check('finchley-'+(back?'north':'south'),across && reverseChange && tube.stop===(back?0:7),
          'Alight, change line across the island and continue in the same direction.');
        tube.exitToStreet();
      }
      s.teleportTo('street-baker');
      const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
      press('KeyT'); press('KeyC'); press('KeyH');
      const keyboard=tube.mode==='heritage' && !tube.met;
      tube.actions[3].click();
      tube.update(0, 0, 0); // Settle the platform camera after leaving the heritage vaults.
      const bounds=tube.info.getBoundingClientRect();
      // Also verify Tube Lounge entertainment, music channel switch, chatter, trivia & poems.
      press('KeyK');
      const loungeOpen = tube.loungeOpen && !tube.loungePanel.hidden;
      const loungeFits = {};
      for (const tab of ['audio', 'chat', 'trivia', 'poems']) {
        tube.life.activeTab = tab;
        tube.renderLounge();
        const rect = tube.loungePanel.querySelector('.tube-lounge-card').getBoundingClientRect();
        loungeFits[tab] = rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
      }
      tube.life.activeTab = 'audio';
      tube.renderLounge();
      const previousChannel = tube.life.channel.id;
      tube.cycleMusic();
      const musicChanged = tube.life.channel.id !== previousChannel &&
        tube.loungePanel.querySelector('[data-channel="' + tube.life.channel.id + '"]')?.classList.contains('is-selected');
      // Let the music announcement caption clear so the conversation caption is observable.
      tube.paCaptionTimer = 0;
      tube.paCaption = '';
      tube.listenConversation();
      const chat = tube.life.currentChat;
      const hadChat = !!chat && !tube.chatter.hidden &&
        tube.chatter.textContent.includes(chat.speaker) && tube.chatter.textContent.includes(chat.text);
      tube.setLoungeOpen(true);
      tube.life.activeTab = 'trivia';
      tube.renderLounge();
      const triviaBefore = tube.life.triviaIndex;
      const answeredBefore = tube.life.triviaAnswered;
      tube.loungePanel.querySelector('[data-choice]')?.click();
      const triviaAnswered = tube.life.triviaAnswered === answeredBefore + 1 &&
        !!tube.life.lastAnswer && !!tube.loungePanel.querySelector('.lounge-fact');
      tube.loungePanel.querySelector('[data-next-trivia]')?.click();
      const triviaAdvanced = tube.life.triviaIndex !== triviaBefore && !tube.life.lastAnswer;
      tube.life.activeTab = 'poems';
      tube.renderLounge();
      const poemBefore = tube.life.poemIndex;
      const poemTitle = tube.loungePanel.querySelector('.lounge-poem h3')?.textContent;
      tube.loungePanel.querySelector('[data-next-poem]')?.click();
      const poemAdvanced = tube.life.poemIndex !== poemBefore &&
        tube.loungePanel.querySelector('.lounge-poem h3')?.textContent !== poemTitle;
      tube.setLoungeOpen(false);
      const busker = tube.life.buskerAt(tube.stop, tube.met, tube.matchDay);
      const buskerPosition = tube.buskerPosition(busker);
      const spawnDistance = buskerPosition ? tube.p.game.camera.position.distanceTo(buskerPosition) : null;
      if (busker && buskerPosition) {
        // Walk the verification camera to the rendered pitch; tipping is intentionally proximity-gated.
        const sign = tube.side > 0 ? 1 : -1;
        tube.x = sign * .58;
        tube.s = sign * busker.s;
        tube.update(0, 0, 0);
      }
      const tipsBefore = tube.life.tipsGiven;
      tube.tipNearbyBusker();
      const tipped = tube.life.tipsGiven === tipsBefore + 1 &&
        tube.life.currentChat?.speaker.includes(busker?.name || '');
      tube.setLoungeOpen(false);
      const entertainmentPass = loungeOpen && Object.values(loungeFits).every(Boolean) &&
        musicChanged && hadChat && triviaAnswered && triviaAdvanced && poemAdvanced && tipped && !tube.loungeOpen;
      checks.push({
        id: 'tube-entertainment', kind: 'runtime', status: entertainmentPass ? 'pass' : 'fail',
        detail: 'Tube Lounge fits every tab; music channels, overheard chatter, busker tipping, trivia and poems are active.',
        data: { loungeOpen, loungeFits, musicChanged, hadChat, triviaAnswered, triviaAdvanced, poemAdvanced, tipped,
          spawnDistance, channel: tube.life.channel.id, tipsGiven: tube.life.tipsGiven }
      });
      check('tube-input', keyboard && tube.mode==='platform' && s.touch===${!!opts.touch}
        && bounds.left>=0 && bounds.right<=innerWidth && tube.info.textContent.includes('H Visit')!==s.touch,
        'Keyboard and button controls visit and leave the vaults. Input hints and panel fit the viewport.');
      function timedRide(back,met) {
        s.teleportTo(back?'street-baker':'street-station');
        press('KeyT');
        if (tube.met!==met) press('KeyC');
        if (s.touch) tube.runButton.click(); else press('KeyJ');
        const rect=tube.runButton.getBoundingClientRect();
        if (!tube.run.active || rect.width<44 || rect.left<0 || rect.right>innerWidth ||
            !tube.runButton.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))) return false;
        depart();
        const goal = back ? 0 : 9;
        for (let n=0;n<12;n++) {
          tube.update(20,0,0);
          if (tube.mode!=='arrived') return false;
          if (tube.stop===goal) {
            const target=()=>tube.actions.findIndex(el=>el.classList.contains('rail-target'));
            const expectedBtn = tube.continuous ? 1 : 0;
            if (target()!==expectedBtn) return false;
            if (tube.continuous) { if (s.touch) tube.actions[1].click(); else press('KeyC'); }
            else { if (s.touch) tube.actions[0].click(); else press('KeyT'); }
            tube.update(2.1,0,0);
            break;
          }
          if (!tube.continuous) break;
          if (tube.stop===6) {
            const target=()=>tube.actions.findIndex(el=>el.classList.contains('rail-target'));
            const transfer=()=>s.touch?tube.actions[1].click():press('KeyC');
            if (target()!==1) return false;
            transfer(); tube.update(2.1,0,0);
            if (target()!==1) return false;
            transfer();
            if (tube.met===met || !tube.run.active || target()!==0) return false;
          }
          depart();
        }
        return tube.mode==='platform' && !tube.run.active && tube.run.changed &&
          tube.stop===goal && tube.goal.textContent.includes('Best') && tube.run.elapsed>0;
      }
      check('interchange-run',[false,true].every(back=>[true,false].every(met=>timedRide(back,met))),
        'Finish the timed challenge in both directions starting on either line.');
      s.teleportTo('street-station');
      press('KeyT'); press('KeyJ'); press('KeyC'); depart(); tube.update(19,0,0); press('KeyT');
      const missed=!tube.run.active && tube.run.result.includes('missed') && tube.mode==='close';
      s.teleportTo('street-station');
      press('KeyT'); press('KeyJ'); tube.runButton.click();
      const cancelled=!tube.run.active && !tube.goal.textContent;
      press('KeyJ'); s.teleportTo('street-station');
      check('interchange-recovery',missed && cancelled && !tube.run.active && tube.info.hidden,
        'Missing the transfer leaves free travel usable. Cancelling and teleporting clear the timer.');

      // Real picker, boarding, dwell, intermediate alight and re-board. Exercise
      // the keyboard and click paths in the same scene as the legacy challenge.
      {
        const rail=await import('./src/railPlan.js');
        const pick=(line,back)=>{
          press('KeyL');
          const rows=rail.departuresAt(tube.lineId,tube.stop);
          const index=rows.findIndex(o=>o.lineId===line && o.back===back);
          tube.loungePanel.querySelectorAll('.lounge-channel')[index]?.click();
          return !tube.loungeOpen && tube.mode==='platform' && tube.lineId===line && tube.back===back;
        };
        const call=(expected,alight=false)=>{
          depart();
          if(tube.mode!=='ride')return false;
          tube.update(35,0,0);
          if(tube.mode!=='arrived'||rail.stationName(tube.stop)!==expected)return false;
          tube.update(.7,0,0);
          if(!tube.doors.some(door=>door.leaves.some(leaf=>Math.abs(leaf.mesh.position.z-leaf.baseZ)>.7)))return false;
          if(!alight)return tube.continuous;
          tube.act(tube.continuous?1:0);tube.update(2.1,0,0);
          return tube.mode==='platform';
        };
        tube.enterAt(rail.BAKER_INDEX);
        const viaPreston=pick('metAll',true) && call('Finchley Road') && call('Wembley Park') && call('Preston Road',true) && tube.actions[2].hidden && call('Northwick Park',true);
        tube.act(2);
        const gate=tube.place?.id==='northwick' && tube.place.walkable(tube.px,tube.ps);
        if(gate){press('KeyM');tube.loungePanel.querySelectorAll('.lounge-channel')[5]?.click();}
        const hall=tube.destination?.name==='Harrow Hall' && tube.path.length>0;
        if(tube.loungeOpen)tube.setLoungeOpen(false);
        tube.act(0);
        check('expansion-northwick',viaPreston && gate && hall && tube.mode==='platform' && !tube.layers.precincts.active,
          'Reboard at Preston Road, exit at Northwick Park, route to Harrow Hall and release the district.');
        tube.exitToStreet();tube.enterAt(rail.BAKER_INDEX);
        const regent=pick('bakerloo',false) && call(\"Regent's Park\",true) && call('Oxford Circus',true);
        tube.act(2);
        const oxford=tube.place?.id==='regent';tube.act(0);
        check('expansion-bakerloo',regent && oxford && call(\"Regent's Park\") && call('Baker Street',true),
          'Board in both directions via Regent’s Park, with Oxford Circus exit and re-entry.');
        tube.exitToStreet();tube.enterAt(rail.HATTON_CROSS_INDEX);
        const loop=pick('piccadillyT4',false) && call('Heathrow Terminal 4') && call('Heathrow Terminals 2 & 3') && tube.back && call('Hatton Cross',true);
        check('expansion-t4',loop,'Through Terminal 4 and Central to the London-bound platform without reboarding.');
        tube.exitToStreet();s.teleportTo('street-station');
      }
      const {announcement}=await import('./src/announcements.js');
      const {playPA,silencePA}=await import('./src/sounds.js');
      const clips=new Set(['doors','gap']);
      for(const met of [false,true]) for(const stop of met?[0,6,9]:Array.from({length:20},(_,i)=>i)) {
        for(const arrival of [true,false]) for(const clip of announcement(met,stop,arrival)) clips.add(clip);
      }
      const s8Calls=['wembley','finchley','baker'];
      check('tube-announcement-routing',[0,6,9].every((stop,i)=>
        [false,true].every(arriving=>{
          const cue=arriving?'here':'next';
          const jubilee=announcement(false,stop,arriving);
          return announcement(true,stop,arriving).join()===('met-'+cue+'-'+s8Calls[i]) &&
            jubilee[0]===cue && jubilee[1]===['wembley-park','finchley-road','baker-street'][i] &&
            (!arriving || jubilee[2]===['stadium','met','connections'][i]);
        })) && announcement(false,19,true).join()==='here,north-greenwich,north-greenwich-change'
          && announcement(false,18,true).join()==='here,canary-wharf,canary-wharf-change',
        'Distinct S8 and Jubilee approach, arrival and connection clips across all 20 stops.');
      const pending=playPA([...clips],5);
      silencePA();
      const interrupted=!(await pending);
      const played=await playPA([...clips],5);
      silencePA();
      check('tube-recordings',played && interrupted && clips.size===43,
        'Decode and schedule all 43 local announcement clips across the full Wembley–North Greenwich corridor.');
      const finishes=new Map();
      tube.world.traverse(o=>{ if(o.material?.name) finishes.set(o.material.name,o.material); });
      if (campusConcrete) finishes.set(campusConcrete.name,campusConcrete);
      const mapped=['concrete_floor_02','gravel_stones','terrazzo_tiles','long_white_tiles','rubber_tiles'];
      for(let i=0;i<60 && mapped.some(n=>!finishes.get(n)?.map);i++) await window.__verify.waitFrames(1);
      check('rail-campus-textures',mapped.every(name=>{
        const m=finishes.get(name);
        return m?.map?.colorSpace==='srgb' && m.normalMap?.colorSpace==='' && m.roughnessMap?.colorSpace==='' &&
          m.map.repeat.equals(m.normalMap.repeat) && m.map.repeat.equals(m.roughnessMap.repeat);
      }) && finishes.get('Moquette')?.map && finishes.get('Tactile strip')?.bumpMap,
      'Matched metric diffuse, normal and roughness maps plus moquette and tactile studs.');
      s.teleportTo('street-station');
      s.teleportTo('westminster-studio-interior');
      s.update(0);
      const prompt=s.prompt.getBoundingClientRect(), tip=s.tip.getBoundingClientRect();
      const run=s.sprintButton?.getBoundingClientRect();
      const teleport=document.querySelector('.teleport-toggle').getBoundingClientRect();
      const clearControls=!run || run.right<=teleport.left || run.top>=teleport.bottom;
      check('campus-hud',clearControls && prompt.width>0 && prompt.right<=innerWidth && prompt.left>=0 &&
        (!tip.width || tip.bottom<=prompt.top || tip.top>=prompt.bottom),
        'Lift prompt clears the movement hint.');
      s.teleportTo('street-station');
      const paving = s.root.getObjectByName('Olympic Way paving')?.material;
      check('paving-uv', ['map','normalMap','roughnessMap','aoMap'].every(slot =>
        paving?.[slot]?.repeat.x === 1 && paving[slot].repeat.y === 1), 'All paving layers share metre UVs.');
      const strips = [['Olympic Way paving', 1, 248],['Samovar plaza', 24, 510]];
      check('paving-visible',strips.every(([name,x,z])=>{
        const ray = new Raycaster(new Vector3(x,4,-z),new Vector3(0,-1,0));
        return ray.intersectObject(s.root.getObjectByName(name),false)[0]?.face.normal.y > .95;
      }),'Paving and plaza face up and are visible from the street.');
      const pop = s.population;
      const zones = [[0,12],[0,230],[14,266],[-38,215],[224,562],[365,663],[18,2544],[94,2393]];
      const counts = zones.map(([x,t]) => {
        pop.update(0, {x, z:-t});
        return pop.agents.filter(a => a.char.group.visible && Math.hypot(a.x-x,a.s-t)<50).length;
      });
      pop.setMatchDay(true);
      const fans=pop.agents.filter(a=>a.event);
      const visible=fans.filter(a=>a.char.group.visible).length;
      pop.setMatchDay(false);
      check('match-day-crowds',visible>0&&fans.every(a=>!a.char.group.visible),'Event crowd toggles independently of park walkers.');
      check('crowd-z', counts.every(n => n > 0) &&
        pop.agents.every(a => a.char.group.position.z === -a.s) &&
        pop.pets.every(p => p.pet.group.position.z === -p.s), JSON.stringify(counts));
      // A follower outside its old radius must move when its leader returns.
      const dog = pop.pets.find(p => p.owner);
      const child = pop.agents.find(a => a.role === 'child');
      const tracks = (actor, leader, group) => {
        const camera = {x:leader.x, z:-leader.s};
        actor.x += 300;
        for (let i=0; i<40; i++) pop.update(.05, camera);
        return group.visible && Math.hypot(actor.x-leader.x, actor.s-leader.s) < 2;
      };
      check('crowd-followers', dog && child && tracks(dog, dog.owner, dog.pet.group) &&
        tracks(child, child.leader, child.char.group), 'Child and dog rejoin after crossing culling boundaries.');
      s.teleportTo('troubadour-interior');
      const theatre = s.interiors.active?.spec;
      s.leaveBuilding();
      check('theatre-return', theatre?.representative && !s.interiors.active && s.allowed(s.x,s.s),
        'Visit the theatre and return to a walkable position on Fulton Road.');
      s.teleportTo('street-station');

      s.teleportTo('river-westminster');
      s.update(0);
      s.localMap.update(s.x,s.s,s.yaw);
      const badDestination=s.localMap.destinations.find(stop=>{
        s.localMap.selectDestination(stop.id);
        return !(s.allowed(stop.x,stop.s) && Number.isFinite(s.localMap.route?.distance));
      });
      const connected=!badDestination;
      const stationPins=s.localMap.destinations.filter(p=>p.type==='station');
      const {nearbyStation}=await import('./src/tube.js');
      const {stops: riverStops}=await import('./src/thamesPlan.js');
      check('thames-stops',connected && s.localMap.destinations.length===riverStops.length &&
        stationPins.map(p=>nearbyStation(p)).sort((a,b)=>a-b).join(',')==='10,11,12,13,14,15,16,17',
        'River landmarks, approaches and Jubilee entrances are routable and walkable.' +
        (badDestination?' Blocked destination: '+badDestination.id+' at '+badDestination.x+','+badDestination.s:''));
      s.localMap.selectDestination('river-engines');
      check('thames-route',s.localMap.zone==='river' && s.localMap.route?.distance>3500,
        'Route from Westminster to the Engine Rooms using the bank and bridge network.');
      const district=s.thames?.district;
      for(let visit=0;visit<2;visit++){
        s.teleportTo('river-tower');s.update(0);s.interact();
        const above=s.y===42 && s.allowed(s.x,6020) && !s.allowed(-14580,6020);
        s.s=5989;s.interact();
        const below=s.y===8.5 && s.allowed(-14580,6020);
        s.teleportTo('street-station');s.update(0);
        check('tower-lift-'+visit,above && below && district && district===s.thames.district && !district.visible,
          'Lift up, upper glass and void collision, lift down and return to Wembley.');
      }
      // Use a session-only wallet so verification never spends the player's cash.
      const inventory = s.groceries;
      const {Shopping} = await import('./src/shopping.js');
      try {
        s.groceries = new Shopping();
        s.teleportTo('lidl-interior');s.update(0);
        const {button,dialog} = s.shopping;
        button.click();
        const shoppingPaused = s.paused;
        dialog.querySelector('[aria-label="Add Whole milk"]').click();
        dialog.querySelector('[aria-label="Pay for basket"]').click();
        const paid = s.groceries.wallet === 2905 && s.groceries.bag.milk === 1;
        dialog.querySelector('[aria-label="Close shopping"]').click();
        s.teleportTo('scape-bronze-studio');s.update(0);
        button.click();
        dialog.querySelector('[aria-label="Stock fridge from bag"]').click();
        dialog.querySelector('[aria-label="Close shopping"]').click();
        check('shop-to-fridge',shoppingPaused && paid && !s.paused && s.groceries.bagSize === 0 &&
          s.groceries.fridge('scape-bronze-studio').milk === 1,'Lidl checkout, fast travel and Scape fridge.');
      } finally {
        s.shopping.dialog.close();
        s.groceries=inventory;
        s.shopping.sync(true);
      }
      const priorFree=s.free, priorWalk={...s.walk};
      s.free=false;
      s.walk.reset();
      s.teleportTo('street-olympic');s.update(0);
      const firstCheckpoint=s.cp===1;
      s.teleportTo('street-baker');s.update(0);
      s.interact();s.update(0);
      check('wharf-arrival',s.tube.mode==='platform' && s.tube.stop===9,'Baker Street entrance opens Baker Street platforms.');
      s.tube.exitToStreet(false);
      s.teleportTo('wharf-0');s.update(0);
      s.s=4085;s.update(0);
      check('wharf-station-label',s.bar.querySelector('strong').textContent==='Canary Wharf',
        'The station approach uses the street landing for its location label.');
      const stayedAtOne=s.cp===1;
      simulate(2,'street',0);s.update(0);
      const raining=s.world.reflectionHidden.some(o=>o.visible);
      s.x=4;s.s=4053;
      s.interact();s.update(0);
      check('wharf-lift',s.y===-5 && s.allowed(s.x,s.s),'Lift to Jubilee concourse.');
      const wharfSun=s.root.children.find(o=>o.isDirectionalLight);
      const mallQuality=s.game.quality.profile;
      const retailProbe=s.world.surfaces.indoorEnvironment('retail',!!(mallQuality.mobile||mallQuality.preference==='performance'));
      check('wharf-b1-lighting',s.root.environment===retailProbe && s.root.environmentIntensity===.86 &&
        s.root.fog===null && wharfSun && !wharfSun.visible && !wharfSun.castShadow,
        'Covered B1 uses the retail probe without street fog or sunlight.');
      const points=s.estate.details.children.filter(o=>o.isPointLight);
      check('wharf-slab',points.length===6 && points.every(o=>o.intensity===0)
        && s.population.agents.some(a=>a.mode==='mall' && a.y===-5 && a.char.group.visible)
        && !s.population.agents.some(a=>a.office && a.char.group.visible),
        'B1 isolates all exterior estate lights and street commuters.');
      const dryMall=s.estate.group.visible && s.world.reflectionHidden.every(o=>!o.visible);
      s.interact();s.update(0);
      check('wharf-street-lighting',wharfSun?.visible && s.root.fog && s.root.environment!==retailProbe &&
        s.estate.group.getObjectByName('Wharf structure')?.castShadow,
        'Street lighting and structural shadow casters are active after the lift.');
      check('wharf-shelter',raining && dryMall && s.y===0 && s.world.reflectionHidden.some(o=>o.visible),
        'Rain stops in B1 and resumes at the street landing.');
      const landing=[s.x,s.s,s.y];
      const sampleRamp=y=>{
        s.x=1.4;s.s=4055+(y+5)/.4;s.y=y;s.update(0);
        return [wharfSun.visible?wharfSun.intensity:0,s.root.environmentIntensity,
          points.reduce((sum,p)=>sum+p.intensity,0)];
      };
      const rampHeights=[0,-.5,-1,-1.5,-2,-2.5,-3,-3.5,-4,-4.5,-5];
      const descent=rampHeights.map(sampleRamp);
      const ascent=rampHeights.slice().reverse().map(sampleRamp).reverse();
      check('wharf-ramp-lighting',descent.every((row,i)=>row.every((v,k)=>
        Number.isFinite(v) && Math.abs(v-ascent[i][k])<1e-6 && (k===1||!i||v<=descent[i-1][k])))
        && descent[0][0]>descent[3][0] && descent.at(-1)[0]===0,
        'Sun and plaza lights fade on descent and retrace the same values on ascent.');
      [s.x,s.s,s.y]=landing;s.update(0);
      simulate(savedForecast,'street',0);s.setFestive(savedSeason);
      s.interact();
      s.x=0;s.s=4050;
      s.interact();
      check('wharf-return',s.tube.mode==='platform' && s.tube.stop===18 && !s.tube.met,
        'Canary Wharf B1 gateline enters Canary Wharf Jubilee platform.');
      s.tube.exitToStreet(false);
      s.teleportTo('street-steps');s.x=5.5;s.s=575;s.update(0);
      check('wembley-checkpoints',firstCheckpoint && stayedAtOne && s.cp===2,
        'Only the Wembley steps advance the walk after Fulton Road.');
      s.teleportTo('street-stadium');s.update(0);
      const practiceFinish=s.done && s.walk.practice && !s.walk.newBest;
      s.teleportTo('street-station');s.update(0);
      check('practice-finish',practiceFinish && s.free && !s.done,'Assisted completion and travel after the walk.');
      s.free=priorFree;
      Object.assign(s.walk,priorWalk);
      s.update(0);
      await window.__verify.waitFrames(2);

      // Verify the requested backend actually rendered, not just its fallback.
      const backend = g.renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl';
      const requested = new URLSearchParams(location.search).get('backend');
      if (requested) check('renderer-backend',backend === requested, 'Active renderer: '+backend);
      checks.push({
        id: 'postfx-initialized',
        kind: 'runtime',
        status: g.postfx ? 'pass' : 'warn',
        detail: g.postfx ? 'Half-float '+backend+' postfx pipeline initialized.' : 'postfx returned null (using direct forward fallback).'
      });

      // Adaptive quality can step down during the long input journey. Restore
      // the baseline profile before C2 diagnostics and captures so their
      // detailed-tier checks are deterministic.
      if (g.quality?.profile?.level) {
        g.setQuality('auto');
        await window.__verify.waitFrames(2);
      }

      // C2 execution evidence (only when the composite pipeline is active).
      const cityDiag = g.postfx?.diagnostics?.city;
      if (backend === 'webgl') {
        check('c2-city-lighting', Boolean(cityDiag?.active && cityDiag?.gridReady && cityDiag?.horizonReady &&
          cityDiag?.split?.[2] > 50),
          'cityLighting: quality=' + g.quality?.name + '/' + g.quality?.profile?.level +
          ' CSM splits=' + JSON.stringify(cityDiag?.split ?? null) +
          ' grid=' + cityDiag?.gridReady + ' horizon=' + cityDiag?.horizonReady);
        const csm = s.root.children.find(o => o.isDirectionalLight)?.shadow;
        check('c2-csm-atlas', csm?.isCityShadow === true && csm?.mapSize?.x > 0,
          'Sun shadow atlas owns ' + (csm?.getViewportCount?.() ?? 0) + ' cascade viewport(s), tile=' + csm?.mapSize?.x);
        const finishSettings = g.postfx?.finish?.settings;
        check('c2-finish-grade', Boolean(finishSettings) && g.postfx.views.includes('city-ao') &&
          g.postfx.views.includes('clipping') && typeof g.postfx.finish.diagnostics?.exposure === 'number',
          'Finish stage exposes grade/adaptation settings and ' + (g.postfx?.views?.length ?? 0) + ' diagnostic views.');
        const paving = s.world?.surfaces?.materials?.paving;
        check('c2-orm-textures', Boolean(paving?.roughnessMap && paving?.metalnessMap &&
          paving.roughnessMap === paving.metalnessMap && paving.roughnessMap.isCompressedTexture),
          'City scans use packed KTX2 ORM channels (roughness/metalness share the compressed atlas).');
      } else {
        check('c2-webgpu-pipeline', Boolean(g.renderer.isWebGPURenderer && g.postfx?.views?.includes('history') &&
          g.postfx?.views?.includes('bloom') && g.postfx?.finish?.diagnostics),
          'WebGPU native pipeline: TAA/velocity, bloom, grade/finish and diagnostic views active.');
        const sun = s.root.children.find(o => o.isDirectionalLight);
        check('c2-webgpu-csm', Boolean(sun?.shadow?.shadowNode),
          'WebGPU sun uses CSMShadowNode; casts shadow=' + Boolean(sun?.castShadow));
      }
      const heroTemplates = await import('/src/heroProps.js').then(m => ['seating', 'planter']
        .map(k => Boolean(m.heroTemplate(k)))).catch(() => [false, false]);
      check('c2-hero-glbs', heroTemplates.every(Boolean),
        'Hero GLB templates loaded: seating=' + heroTemplates[0] + ', planter=' + heroTemplates[1]);
      const skinned = s.population?.group?.children?.filter(c => c.isSkinnedMesh) ?? [];
      check('c2-crowd-skinning', skinned.length > 0 && skinned.every(m => m.isSkinnedMesh && m.skeleton?.bones?.length > 0),
        'Crowd garments render through shared SkinnedMesh skeleton (' + skinned.length + ' mesh(es), ' +
        (skinned[0]?.skeleton?.bones?.length ?? 0) + ' bones); VAT rescoped.');
      const sky = s.root.children.some(o => o.material?.name === 'LondonSky');
      check('c2-atmosphere-sky', sky && Boolean(s.root.fog),
        'Sky dome + cloud volume present with fog/aerial owners on the street scene.');

      return checks;
    })()`,opts.timeoutMs);

    // Capture deterministic camera rail
    const selectedViews = VIEWS.filter(v => (!v.motionOnly || opts.motion) && (!opts.views || opts.views.has(v.id)));
    const modesToRun = opts.inspect ? ['forward','nudge','clay'] : opts.mode === 'both' ? ['postfx', 'forward'] : [opts.mode];
    const captures = [];

    for (const view of selectedViews) {
      for (const mode of modesToRun) {
        if (!opts.inspect && opts.mode === 'both' && mode === 'forward' && !view.compare) continue;
        const lens=opts.lenses.get(view.id);
        const stem=view.id+'--'+mode+(lens?'--cinematic-'+lens:'');
        const cameraInfo=await cdp.eval(`(async () => {
          const g = window.game;
          const s = g.scene;
          const v = ${JSON.stringify(view)};
          const inspectMode=${JSON.stringify(mode)};
          const verify=window.__verify;
          if (!verify.clay && inspectMode==='clay') {
            const { MeshStandardMaterial, FrontSide }=await import('three');
            verify.clay=new MeshStandardMaterial({color:0xbababa,side:FrontSide});
          }
          s.root.overrideMaterial=inspectMode==='clay'?verify.clay:null;
          if (verify.tints) {
            for(const [obj,tint] of verify.tints) obj.instanceColor=tint;
            verify.tints=null;
          }
          verify.setRenderMode(inspectMode==='postfx'?'postfx':'forward');
          // Freeze train motion during visual inspection and capture. Runtime
          // checks above exercise the live clock, including full journeys.
          if (!verify.tubeUpdate) verify.tubeUpdate=s.tube.update.bind(s.tube);
          s.tube.update=verify.tubeUpdate;
          if (v.winter || verify.winter || v.rain || verify.rain || v.overcast || verify.overcast) {
            if (s.interiors.active) s.leaveBuilding();
            if (s.tube.mode !== 'street') s.tube.exitToStreet();
            verify.overcast=v.overcast;
            verify.rain=v.rain;
            s.weatherIndex = v.overcast ? 0 : v.rain ? 1 : v.winter ? 3 : 4;
            s.cycleWeather();
            s.world.restoreWeatherCoverage(v.winter ? .88 : 0);
            verify.winter = v.winter;
          }
          if (v.groundState !== undefined || verify.seededGround) {
            if (!v.winter) s.world.restoreWeatherCoverage(v.groundState ?? 0);
            verify.seededGround = v.groundState !== undefined;
          }
          if (v.type === 'street') {
            if (s.tube?.mode !== 'street') s.tube.exitToStreet();
            if (s.interiors?.active) s.leaveBuilding();
            s.setEvening(!!v.evening);
            s.upperBridge=false;
            s.x = v.x; s.s = v.s; s.y = v.level ?? s.groundAt(v.x, v.s); s.v = 0;
            if(v.glass){s.interact();s.s=6024;}
            s.yaw = v.yaw || 0; s.pitch = v.pitch || 0.02; s.bob = 0;
            s.free = true;
            if (s.tip) s.tip.hidden = true;
          } else if (v.type === 'teleport') {
            s.setEvening(!!v.evening);
            s.teleportTo(v.dest, s.teleport.destination(v.dest));
            if (v.room && s.interiors?.active) {
              s.interiors.takeLift({ target: v.room });
              s.yaw = 0; s.pitch = 0.02;
            }
            if (v.pose) [s.interiors.x,s.interiors.s,s.yaw,s.pitch,s.interiors.floorY=0] = v.pose;
          } else if (v.type === 'tube') {
            if (s.interiors?.active) s.leaveBuilding();
            s.setEvening(false);
            s.x = 0; s.s = 0;
            s.tube.update(0, 0, 0);
            if (s.tube.mode === 'street') s.tube.act(0);
            s.tube.run.reset();
            s.tube.stop=v.stop||0;
            s.tube.lineId=v.met?'met':'jubilee';
            s.tube.back=false;
            s.tube.stand(v.arrival);
            if (v.mode === 'carriage') {
              s.tube.phase('ride');
              s.tube.elapsed = 1;
              s.yaw = .22; s.pitch = -.1;
            } else if (v.mode==='challenge') {
              s.tube.toggleRun();
              s.tube.act(1); s.tube.act(0); s.tube.update(2,0,0); s.tube.update(.76,0,0); s.tube.update(18,0,0);
              s.tube.update(.7,0,0); // Capture the open doorway after arrival.
            } else if (v.mode==='heritage') s.tube.act(3);
            else if (v.mode==='exit') { s.tube.act(2); s.tube.elapsed=1.5; }
            if(v.yaw!=null) {s.yaw=v.yaw; s.pitch=v.pitch;}
            s.tube.show();
            s.tube.update=()=>verify.tubeUpdate(0,0,0);
          }
          if(s.estate)s.estate.group.userData.hideFascias=!!v.noFascia;
          if (inspectMode==='clay') {
            verify.tints=new Map();
            s.root.traverseVisible(obj=>{
              if (!obj.instanceColor) return;
              verify.tints.set(obj,obj.instanceColor);
              obj.instanceColor=null;
            });
          }
          s.resize(g.stage.clientWidth,g.stage.clientHeight);
          const gameplayFov=g.camera.fov;
          g.camera.fov=${lens??'gameplayFov'};
          g.camera.updateProjectionMatrix();
          if (inspectMode==='nudge') s.yaw+=.6*Math.tan(g.camera.fov*Math.PI/360)/innerHeight;
          g.postfx?.reset();
          await window.__verify.waitFrames(${opts.screenshots ? 3 : 2});
          return {gameplayFov,fov:g.camera.fov};
        })()`, opts.timeoutMs);

        const stats = await cdp.eval(`(async () => {
          const samples = [];
          for (let i=0;i<5;i++) samples.push(await window.__verify.measureFrame());
          samples.sort((a,b)=>a.frameMs-b.frameMs);
          return {...samples[2], p95Ms:samples.at(-1).frameMs, heapBytes:performance.memory?.usedJSHeapSize};
        })()`, opts.timeoutMs);
        let screenshotPath = null;
        if (opts.screenshots) {
          const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, opts.timeoutMs);
          const fileName = `${stem}.png`;
          screenshotPath = path.join(opts.out, fileName);
          fs.writeFileSync(screenshotPath, Buffer.from(shot.data, 'base64'));
        }
        let motion;
        if(opts.motion && mode==='postfx'){
          const {images,flicker,...report}=await cdp.eval(
            "import('/tools/visual.mjs').then(m=>m.sequence(window.game,8))",opts.timeoutMs);
          const save=(data,name)=>{
            const file=path.join(opts.out,stem+'--'+name+'.png');
            fs.writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
            return file;
          };
          motion={...report,frames:images.map((data,i)=>save(data,'step-'+i)),flicker:save(flicker,'flicker')};
        }
        if(lens) await cdp.eval('window.game.scene.resetView()');
        captures.push({ id: view.id, view, mode, cameraInfo, motion, screenshot: screenshotPath, ...stats });
      }
    }

    const allChecks = [...staticChecks, ...journeyChecks, ...runtimeChecks];
    if (captures.length) allChecks.push({id:'capture-shaders',kind:'runtime',
      status:captures.some(c=>c.shaderError)?'fail':'pass',
      detail:'No shader failures during captures, including forward-only variants.'});
    const summary = {
      pass: allChecks.filter(c => c.status === 'pass').length,
      warn: allChecks.filter(c => c.status === 'warn').length,
      fail: allChecks.filter(c => c.status === 'fail').length
    };
    const report = {
      touch: !!opts.touch,
      timestamp: new Date().toISOString(),
      root: ROOT,
      chrome: chromePath,
      requestedBackend: opts.metal ? 'metal' : 'swiftshader',
      viewport: { width: opts.width, height: opts.height },
      bootMs,
      summary,
      consoleErrors,
      pageErrors,
      failedRequests,
      checks: allChecks,
      captures
    };

    const reportPath = path.join(opts.out, 'report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(`\nLDN19 M0 verification finished in boot=${bootMs}ms`);
    console.log(`Checks: ${summary.pass} pass, ${summary.warn} warn, ${summary.fail} fail`);
    for (const c of allChecks) {
      const icon = c.status === 'pass' ? 'PASS' : c.status === 'warn' ? 'WARN' : 'FAIL';
      console.log(`  [${icon}] (${c.kind}) ${c.id}: ${c.detail}`);
    }
    if (consoleErrors.length) console.log(`Console errors: ${consoleErrors.length}`);
    if (pageErrors.length) console.log(`Page errors: ${pageErrors.length}`);
    console.log(`Captures: ${captures.length} written to ${opts.out}`);
    console.log(`Report: ${reportPath}`);

    if (opts.strict && (summary.fail || pageErrors.length || consoleErrors.length || failedRequests.length)) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
