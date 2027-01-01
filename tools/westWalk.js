// Browser checks: await import('./tools/westWalk.js').then(m => m.westWalk(game.scene.surfaces))
// Only the host HUD / input shell is detached. Build the production sites and
// exercise first-person movement in their real local coordinates, not a mock wall.
import * as THREE from 'three';
import {WestTrips} from '../src/westTrips.js';
import {classifyPlace} from '../src/place.js';

export function westWalk(surfaces) {
  const failures = [];
  const check = (ok, label) => { if (!ok) failures.push(label); };
  const g = {surfaces, root:new THREE.Scene(), game:{camera:new THREE.PerspectiveCamera(),cameraHistory:{cut(){}}},
    release(){}, stepAudio(){}, showRoute(){}, prompt:{}, bar:{}, tube:{mode:'street'}, touch:false};
  const w = g.west = new WestTrips(g);
  function pose(x,s,yaw=0) { g.x=32000+x; g.s=s; g.yaw=yaw; w.update(0,0,0); }
  function walk(n,b=1) { for(let i=0;i<n;i++) w.update(1/60,0,b); }
  function threshold(name,x,s,side=false) {
    const dx=side?1:0, ds=1-dx, yaw=side?Math.PI/2:0;
    pose(x-dx*1.35,s-ds*1.35,yaw);
    const axis=()=>side?g.x-32000-x:g.s-s;
    walk(32); check(axis()<-.25,name+' closed leaf blocks movement');
    const before=axis(); w.action(); walk(3,0);
    check(Math.abs(axis()-before)<.0001 && g.yaw===yaw,name+' action moved player');
    walk(5); check(axis()<0,name+' moving leaf blocks until clearance');
    walk(55,0); walk(10); check(Math.abs(axis())<.35,name+' physical threshold');
    walk(240,0); walk(23); check(axis()>1,name+' cannot enter');
    walk(300,0); walk(32,-1); check(axis()>.25,name+' closes from inside');
    w.action(); walk(50,0); walk(31,-1); check(axis()<-1,name+' cannot leave');
  }
  function outlook(name,x,s,length,side=0) {
    w.active.group.updateMatrixWorld(true);
    const ray=new THREE.Raycaster(new THREE.Vector3(32000+x,1.63,-s),new THREE.Vector3(side,0,side?0:1),0,length);
    const hits=ray.intersectObject(w.active.group,true);
    check(hits.some(h=>h.object.material.transparent && !h.object.material.depthWrite && h.object.material.opacity<.17),name+' missing clear pane');
    check(!hits.some(h=>!h.object.material.transparent),name+' opaque obstruction at eye level');
  }
  for(const area of [0,1]) {
    try {
      w.start({area,mode:-1});
      if(!area) {
        threshold('station',-30,2.6); threshold('pavilion',-20,25.1);
        threshold('campus',0,56.45); threshold('gallery',-7.9,70.5,true);
        threshold('library',-7.9,85,true); threshold('forum',8.08,85.6,true);
        threshold('radio',8.02,61.8,true); threshold('TV',8.02,75.2,true);
        threshold('hall reception',49,94.1); threshold('hall kitchen',58,111.1); threshold('hall bedroom',49,128.1);
        outlook('station',-35.1,4,3); outlook('campus',5.65,60,6); outlook('pavilion',-15.15,27,3);
        pose(0,60); check(!classifyPlace(g).outdoor,'rain inside campus');
        pose(0,54); check(classifyPlace(g).outdoor,'no weather on street');
      } else {
        threshold('arrivals',-35,22.1); threshold('departures',10,22.1);
        outlook('departures',20,25,5); outlook('arrivals',-18,25,5);
        pose(15,51); walk(70); check(g.s<54,'security bypass');
      }
    } catch (e) { failures.push((area?'T5':'Northwick')+': '+e.message+' '+e.stack?.split('\n')[0]); }
  }
  return failures.length?failures:['pass'];
}
