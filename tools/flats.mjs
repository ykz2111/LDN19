import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
// Geometry tests only. Ignore procedural texture drawing.
const ctx=new Proxy({}, {get:()=>()=>ctx});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const { Interiors, TOURS }=await import('../src/interiors.js');
const { buildStudentRoom }=await import('../src/studentRooms.js');
for(const id of ['felda','raffles']){
  const active=buildStudentRoom(TOURS[id][0].id,{materials:{}});
  const walker=Object.assign(Object.create(Interiors.prototype),{active,...active.spec.entry});
  const doors=active.doors.filter(d=>d.name.startsWith('fire-door'));
  const center=d=>d.hingeX+d.dirX*d.width/2;
  const walk=(x,s)=>walker.walkSuite(x-walker.x,s-walker.s);
  const a=doors.find(d=>d.name.endsWith('-A'));
  walk(center(a),walker.s);
  walk(center(a),-.92);
  assert.equal(doors.length,5);
  assert.equal(active.spec.beds.length,1);
  assert.equal(active.group.children.filter(child=>child.name.startsWith('flatmate-')).length,4);
  assert.match(walker.currentZone,/Hallway/);
  for(const d of doors){
    walk(center(d),-.92);
    assert.equal(walker.localDoor?.name,d.name);
    active.toggleDoor(d);
    active.updateDoors(.4);
    walk(center(d),1);
    assert.ok(walker.s<0,d.name+' must block when closed');
    active.toggleDoor(d);
    active.updateDoors(.4);
    walk(center(d),1);
    assert.ok(walker.s>.9,d.name+' must allow entry');
    assert.ok(walker.currentZone.includes('Room '+d.name.slice(-1)));
    walk(center(d),-.92);
  }
  walk(active.spec.bounds.maxX-4,-.92);
  assert.match(walker.currentZone,/Shared Kitchen/);
  walk(center(a),-.92);
  walk(center(a),1);
  assert.match(walker.currentZone,/Room A/);
}
for(const id of ['felda-common','scape-common']){
  const active=buildStudentRoom(id,{materials:{}});
  const walker=Object.assign(Object.create(Interiors.prototype),{active,...active.spec.entry});
  walker.walkSuite(0,7);
  assert.ok(walker.s>7.8);
  walker.walkSuite(0,-7);
  assert.ok(walker.s<1.1);
}
assert.deepEqual(TOURS.scape.filter(t=>!t.amenity).map(t=>t.id),['scape-bronze-studio']);
