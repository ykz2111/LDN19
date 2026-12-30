import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_ROADS, streetAt } from '../src/streets.js';
import { groundAt } from '../src/coords.js';

test('Felda approach leaves Olympic Way beyond the bridge abutment', () => {
  const approach = MAP_ROADS.find(([name]) => name === 'North End Road')[2];
  // The east abutment occupies x=-17.3..-16.5, s=22..38.
  for (let i=1;i<approach.length;i++) {
    const [ax,as]=approach[i-1], [bx,bs]=approach[i];
    if (Math.min(ax,bx)<=-16.9 && Math.max(ax,bx)>=-16.9) {
      const t=(-16.9-ax)/(bx-ax);
      assert(as+(bs-as)*t>40, 'turn must clear the solid abutment and a walker radius');
    }
  }
  for (const [x,s] of [[-12,44],[-24,44],[-42,45],[-92,77],[-137,138],[-144,155]]) {
    assert(streetAt(x,s), `missing walkable approach at ${x},${s}`);
  }
});

test('North End Road has a continuous rising approach rather than a flat shortcut', () => {
  assert(groundAt(-92,77)>groundAt(-24,44)+.15);
  assert(groundAt(-137,138)>groundAt(-24,44)+.3);
  const points=[[-7,44],[-24,44],[-42,45],[-92,77],[-117,109],[-137,138],[-144,149]];
  for(let i=1;i<points.length;i++) {
    const [ax,as]=points[i-1], [bx,bs]=points[i];
    let previous=groundAt(ax,as);
    for(let k=1;k<=50;k++) {
      const t=k/50, y=groundAt(ax+(bx-ax)*t,as+(bs-as)*t);
      assert(Math.abs(y-previous)<.12, 'no abrupt ground-height step on the Felda route');
      previous=y;
    }
  }
});
