import { InteriorKit, canvasTexture, fitText, drawRoundel } from './interiorKit.js';
import { BAKER, BAKER_ENTRIES } from './bakerPlan.js';

// Heritage reconstruction, not a surveyed or guaranteed public-access route.
// Historic England list entry 1239815 records a Chiltern House entrance formed
// c.1939 and linked to the Metropolitan booking hall by a corridor. The Greater
// London Authority also records the Chiltern Street subway as redundant and
// proposed for closure. Local +s runs from the station portal to Chiltern.
// Sources: https://historicengland.org.uk/listing/the-list/list-entry/1239815
// https://www.london.gov.uk/who-we-are/what-london-assembly-does/questions-mayor/find-an-answer/baker-street-station-underpass
export const BAKER_UNDERPASS_ORIGIN = { x: 40000, s: 70000 };
export const BAKER_UNDERPASS = Object.freeze({
  halfWidth: 3,
  length: 56,
  depth: 3.2,
  rampLength: 8
});

export function underpassFloor(x, s) {
  const { halfWidth, length, depth, rampLength } = BAKER_UNDERPASS;
  if (Math.abs(x) > halfWidth || Math.abs(s) > length / 2) return null;
  const rampStart = length / 2 - rampLength;
  const ramp = Math.max(0, (Math.abs(s) - rampStart) / rampLength);
  return ramp >= 1 ? 0 : -depth * (1 - ramp);
}

export function underpassWalkable(x, s) {
  const floor = underpassFloor(x, s);
  return floor !== null && Math.abs(x) < BAKER_UNDERPASS.halfWidth - .67 &&
    Math.abs(s) < BAKER_UNDERPASS.length / 2 - .12;
}

export function underpassPortalAt(x, s) {
  if (!underpassWalkable(x,s) || Math.abs(x) > 2.5) return null;
  if (s < -BAKER_UNDERPASS.length / 2 + 4) return BAKER_ENTRIES[0];
  if (s > BAKER_UNDERPASS.length / 2 - 4) return BAKER_ENTRIES.find(entry => entry.id === 'chiltern-subway');
  return null;
}

export function nearBakerUnderpass(x, s) {
  const entry = BAKER_ENTRIES.find(item => item.id === 'chiltern-subway');
  return !!entry && Math.hypot(x - entry.x, s - entry.s) < 3.4;
}

export function subwayEntry(x,s) {
  if(nearBakerUnderpass(x,s)) return 'chiltern';
  const main=BAKER_ENTRIES[0];
  return Math.hypot(x-main.x,s-main.s)<3.4 ? 'station' : null;
}

function signTexture(title, subtitle, accent = '#efc230') {
  return canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = '#132949'; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, 0, w, 12);
    drawRoundel(g, 92, 128, 48);
    fitText(g, title, 170, 91, w - 205, 60, '#ffffff', 800, 'left');
    fitText(g, subtitle, 170, 169, w - 205, 38, '#ffd583', 700, 'left');
  });
}

