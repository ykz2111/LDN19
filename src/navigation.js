import { Minimap } from './minimap.js';
import { lake, paths, roads, PARK_BOUNDARY_RAILS } from './regentsPlan.js';
import {riverside, walks, stops as riverStops} from './thamesPlan.js';
import {atWharf,mallStops,surfaceStops,paths as estatePaths,mallPaths,origin,towers} from './wharfPlan.js';
import { BAKER, BAKER_STOPS, BAKER_WALKS, bakerStreetAt } from './bakerPlan.js';
import { MARYLEBONE_GRID } from './maryleboneGrid.js';
import { WEALDSTONE_BROOK } from './brookPlan.js';
import { bakerBlocked } from './bakerStreet.js';
import { addButton, addText, setDirectoryOpen } from './hud.js';
import { registerIcons } from './icons.js';
import { MAP_ROADS } from './streets.js';
import { DOORS } from './interiors.js';

// Cross the Fulton Road centreline so the route graph splits at the approach.
const theatre = DOORS.find(door => door.theatre);
const theatrePath = { name: 'Theatre approach', width: 0, points: [[theatre.x, 230], [theatre.x, theatre.s]] };
// The ticket hall is a real transition between decks, not a road through a wall.
const stationWalk={name:'Bridge Road entrance',width:0,points:[[0,-17.5],[0,-12.3]]};
// Stadium Retail Park: from Olympic Way into the east strip, the shop footway
// and the car park / McDonald's forecourt.
const retailPaths = [
  { name: 'Stadium Retail Park footway', width: 0, points: [[0, 219], [20, 219], [20, 163.5], [100.8, 163.5]] },
  { name: 'Stadium Retail Park car park', width: 0, points: [[100.8, 163.5], [100.8, 126.5], [106, 121], [117.5, 125.4]] }
];
const MAP_PATHS = [
  stationWalk,
  theatrePath,
  ...retailPaths,
  ...MAP_ROADS.map(([name, width, points]) => ({ name, width, points })),
  { name: 'Wealdstone Brook', width: 0, points: WEALDSTONE_BROOK.points },
  // Olympic Way is the 33 m pedestrian spine from the station to the Stadium steps.
  // The spine starts at the station door landing (s = -1.3), outside the
  // ticket-hall collision box (-11..-2), not inside its wall at s = -3.
  { name: 'Olympic Way', width: 28, points: [[0, -1.3], [0, 230], [0, 474], [0, 574]] },
  { name: 'Olympic Steps', width: 32, points: [[0, 574], [0, 624]] },
  { name: 'Spanish Steps', width: 14, points: [[0, 624], [5.5, 624], [24, 624], [48, 604], [78, 604]] }
];

// Routing bypasses the central Olympic Steps inclinator (|x| < 1.55 blocked in BootScene.allowed)
// by guiding pedestrians up the flanking side stairs at x = ±5.5 m.
const ROUTE_PATHS = [
  stationWalk, theatrePath, ...retailPaths,
  ...MAP_ROADS.map(([name, width, points]) => ({ name, width, points })),
  // The spine starts at the station door landing (s = -1.3), outside the
  // ticket-hall collision box (-11..-2), not inside its wall at s = -3.
  { name: 'Olympic Way', width: 28, points: [[0, -1.3], [0, 230], [0, 474], [0, 574]] },
  { name: 'Olympic Steps East Stair', width: 10, points: [[0, 574], [-5.5, 574], [-5.5, 624], [0, 624]] },
  { name: 'Olympic Steps West Stair', width: 10, points: [[0, 574], [5.5, 574], [5.5, 624], [0, 624]] },
  // Join the Spanish Steps beyond the upper flight. A diagonal from the
  // centre creates a shortcut through the lift shaft below the landing.
  { name: 'Spanish Steps', width: 14, points: [[5.5, 624], [24, 624], [48, 604], [78, 604]] }
];

const MAP = {
  left: 60,
  top: 18,
  scale: 0.65,
  west: 455,
  north: -20
};

