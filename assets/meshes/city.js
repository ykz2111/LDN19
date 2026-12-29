// SPDX-License-Identifier: CC0-1.0
// Original ring meshes. Stations are [height, half width, half depth, forward] in metres.
import * as T from 'three';

function loft(rows, sides, arch=false) {
  const pos=[],uv=[],indices=[];
  for(let j=0;j<rows.length;j++){
    const [y,w,d,z=0]=rows[j];
    for(let i=0;i<=sides;i++){
      const u=i/sides, a=u*Math.PI*(arch?1:2);
      if(arch) pos.push(w*Math.cos(a),w*Math.sin(a),y);
      else pos.push(w*Math.sin(a),y,d*Math.cos(a)+z);
      uv.push(u,j/(rows.length-1));
      if(i && j){
        const n=j*(sides+1)+i, b=n-sides-1;
        if(arch) indices.push(b-1,n,b,n,b-1,n-1);
        else indices.push(b-1,b,n,n,n-1,b-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Close the normal seam on the longitude shared by u=0 and u=1.
  if(!arch){
    const normals=geo.attributes.normal, v=new T.Vector3(), other=new T.Vector3();
    for(let i=0;i<normals.count;i+=sides+1){
      v.fromBufferAttribute(normals,i).add(other.fromBufferAttribute(normals,i+sides)).normalize();
      for(const k of [i,i+sides]) normals.setXYZ(k,v.x,v.y,v.z);
    }
  }
  return geo;
}

export const face=loft([
  [-.019,0,0,.051],[-.014,.042,.049,.043],[.004,.068,.084,.023],
  [.032,.086,.102,.008],[.061,.094,.111,.002],[.092,.104,.116],
  [.115,.104,.114,-.002],[.138,.102,.12,-.003],[.169,.101,.117,-.005],
  [.197,.092,.102,-.007],[.219,.071,.082,-.008],[.238,.041,.045],[.244,0,0]
],20);
export const jacket=loft([
  [-.018,0,0],[-.018,.175,.113],[-.003,.181,.118],[.012,.179,.116],
  [.02,.174,.113],[.089,.172,.112],[.155,.162,.109],[.21,.161,.106],
  [.263,.17,.117],[.34,.185,.126,.004],[.401,.197,.128],[.457,.21,.115],
  [.49,.2,.11],[.514,.166,.101],[.548,.09,.078],[.553,.065,.067],[.553,0,0]
],16);
// Spun steel litter bin with plinth, rolled lips, drain flutes and recessed throat.
const bin=[[0,0],[0,.235],[.018,.251],[.08,.251],[.098,.239],[.136,.273]];
for(let i=0;i<9;i++){
  const y=.15+i*.092;
  bin.push([y,.279],[y+.068,.279],[y+.074,.271],[y+.084,.271]);
}
bin.push([.986,.28],[1.012,.297],[1.054,.297],[1.08,.284],[1.105,.208],
  [1.102,.19],[1.085,.181],[.91,.181],[.9,0]);
export const litterBin=loft(bin.map(([y,r])=>[y,r,r]),32);
// Rolled I-section with tapered flanges around the station vault.
export const canopyRib=loft([
  [-.12,5.15],[-.12,5.115],[-.034,5.115],[-.022,5.097],[-.022,4.90],
  [-.038,4.88],[-.12,4.88],[-.12,4.845],[.12,4.845],[.12,4.88],
  [.038,4.88],[.022,4.90],[.022,5.097],[.034,5.115],[.12,5.115],
  [.12,5.15],[-.12,5.15]
],64,true);
