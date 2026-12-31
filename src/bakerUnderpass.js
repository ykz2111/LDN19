import { InteriorKit, canvasTexture, fitText, drawRoundel } from './interiorKit.js';
import { BAKER_ENTRIES } from './bakerPlan.js';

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
  return floor !== null && Math.abs(x) < BAKER_UNDERPASS.halfWidth - .35 &&
    Math.abs(s) < BAKER_UNDERPASS.length / 2 - .12;
}

export function underpassPortalAt(x, s) {
  if (Math.abs(x) > 2.5) return null;
  if (s < -BAKER_UNDERPASS.length / 2 + 4) return BAKER_ENTRIES[0];
  if (s > BAKER_UNDERPASS.length / 2 - 4) return BAKER_ENTRIES.find(entry => entry.id === 'chiltern-subway');
  return null;
}

export function nearBakerUnderpass(x, s) {
  const entry = BAKER_ENTRIES.find(item => item.id === 'chiltern-subway');
  return !!entry && Math.hypot(x - entry.x, s - entry.s) < 3.4;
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
    k.ibox('matte', 0x4c5154, 0, floor - .025, mid, .16, .05, step + .02);
  }
  for (let s = -length / 2; s < length / 2; s += 2) {
    const mid = s + 1;
    const floor = underpassFloor(0, mid) ?? -depth;
    for (const side of [-1, 1]) {
      k.ibox('matte', 0xb7b0a2, side * (halfWidth + .16), floor + 1.65, mid, .32, 3.3, 2.04);
      k.ibox('satin', 0x6f7c82, side * (halfWidth - .02), floor + .48, mid, .08, .96, 2.04);
      k.ibox('matte', 0x8e5b45, side * (halfWidth - .07), floor + 2.55, mid, .06, .32, 2.04);
    }
    k.ibox('matte', 0x555b60, 0, floor + 3.35, mid, halfWidth * 2 + .65, .22, 2.04);
    if (Math.round((mid + length / 2) / 2) % 2 === 0) {
      for (const x of [-1.25, 1.25]) k.ibox('glow', 0xfff1cf, x, floor + 3.18, mid, .72, .055, 1.55);
    }
  }
  for (const side of [-1, 1]) {
    for (let s = -20; s <= 20; s += 4) {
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
  const chilternSign = signTexture('CHILTERN HOUSE', 'Historic corridor  ·  c.1939', '#e1251b');
  const directionSign = signTexture('MARYLEBONE ROAD', 'Station  ←   ·   Chiltern House  →');
  for (const side of [-1, 1]) {
    const s = side * (length / 2 - .18);
    const floor = underpassFloor(0, s) ?? 0;
    k.ibox('matte', 0x293b4b, 0, floor + 3.02, s, 6.4, .52, .24);
    k.sign(side < 0 ? stationSign : chilternSign, 0, floor + 2.42, s - side * .14, 5.4, 1.35, side < 0 ? 0 : Math.PI, { double: true });
    k.ibox('glow', 0xfff1cf, 0, floor + 3.28, s, 3.8, .06, .32);
  }
  for (const side of [-1, 1]) {
    k.sign(directionSign, 0, -depth + 2.72, side * .16, 5.6, 1.4, side < 0 ? 0 : Math.PI, { double: true });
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
    this.returnPose = null;
  }

  start(returnPose = {}, entry = 'chiltern') {
    this.close();
    if (!this.chunk) {
      this.chunk = buildPassage();
      this.scene.root.add(this.chunk);
    }
    this.chunk.visible = true;
    this.active = true;
    this.returnPose = {
      x: returnPose.x ?? BAKER_ENTRIES.find(item => item.id === 'chiltern-subway').x,
      s: returnPose.s ?? BAKER_ENTRIES.find(item => item.id === 'chiltern-subway').s,
      y: returnPose.y,
      yaw: returnPose.yaw ?? Math.PI
    };
    const g = this.scene;
    this.x = 0;
    this.s = entry === 'station' ? -BAKER_UNDERPASS.length / 2 + 1 : BAKER_UNDERPASS.length / 2 - 1;
    this.y = underpassFloor(this.x, this.s) ?? 0;
    g.release();
    g.walker = null;
    g.v = 0;
    g.pitch = .02;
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
    const pose = this.returnPose;
    this.close();
    const g = this.scene;
    g.x = pose.x;
    g.s = pose.s;
    g.y = pose.y ?? g.groundAt(pose.x, pose.s);
    g.yaw = pose.yaw;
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
    if (underpassWalkable(this.x + dx, this.s)) this.x += dx;
    if (underpassWalkable(this.x, this.s + ds)) this.s += ds;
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
    g.showRoute('BAKER STREET · HERITAGE RECONSTRUCTION', portal?.name || 'Chiltern House corridor', 'Illustrative layout · not a surveyed public-access route');
    return true;
  }
}
