// London is a local tangent plane, in metres. Bake the slowly varying parts of
// the transport once per change of light/forecast, not once per sky fragment.
import * as THREE from 'three';

export const cloudBase = 750, cloudDepth = 700, cloudPeriod = 5120;
export const rayleigh = new THREE.Vector3(.005802, .013558, .0331); // per km
// Chappuis ozone absorption (1/km) integrated over ~15 km stratospheric layer.
const ozone = new THREE.Vector3(.00065, .001881, .000085);
const size = 128, slices = 32, plane = size * size;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const blend = (a,b,t) => a + (b-a)*t;

// Tileable lattice noise. X/Z repeat; height deliberately does not. The same
// seed drives the weather map, the two growth profiles and the erosion field.
function cell(x, z, y) {
  let h = Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ Math.imul(y, 83492791);
  h = Math.imul(h ^ h >>> 16, 0x7feb352d);
  h = Math.imul(h ^ h >>> 15, 0x846ca68b);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise(x,z,y,frequency) {
  x *= frequency; z *= frequency;
  const i = Math.floor(x), j = Math.floor(z), k = Math.floor(y);
  const a = i & (frequency-1), b = (i+1) & (frequency-1);
  const c = j & (frequency-1), d = (j+1) & (frequency-1);
  const u = smooth(x-i), v = smooth(z-j);
  return blend(
    blend(blend(cell(a,c,k),cell(b,c,k),u),blend(cell(a,d,k),cell(b,d,k),u),v),
    blend(blend(cell(a,c,k+1),cell(b,c,k+1),u),blend(cell(a,d,k+1),cell(b,d,k+1),u),v),
    smooth(y-k));
}

// R = low stratus potential, G = convective growth, B = fine erosion.
function cloudShape() {
  const fields = new Uint8Array(plane*slices*3);
  for(let i=0;i<plane;i++) {
    const x=(i%size)/size, z=Math.floor(i/size)/size;
    const weather=noise(x,z,41,4), middle=noise(x,z,89,8);
    const warp=.048*(middle-.5);
    for(let j=0;j<slices;j++) {
      const h=j/(slices-1), k=(j*plane+i)*3;
      const mass=noise(x+warp,z-warp,h*1.6+7,8);
      const billows=noise(x,z,h*2.7+23,16);
      const erosion=noise(x,z,h*6.8+51,32);
      // Higher, softer wisps add a cirrus-like veil over the lower cumulus deck.
      const wisps=noise(x,z,h*1.9+71,16);
      fields[k]=255*(.43*weather+.27*mass+.18*billows+.12*wisps);
      fields[k+1]=255*(.31*middle+.46*mass+.23*billows);
      fields[k+2]=255*(.6*erosion+.25*noise(x,z,h*10+12,64)+.15*wisps);
    }
  }
  return fields;
}

// Integrate along the incident light, working downwards one slab at a time.
// This stores direct visibility throughout the volume, including a projected
// shadow field in the bottom slice. Advection moves density and light together.
function illuminate(volume, fields, sun, mode) {
  const {cloudCover, towers, precipitation} = mode;
  const data=volume.image.data, dy=cloudDepth/(slices-1), step=dy/Math.max(.08,sun.y);
  const dx=step*sun.x*size/cloudPeriod, dz=step*sun.z*size/cloudPeriod;
  const ix=Math.floor(dx), iz=Math.floor(dz), fx=dx-ix, fz=dz-iz;
  const extinction=.008+precipitation*.006;
  for(let j=slices-1;j>=0;j--) {
    const h=j/(slices-1), boundary=smooth(clamp(h*10))*smooth(clamp((1-h)*6));
    const lowProfile=4.2*(h-.26)**2, highProfile=1.95*(h-.48)**2;
    for(let i=0;i<plane;i++) {
      const k=(j*plane+i)*4, f=(j*plane+i)*3;
      const stratus=fields[f]/255-lowProfile;
      const cumulus=fields[f+1]/255-highProfile+towers*(.1+.08*h);
      const erosion=fields[f+2]/255;
      const edge=blend(erosion, (1-erosion)**3, smooth(clamp(3*h-.5)));
      const mass=Math.max(stratus,cumulus)-(1-cloudCover)-.13*edge;
      const density=smooth(clamp(mass*3.8))*boundary;
      let light=1;
      if(j<slices-1) {
        const x=(i%size)+ix, z=Math.floor(i/size)+iz;
        const a=(x&(size-1))*4, b=((x+1)&(size-1))*4;
        const c=((j+1)*plane+(z&(size-1))*size)*4+1;
        const d=((j+1)*plane+((z+1)&(size-1))*size)*4+1;
        light=blend(blend(data[c+a],data[c+b],fx),blend(data[d+a],data[d+b],fx),fz)/255;
      }
      data[k]=Math.round(255*density);
      data[k+1]=Math.round(255*light*Math.exp(-density*extinction*step));
      data[k+2]=fields[f+2];
      data[k+3]=255;
    }
  }
  volume.needsUpdate=true;
}

// Sky-view lookup coordinates: half the chord to the sun, sin(elevation).
// Height-integrated optical depths use 8 km molecular and 1.2 km aerosol
// scale heights. The narrow solar disc stays analytic at display resolution.
function scatter(sky, sun, sunlight, horizon, mode, evening) {
  const {data,width,height}=sky.image;
  const aerosol=.014+.052*mode.precipitation;
  const scale=evening?.018:(mode.sun??1);
  // Prevent infinite optical path at exact horizon angles (+0.15 offset per Hillaire/atmosphere-shader).
  const sunDenom=Math.max(.04,sun.y+.15);
  for(let c=0;c<3;c++) {
    const r=rayleigh.getComponent(c)*8;
    const o=ozone.getComponent(c)*15;
    const direct=Math.exp(-(r+aerosol+o)/sunDenom);
    sunlight.setComponent(c,direct*(evening?[.86,1.0,1.34][c]:1));
    for(let x=0;x<width;x++) {
      const mu=1-2*(x/(width-1))**2;
      const rayPhase=.059683*(1+mu*mu);
      const miePhase=.079577*(1-.76**2)/Math.max(1e-4,1+.76**2-1.52*mu)**1.5;
      const forwardHalo=.079577*(1-.92**2)/Math.max(1e-4,1+.92**2-1.84*mu)**1.5;
      const source=19*scale*(r*rayPhase+(.82*aerosol*miePhase+.18*aerosol*forwardHalo))/(r+aerosol+o);
      for(let y=0;y<height;y++) {
        const elevation=y/(height-1);
        const path=Math.sqrt(elevation*elevation+.0016);
        const opacity=1-Math.exp(-(r+aerosol+o)/path);
        const scatter=source*opacity*(.65+.35*direct)+horizon.getComponent(c)*(.05+.31*mode.precipitation);
        const radiance=blend(horizon.getComponent(c),scatter,smooth(clamp(elevation*4.6)));
        data[(y*width+x)*4+c]=THREE.DataUtils.toHalfFloat(radiance);
      }
    }
  }
  sky.needsUpdate=true;
}

export function createAirFields() {
  const cloud=new THREE.Data3DTexture(new Uint8Array(plane*slices*4),size,size,slices);
  cloud.wrapS=cloud.wrapT=THREE.RepeatWrapping;
  cloud.minFilter=cloud.magFilter=THREE.LinearFilter;
  const sky=new THREE.DataTexture(new Uint16Array(128*64*4),128,64,THREE.RGBAFormat,THREE.HalfFloatType);
  sky.minFilter=sky.magFilter=THREE.LinearFilter;
  const uniforms={
    cloud:{value:cloud}, sky:{value:sky}, sunDir:{value:new THREE.Vector3()},
    sunlight:{value:new THREE.Vector3()}, horizon:{value:new THREE.Vector3()},
    drift:{value:new THREE.Vector2()}, cloudLight:{value:new THREE.Vector4()},
    steps:{value:32}, inspection:{value:0}
  };
  let fields, forecast, night;
  function light(mode,evening,fog,direction) {
    const u=uniforms;
    if(mode===forecast && night===evening && u.sunDir.value.equals(direction))return;
    forecast=mode; night=evening;
    u.sunDir.value.copy(direction);
    u.horizon.value.set(fog.color.r,fog.color.g,fog.color.b);
    // Extinction per metre, incident sunlight, diffuse sky fill, disc radiance.
    u.cloudLight.value.set(.008+.006*mode.precipitation,evening?.026:mode.sun??1,
      evening?.028:1-.52*mode.precipitation,evening?2.3:24*(mode.sun??1));
    illuminate(cloud,fields??=cloudShape(),direction,mode);
    scatter(sky,direction,u.sunlight.value,u.horizon.value,mode,evening);
  }
  return {uniforms,light};
}
