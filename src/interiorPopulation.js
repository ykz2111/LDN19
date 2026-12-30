import * as THREE from 'three';
import { createCharacter } from './characters.js';
import { createCrowdBatches } from './crowdBatch.js';

const PLACES = {
  westminster: [
    ['student', -8.2, 2.6, 0.2], ['student', 8.1, 2.5, -0.2],
    ['student', -2.6, 3.0, 0.3], ['student', 2.7, 3.0, -0.3],
    ['teacher', -1.2, 11.8, Math.PI], ['student', 1.2, 11.8, Math.PI],
    ['student', -7.7, 12.0, 0.4], ['student', 7.7, 12.0, -0.4],
    ['teacher', 3.6, 16.6, Math.PI]
  ],
  felda: [
    ['student', -6.1, 2.1, 0.1], ['employee', 5.7, 2.2, -0.2],
    ['student', 5.8, 7.8, Math.PI], ['employee', -6.0, 8.4, 0.2],
    ['student', -5.2, 14.2, 0.5], ['student', 5.1, 14.0, -0.5],
    ['student', -5.0, 19.2, 0.3], ['employee', 5.4, 19.0, -0.3]
  ],
  scape: [
    ['student', -7.0, 1.7, 0.1], ['employee', 7.1, 1.7, -0.1],
    ['student', -7.8, 8.2, 0.3], ['student', 7.8, 8.2, -0.3],
    ['employee', -5.8, 15.1, 0.5], ['student', 5.8, 15.2, -0.5],
    ['student', -6.1, 21.7, 0.4], ['student', 6.4, 22.0, -0.4]
  ],
  raffles: [
    ['student', -3.6, 1.5, 0.2], ['employee', 3.6, 1.5, -0.2],
    ['student', -7.2, 9.2, 0.5], ['student', 7.0, 10.4, -0.5],
    ['student', -7.0, 20.4, 0.4], ['employee', 7.0, 29.0, -0.4],
    ['student', 0, 37.8, Math.PI]
  ],
  'canada-water-library': [
    ['employee', -7.4, 6.2, 0.3], ['parent', 7.6, 8.4, -0.4],
    ['student', -4.6, 14.2, 0.5], ['tourist', 5.4, 4.6, -0.2],
    ['student', 3.4, 15.4, 2.6]
  ],
  'canada-water-library-floor': [
    ['employee', -8.4, 7.6, 0.2], ['student', 5.8, 9.6, -0.3],
    ['student', -6.4, 15.4, 0.5], ['tourist', 4.6, 16.8, -0.5],
    ['parent', -3.4, 22.4, 0.4], ['student', 6.2, 23.2, -0.4]
  ],
  'royal-academy': [
    ['employee', -7.2, 6.4, 0.3], ['tourist', -2.2, 7.6, 0.4],
    ['tourist', 2.4, 9.8, -0.4], ['couple', 6.4, 18.6, 2.6],
    ['tourist', -5.4, 22.4, 0.2]
  ],
  'st-james-church': [
    ['employee', -2.2, 21.4, 0.1], ['tourist', -1.4, 8.2, 0.3],
    ['tourist', 1.6, 12.4, -0.3], ['student', 0.6, 17.2, 0.2]
  ]
};

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ value >>> 15, 1 | value);
    t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function createInteriorPopulation(place, root) {
  const positions = PLACES[place];
  if (!positions) return null;

  const random = seeded(place.split('').reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261));
  const agents = positions.map(([role, x, s, yaw]) => {
    const char = createCharacter(role, random);
    char.group.position.set(x, 0, -s);
    char.group.rotation.y = yaw;
    root.add(char.group);
    return {
      char, x, s, yaw, baseYaw: yaw, phase: random() * Math.PI * 2,
      lookTimer: 1.5 + random() * 3.5, active: true
    };
  });
  const batches = createCrowdBatches(root, agents, []);

  return {
    update(dt, playerX, playerS) {
      const step = Math.min(dt, 0.05);
      for (const agent of agents) {
        const { char } = agent;
        agent.phase += step * 1.65;
        agent.lookTimer -= step;
        if (agent.lookTimer <= 0) {
          agent.lookTimer = 2.5 + random() * 4.5;
          agent.baseYaw += (random() - 0.5) * 0.72;
        }
        let targetYaw = agent.baseYaw;
        const dx = playerX - agent.x, ds = playerS - agent.s;
        if (dx * dx + ds * ds < 3.2 * 3.2) targetYaw = Math.atan2(dx, -ds);
        const turn = targetYaw - agent.yaw;
        agent.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, step * 1.8);
        char.group.rotation.y = agent.yaw;
        char.parts.torso.position.y = 0.86 + Math.sin(agent.phase) * 0.008;
        char.parts.torso.rotation.z = Math.sin(agent.phase * 0.55) * 0.012;
        char.parts.head.rotation.y = Math.sin(agent.phase * 0.32) * 0.18;
        char.parts.head.rotation.x = Math.sin(agent.phase * 1.8) * 0.018;
        char.parts.leftArm.rotation.x = Math.sin(agent.phase * 0.5) * 0.035;
        char.parts.rightArm.rotation.x = -Math.sin(agent.phase * 0.5) * 0.035;
      }
      batches.sync();
    }
  };
}