// Uniform-scale Zone 1 plan (1.2 px per metre on both axes). The earlier
// scaleX 1.5 stretched Marylebone east–west by 25 %, so map distances and
// bearings disagreed with the walking graph.
const ZONE_MAP = { left: 25, top: 20, scale: 1.2, west: 150, north: 1890 };
// Regent's Park lawn outline from the same authored plan as the lake and paths.
const PARK_LAWN = [[-700,1500],[350,1500],[350,2370],[40,2370],[-56,2470],[-700,2470]];
const ZONE_ROADS = [
  ...roads.map(points=>({points,width:12})), ...paths.map(points=>({points,width:0})),
  ...PARK_BOUNDARY_RAILS.map(points=>({name:'Regent’s Park rail edge',points,width:0})),
  ...MARYLEBONE_GRID.paths.map((points,index)=>({name:index?'Marylebone Mews':'Marylebone Lane',points,width:0})),
  {name:'Buried Tyburn · estimated',points:MARYLEBONE_GRID.tyburn,width:0},
  { width: 28, points: [[BAKER.x0,2568],[BAKER.x1,2568]] },
  { width: 16, points: [[84,2370],[84,2690]] },
  { width: 12, points: [[-1,2370],[-1,2553]] },
  ...[36,-82,-114].map(x => ({ width: 12, points: [[x,2583],[x,2690]] }))
];
const ZONE_LABELS = [
  ['REGENT’S PARK',-150,2000], ['221B',105,2385], ['BAKER ST',84,2445],
  ['BOATING LAKE',-112,2298], ['MADAME TUSSAUDS',BAKER.waxBlockX,2518],
  ['MARYLEBONE ROAD',-192,2568], ['WESTMINSTER',-24,2625],
  ['CHILTERN COURT',44,2522], ['BAKER STREET STATION',18,2502],
  ['MARYLEBONE LANE',-141,2500], ['MARYLEBONE MEWS',-124,2504],
  ['TYBURN · BURIED (EST.)',-149,2521]
];

function mapPoint(x, s, map = MAP) {
  return {
    x: map.left + (map.west - x) * (map.scaleX ?? map.scale),
    y: map.top + (s - map.north) * map.scale
  };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.s - b.s);
}

function cross(ax, ay, bx, by) {
  return ax * by - ay * bx;
}

