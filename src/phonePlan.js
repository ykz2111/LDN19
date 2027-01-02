// Pure state rules shared by the rendered phone and the Node verification suite.
export const PHONE_WIDTH = 360, PHONE_HEIGHT = 780;
export const FILTERS = ['Original', 'Warm', 'Faded', 'Mono', 'Vivid'];
const clamp = n => Math.max(0, Math.min(255, Math.round(n)));
export function filterPixel(filter, r, g, b) {
  if (filter === 'Mono') { const gray = clamp(r * .299 + g * .587 + b * .114); return [gray, gray, gray]; }
  if (filter === 'Warm') return [clamp(r * 1.08 + 8), clamp(g * 1.02), clamp(b * .86)];
  if (filter === 'Faded') return [clamp(r * .79 + 37), clamp(g * .79 + 36), clamp(b * .79 + 34)];
  if (filter === 'Vivid') return [clamp((r - 128) * 1.25 + 128), clamp((g - 128) * 1.25 + 128), clamp((b - 128) * 1.25 + 128)];
  return [r, g, b];
}
// Build a small lookup once per look. Mono needs the three fractional
// contributions intact until the final rounding; all other channels separate.
const tables = new Map();
export function filterPixels(filter, pixels) {
  if (filter === 'Original' || !FILTERS.includes(filter)) return;
  const mono = filter === 'Mono';
  if (!tables.has(filter)) {
    const channels = Array.from({length:3}, () => mono ? new Float64Array(256) : new Uint8Array(256));
    for (let i=0; i<256; i++) {
      const rgb = mono ? [i*.299,i*.587,i*.114] : filterPixel(filter,i,i,i);
      for (let c=0;c<3;c++) channels[c][i]=rgb[c];
    }
    tables.set(filter,channels);
  }
  const [red,green,blue]=tables.get(filter);
  for (let i=0; i<pixels.length; i+=4) {
    const r=red[pixels[i]], g=green[pixels[i+1]], b=blue[pixels[i+2]];
    if (mono) pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(r+g+b);
    else { pixels[i]=r; pixels[i+1]=g; pixels[i+2]=b; }
  }
}

// A phone route temporarily drives the real HUD. Never clear a destination
// subsequently chosen elsewhere, or restore a route into another district.
export function phoneSession() {
  let route=null;
  return {
    lens:1, filter:0, grid:false,
    plot(map,id) {
      if (!route || route.zone!==map.zone || route.target!==map.destination) {
        route={zone:map.zone,previous:map.destination?.id};
      }
      map.selectDestination(id);
      route.target=map.destination;
    },
    restore(map) {
      if (route && map.zone===route.zone && map.destination===route.target) {
        if (route.previous!=null) map.selectDestination(route.previous);
        else map.clearRoute();
      }
      route=null;
    }
  };
}

// CSS pixel coordinates shared by the glass and the accessible HUD controls.
// Let the short layout grow wider rather than shrinking buttons below 44px.
export function phoneLayout(w,h,{left,right,top,bottom}) {
  const wide=w>h, edge=wide&&h<=560?10:Math.max(12,Math.min(28,w*.022));
  const rail=edge+(wide || w>600 ? 148 : 72);
  const room=h-top-bottom;
  const upper=wide?32:room<580?114:138;
  const lower=wide?34:176;
  const usable=Math.max(210,room-upper-lower);
  const width=Math.floor(Math.min(318,w-left-right-rail-16,Math.max(204,usable*.51)));
  const height=Math.floor(Math.min(usable,width*2.08));
  return {x:Math.floor(w-right-rail-width),y:Math.round(h-bottom-lower-height),width,height};
}
export function screenDensity(profile,dpr) {
  if (profile.preference==='performance'||profile.level>=3) return 1;
  return Math.min(profile.mobile?1.5:2,Math.max(profile.mobile?1:1.25,dpr));
}

export function clockLabel(seconds) {
  const date = new Date(Date.UTC(2019, 10, 11, 10, 9) + Math.max(0, seconds) * 1000);
  return `${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][date.getUTCDay()]} ${date.getUTCDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][date.getUTCMonth()]} ${date.getUTCFullYear()} · ${String(date.getUTCHours()).padStart(2,'0')}:${String(date.getUTCMinutes()).padStart(2,'0')}`;
}
export function addPhoto(photos, photo) { return [...photos, photo].slice(-24); }
export function hitRegion(regions, x, y) {
  return regions.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) ?? null;
}
const vector = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
function fruitFor(body, random) {
  const free = [];
  for(let y=0;y<27;y++)for(let x=0;x<21;x++)if(!body.some(p=>p.x===x&&p.y===y))free.push({x,y});
  return free.length ? free[Math.min(free.length-1, Math.max(0,Math.floor(random()*free.length)))] : null;
}
export function snakeStart(random=Math.random) {
  const body=[{x:10,y:13},{x:9,y:13},{x:8,y:13}];
  return {body, fruit:fruitFor(body,random), direction:'right', queued:[], score:0, over:false, paused:false};
}
export function snakeTurn(state, direction) {
  if(!Object.hasOwn(vector,direction) || state.over || state.paused || state.queued.length>=2) return state;
  const [dx,dy]=vector[direction], [ox,oy]=vector[state.queued.at(-1) || state.direction];
  // Only perpendicular turns consume a slot, including relative to a queued move.
  return dx*ox+dy*oy ? state : {...state,queued:[...state.queued,direction]};
}
export function snakeStep(state, random=Math.random) {
  if(state.over || state.paused)return state;
  const direction=state.queued[0] || state.direction, [dx,dy]=vector[direction];
  const head={x:state.body[0].x+dx,y:state.body[0].y+dy};
  const eating=!!state.fruit && head.x===state.fruit.x && head.y===state.fruit.y;
  const occupied=eating?state.body:state.body.slice(0,-1);
  if(head.x<0||head.x>=21||head.y<0||head.y>=27||occupied.some(p=>p.x===head.x&&p.y===head.y))return {...state,over:true,queued:[]};
  const body=[head,...(eating?state.body:state.body.slice(0,-1))];
  const fruit=eating?fruitFor(body,random):state.fruit;
  return {...state,body,fruit,score:state.score+Number(eating),direction,queued:fruit?state.queued.slice(1):[],over:!fruit};
}
export function snakeInterval(score) { return Math.max(.085,.24-score*.008); }
