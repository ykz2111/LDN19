import * as THREE from 'three';
import { createCharacter } from './characters.js';
import { crowdBatches } from './crowdBatches.js';
import { DOORS, PITCH, carOffset } from './railPlan.js';

const colours = [0x243b53, 0x96474a, 0x5d6654, 0x462d4b];
const sharedBox = new THREE.BoxGeometry(1, 1, 1);
function prop(parent, colour, x, y, z, w, h, d) {
  const mesh = new THREE.Mesh(sharedBox, new THREE.MeshStandardMaterial({ color: colour, roughness: .72 }));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// All poses and batches use the parent frame (train or island). Changing
// direction or station only moves that frame. No passenger owns door state.
export function passengerGroup(parent, stock = null) {
  const root = new THREE.Group(), riders = [];
  root.name = stock ? 'Carriage passengers' : 'Waiting passengers';
  parent.add(root);
  let seed = stock ? 1603 : 2019;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

  function add(x, s, facing, seated = false, event = false, roleOverride = null) {
    const index = riders.length;
    const role = roleOverride || ['employee', 'tourist', 'student', 'parent'][index % 4];
    const { group, parts, scale } = createCharacter(role, rng, { seated });
    group.position.set(x, seated ? .54 + .08 * scale : .018, -s);
    group.rotation.y = facing;
    root.add(group);
    const kind = index % 6;
    const { torso, head } = parts;
    // Props live in chest/head space so leaning, breathing and balance carry them.
    if (!roleOverride) {
      if (kind === 1 || kind === 4) {
        prop(torso, 0x15181e, .11, .21, .24, .082, .15, .014).rotation.x = .34;
        prop(torso, kind === 4 ? 0x9cd4f2 : 0x79a8c1, .11, .216, .233, .072, .126, .015).rotation.x = .34;
      } else if (kind === 2) {
        for (const side of [-1, 1]) {
          const sheet = prop(torso, 0xe3decd, side * .098, .18, .27, .206, .265, .009);
          sheet.rotation.set(.28, side * .24, 0);
          for (let i = 0; i < 5; i++) {
            const line = prop(torso, i ? 0x807e76 : 0x393e47, side * .098, .27 - i * .042, .302 - i * .012, .16, i ? .009 : .027, .012);
            line.rotation.copy(sheet.rotation);
          }
        }
      } else if (kind === 5 && head) {
        // Over-ear commuter headphones for passengers listening to music on board!
        const hpColour = [0x1c232d, 0xb8293d, 0x265d85][index % 3];
        prop(head, hpColour, -.118, .02, 0, .036, .09, .08);
        prop(head, hpColour, .118, .02, 0, .036, .09, .08);
        prop(head, hpColour, 0, .125, 0, .24, .024, .038);
      } else if (!seated && kind === 3) {
        prop(group, colours[index % 4], .32, .27, .05, .22, .49, .32);
        for (const z of [-.045, .145]) prop(group, 0xadb9c4, .32, .665, z, .014, .32, .014);
        prop(group, 0x202530, .32, .824, .05, .028, .031, .24);
      }
    }
    if (event) {
      prop(torso, 0xb61c2b, 0, .49, .035, .31, .095, .258);
      prop(torso, 0xf5ebdf, .092, .29, .145, .12, .33, .035);
    }
    const rider = { group, parts, kind, x, s, event, seated, phase: rng() * Math.PI * 2, facing };
    riders.push(rider);
    return rider;
  }

  if (stock) {
    const { count, width } = stock.userData;
    for (let i = 0; i < count; i++) {
      const centre = carOffset(i, count);
      for (const side of [-1, 1]) {
        const a = add(side * (width / 2 - .37), centre + side * .94, -side * Math.PI / 2, true);
        a.chatting = (i % 2 === 0);
        add(side * .58, centre + side * 3.48, -side * Math.PI / 2);
        const b = add(side * (width / 2 - .37), centre - side * .47, -side * Math.PI / 2, true, true);
        b.chatting = true;
      }
    }
  } else {
    for (let carriage = -1; carriage <= 1; carriage++) for (const door of DOORS) {
      const s = carriage * PITCH + door;
      add(1.29, s + .91, Math.PI * .49);
      add(1.32, s - .91, Math.PI * .53, false, true);
      add(.6, s - .74, Math.PI * .48, false, true);
    }
    // Licensed TfL Busker on the platform pitch (s = -11), shown at busker stations!
    const busker = add(.58, -11, -Math.PI * .42, false, false, 'student');
    busker.busker = true;
    const { torso } = busker.parts;
    // Acoustic guitar + brass sax/keys prop group attached to busker chest
    const guitar = prop(torso, 0xb86f34, .04, .18, .22, .34, .24, .07);
    guitar.rotation.z = .36;
    prop(torso, 0x3b2416, .27, .31, .22, .34, .048, .03).rotation.z = .36;
    prop(torso, 0x1c1412, .01, .18, .258, .085, .085, .012);
    // Admiring listener watching the busker perform
    const fan = add(-.65, -10.3, Math.PI * .68, false, false, 'tourist');
    fan.buskerFan = true;
  }

  // At Finchley Road both services share the island. Transfer walkers
  // cross at aligned door centres only while both trains are open.
  if (!stock) for (const door of [-7.5, 2.5, 12.5]) {
    const walker = add(-3.55, door, Math.PI / 2);
    walker.transfer = true;
  }

  let openedAt = null;
  const draw = crowdBatches(root), viewer = new THREE.Vector3();
  return {
    root,
    update(camera, time, matchDay, lean, clearance, transferOpen = false, side = 1, hasBusker = false) {
      if (!transferOpen) openedAt = null;
      else if (openedAt === null) openedAt = time;
      root.updateWorldMatrix(true, false);
      root.worldToLocal(viewer.copy(camera.position));
      for (const rider of riders) {
        const { parts: p, group: g, kind, s, phase, seated, event } = rider;
        if (rider.busker || rider.buskerFan) {
          const d = Math.hypot(viewer.x - g.position.x, viewer.z + s);
          g.visible = hasBusker && d < 36 && d > .45;
          if (!g.visible) continue;
          const groove = time * 4.2 + phase;
          if (rider.busker) {
            p.torso.rotation.z = .055 * Math.sin(groove * .5);
            p.torso.rotation.x = -.04 + .035 * Math.sin(groove);
            p.head.rotation.x = .08 + .09 * Math.sin(groove);
            p.head.rotation.y = .18 * Math.sin(groove * .35);
            p.leftArm.rotation.x = -.58;
            p.rightArm.rotation.x = -.45 + .22 * Math.sin(groove * 2);
            if (p.leftArm.elbow) p.leftArm.elbow.rotation.x = -1.1;
            if (p.rightArm.elbow) p.rightArm.elbow.rotation.x = -1.25 + .18 * Math.sin(groove * 2);
          } else {
            p.head.rotation.x = .05 * Math.sin(groove);
            p.head.rotation.y = .12 * Math.sin(groove * .4);
            p.torso.rotation.z = .02 * Math.sin(groove * .5);
            p.leftArm.rotation.x = -.15;
            p.rightArm.rotation.x = -.18;
          }
          continue;
        }
        if (rider.transfer) {
          const travel = (time - openedAt) * 1.48 - phase * .4;
          if (!transferOpen || travel < 0 || travel > 7.1) { g.visible = false; continue; }
          g.position.x = travel - 3.55;
        }
        const d = Math.hypot(viewer.x - g.position.x, viewer.z + s);
        g.visible = (!event || matchDay) && d < 32 && d > .47;
        if (!g.visible) continue;
        const beat = time + phase;
        if (!stock) {
          const away = rider.transfer ? 0 : (s % 5 + 5) % 5 > 2.5 ? 1 : -1;
          g.position.z = -s - away * clearance * .27;
          p.leftLeg.rotation.x = rider.transfer ? .39 * Math.sin(beat * 7) : .14 * clearance * Math.sin(beat * 6);
          p.rightLeg.rotation.x = -p.leftLeg.rotation.x;
        }
        const reading = kind === 1 || kind === 2 || kind === 4;
        const musicBob = kind === 5;
        const conversing = !!rider.chatting && !reading;
        p.head.rotation.y = (reading ? .06 : conversing ? .38 : .28) * Math.sin(beat * (conversing ? 1.1 : .68));
        p.head.rotation.x = (reading ? .36 : .02) + (musicBob ? .08 * Math.sin(beat * 4.5) : .03 * Math.sin(beat));
        if (!stock && !rider.transfer) {
          const dz = 6 * side - s;
          const looking = Math.abs(dz) < 9 && !reading && Math.sin(beat * .66) > .04;
          g.rotation.y = looking ? Math.atan2(-rider.x, -dz) : Math.PI * .5;
          if (looking) {
            p.head.rotation.y = 0;
            p.head.rotation.x = -Math.atan2(1.2, Math.hypot(dz, rider.x));
          }
        }
        p.torso.rotation.z = .016 * Math.cos(beat * .93) + lean * Math.sin(g.rotation.y) * (seated ? .39 : 1);
        p.torso.rotation.x = -.028 + .013 * Math.sin(beat * 2);
        for (const [arm, armSide] of [[p.leftArm, -1], [p.rightArm, 1]]) {
          const active = kind === 2 || (reading && armSide === 1);
          const gesture = conversing && armSide === 1 ? -.25 * Math.max(0, Math.sin(beat * 1.9)) : 0;
          arm.rotation.x = rider.transfer ? armSide * p.leftLeg.rotation.x : active ? -.34 : seated ? -.63 + gesture : -.06 + gesture;
          if (arm.elbow) arm.elbow.rotation.x = active ? -1.38 : seated ? -.55 + gesture * .8 : -.09;
        }
      }
      draw(viewer);
    }
  };
}
