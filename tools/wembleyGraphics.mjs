import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});

const {createArchitecturePlan,compileArchitecturePlan}=await import('../src/proceduralArchitecture.js');
const plan=createArchitecturePlan({
  seed:7101,x:0,s:0,width:36,depth:32,podiumFloors:2,floors:10,crownFloors:1,
  archetype:'wembley-modern-residential',wallSlot:'render-ivory',
  secondaryWallSlot:'panel-grey',podiumSlot:'metal-dark',trimSlot:'render-ivory',
  frameSlot:'metal-dark',balconyDensity:0,roofEquipmentDensity:0
});
assert(plan.placements.some(p=>p.id==='wembley-modern-window-bay'));
assert(plan.placements.some(p=>p.id==='wembley-modern-podium-bay'));
const compiled=compileArchitecturePlan(plan);
assert(compiled.writer.buffers['render-ivory'].indices.length>0);
assert(compiled.writer.buffers['panel-grey'].indices.length>0);
assert(compiled.writer.buffers['metal-dark'].indices.length>0);
assert(compiled.writer.buffers.glass.indices.length>0);
const navy=compiled.writer.buffers['metal-dark'].colors;
assert(Array.from({length:navy.length/3},(_,i)=>i*3).some(i=>
  Math.abs(navy[i]-0.07)<1e-6&&Math.abs(navy[i+1]-0.11)<1e-6&&Math.abs(navy[i+2]-0.19)<1e-6
));
assert(compiled.triangleCount>0);
console.log('Wembley modern façade plan and material slots passed.');
