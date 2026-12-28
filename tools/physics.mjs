import assert from 'node:assert/strict';
import {stepWalker} from '../src/physics.js';
import {groundAt,STADIUM_CX,STADIUM_CS} from '../src/coords.js';
function simulate(fps,ice=0) {
  const b={x:0,s:0,y:8,v:0,vx:0,vs:0};
  const allowed=x=>x<1;
  for(let i=0;i<fps;i++)stepWalker(b,1/fps,5,5,ice,allowed,groundAt);
  assert.ok(b.x<1 && b.x>.95);
  assert.ok(b.s>3.9);
  assert.equal(b.y,groundAt(b.x,b.s));
  const start=b.s;
  for(let i=0;i<fps;i++)stepWalker(b,1/fps,0,0,ice,allowed,groundAt);
  return b.s-start;
}
assert.equal(simulate(30),simulate(144));
assert.ok(simulate(60,1)>simulate(60));
assert.equal(groundAt(STADIUM_CX,STADIUM_CS),-3.98);
