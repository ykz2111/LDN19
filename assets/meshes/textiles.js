// SPDX-License-Identifier: CC0-1.0
// Original textile atlas, linear reflectance + weave relief height map. The border
// continues the nearest texel on all four sides to keep coarse mip samples inside a swatch.
import * as T from 'three';

const tile=128, gutter=8, width=2*tile;
const swatches={
  knit:(x,y)=>218+18*Math.sin((x+y%2)*Math.PI/2)+11*Math.cos(y*Math.PI),
  fur:(x,y)=>207+23*Math.sin(x*5+.09*y)+22*Math.cos(x*13+y*.28),
  twill:(x,y)=>210+19*Math.sin((x+y*.52)*1.6)+8*Math.cos(y*3.14),
  shell:(x,y)=>222+7*Math.cos(y*Math.PI)+10*Math.sin(x*Math.PI/2)
};
const relief={
  knit:(x,y)=>128+56*Math.sin((x+y%2)*Math.PI/2)+34*Math.cos(y*Math.PI),
  fur:(x,y)=>128+64*Math.sin(x*4.2+.12*y)+42*Math.cos(x*11+y*.31),
  twill:(x,y)=>128+58*Math.sin((x+y*.55)*1.55)+28*Math.cos(y*2.4),
  shell:(x,y)=>128+30*Math.cos(y*Math.PI)+32*Math.sin(x*Math.PI/2)
};
let atlas, reliefAtlas;

function buildAtlas(sampler, colorSpace = null) {
  const data=new Uint8Array(width*width);
  for(const [index,sample] of Object.values(sampler).entries()){
    const start=(index%2)*tile+Math.floor(index/2)*tile*width;
    for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
      data[start+y*width+x]=T.MathUtils.clamp(
        Math.round(sample(T.MathUtils.clamp(x,gutter,tile-gutter-1), T.MathUtils.clamp(y,gutter,tile-gutter-1))),
        0, 255
      );
    }
  }
  const rgb=new Uint8Array(data.length*4);
  for(let i=0;i<data.length;i++){
    rgb.fill(data[i],i*4,i*4+3);
    rgb[i*4+3]=255;
  }
  const tex=new T.DataTexture(rgb,width,width);
  if (colorSpace) tex.colorSpace = colorSpace;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

export function textileMap(geometry,fabric){
  atlas ??= buildAtlas(swatches);
  const i=Object.keys(swatches).indexOf(fabric);
  const uv=geometry.attributes.uv;
  for(let k=0;k<uv.count;k++){
    uv.setXY(k,((i%2)*tile+gutter+uv.getX(k)*(tile-2*gutter))/width,
      (Math.floor(i/2)*tile+gutter+uv.getY(k)*(tile-2*gutter))/width);
  }
  return atlas;
}

export function textileRelief(){
  reliefAtlas ??= buildAtlas(relief, T.NoColorSpace);
  return reliefAtlas;
}
