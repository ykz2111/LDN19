import * as THREE from 'three';

// A screen is a single optical surface, not a closed glass box. Both sides
// see the same street. Static sheets share a batch with the door glazing.
export function clearPane() {
  const mat = new THREE.MeshStandardMaterial({color:0xb4d5dd, roughness:.095, metalness:.1,
    envMapIntensity:.85, opacity:.085, transparent:true, depthWrite:false, side:THREE.DoubleSide});
  mat.forceSinglePass = true;
  return mat;
}

// Axis-aligned screens. 'side' turns the track from x to s. The walker and
// the instance transforms use the same eased travel, including on reversal.
export class Thresholds {
  constructor(kit) {
    this.k = kit;
    this.items = [];
    this.glass = clearPane();
    this.sheets = [];
    this.rails = [];
    this.matrix = new THREE.Matrix4();
  }
  sheet(x, s, w, bottom, top, side = false, moving = null) {
    const m = new THREE.Matrix4().makeRotationY(side ? Math.PI/2 : 0);
    m.scale(new THREE.Vector3(w,top-bottom,1)).setPosition(x,(bottom+top)/2,-s);
    this.sheets.push({m,moving});
  }
  // Framed fixed light with recessed cap, sill, slim shadow gasket and mullions.
  window(x, s, w, bottom, top, side = false, spacing = 2.3, colour = 0x45535b) {
    const k=this.k, mid=(bottom+top)/2, h=top-bottom, n=Math.max(1,Math.round(w/spacing));
    this.sheet(x,s,w,bottom,top,side);
    for (const y of [bottom,top]) {
      k.ibox('satin',colour,x,y,s,w,.082,.15,side?Math.PI/2:0);
      k.ibox('metal',0xabb3b4,x,y+.04,s,w,.017,.19,side?Math.PI/2:0);
    }
    for (let i=0;i<=n;i++) {
      const d=w*(i/n-.5), px=side?x:x+d, ps=side?s+d:s;
      k.ibox('matte',0x1e272d,px,mid,ps,.094,h,.056,side?Math.PI/2:0);
      k.ibox('satin',colour,px,mid,ps,.068,h,.145,side?Math.PI/2:0);
    }
  }
  add(label,x,s,width,height,side=false,base=0,accent=0x28857f) {
    const k=this.k, half=width/2, heading=side?Math.PI/2:0;
    const door={label,x,s,side,half,progress:0,gap:0,open:false,hold:0};
    this.items.push(door);
    const fixed=(finish,c,u,y,v,w,h,d)=>k.ibox(finish,c,x+(side?-v:u),base+y,s+(side?u:v),w,h,d,heading);
    fixed('metal',0x8e9694,0,.022,0,width,.034,.32);
    fixed('matte',0x283236,0,.041,0,width,.008,.024);
    fixed('satin',0x354148,0,height+.085,0,width+.2,.19,.28);
    fixed('glow',0xfff0cc,0,height-.014,0,width-.11,.016,.085);
    for (const sign of [-1,1]) {
      fixed('metal',0x72808a,sign*half,height/2,0,.094,height,.205);
      fixed('satin',0x1d282c,sign*(half+.07),1.08,0,.092,.29,.232);
      fixed('glow',0x76e1bc,sign*(half+.07),1.15,0,.058,.022,.238);
      const moving={door,sign};
      const rail=(u,y,v,w,h,d,tint)=>{
        const m=new THREE.Matrix4().makeRotationY(heading);
        m.scale(new THREE.Vector3(w,h,d)).setPosition(x+(side?-v:sign*u),base+y,-s-(side?sign*u:v));
        this.rails.push({m,moving,tint});
      };
      // Leaves run outside the fixed sidelights. All parts, including seals,
      // two-height safety dots, push rails and foot plates, travel together.
      this.sheet(x+(side ? .17 : sign*half/2),s+(side ? sign*half/2 : -.17),half-.07,base+.17,base+height-.08,side,moving);
      for(const u of [.027,half-.028]) rail(u,height/2+.02,-.17,.055,height-.05,.075,0x596870);
      rail(.009,height/2,-.17,.018,height-.02,.088,0x18232a);
      rail(half/2,height-.05,-.17,half,.095,.086,0x7d898c);
      rail(half/2,.116,-.17,half,.154,.082,0x8a9599);
      rail(half/2,.988,-.17,half,.054,.084,accent);
      for(const v of [-.24,-.1]) {
        rail(.136,1.05,v,.033,.52,.034,0xbcc4c1);
        for(const y of [.83,1.27]) rail(.136,y,v,.034,.032,.115,0x869092);
      }
      for (let i=0;i<8;i++) for(const y of [.89,1.46]) rail(half*(i+.5)/8,y,-.17,.042,.042,.006,0xe6eae4);
    }
    return door;
  }
  finish() {
    const batch=(parts,geo,mat,name)=>{
      if(!parts.length)return null;
      const mesh=new THREE.InstancedMesh(geo,mat,parts.length);
      mesh.name=name;
      parts.forEach(({m,tint},i)=>{
        mesh.setMatrixAt(i,m);
        if(tint!=null)mesh.setColorAt(i,new THREE.Color(tint));
      });
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius+=Math.max(0,...this.items.map(d=>d.half));
      this.k.group.add(mesh);
      return mesh;
    };
    this.panes=batch(this.sheets,new THREE.PlaneGeometry(1,1),this.glass,'Clear glazing');
    this.trim=batch(this.rails,new THREE.BoxGeometry(1,1,1),this.k.materials.satin,'Sliding leaves');
    this.k=null;
  }
  sync(parts,mesh) {
    if(!mesh)return;
    for(let i=0;i<parts.length;i++) {
      const {m,moving}=parts[i];
      if(!moving)continue;
      const {door,sign}=moving;
      this.matrix.copy(m);
      if(door.side)this.matrix.elements[14]-=sign*door.gap;
      else this.matrix.elements[12]+=sign*door.gap;
      mesh.setMatrixAt(i,this.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  update(dt,x,s) {
    let changed=false, nearest=null, best=Infinity;
    for(const door of this.items) {
      const dx=Math.abs(x-door.x), ds=Math.abs(s-door.s);
      const across=door.side?ds:dx, depth=door.side?dx:ds;
      const occupied=depth<.72 && across<door.half+.35;
      // Keep open while someone is crossing, but don't auto-open a shut door.
      if(door.progress>0 && occupied) { door.open=true; door.hold=2; }
      if(door.open && !occupied && (door.hold-=dt)<=0)door.open=false;
      const p=door.open?Math.min(1,door.progress+dt/.66):Math.max(0,door.progress-dt/.92);
      if (p!==door.progress) {
        door.progress=p;
        door.gap=p*p*(3-2*p)*door.half;
        changed=true;
      }
      const distance=dx*dx+ds*ds;
      if(across<door.half+.5 && depth<2.35 && distance<best) {
        nearest=door; best=distance;
      }
    }
    if(changed) { this.sync(this.sheets,this.panes); this.sync(this.rails,this.trim); }
    this.near=nearest;
    return nearest;
  }
  activate() {
    const d=this.near;
    if(!d || d.open)return false;
    d.open=true; d.hold=3.1;
    return true;
  }
  blocks(x,s) {
    for(const d of this.items) {
      const dx=Math.abs(x-d.x), ds=Math.abs(s-d.s);
      const u=d.side?ds:dx, v=d.side?dx:ds;
      if(v<.52 && u<d.half+.29 && u+.34>d.gap)return true;
    }
    return false;
  }
  reset() {
    for(const d of this.items) { d.progress=d.gap=d.hold=0; d.open=false; }
    this.near=null;
    this.sync(this.sheets,this.panes); this.sync(this.rails,this.trim);
  }
}