function buildPassage() {
  const k = new InteriorKit();
  const { halfWidth, length, depth } = BAKER_UNDERPASS;
  const step = .5;
  for (let s = -length / 2; s < length / 2; s += step) {
    const mid = s + step / 2;
    const floor = underpassFloor(0, mid) ?? -depth;
    k.ibox('satin', 0x77766f, 0, floor - .11, mid, halfWidth * 2, .22, step + .015);
    if(Math.abs(mid)>length/2-BAKER_UNDERPASS.rampLength) {
      k.ibox('satin',0xf3e7c4,0,floor+.008,mid-Math.sign(mid)*.21,5.9,.016,.075);
    }
    for(const side of [-1,1]) {
      k.ibox('matte',0x444949,side*2.39,floor+.005,mid,.13,.01,step);

    }
  }
  // One continuous soffit per flight. The slope follows the same rise/run
  // as the collision floor, including the two transitions to the level run.
  const knee=length/2-BAKER_UNDERPASS.rampLength;
  for(const [a,b] of [[-length/2,-knee],[-knee,knee],[knee,length/2]]) {
    const y0=underpassFloor(0,a), y1=underpassFloor(0,b);
    const angle=Math.atan2(y1-y0,b-a), span=Math.hypot(y1-y0,b-a);
    const y=(y0+y1)/2;
    k.push('matte',0x535454,'box',0,y+3.47,(a+b)/2,6.52,.38,span+.11,angle);
    for(const dir of [-1,1]) {
      k.ibox('matte',0x807d72,dir*3.13,y+1.6,(a+b)/2,.32,4+Math.abs(y1-y0),b-a);
      for(const [h,colour] of [[.13,0x353c3e],[1,0x5b3529],[2.65,0x904933],[3.14,0x443832]]) {
        k.push('gloss',colour,'box',dir*2.888,y+h,(a+b)/2,.076,.105,span+.035,angle);
      }
    }
    for(let d=a;d<b;d+=.5) {
      const centre=d+.25, floor=underpassFloor(0,centre);
      for(const dir of [-1,1]) {
        for(let j=0;j<15;j++) {
          const tint=j<5?0x547077:j===12?0x874936:(j+Math.round(d*2))%3?0xe1ddce:0xd9d3c4;
          k.push('satin',tint,'box',dir*2.945,floor+.11+j*.218,centre,.106,.212,.495/Math.cos(angle),angle);
        }
      }
    }
    for(let d=a+2;d<b;d+=4) {
      const y=underpassFloor(0,d);
      for(const x of [-1.4,1.4]) {
        k.push('metal',0x343b40,'box',x,y+3.23,d,.46,.115,2.38,angle);
        k.push('glow',0xfff1d9,'box',x,y+3.15,d,.32,.052,2.26,angle);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let s = -length/2; s < length/2; s += 4) {
      const y0 = underpassFloor(side * 2.65, s) ?? -depth;
      const y1 = underpassFloor(side * 2.65, s + 4) ?? -depth;
      k.irod('metal', 0x9aa3a6, side * 2.65, y0 + 1.02, s, side * 2.65, y1 + 1.02, s + 4, .045);
      for (const at of [s, s + 4]) {
        const y = underpassFloor(side * 2.65, at) ?? -depth;
        k.icyl('metal', 0x7d8789, side * 2.65, y + .52, at, .035, 1.04);
      }
    }
  }

  const stationSign = signTexture('BAKER STREET', 'Station  ·  Platforms 5–6  ·  Way out');
  const chilternSign = signTexture('CHILTERN STREET', '←  University of Westminster  ·  Way out');

  for (const side of [-1, 1]) {
    const s = side * (length / 2 - .18);
    const floor = underpassFloor(0, s) ?? 0;
    k.ibox('gloss',0x3e5365,0,1.6,side*28.18,6.24,3.8,.34);
    for(const x of [-2.4,-1.2,0,1.2,2.4])k.ibox('metal',0x273333,x,1.4,side*27.98,.1,3.25,.12);
    k.ibox('glow',0xffedc4,0,1.66,side*27.96,5.86,.08,.07);
    k.ibox('matte', 0x293b4b, 0, floor + 3.02, s, 6.4, .52, .24);
    k.sign(side < 0 ? stationSign : chilternSign, 0, floor + 2.42, s - side * .14, 5.4, 1.35, side < 0 ? 0 : Math.PI, { double: true });
    k.ibox('glow', 0xfff1cf, 0, floor + 3.28, s, 3.8, .06, .32);
  }
  for (const side of [-1, 1]) {
    const direction = side<0
      ? signTexture('Way out   ↑', 'Chiltern Street  ·  University of Westminster')
      : signTexture('Baker Street   ↑', 'Ticket hall  ·  Underground');
    k.sign(direction,0,-depth+2.68,side*.08,3.8,.95,side<0 ? 0 : Math.PI);
    k.ibox('metal',0x293b4b,0,-depth+2.68,side*.035,3.86,1,.07);
  }
  // Two practical lights are enough for the staged passage; the remaining
  // illumination comes from emissive strips and the shared scene ambience.
  k.lamp(0xffe2b0, 1.1, 19, 0, -depth + 2.8, -10);
  k.lamp(0xffe2b0, 1.1, 19, 0, -depth + 2.8, 10);
  const group = k.flush();
  group.name = 'Baker Street Chiltern House heritage corridor';
  group.position.set(BAKER_UNDERPASS_ORIGIN.x, 0, -BAKER_UNDERPASS_ORIGIN.s);
  return group;
}

export class BakerUnderpass {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.chunk = null;

  }

  start(entry = 'chiltern') {
    this.close();
    if (!this.chunk) {
      this.chunk = buildPassage();
      this.scene.root.add(this.chunk);
    }
    this.chunk.visible = true;
    this.active = true;
    const g = this.scene;
    this.x = 0;
    this.s = entry === 'station' ? -BAKER_UNDERPASS.length / 2 + 1 : BAKER_UNDERPASS.length / 2 - 1;
    this.y = underpassFloor(this.x, this.s) ?? 0;
    g.release();
    g.walker = null;
    g.v = 0;
    g.pitch = -.29;
    g.yaw = entry === 'station' ? 0 : Math.PI;
    g.x = BAKER_UNDERPASS_ORIGIN.x + this.x;
    g.s = BAKER_UNDERPASS_ORIGIN.s + this.s;
    g.y = this.y;
    g.bar.hidden = false;
    if (g.tube?.actions) g.tube.actions.forEach(action => { action.hidden = true; });
    g.game.cameraHistory.cut();
    this.update(0, 0, 0);
  }

  close() {
    if (!this.active) return;
    this.active = false;
    if (this.chunk) this.chunk.visible = false;
  }

  action() {
    if (!this.active) return false;
    const portal = underpassPortalAt(this.x, this.s);
    if (!portal) return false;
    this.exit();
    return true;
  }

  exit() {
    if (!this.active) return false;
    const pose=underpassPortalAt(this.x,this.s);
    if(!pose) return false;
    const south=pose.id==='chiltern-subway';
    this.close();
    const g = this.scene;
    // Step off the stair before turning east along the south pavement.
    g.x = pose.x;
    g.s = south ? pose.s+3.45 : pose.s;
    g.y = g.groundAt(g.x,g.s);
    g.yaw = south ? Math.atan2(BAKER.uniDoorX-g.x,BAKER.uniFront-4-g.s) : Math.PI;
    g.free=1;
    g.v = 0;
    g.walker = null;
    g.pitch = .02;
    g.tube?.update(0, 0, 0);
    g.game.cameraHistory.cut();
    return true;
  }

  update(dt, a, b) {
    if (!this.active) return false;
    const g = this.scene;
    const speed = dt * (g.sprinting ? 4.8 : 3.2) / Math.max(1, Math.hypot(a, b) || 1);
    const u = Math.sin(g.yaw), v = Math.cos(g.yaw);
    const dx = (a * v + b * u) * speed;
    const ds = (b * v - a * u) * speed;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,ds)/.15));
    const oldX=this.x, oldS=this.s;
    for(let i=0;i<steps;i++) {
      if(underpassWalkable(this.x+dx/steps,this.s)) this.x+=dx/steps;
      if(underpassWalkable(this.x,this.s+ds/steps)) this.s+=ds/steps;
    }
    g.stepAudio?.(Math.hypot(this.x-oldX,this.s-oldS),g.sprinting);
    if(Math.abs(this.s)>BAKER_UNDERPASS.length/2-.35) return this.exit();
    this.y = underpassFloor(this.x, this.s) ?? this.y;
    g.x = BAKER_UNDERPASS_ORIGIN.x + this.x;
    g.s = BAKER_UNDERPASS_ORIGIN.s + this.s;
    g.y = this.y;
    const cam = g.game.camera;
    cam.position.set(g.x, this.y + 1.56, -g.s);
    cam.rotation.set(g.pitch, -g.yaw, 0, 'YXZ');
    const portal = underpassPortalAt(this.x, this.s);
    g.prompt.hidden = !portal;
    g.prompt.textContent = portal ? `F · Exit to ${portal.name}` : '';
    if (g.doorButton) {
      g.doorButton.hidden = !portal;
      g.doorButton.setAttribute('aria-label', portal ? `Exit to ${portal.name}` : 'Go through the door');
    }
    const towardCampus=Math.cos(g.yaw)>=0;
    g.showRoute('BAKER STREET · MARYLEBONE ROAD',towardCampus?'Chiltern Street · University of Westminster':'Baker Street · Underground',
      Math.ceil(BAKER_UNDERPASS.length/2+(towardCampus?-this.s:this.s))+' m · Reconstructed subway');
    return true;
  }
}