function pathData(points, map) {
  return points.map((point, index) => {
    const p = mapPoint(point.x, point.s, map);
    return `${index ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');
}

function buildNetwork(paths) {
  const segments = [];
  for (let pathIndex = 0; pathIndex < paths.length; pathIndex++) {
    const path = paths[pathIndex];
    for (let i = 1; i < path.points.length; i++) {
      const a = { x: path.points[i - 1][0], s: path.points[i - 1][1] };
      const b = { x: path.points[i][0], s: path.points[i][1] };
      segments.push({ a, b, pathIndex, splits: [{ t: 0, point: a }, { t: 1, point: b }] });
    }
  }

  // Add junctions where mapped street centerlines cross between authored vertices.
  for (let i = 0; i < segments.length; i++) {
    const first = segments[i];
    const rx = first.b.x - first.a.x, ry = first.b.s - first.a.s;
    for (let j = i + 1; j < segments.length; j++) {
      const second = segments[j];
      const sx = second.b.x - second.a.x, sy = second.b.s - second.a.s;
      const qx = second.a.x - first.a.x, qy = second.a.s - first.a.s;
      const denominator = cross(rx, ry, sx, sy);
      if (Math.abs(denominator) < 1e-8) continue;
      const t = cross(qx, qy, sx, sy) / denominator;
      const u = cross(qx, qy, rx, ry) / denominator;
      if (t < -1e-7 || t > 1.0000001 || u < -1e-7 || u > 1.0000001) continue;
      const point = { x: first.a.x + t * rx, s: first.a.s + t * ry };
      first.splits.push({ t, point });
      second.splits.push({ t: u, point });
    }
  }

  const nodes = [];
  const edges = [];
  const adjacency = [];
  function nodeFor(point) {
    let best = -1, bestDistance = 2.4;
    for (let i = 0; i < nodes.length; i++) {
      const d = Math.hypot(nodes[i].x - point.x, nodes[i].s - point.s);
      if (d < bestDistance) { best = i; bestDistance = d; }
    }
    if (best >= 0) return best;
    const index = nodes.length;
    nodes.push({ x: point.x, s: point.s });
    adjacency.push([]);
    return index;
  }

  for (const segment of segments) {
    segment.splits.sort((a, b) => a.t - b.t);
    for (let i = 1; i < segment.splits.length; i++) {
      const from = nodeFor(segment.splits[i - 1].point);
      const to = nodeFor(segment.splits[i].point);
      if (from === to) continue;
      const cost = distance(nodes[from], nodes[to]);
      const edge = { from, to, cost };
      edges.push(edge);
      adjacency[from].push({ node: to, cost });
      adjacency[to].push({ node: from, cost });
    }
  }
  return { nodes, edges, adjacency };
}

const NETWORK = buildNetwork(ROUTE_PATHS);
const RIVER_NETWORK = buildNetwork(walks);
const estateNetwork=buildNetwork(estatePaths),mallNetwork=buildNetwork(mallPaths);
const ZONE_NETWORK = buildNetwork(BAKER_WALKS);

// A nearby bridge can be closer than the path along the bank. Check the
// approach at the same 25 cm spacing used by the walking route tests.
function clearApproach(from, { point, distance }) {
  const steps = Math.ceil(distance * 4);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (point.x - from.x) * i / steps;
    const s = from.s + (point.s - from.s) * i / steps;
    if (!bakerStreetAt(x, s) || bakerBlocked(x, s)) return false;
  }
  return true;
}

function nearestEdge(point, network) {
  const candidates = network === ZONE_NETWORK ? [] : null;
  let best = null;
  for (const edge of network.edges) {
    const a = network.nodes[edge.from], b = network.nodes[edge.to];
    const dx = b.x - a.x, ds = b.s - a.s;
    const lengthSquared = dx * dx + ds * ds;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.s - a.s) * ds) / lengthSquared)) : 0;
    const projection = { x: a.x + dx * t, s: a.s + ds * t };
    const d = distance(point, projection);
    if (!candidates && best && d >= best.distance) continue;
    const candidate = { edge, point: projection, distance: d };
    if (!best || d < best.distance) best = candidate;
    candidates?.push(candidate);
  }
  if (!candidates || !best || clearApproach(point, best)) return best;
  // Only test nearby alternatives when the closest approach is obstructed.
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.slice(1, 9).find(candidate => clearApproach(point, candidate)) ?? null;
}

function routeBetween(origin, destination, network) {
  const start = nearestEdge(origin, network);
  const end = nearestEdge(destination, network);
  if (!start || !end) return null;

  const direct = start.edge === end.edge
    ? distance(origin, start.point) + distance(start.point, end.point) + distance(end.point, destination)
    : Infinity;

  const { nodes, adjacency } = network;
  const distances = new Float64Array(nodes.length);
  distances.fill(Infinity);
  const previous = new Int32Array(nodes.length);
  previous.fill(-1);
  const visited = new Uint8Array(nodes.length);
  for (const node of [start.edge.from, start.edge.to]) {
    const cost = distance(start.point, nodes[node]);
    if (cost < distances[node]) distances[node] = cost;
  }

  for (let step = 0; step < nodes.length; step++) {
    let current = -1, best = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!visited[i] && distances[i] < best) { current = i; best = distances[i]; }
    }
    if (current < 0) break;
    visited[current] = 1;
    for (const edge of adjacency[current]) {
      const next = edge.node, cost = best + edge.cost;
      if (cost < distances[next]) { distances[next] = cost; previous[next] = current; }
    }
  }

  let bestNode = -1, networkDistance = Infinity;
  for (const node of [end.edge.from, end.edge.to]) {
    const cost = distances[node] + distance(nodes[node], end.point);
    if (cost < networkDistance) { bestNode = node; networkDistance = cost; }
  }

  if (bestNode < 0 || !Number.isFinite(networkDistance) || direct <= distance(origin, start.point) + networkDistance + distance(end.point, destination)) {
    if (direct < Infinity) {
      return { points: [origin, start.point, end.point, destination], distance: direct };
    }
  }
  if (bestNode < 0 || !Number.isFinite(networkDistance)) {
    return null; // Never send a walker across an unmapped gap.
  }

  const chain = [];
  for (let current = bestNode; current >= 0; current = previous[current]) chain.push(nodes[current]);
  chain.reverse();
  const points = [origin, start.point, ...chain, end.point, destination];
  const compact = points.filter((point, i) => i === 0 || distance(point, points[i - 1]) > 0.08);
  const totalDistance = distance(origin, start.point) + networkDistance + distance(end.point, destination);
  return { points: compact, distance: totalDistance };
}

function streetSvg(paths, map) {
  return paths.map(({ name, width, points }) => {
    const path = pathData(points.map(([x, s]) => ({ x, s })), map);
    const roadWidth = width > 0 ? Math.max(4, width * 0.9) : 7;
    if (name === 'Wealdstone Brook') return `<path class="map-watercourse" d="${path}" stroke-width="${roadWidth}"/>`;
    if (name === 'Buried Tyburn · estimated') return `<path class="map-buried-water" d="${path}" stroke-width="${roadWidth}"/>`;
    if (name === 'Regent’s Park rail edge') return `<path class="map-park-edge" d="${path}" stroke-width="${roadWidth}"/>`;
    if (width === 0) return `<path class="map-street-walk" d="${path}" stroke-width="${roadWidth}"/>`;
    return `<path class="map-street-outline" d="${path}" stroke-width="${roadWidth + 2.2}"/><path class="map-street" d="${path}" stroke-width="${roadWidth}"/>`;
  }).join('');
}

const STREET_LABELS = [
  ['BRIDGE RD', -70, -14],
  ['WEMBLEY PARK STATION', 0, 8], ['TROUBADOUR', 150, 210], ['BOXPARK', 45, 262],
  ['NORTH END ROAD', -132, 118], ['FULTON ROAD', -65, 224],
  ['EMPIRE WAY', 258, 254], ['OLYMPIC WAY', 0, 395], ['OLYMPIC STEPS', 0, 598],
  ['EXHIBITION WAY', 112, 420], ['ENGINEERS WAY', 45, 466],
  ['SSE ARENA', 238, 494], ['ARENA SQUARE', 225, 558], ['LAKESIDE WAY', 278, 578],
  ['WEMBLEY PARK BLVD', 350, 622], ['LONDON DESIGNER OUTLET', 380, 682],
  ['WEMBLEY PARK DRIVE', 172, 86], ['STADIUM RETAIL PARK', 66, 146],
  ['WEALDSTONE BROOK',126,27], ['WEMBLEY STADIUM', -1.4, 786.6]
];

export class LocalMap {
  constructor(bicycle, onToggle, touch, walls = []) {
    this.onToggle = onToggle;
    this.walls = walls;
    this.isOpen = false;
    this.player = { x: 0, s: 0, yaw: 0 };
    this.destination = null;
    this.route = null;
    this.routeOrigin = null;

    const station = DOORS.find(door => door.id === 'station');
    const residences = DOORS.filter(door => door.id !== 'station' && !door.stationBridge && !door.campus && !door.outlet && !door.shop && !door.theatre && !door.river);
    const outlets = DOORS.filter(door => door.outlet);
    const shops = DOORS.filter(door => door.shop);
    this.destinations = [
      { id: 'station', name: 'Wembley Park station', type: 'station', x: station.x, s: station.s },
      { id: 'olympic-steps', name: 'Olympic Steps & Samovar Space', type: 'podium', x: 0, s: 574 },
      { id: 'fulton-crossing', name: 'Fulton Road crossing · Olympic Way', type: 'shop', x: 0, s: 230 },
      { id: 'retail-park', name: 'Stadium Retail Park (Lidl, JD Sports, Currys)', type: 'shop', x: 60, s: 163.4 },
      { id: 'bike-rack', name: 'Olympic Way bike rack', type: 'bike', x: bicycle.rackX, s: bicycle.rackS },
      ...DOORS.filter(door => door.theatre).map(door => ({ id: door.id, name: door.label, type: 'theatre', x: door.x, s: door.s })),
      ...DOORS.filter(door=>door.stationBridge).map(door=>({id:door.id,name:door.label,type:'station',x:door.x,s:door.s})),
      ...residences.map(door => ({ id: door.id, name: door.label, type: 'residence', x: door.x, s: door.s })),
      // London Designer Outlet's late-2019 first row: one destination per unit.
      ...outlets.map(door => ({ id: door.id, name: door.label, type: 'outlet', x: door.x, s: door.s })),
      { id: 'podium', name: 'Wembley Stadium podium', type: 'podium', x: 0, s: 626 },
      // Late-2019 Olympic Way markets, hotel and convenience shops.
      ...shops.map(door => ({ id: door.id, name: door.label, type: 'shop', x: door.x, s: door.s }))
    ];

    registerIcons(['map', 'x', 'circle-x']);
    this.toggleButton = addButton({
      icon: 'map', label: 'Open local map', className: 'hud-button local-map-toggle',
      onPress: () => this.onToggle(!this.isOpen)
    });
    this.toggleButton.title = touch ? 'Open local map' : 'Open local map (M)';
    this.toggleButton.setAttribute('aria-keyshortcuts','M');
    this.toggleButton.setAttribute('aria-haspopup','dialog');
    this.minimap = new Minimap(this.toggleButton,walls);
    this.panel = addText('');
    this.panel.addEventListener('click', e => { if (e.target === this.panel) this.onToggle(false); });
    this.panel.className = 'local-map-overlay';
    this.panel.hidden = true;
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-label', 'Local street map');
    this.wembleyStops = this.destinations;
    this.touch = touch;
    this.renderDistrict(false);
  }

  togglePace() {
    if(this.zone!==true)return;
    this.realPace=!this.realPace;
    this.updatePaceLabel();
  }

  updatePaceLabel() {
    this.paceButton.textContent=(this.touch?'Pace':'P · Pace')+(this.realPace?' 1.4 m/s':' 5 m/s');
    this.paceButton.setAttribute('aria-pressed',String(!!this.realPace));
  }

  renderDistrict(zone) {
    this.zone = zone;
    const river = zone === 'river';
    const estate=zone==='estate'||zone==='mall';
    this.destination = this.route = this.routeOrigin = null;
    this.destinations = zone==='mall' ? mallStops : estate ? surfaceStops : river ? riverStops : zone ? BAKER_STOPS : this.wembleyStops;
    const map = this.map = estate ? {left:104,top:144,west:180,north:3840,scale:2.2} : river ? {left:46,top:70,west:-9250,north:5400,scale:.13} : zone ? ZONE_MAP : MAP;
    const streets = estate ? (zone==='mall'?mallPaths:estatePaths) : river ? walks : zone ? ZONE_ROADS : MAP_PATHS;
    const water = river ? [...walks[0].points,...walks[1].points.slice().reverse()] : zone===true ? lake : null;
    const dockPlan = zone==='estate' ? [[-180,origin-134,360,24],[-180,origin+112,360,60]].map(([x,s,w,d])=>{
      const p=mapPoint(x+w,s,map);
      return `<rect x="${p.x}" y="${p.y}" width="${w*map.scale}" height="${d*map.scale}" fill="#235783"/>`;
    }).join('') : '';
    this.mapData={zone,streets,water,stops:this.destinations};
    this.minimap.district(zone,streets,water,this.destinations);
    const touch = this.touch;
    const district = estate ? 'Canary Wharf · '+(zone==='mall'?'B1':'E14') : river ? 'Thames Walk' : zone ? 'Marylebone · Zone 1' : 'Wembley Park · HA9';
    const view = river ? { w: 1000, h: 430 } : zone ? { w: 1000, h: 1000 } : { w: 548, h: 650 };
    const sx = map.scaleX ?? map.scale;
    const inv = (px, py) => ({ x: map.west - (px - map.left) / sx, s: map.north + (py - map.top) / map.scale });
    const tl = inv(0, 0), br = inv(view.w, view.h);
    const minX = Math.min(tl.x, br.x), maxX = Math.max(tl.x, br.x);
    const minS = Math.min(tl.s, br.s), maxS = Math.max(tl.s, br.s);
    // Building footprints come from the same wall rectangles the walker collides
    // with, so the map shows real urban grain rather than roads on blank paper.
    const buildingRects = zone==='estate' ? towers.map(([x,z,w,d])=>{
      const p=mapPoint(x+w/2,origin+z-d/2,map);
      return `<rect x="${p.x}" y="${p.y}" width="${w*sx}" height="${d*sx}"/>`;
    }).join('') : (!zone || zone === true) ? this.walls
      .filter(([a, b, c, d]) => b - a >= 4 && d - c >= 4 && b > minX && a < maxX && d > minS && c < maxS)
      .slice(0, 600)
      .map(([a, b, c, d]) => {
        const p0 = mapPoint(b, c, map), p1 = mapPoint(a, d, map);
        return `<rect x="${Math.min(p0.x, p1.x).toFixed(1)}" y="${Math.min(p0.y, p1.y).toFixed(1)}" width="${Math.abs(p1.x - p0.x).toFixed(1)}" height="${Math.abs(p1.y - p0.y).toFixed(1)}"/>`;
      }).join('') : '';
    const scaleMetres = river ? 500 : 50;
    const scalePx = scaleMetres * sx;
    const compassX = view.w - (zone || river ? 46 : 34), compassY = 46;
    const barX = river ? 30 : 26, barY = view.h - (river ? 28 : 32);
    this.panel.innerHTML = `<div class="local-map-card">
      <header class="local-map-head"><div><h2>${district}</h2><span class="local-map-sub">Local street map &amp; walking routes</span></div></header>
      <div class="local-map-layout">
        <div class="local-map-stage">
          <svg class="local-map-svg ${zone ? 'zone-map'+(zone===true?' zone-map--baker':'') : ''}" viewBox="${river ? '0 0 1000 430' : zone ? '0 0 1000 1000' : '0 0 548 650'}" role="img" aria-label="Local street map of ${district} with your heading and destination markers">
            <rect class="local-map-canvas" x="0" y="0" width="100%" height="100%" rx="12"/>
            ${dockPlan}
            ${buildingRects ? `<g class="map-buildings" aria-hidden="true">${buildingRects}</g>` : ''}
            ${zone === true ? `<path class="map-park" d="${pathData(PARK_LAWN.map(([x,s])=>({x,s})),map)}Z"/>` : ''}
            ${estate ? '' : river ? `<path fill="#316681" d="${pathData([...walks[0].points,...walks[1].points.slice().reverse()].map(([x,s])=>({x,s})),map)}Z"/>` : zone ? `<path fill="#316681" d="${pathData(lake.map(([x,s])=>({x,s})),map)}Z"/>` : `<ellipse cx="${mapPoint(-1.4, 786.6).x.toFixed(1)}" cy="${mapPoint(-1.4, 786.6).y.toFixed(1)}" rx="${(151 * MAP.scale).toFixed(1)}" ry="${(128 * MAP.scale).toFixed(1)}" fill="rgba(166,29,36,0.12)" stroke="rgba(230,234,239,0.42)" stroke-width="2" aria-hidden="true"/>`}
            <g aria-hidden="true">${streetSvg(streets, map)}</g>
            <g class="map-street-names" aria-hidden="true">${(zone==='estate' ? [['NORTH DOCK',29,3878],['SOUTH DOCK',-94,4132],['CABOT SQUARE',91,3937],['JUBILEE PARK',-111,4035]] : estate ? [] : river ? [['WEST END',-10000,5300],['BERMONDSEY',-15100,6700],['CANADA WATER',-15750,7420],['THAMES',-13000,5820],['SOUTH BANK',-11840,6380],['BANKSIDE',-12840,6100],['CITY OF LONDON',-13240,5620]] : zone ? ZONE_LABELS : STREET_LABELS).map(([name, x, s]) => {
              const p = mapPoint(x, s, this.map);
              return `<text class="map-street-label" x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}">${name}</text>`;
            }).join('')}</g>
            <path class="map-route" id="local-map-route" pathLength="1" d=""/>
            <g class="local-map-markers" aria-hidden="true">${this.destinations.map((destination, index) => {
              const p = mapPoint(destination.x, destination.s, map);
              if(river && index===0)p.y-=16;
              if(river && index===2)p.y+=16;
              const baker = zone === true;
              // Separate the two markers just 10 m apart at the station door.
              if(baker && destination.id==='baker-main')p.x-=15;
              if(baker && destination.id==='holmes')p.x+=16;
              const small = destination.type === 'outlet' || destination.type === 'shop';
              const key = index < 9 ? index + 1 : index === 9 ? 0 : index + 1;
              return `<g class="map-marker map-marker--${destination.type}" data-destination="${destination.id}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle class="map-marker-halo" r="${baker ? 20 : zone ? 15 : small ? 6.4 : 10}"/><circle class="map-marker-dot" r="${baker ? 18 : zone ? 13 : small ? 5 : 8}"/><text class="map-marker-index" y=".5">${key}</text></g>`;
            }).join('')}</g>
            <g class="map-compass" transform="translate(${compassX} ${compassY})" aria-hidden="true"><circle class="map-compass-ring" r="16"/><path class="map-compass-needle" d="M0 -10 L5 6 L0 3 L-5 6 Z"/><text class="map-compass-letter" y="-20">N</text></g>
            <g class="map-scale" transform="translate(${barX} ${barY})" aria-hidden="true"><rect class="map-scale-bg" x="-6" y="-14" width="${(scalePx + 26).toFixed(1)}" height="12" rx="6"/><path class="map-scale-line" d="M0 0 H${scalePx.toFixed(1)} M0 -4 V2 M${scalePx.toFixed(1)} -4 V2"/><text class="map-scale-text" x="${(scalePx + 7).toFixed(1)}" y="1">${scaleMetres} m</text></g>
            <g id="local-map-player" transform="translate(0 0) rotate(180)"><circle class="map-user-ring" r="9"/><path class="map-user-arrow" d="M0 -7 L4.8 5.5 L0 3.3 L-4.8 5.5 Z"/></g>
          </svg>
          <div class="local-map-legend" aria-hidden="true"><span><i></i>Station</span>${zone ? '<span><i class="legend-theatre"></i>Landmark</span>'+ (river?'':'<span><i class="legend-podium"></i>Campus</span>') : `<span><i class="legend-bike"></i>Bike rack</span><span><i class="legend-home"></i>Residence</span><span><i class="legend-outlet"></i>Outlet</span><span><i class="legend-shop"></i>Shop &amp; market</span><span><i class="legend-theatre"></i>Theatre</span><span><i class="legend-podium"></i>Podium</span>`}</div>
        </div>
        <aside class="local-map-destinations">
          <div class="local-map-list-title"><span>DESTINATIONS</span><span>${touch ? 'TAP TO ROUTE' : 'PRESS 1–9, 0'}</span></div>
          <div class="local-map-list"></div>
          <div class="local-map-route-summary"><span class="local-map-route-label">Choose a destination to plot a route</span><strong class="local-map-distance">—</strong></div>
        </aside>
      </div>
      <footer class="local-map-foot"><span>${river ? 'THAMES WALK · EST. BLOCKS & PATHS' : zone ? '© OpenStreetMap contributors · ODbL' : 'NORTH UP · STREET DISTANCES'}</span><span>${touch ? 'TAP × TO CLOSE' : 'M OR ESC TO CLOSE'}</span></footer>
    </div>`;

    const card = this.panel.querySelector('.local-map-card');
    this.closeButton = addButton({
      icon: 'x', label: 'Close local map', className: 'hud-button local-map-close',
      onPress: () => this.onToggle(false)
    });
    card.querySelector('.local-map-head').appendChild(this.closeButton);

    if(zone===true){
      this.paceButton=document.createElement('button');
      this.paceButton.className='map-destination map-pace';
      this.paceButton.onclick=()=>this.togglePace();
      this.updatePaceLabel();
      this.closeButton.before(this.paceButton);
    }
    const list = this.panel.querySelector('.local-map-list');
    this.destinationButtons = this.destinations.map((destination, index) => {
      const button = addButton({
        label: `Route to ${destination.name}`,
        className: 'map-destination',
        activateOnClick: true, onPress: () => this.selectDestination(destination.id)
      });
      button.innerHTML = `<span class="map-destination-number">${index < 9 ? index + 1 : index === 9 ? 0 : index + 1}</span><span class="map-destination-name">${destination.name}</span>`;
      button.style.setProperty('--i', String(Math.min(index, 12)));
      button.setAttribute('aria-pressed', 'false');
      list.appendChild(button);
      return button;
    });

    this.routePath = this.panel.querySelector('#local-map-route');
    this.playerMarker = this.panel.querySelector('#local-map-player');
    this.distanceLabel = this.panel.querySelector('.local-map-distance');
    this.routeLabel = this.panel.querySelector('.local-map-route-label');
    this.clearButton = addButton({icon:'circle-x',label:'Clear route',className:'hud-button clear-route',onPress:()=>this.clearRoute()});
    this.clearButton.title = 'Clear route';
    this.clearButton.hidden = true;
    this.distanceLabel.after(this.clearButton);
    this.markers = this.panel.querySelectorAll('.map-marker');
    this.markers.forEach((marker,index)=>marker.addEventListener('click',()=>{
      this.selectIndex(index);
      this.destinationButtons[index].scrollIntoView({block:'nearest'});
    }));
  }

  clearRoute(){
    this.route = this.destination = this.routeOrigin = null;
    this.routePath.setAttribute('d','');
    this.routeLabel.textContent = 'Choose a destination to plot a route';
    this.distanceLabel.textContent = '—';
    this.clearButton.hidden = true;
    this.destinationButtons.forEach(button=>button.setAttribute('aria-pressed','false'));
    this.markers.forEach(marker=>marker.classList.remove('is-selected'));
    if(this.isOpen)this.closeButton.focus({preventScroll:true});
  }

  setOpen(open) {
    this.isOpen = !!open;
    setDirectoryOpen(this.panel, this.toggleButton, this.isOpen, this.closeButton);
    this.toggleButton.setAttribute('aria-label', this.isOpen ? 'Close local map' : 'Open local map');
    if (this.isOpen) this.update(this.player.x, this.player.s, this.player.yaw, true);
    else this.minimap.next = 0;
  }

  selectIndex(index) {
    const destination = this.destinations[index];
    if (destination) this.selectDestination(destination.id);
  }

  selectDestination(id) {
    this.destination = this.destinations.find(destination => destination.id === id) || null;
    if (!this.destination) return this.clearRoute();
    this.clearButton.hidden = false;
    for (let i = 0; i < this.destinationButtons.length; i++) {
      const selected = this.destinations[i].id === id;
      this.destinationButtons[i].setAttribute('aria-pressed', String(selected));
      this.markers[i].classList.toggle('is-selected', selected);
    }
    this.routeOrigin = null;
    this.update(this.player.x, this.player.s, this.player.yaw, true);
    if (this.isOpen && this.route && this.routePath.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.routePath.getAnimations?.().forEach(animation=>animation.cancel());
      this.routePath.animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:420,easing:'ease-out'});
    }
  }

  update(x, s, yaw, forceRoute = false, y=this.level??0) {
    this.level=y;
    const zone = atWharf(s)?(y<-4?'mall':'estate'):riverside(x,s)?'river':bakerStreetAt(x, s);
    if (zone !== this.zone) this.renderDistrict(zone);
    this.player.x = x;
    this.player.s = s;
    this.player.yaw = yaw;
    if (this.isOpen) {
      const p = mapPoint(x, s, this.map);
      this.playerMarker.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(180 + yaw * 180 / Math.PI).toFixed(1)}) scale(${zone ? 1.5 : 1})`);
    }

    if (!this.destination) return;
    const moved = !this.routeOrigin || Math.hypot(x - this.routeOrigin.x, s - this.routeOrigin.s) >= 0.30;
    if (!forceRoute && !moved) return;
    this.routeOrigin = { x, s };
    this.route = routeBetween({ x, s }, this.destination, zone==='mall'?mallNetwork:zone==='estate'?estateNetwork:zone==='river'?RIVER_NETWORK:zone ? ZONE_NETWORK : NETWORK);
    // Only bridge the two station components when both outdoor legs exist.
    // Keep the selected destination so guidance resumes after leaving the hall.
    if (!zone && !this.route) {
      const south = DOORS.find(d => d.id === 'station');
      const north = DOORS.find(d => d.stationBridge);
      for (const [entry, exit, direction] of [[south,north,'Bridge Road'],[north,south,'Olympic Way']]) {
        const leg = routeBetween({x,s}, entry, NETWORK);
        if (!leg || !routeBetween(exit, this.destination, NETWORK)) continue;
        this.route = { ...leg, transfer: `Ticket hall → ${direction}` };
        break;
      }
    }
    // The collapsed HUD reads the route directly; the hidden SVG can wait.
    if(!this.isOpen && !forceRoute)return;
    if (!this.route) {
      this.routePath.setAttribute('d', '');
      this.distanceLabel.textContent = '—';
      this.routeLabel.textContent = 'Move closer to a path to start routing';
      return;
    }
    this.routePath.setAttribute('d', pathData(this.route.points, this.map));
    this.distanceLabel.textContent = `${Math.ceil(this.route.distance)} m`;
    this.routeLabel.textContent = this.route.transfer ?? `ROUTE TO ${this.destination.name.toUpperCase()}`;
  }

  get guidance() {
    if (!this.destination || !this.route) return null;
    let next = this.route.points.find(point => distance(point, this.player) > 0.35);
    if (!next) next = this.destination;
    const bearing = Math.atan2(next.x - this.player.x, next.s - this.player.s);
    return {
      name: this.route.transfer ?? this.destination.name,
      distance: this.route.distance,
      arrowRotation: (bearing - this.player.yaw) * 180 / Math.PI
    };
  }

  dispose() {
    this.panel.remove();
    this.toggleButton.remove();
  }
}
