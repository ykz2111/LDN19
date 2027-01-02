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
  return {body, fruit:fruitFor(body,random), direction:'right', queued:null, score:0, over:false, paused:false};
}
export function snakeTurn(state, direction) {
  if(!vector[direction] || state.over) return state;
  const [dx,dy]=vector[direction], [ox,oy]=vector[state.direction];
  return dx===-ox&&dy===-oy ? state : {...state,queued:direction};
}
export function snakeStep(state, random=Math.random) {
  if(state.over || state.paused)return state;
  const direction=state.queued || state.direction, [dx,dy]=vector[direction];
  const head={x:state.body[0].x+dx,y:state.body[0].y+dy};
  const eating=!!state.fruit && head.x===state.fruit.x && head.y===state.fruit.y;
  const occupied=eating?state.body:state.body.slice(0,-1);
  if(head.x<0||head.x>=21||head.y<0||head.y>=27||occupied.some(p=>p.x===head.x&&p.y===head.y))return {...state,over:true,queued:null};
  const body=[head,...(eating?state.body:state.body.slice(0,-1))];
  const fruit=eating?fruitFor(body,random):state.fruit;
  return {...state,body,fruit,score:state.score+Number(eating),direction,queued:null,over:!fruit};
}
export function snakeInterval(score) { return Math.max(.085,.24-score*.008); }
