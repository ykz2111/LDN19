import { JUB_STOPS, MET_STOPS, FINCHLEY, BAKER_INDEX, NORTH_GREENWICH_INDEX } from './railPlan.js';
import {
  InteriorKit, canvasTexture, fitText, drawRoundel, propBox, tvScreen
} from './interiorKit.js';

// Wembley Park ticket hall, rebuilt from the station's documented features:
// a large hall (the 2002–06 rebuild raised capacity by 70%), self-service
// ticket machines, a wide gateline, live departure screens, five lifts and
// stairs to platforms 1–6. There are no escalators at Wembley Park. Platform
// numbering follows TfL's live data: 1 fast Metropolitan northbound, 2 local
// Metropolitan northbound, 3 Jubilee northbound, 4 Jubilee southbound,
// 5 local Metropolitan southbound and 6 fast Metropolitan southbound.
// Dimensions and fitting positions remain a playable estimate.

const BLUE = 0x123c91, NAVY = 0x0c2450, YELLOW = 0xf5c518, RED = 0xe1251b;
const JUBILEE = '#7b858f', MET = '#9b0058';

export function buildStationHall(ctx) {
  const { group, spec, S, solid } = ctx;
  const kit = new InteriorKit(S);
  const w = spec.width, d = spec.depth, h = spec.height;
  const concrete = S.concrete ? S.concrete.clone() : null;
  if (concrete) { concrete.color.setHex(0xb9bbb7); concrete.roughness = 0.82; }

  function lineBoard(g, x, y, line, colour, platform, direction, destination, wait) {
    g.fillStyle = colour === JUBILEE ? '#6f7a85' : '#8e0b52';
    g.fillRect(x, y, 8, 128);
    fitText(g, line.toUpperCase(), x + 24, y + 26, 318, 27, '#ffffff', 800, 'left');
    fitText(g, destination, x + 24, y + 68, 318, 31, '#ffe2a0', 800, 'left');
    fitText(g, `${direction} · Platform ${platform}`, x + 24, y + 104, 300, 21, '#c9d4dd', 600, 'left');
    fitText(g, wait, x + 456, y + 66, 92, 28, '#ffd166', 800, 'right');
  }

  const departure = canvasTexture(1024, 384, (g, cw, ch) => {
    g.fillStyle = '#070b10'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#111b26'; g.fillRect(0, 0, cw, 54);
    fitText(g, 'DEPARTURES', 26, 28, 220, 28, '#ffe6a8', 800, 'left');
    fitText(g, 'WEMBLEY PARK · ZONE 4', cw - 26, 28, 360, 22, '#9fb2c2', 700, 'right');
    lineBoard(g, 24, 72, 'Jubilee', JUBILEE, 3, 'Northbound', 'Stanmore via Kingsbury', '2 min');
    lineBoard(g, 24, 196, 'Jubilee', JUBILEE, 4, 'Southbound', 'Stratford via Neasden', '1 min');
    lineBoard(g, 520, 72, 'Metropolitan', MET, 2, 'Northbound', 'Uxbridge / Watford', '4 min');
    lineBoard(g, 520, 196, 'Metropolitan', MET, 5, 'Southbound', 'Aldgate via Finchley Rd', '3 min');
    g.fillStyle = '#f5c518'; g.fillRect(24, 338, cw - 48, 3);
    fitText(g, 'Platforms 1–6 · Change here for the Jubilee and Metropolitan lines', 32, 362, cw - 64, 22, '#d8e2e9', 600, 'left');
  });

  function machine(x, s, ry) {
    const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
    P('satin', 0x1b3b88, 0, 1.06, 0, 0.9, 2.04, 0.62);
    P('glow', YELLOW, 0, 1.99, -0.315, 0.74, 0.13, 0.03);
    P('satin', 0xe2e5e6, 0, 0.96, -0.33, 0.76, 1.7, 0.05);
    // Screen, contactless pad, card slot, ticket tray and instruction strip.
    P('matte', 0x10171f, 0.05, 1.43, -0.36, 0.46, 0.38, 0.035);
    for(let j=0;j<7;j++) P('matte',0x141d2a,0,.33+j*.048,-.357,.49,.022,.015);
    P('glow', 0x56a9e8, 0.05, 1.43, -0.385, 0.37, 0.29, 0.016);
    P('glow', 0xf8f3df, 0.05, 1.43, -0.397, 0.15, 0.1, 0.01);
    P('matte', 0x1b2733, -0.24, 1.31, -0.36, 0.22, 0.42, 0.04);
    P('glow', YELLOW, -0.24, 1.43, -0.388, 0.14, 0.14, 0.018);
    P('glow', 0x46c97c, 0.22, 1.12, -0.385, 0.07, 0.04, 0.018);
    P('matte', 0x1b2026, 0.05, 0.66, -0.37, 0.5, 0.16, 0.06);
    P('metal', 0xb9bec3, 0.05, 0.66, -0.405, 0.42, 0.04, 0.03);
    P('matte', 0x1a222b, 0, 0.26, -0.335, 0.62, 0.2, 0.03);
    P('matte', 0x2a2f35, 0, 0.07, -0.02, 0.94, 0.14, 0.7);
  }

  // ------------------------------------------------ wall ticket machines
  for (const s of [2.05, 3.05, 4.05, 5.05, 6.05]) {
    machine(-12.14, s, Math.PI / 2);
    solid(-12.18, s, 0.42, 0.52);
  }
  for (const s of [1.95, 2.95, 3.95]) {
    machine(12.14, s, -Math.PI / 2);
    solid(12.18, s, 0.42, 0.52);
  }

  // Cash machine on the right wall, as listed in station facilities.
  {
    const x = 12.16, s = 5.15, ry = -Math.PI / 2;
    const P = (finish, c, lx, y, ls, ww, hh, dd) => propBox(kit, finish, c, x, s, ry, lx, y, ls, ww, hh, dd);
    P('satin', 0x26313c, 0, 1.12, 0, 0.94, 2.24, 0.56);
    P('glow', 0x2f6db8, 0, 2.03, -0.29, 0.82, 0.26, 0.03);
    P('matte', 0x12171c, 0.02, 1.47, -0.3, 0.5, 0.34, 0.04);
    P('glow', 0x7fc4ff, 0.02, 1.47, -0.33, 0.4, 0.24, 0.016);
    P('matte', 0x1a2026, 0, 1.1, -0.29, 0.74, 0.16, 0.05);
    P('glow', 0x53c47b, 0.27, 1.26, -0.295, 0.08, 0.08, 0.02);
    P('matte', 0x11161a, 0, 0.78, -0.3, 0.46, 0.1, 0.06);
    solid(12.2, s, 0.42, 0.56);
  }

  // Sign over the self-service machines.
  const ticketSign = canvasTexture(640, 112, (g, cw, ch) => {
    g.fillStyle = '#0f2e62'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = YELLOW === 0xf5c518 ? '#f5c518' : '#f5c518'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'TICKETS  ·  OYSTER  ·  CONTACTLESS', cw / 2, ch * 0.56, cw - 50, 38, '#ffffff', 800);
  });
  kit.sign(ticketSign, -12.38, 2.72, 4.05, 4.9, 0.72, Math.PI / 2);
  kit.sign(ticketSign, 12.38, 2.72, 2.95, 3.3, 0.62, -Math.PI / 2);

  // ----------------------------------------------------------- entrance
  // Inner door portal, decals and the yellow Way out sign facing arrivals.
  for (const side of [-1, 1]) {
    kit.box(S['metal-bright'], side * 2.42, 1.42, 0.16, 0.12, 2.84, 0.22);
  }
  kit.box(S['metal-bright'], 0, 2.86, 0.16, 5.0, 0.12, 0.22);
  const wayOut = canvasTexture(768, 192, (g, cw, ch) => {
    g.fillStyle = '#f5c518'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#11151a';
    fitText(g, 'WAY OUT · OLYMPIC WAY & STADIUM', cw * 0.44, ch * 0.48, cw * 0.74, 52, '#11151a', 900);
    fitText(g, 'Grand Steps to Wembley Stadium & Arena', cw * 0.44, ch * 0.80, cw * 0.70, 24, '#232830', 700);
    g.font = 'bold 108px Arial'; g.textAlign = 'center'; g.fillText('↗', cw * 0.90, ch * 0.62);
  });
  kit.sign(wayOut, 0, 3.38, 0.36, 4.2, 0.92, Math.PI);

  // Daylight exterior backdrop beyond the open south doors (Olympic Way & Wembley Stadium Arch)
  const olympicBackdrop = canvasTexture(768, 512, (g, cw, ch) => {
    const sky = g.createLinearGradient(0, 0, 0, ch * 0.62);
    sky.addColorStop(0, '#a6c8e4'); sky.addColorStop(1, '#eef5fa');
    g.fillStyle = sky; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c4c7cb'; g.fillRect(0, ch * 0.62, cw, ch * 0.38);
    // Wembley Stadium Arch straight down Olympic Way
    g.strokeStyle = '#f8fafc'; g.lineWidth = 8;
    g.beginPath(); g.arc(cw / 2, ch * 0.63, 148, Math.PI, Math.PI * 2); g.stroke();
    g.fillStyle = '#8b96a0'; g.fillRect(cw / 2 - 140, ch * 0.54, 280, 44);
    for (const side of [-1, 1]) {
      g.fillStyle = side < 0 ? '#a85b43' : '#b7a894';
      g.fillRect(cw / 2 + side * 230 - 70, ch * 0.28, 140, ch * 0.4);
    }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, cw, ch);
  });
  const olympicView = kit.sign(olympicBackdrop, 0, 1.48, -0.42, 4.2, 2.85, Math.PI);
  (group.userData.views ??= []).push(olympicView.material);

  // -------------------------------------- Second Real-Life Exit: Bridge Road (A4089) Step-Free Street Portal
  // Located on the unpaid concourse wing (x = -8.4, s = 0.45) with TfL yellow Way Out lightbox & bus map
  {
    const bx = -8.4;
    for (const side of [-1, 1]) {
      kit.box(S['metal-bright'], bx + side * 1.65, 1.38, 0.24, 0.12, 2.76, 0.22);
    }
    kit.box(S['metal-bright'], bx, 2.78, 0.24, 3.42, 0.12, 0.22);
    const bridgeBackdrop = canvasTexture(512, 384, (g, cw, ch) => {
      const sky = g.createLinearGradient(0, 0, 0, ch * 0.54);
      sky.addColorStop(0, '#9ec2e0'); sky.addColorStop(1, '#eaf2f8');
      g.fillStyle = sky; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#6b7075'; g.fillRect(0, ch * 0.58, cw, ch * 0.42);
      // Redbrick Bridge Road shopping parade & red London double-decker bus passing outside
      g.fillStyle = '#9a5443'; g.fillRect(20, ch * 0.24, cw - 40, ch * 0.36);
      g.fillStyle = '#4b1e52'; g.fillRect(60, ch * 0.42, 180, 26);
      g.fillStyle = '#d42027'; g.fillRect(260, ch * 0.40, 175, 92);
      g.fillStyle = '#cbe0ee'; g.fillRect(272, ch * 0.43, 150, 28);
    });
    const bridgeView = kit.sign(bridgeBackdrop, bx, 1.38, 0.19, 3.16, 2.66, Math.PI);
    (group.userData.views ??= []).push(bridgeView.material);
    kit.box(S.glass, bx - 0.8, 1.36, 0.26, 1.45, 2.62, 0.04);
    kit.box(S.glass, bx + 0.8, 1.36, 0.26, 1.45, 2.62, 0.04);
    const bridgeWayOut = canvasTexture(768, 192, (g, cw, ch) => {
      g.fillStyle = '#f5c518'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'WAY OUT · BRIDGE ROAD (A4089)', cw * 0.46, ch * 0.44, cw * 0.78, 46, '#11151a', 900);
      fitText(g, 'Step-free street level · Buses 83 · 182 · 206 · 223 · 297', cw * 0.46, ch * 0.78, cw * 0.78, 23, '#1c222b', 700);
      g.font = 'bold 96px Arial'; g.textAlign = 'center'; g.fillText('↖', cw * 0.91, ch * 0.60);
    });
    kit.sign(bridgeWayOut, bx, 3.36, 0.36, 3.8, 0.88, Math.PI);
    const bridgeMat = canvasTexture(512, 160, (g, cw, ch) => {
      g.fillStyle = '#26313a'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'BRIDGE ROAD EXIT · STEP-FREE', cw / 2, ch * 0.48, cw - 40, 34, '#ffe28a', 800);
      fitText(g, 'PRESS E TO STEP OUT ONTO BRIDGE ROAD', cw / 2, ch * 0.78, cw - 40, 20, '#cfdbe3', 700);
    });
    kit.decal(bridgeMat, bx, 1.18, 2.4, 0.85, 0.013, 0, { roughness: 0.96 });
  }

  // Entrance mats and an inlaid wayfinding strip on the granite floor.
  const matTex = canvasTexture(512, 192, (g, cw, ch) => {
    g.fillStyle = '#26313a'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#4b5b67'; g.lineWidth = 6; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, 'WEMBLEY PARK', cw / 2, ch * 0.42, cw - 80, 46, '#e8edf0', 800);
    fitText(g, 'STATION · ZONE 4', cw / 2, ch * 0.74, cw - 150, 24, '#9fb0bc', 600);
  });
  kit.decal(matTex, 0, 1.25, 2.5, 1.05, 0.012, 0, { roughness: 0.96 });
  const stripTex = canvasTexture(64, 512, (g, cw, ch) => {
    g.fillStyle = '#d7d9d7'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c7a544'; for (let y = 0; y < ch; y += 64) g.fillRect(0, y, cw, 34);
  });
  kit.decal(stripTex, 0, 10.5, 1.1, 5.2, 0.010, 0, { roughness: 0.8 });

  // ------------------------------------------------------------- gateline
  const gateXs = [-5.2, -4.2, -3.2, -2.2, -1.2, -0.2, 0.8, 1.8, 2.8, 4.4];
  const gateS = 6.65;
  const gateGreen = 0x35c873, readerPad = YELLOW;
  for (let i = 0; i < gateXs.length; i++) {
    const x = gateXs[i], wide = i === gateXs.length - 1;
    kit.ibox('satin', 0xb4bac0, x, 0.52, gateS, wide ? 0.34 : 0.28, 1.04, 1.46);
    kit.ibox('satin', 0x6d757d, x, 1.06, gateS, wide ? 0.38 : 0.32, 0.06, 1.52);
    kit.ibox('satin', 0x2a3036, x, 0.08, gateS, wide ? 0.36 : 0.3, 0.16, 1.5);
    // Near and far reader pads, each with a contactless target and status light.
    for (const side of [-1, 1]) {
      const rs = gateS + side * 0.46;
      kit.ibox('matte',0x172531,x,.85,gateS+side*.74,.234,.215,.035);
      for(const wing of [-1,1]) kit.irod('glow',gateGreen,x,.802,gateS+side*.766,x+wing*.061,.88,gateS+side*.766,.012);
      for(let j=0;j<5;j++) kit.ibox('metal',0x434d5b,x,.24+.046*j,gateS+side*.739,.16,.012,.02);
      kit.ibox('gloss', readerPad, x, 1.115, rs, wide ? 0.27 : 0.22, 0.035, 0.3);
      kit.icyl('satin', 0x1d2227, x, 1.138, rs + side * 0.04, 0.065, 0.01);
      kit.ibox('glow', gateGreen, x, 1.14, rs - side * 0.1, 0.14, 0.012, 0.035);
    }
    // Glass paddle flaps (open on the central Way Out lane & wide accessible gate!).
    const leftFlap = i < gateXs.length - 2 && i % 2 === 0 && i !== 4;
    if (leftFlap) {
      const gap = gateXs[i + 1] - x;
      kit.box(S.glass, x + gap * 0.36, 0.78, gateS + 0.5, gap * 0.52, 0.52, 0.035, 0.28);
      kit.box(S.glass, x + gap * 0.36, 0.78, gateS - 0.5, gap * 0.52, 0.52, 0.035, -0.28);
    }
    solid(x, gateS, wide ? 0.2 : 0.16, 0.74);
  }
  // Fixed glass screens at the outer ends of the gateline.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -6.25 : 5.35;
    kit.box(S.glass, x, 0.74, gateS, 1.5, 1.34, 0.04, Math.PI / 2);
    kit.ibox('satin', 0xaab1b7, x, 1.43, gateS, 0.06, 0.06, 1.56);
    kit.ibox('satin', 0xaab1b7, x, 0.08, gateS, 0.06, 0.16, 1.6);
    for (const ds of [-0.78, 0.78]) kit.ibox('satin', 0x9aa2a8, x, 0.76, gateS + ds, 0.12, 1.4, 0.1);
    solid(x, gateS, 0.09, 0.82);
  }
  // Overhead line-direction sign on the portal beam.
  kit.ibox('matte', 0x19212a, -0.5, 2.94, gateS, 11.6, 0.16, 0.26);
  const gateHeader = canvasTexture(1024, 176, (g, cw, ch) => {
    g.fillStyle = '#0d274e'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f5c518'; g.fillRect(0, ch - 14, cw, 14);
    g.fillStyle = '#7b858f'; g.fillRect(26, 26, 18, 76);
    fitText(g, 'Jubilee line', 62, 52, 300, 42, '#ffffff', 800, 'left');
    fitText(g, 'Platforms 3 & 4', 62, 92, 300, 25, '#c7d2db', 600, 'left');
    g.fillStyle = '#9b0058'; g.fillRect(524, 26, 18, 76);
    fitText(g, 'Metropolitan line', 560, 52, 420, 40, '#ffffff', 800, 'left');
    fitText(g, 'Platforms 1, 2, 5 & 6', 560, 92, 420, 25, '#c7d2db', 600, 'left');
    fitText(g, 'Trains to all platforms via the gateline ahead', cw / 2, ch - 36, cw - 90, 25, '#f2f6f8', 700);
  });
  kit.sign(gateHeader, -0.5, 3.46, gateS - 0.2, 11.2, 1.34);

  // Hanging departure boards above the gate line.
  for (const x of [-4.3, 4.3]) {
    kit.ibox('matte', 0x14191f, x, 4.06, gateS - 0.2, 4.35, 1.6, 0.16);
    kit.sign(departure, x, 4.06, gateS - 0.3, 4.16, 1.44);
    for (const dx of [-1.5, 1.5]) kit.irod('metal', 0x8f979e, x + dx, 4.86, gateS - 0.2, x + dx, h - 0.02, gateS - 0.2, 0.022);
  }

  // Help point beside the gateline.
  {
    const x = 8.9, s = 7.65;
    kit.ibox('satin', 0x183c78, x, 1.12, s, 0.46, 2.24, 0.3);
    kit.ibox('glow', YELLOW, x, 2.02, s - 0.16, 0.4, 0.3, 0.04);
    const hp = canvasTexture(256, 192, (g, cw, ch) => {
      g.fillStyle = '#f5c518'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#16202a'; g.beginPath(); g.arc(cw / 2, 65, 38, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f5c518'; g.font = 'bold 62px Arial'; g.textAlign = 'center'; g.fillText('i', cw / 2, 86);
      fitText(g, 'HELP POINT', cw / 2, 148, cw - 30, 34, '#16202a', 800);
    });
    kit.sign(hp, x, 1.65, s - 0.165, 0.38, 0.34);
    kit.icyl('glow', 0x55c9ff, x, 1.12, s - 0.16, 0.055, 0.04, Math.PI / 2);
    kit.ibox('gloss', 0x0e1720, x, 1.12, s - 0.18, 0.38, 0.02, 0.004);
    solid(x, s, 0.29, 0.22);
  }

  // Toilets and waiting room direction blade on the right side.
  const blade = canvasTexture(512, 384, (g, cw, ch) => {
    g.fillStyle = '#0e274c'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f5c518'; g.fillRect(0, 0, cw, 14);
    fitText(g, 'WAITING ROOM', cw / 2, 68, cw - 60, 40, '#ffffff', 800);
    fitText(g, 'Toilets  ·  Baby change', cw / 2, 126, cw - 60, 30, '#d5e0e8', 700);
    fitText(g, 'Cash machine  ·  Help point', cw / 2, 176, cw - 60, 28, '#d5e0e8', 700);
    g.fillStyle = '#f5c518'; g.fillRect(40, 218, cw - 80, 3);
    fitText(g, 'LIFTS TO ALL PLATFORMS', cw / 2, 264, cw - 60, 34, '#f5c518', 800);
    fitText(g, 'Platforms 1–6', cw / 2, 322, cw - 60, 48, '#ffffff', 800);
  });
  kit.sign(blade, 10.2, 2.66, 8.6, 2.4, 1.8, -0.22);

  // Bench seating along the right-hand wall, away from the through route.
  function bench(s) {
    const x = 11.7;
    for (let i = -1; i <= 1; i++) {
      kit.ibox('satin', 0x8b949c, x, 0.44, s + i * 0.62, 0.62, 0.06, 0.5);
      kit.ibox('satin', 0x8b949c, x + 0.2, 0.74, s + i * 0.62, 0.07, 0.58, 0.5);
      kit.ibox('satin', 0x5f676e, x - 0.1, 0.22, s + i * 0.62, 0.08, 0.44, 0.4);
    }
    kit.irod('metal', 0xaeb6bd, x + 0.1, 0.68, s - 1.05, x + 0.1, 0.68, s + 1.05, 0.03);
    solid(x, s, 0.42, 1.1);
    // Perch seats beside the bench are part of the same casting.
    kit.ibox('satin', 0x8b949c, x, 0.46, s + 1.55, 0.48, 0.05, 0.48);
    solid(x, s + 1.55, 0.34, 0.34);
  }
  bench(9.35);
  bench(12.65 - 1.0);

  // Left wall poster lightboxes beyond the ticket machines.
  function poster(x, s, ry, ww, hh, bg, title, sub, lines, accent) {
    const tex = canvasTexture(512, 768, (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.fillStyle = accent; g.fillRect(0, 0, cw, 18);
      fitText(g, title, cw / 2, 128, cw - 64, 66, '#ffffff', 900);
      fitText(g, sub, cw / 2, 188, cw - 80, 28, accent, 800);
      g.fillStyle = accent; g.beginPath();
      g.arc(cw / 2, 392, 132, 0, Math.PI * 2); g.fill();
      g.fillStyle = bg; g.beginPath();
      g.arc(cw / 2, 392, 92, 0, Math.PI * 2); g.fill();
      fitText(g, lines[0], cw / 2, 600, cw - 70, 34, '#ffffff', 800);
      fitText(g, lines[1], cw / 2, 652, cw - 80, 24, '#c9d4dc', 600);
    });
    kit.sign(tex, x, 1.72, s, ww, hh, ry);
  }
  poster(-12.36, 7.55, Math.PI / 2, 1.45, 2.15, '#0e2d5d', 'See more', 'WITH THE TUBE', ['Wembley Park', 'Zone 4 · Jubilee & Metropolitan'], '#f5c518');
  poster(-12.36, 9.25, Math.PI / 2, 1.45, 2.15, '#13262f', 'Night Tube', 'FRIDAYS & SATURDAYS', ['Jubilee line', '24-hour service at weekends'], '#57b6e6');
  poster(10.6 - 0.01, 5.55, -Math.PI / 2, 1.1, 1.65, '#3a1313', 'Mind the gap', 'STAND BEHIND THE LINE', ['Platforms 1–6', 'Please take care on stairs'], '#e1251b');

  // ----------------------------------------------------- platform stairs
  // Stairwell opening: display treads step down in tone, flanked by glass
  // balustrades and steel handrails. The walk triggers the platform descent
  // metres before this point, matching the original transition.
  kit.ibox('matte', 0x15191d, 0, 0.006, 14.42, 5.6, 0.012, 0.86);
  const stepColours = [0x7e8387, 0x74797d, 0x6b7074, 0x62676b, 0x595e62, 0x505559, 0x474c50, 0x3d4246];
  for (let i = 0; i < stepColours.length; i++) {
    kit.ibox('satin',i?0xb7b9b7:YELLOW,0,.023-i*.0008,13.28+i*.15,5.48,.004,.021);
    kit.ibox('matte', stepColours[i], 0, 0.011 - i * 0.0008, 13.34 + i * 0.15, 5.5, 0.018, 0.145);
  }
  kit.ibox('glow', 0xffdda0, 0, 0.016, 13.43, 5.3, 0.004, 0.03);
  for (const side of [-1, 1]) {
    kit.box(S.glass, side * 2.95, 0.68, 13.7, 0.035, 1.06, 2.35);
    kit.irod('metal', 0xc0c7cd, side * 2.95, 1.18, 12.5, side * 2.95, 1.18, 13.3, 0.026);
    kit.irod('metal', 0xc0c7cd, side * 2.95, 1.18, 13.3, side * 2.95, 0.42, 14.92, 0.026);
    kit.ibox('satin', 0x8e969c, side * 2.95, 0.62, 12.56, 0.08, 1.24, 0.08);
    kit.ibox('satin', 0x8e969c, side * 2.95, 0.4, 14.82, 0.08, 0.8, 0.08);
    solid(side * 2.95, 13.7, 0.1, 1.24);
  }
  // Yellow tactile warning strip at the head of the stairs.
  const tactile = canvasTexture(128, 64, (g, cw, ch) => {
    g.fillStyle = '#e2b522'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c99a12';
    for (let x = 8; x < cw; x += 16) for (let y = 8; y < ch; y += 16) { g.beginPath(); g.arc(x, y, 4.2, 0, Math.PI * 2); g.fill(); }
  });
  kit.decal(tactile, 0, 12.96, 5.5, 0.42, 0.014, 0, { roughness: 0.82 });

  // Lifts: five lift doors on the back wall (three left, two right).
  {
    const bankA = new InteriorKit(S);
    const P = (finish, c, lx, y, ls, ww, hh, dd) => bankA.ibox(finish, c, -8.62 + lx, y, 14.72 + ls, ww, hh, dd, 0);
    const width = 3 * 1.32 + 0.3;
    P('matte', 0x1c2126, 0, 1.3, 0.04, width, 2.6, 0.2);
    for (let i = 0; i < 3; i++) {
      const lx = (i - 1) * 1.32;
      P('satin', 0xbcc1c5, lx - 0.3, 1.2, -0.1, 0.58, 2.24, 0.06);
      P('satin', 0xc6cacd, lx + 0.3, 1.2, -0.1, 0.58, 2.24, 0.06);
      P('matte', 0x262b30, lx, 1.2, -0.135, 0.025, 2.22, 0.03);
      P('matte', 0x13171b, lx, 2.48, -0.12, 0.66, 0.18, 0.06);
      P('glow', 0xffbf46, lx, 2.48, -0.16, 0.42, 0.09, 0.02);
    }
    P('metal', 0x92979c, 1.99, 1.2, -0.13, 0.14, 0.36, 0.05);
    P('glow', 0x4ec97a, 1.99, 1.28, -0.17, 0.06, 0.06, 0.02);
    solid(-8.62, 14.6, 2.18, 0.34);
    // The right bank is a second pair of doors.
    const P2 = (finish, c, lx, y, ls, ww, hh, dd) => bankA.ibox(finish, c, 8.82 + lx, y, 14.72 + ls, ww, hh, dd, 0);
    const width2 = 2 * 1.32 + 0.3;
    P2('matte', 0x1c2126, 0, 1.3, 0.04, width2, 2.6, 0.2);
    for (let i = 0; i < 2; i++) {
      const lx = (i - 0.5) * 1.32;
      P2('satin', 0xbcc1c5, lx - 0.3, 1.2, -0.1, 0.58, 2.24, 0.06);
      P2('satin', 0xc6cacd, lx + 0.3, 1.2, -0.1, 0.58, 2.24, 0.06);
      P2('matte', 0x262b30, lx, 1.2, -0.135, 0.025, 2.22, 0.03);
      P2('matte', 0x13171b, lx, 2.48, -0.12, 0.66, 0.18, 0.06);
      P2('glow', 0xffbf46, lx, 2.48, -0.16, 0.42, 0.09, 0.02);
    }
    P2('metal', 0x92979c, 1.33, 1.2, -0.13, 0.14, 0.36, 0.05);
    P2('glow', 0x4ec97a, 1.33, 1.28, -0.17, 0.06, 0.06, 0.02);
    solid(8.82, 14.6, 1.5, 0.34);
    bankA.flush(group);
  }
  const liftsLabel = canvasTexture(1024, 112, (g, cw, ch) => {
    g.fillStyle = '#102b54'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'LIFTS TO ALL PLATFORMS', cw / 2, ch * 0.52, cw - 60, 42, '#ffffff', 800);
  });
  kit.sign(liftsLabel, -8.62, 2.86, 14.48, 4.1, 0.46);
  kit.sign(liftsLabel, 8.82, 2.86, 14.48, 2.8, 0.42);
  // Station roundel and platform name on the back wall over the stairs.
  const backRoundel = canvasTexture(1024, 384, (g, cw, ch) => {
    g.fillStyle = '#e9e8e3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#123c91'; g.fillRect(0, ch - 22, cw, 22);
    drawRoundel(g, cw / 2, 132, 74, 'WEMBLEY PARK', '#123c91');
    fitText(g, 'PLATFORMS 1–6  ·  LIFTS & STAIRS ↓', cw / 2, 286, cw - 90, 38, '#15283f', 800);
  });
  kit.sign(backRoundel, 0, 4.28, 14.88, 4.9, 1.84);

  // Platform directory between the stairs and the right-hand lifts.
  const directory = canvasTexture(512, 640, (g, cw, ch) => {
    g.fillStyle = '#10161d'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f5c518'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'PLATFORMS', cw / 2, 46, cw - 60, 40, '#ffffff', 800);
    const rows = [
      ['1', 'Metropolitan', 'Northbound fast', 'Harrow-on-the-Hill', MET],
      ['2', 'Metropolitan', 'Northbound', 'Uxbridge / Watford', MET],
      ['3', 'Jubilee', 'Northbound', 'Stanmore via Kingsbury', JUBILEE],
      ['4', 'Jubilee', 'Southbound', 'Stratford via Neasden', JUBILEE],
      ['5', 'Metropolitan', 'Southbound', 'Aldgate via Finchley Rd', MET],
      ['6', 'Metropolitan', 'Southbound fast', 'Baker Street / Aldgate', MET]
    ];
    rows.forEach(([num, line, dir, dest, colour], i) => {
      const y = 96 + i * 84;
      g.fillStyle = '#1a222b'; g.fillRect(24, y, cw - 48, 70);
      g.fillStyle = colour; g.fillRect(24, y, 58, 70);
      fitText(g, num, 53, y + 36, 44, 40, '#ffffff', 900);
      fitText(g, `${line} · ${dir}`, 96, y + 20, cw - 130, 21, '#ffffff', 800, 'left');
      fitText(g, dest, 96, y + 48, cw - 130, 22, '#f2cf7b', 700, 'left');
    });
    fitText(g, 'Please take care on stairs · Lifts available', cw / 2, 616, cw - 60, 20, '#9fb0bd', 600);
  });
  kit.sign(directory, 5.15, 1.82, 14.78, 1.7, 2.4);
  kit.ibox('matte', 0x14191f, 5.15, 1.82, 14.84, 1.82, 2.52, 0.08);

  // Right wall network map, large and legible, showing both Metropolitan
  // (Wembley Park ↔ Baker Street) and the extended Jubilee corridor to North Greenwich.
  const mapTex = canvasTexture(1024, 768, (g, cw, ch) => {
    g.fillStyle = '#f6f4ef'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#0e274c'; g.fillRect(0, 0, cw, 82);
    fitText(g, 'JUBILEE & METROPOLITAN LINES', cw / 2, 42, cw - 70, 40, '#ffffff', 800);
    fitText(g, 'Wembley Park ↔ Baker Street ↔ North Greenwich (The O₂)', cw / 2, 108, cw - 80, 22, '#3c4c5c', 700);
    const leftCount = BAKER_INDEX + 1; // 0..9 on left column
    const rightCount = JUB_STOPS.length - leftCount; // 10..19 on right column
    const rowL = i => 154 + i * 54;
    const rowR = i => 154 + i * 54;
    // Left column: Wembley Park → Baker Street (both lines)
    g.strokeStyle = JUBILEE; g.lineWidth = 12;
    g.beginPath(); g.moveTo(116, rowL(0)); g.lineTo(116, rowL(BAKER_INDEX)); g.stroke();
    g.strokeStyle = MET; g.lineWidth = 12;
    g.beginPath(); g.moveTo(170, rowL(0)); g.lineTo(170, rowL(BAKER_INDEX)); g.stroke();
    // Connector bend from Baker Street across to Bond Street (right column)
    g.strokeStyle = JUBILEE; g.lineWidth = 12;
    g.beginPath();
    g.moveTo(116, rowL(BAKER_INDEX));
    g.lineTo(116, 668);
    g.lineTo(548, 668);
    g.lineTo(548, rowR(0));
    g.lineTo(548, rowR(rightCount - 1));
    g.stroke();

    for (let i = 0; i < leftCount; i++) {
      const name = JUB_STOPS[i];
      const both = MET_STOPS.includes(name);
      g.fillStyle = '#fff'; g.lineWidth = 4; g.strokeStyle = '#142643';
      g.beginPath(); g.roundRect(105, rowL(i) - 11, both ? 76 : 22, 22, 11); g.fill(); g.stroke();
      fitText(g, name, 204, rowL(i), 285, 25, '#142643', both ? 850 : 600, 'left');
      if (i === FINCHLEY) fitText(g, 'Cross-platform', 488, rowL(i), 140, 17, MET, 700, 'right');
      if (i === BAKER_INDEX) fitText(g, 'Met terminus', 488, rowL(i), 140, 17, MET, 700, 'right');
    }
    for (let j = 0; j < rightCount; j++) {
      const idx = leftCount + j;
      const name = JUB_STOPS[idx];
      const major = ['Westminster', 'Waterloo', 'London Bridge', 'Canary Wharf', 'North Greenwich'].includes(name);
      g.fillStyle = '#fff'; g.lineWidth = 4; g.strokeStyle = '#142643';
      g.beginPath(); g.arc(548, rowR(j), major ? 12 : 9, 0, Math.PI * 2); g.fill(); g.stroke();
      fitText(g, name, 578, rowR(j), 260, 25, '#142643', major ? 850 : 650, 'left');
      if (idx === NORTH_GREENWICH_INDEX) fitText(g, 'The O₂', 980, rowR(j), 120, 20, '#1246a6', 800, 'right');
      else if (name === 'Canary Wharf') fitText(g, 'DLR · E14', 980, rowR(j), 120, 18, '#007d80', 700, 'right');
      else if (name === 'Westminster') fitText(g, 'Thames Walk', 980, rowR(j), 140, 17, '#34495e', 700, 'right');
    }
    g.fillStyle = JUBILEE; g.fillRect(48, 712, 18, 18);
    fitText(g, 'Jubilee line (Wembley Park ↔ North Greenwich · 38 min)', 76, 722, 520, 20, '#2b3540', 700, 'left');
    g.fillStyle = MET; g.fillRect(620, 712, 18, 18);
    fitText(g, 'Metropolitan line (to Baker St · 14 min)', 648, 722, 340, 20, '#2b3540', 700, 'left');
  });
  kit.sign(mapTex, 12.36, 2.24, 9.55, 3.9, 2.6, -Math.PI / 2);
  kit.ibox('satin', 0x1c2228, 12.4, 2.24, 9.55, 0.05, 2.76, 4.06);

  // Additional art / safety boards on the left wall near the stairs.
  poster(-12.36, 11.1, Math.PI / 2, 1.45, 2.15, '#0e274c', 'Stand clear', 'OF THE PLATFORM EDGE', ['Take your time', 'Lifts available to every platform'], '#f5c518');
  // A second departure board angled for passengers leaving the stairs.
  kit.ibox('matte', 0x14191f, 0, 4.04, 10.2, 4.3, 1.55, 0.14);
  const departure2 = canvasTexture(768, 288, (g, cw, ch) => {
    g.fillStyle = '#070b10'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'NEXT TRAINS', 22, 26, 220, 25, '#ffe6a8', 800, 'left');
    const rows = [
      ['4', 'Jubilee', 'Stratford', '1 min', JUBILEE],
      ['3', 'Jubilee', 'Stanmore', '2 min', JUBILEE],
      ['5', 'Metropolitan', 'Aldgate', '3 min', MET],
      ['2', 'Metropolitan', 'Uxbridge', '4 min', MET]
    ];
    rows.forEach(([p, line, dest, wait, colour], i) => {
      const y = 56 + i * 54;
      g.fillStyle = colour; g.fillRect(18, y, 48, 46);
      fitText(g, p, 42, y + 24, 42, 32, '#ffffff', 900);
      fitText(g, line, 82, y + 16, 220, 20, '#9fb0bd', 600, 'left');
      fitText(g, dest, 82, y + 36, 260, 26, '#ffffff', 800, 'left');
      fitText(g, wait, cw - 20, y + 25, 90, 26, '#ffd166', 800, 'right');
    });
  });
  kit.sign(departure2, 0, 4.04, 10.11, 4.08, 1.38);
  for (const dx of [-1.6, 1.6]) kit.irod('metal', 0x8f979e, dx, 4.8, 10.2, dx, h - 0.02, 10.2, 0.022);

  // ------------------------------------------------------ ceiling treatment
  // Exposed blue transfer beams, linear luminaires, ventilation slots.
  for (const s of [0.7, 4.35, 8.9, 11.9]) {
    kit.box(S['metal'], 0, h - 0.26, s, w - 0.5, 0.3, 0.34);
    for (const x of [-7, 0, 7]) {
      kit.ibox('glow', 0xf2f6ff, x, h - 0.43, s + 0.65, 2.8, 0.05, 0.16);
    }
  }
  for (const x of [-8.5, -4.2, 0, 4.2, 8.5]) {
    kit.ibox('matte', 0x20252b, x, h - 0.48, 7.3, 0.55, 0.07, 3.6);
    for (let i = 0; i < 4; i++) kit.ibox('glow', 0xeef4ff, x, h - 0.53, 5.75 + i * 0.95, 0.4, 0.04, 0.68);
  }
  for (const x of [-10.0, 10.0]) kit.ibox('matte', 0x9aa1a7, x, h - 0.05, 8.8, 0.9, 0.08, 0.9);

  // Camera-facing extract grilles and a CCTV dome on the ceiling.
  kit.icyl('satin', 0x171b20, -3.2, h - 0.14, 3.4, 0.11, 0.12);
  kit.ibox('glow', 0x58b6ec, -3.2, h - 0.205, 3.4, 0.06, 0.015, 0.06);
  kit.icyl('satin', 0x171b20, 3.2, h - 0.14, 8.7, 0.11, 0.12);
  kit.icyl('satin', 0x171b20, 10.6, h - 0.14, 1.2, 0.11, 0.12);

  // Warm-white practical lights; the room shell adds the broad fill.
  kit.lamp(0xf0f5ff, 15, 15, -7.2, 4.3, 8.0);
  kit.lamp(0xf0f5ff, 15, 15, 7.2, 4.3, 8.0);
  kit.lamp(0xffe6c2, 9, 11, 0, 4.7, 13.0);

  kit.flush(group);
  group.add(kit.group);
  return kit.obstacles;
}
