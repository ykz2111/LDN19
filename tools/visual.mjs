export function distribution(values) {
  const sorted=values.slice().sort((a,b)=>a-b);
  if(!sorted.length || !Number.isFinite(sorted[0]) || !Number.isFinite(sorted.at(-1)))
    throw Error('Invalid luminance samples');
  return Object.fromEntries([1,5,50,95,99].map(p=>['p'+p,sorted[Math.ceil(p*sorted.length/100)-1]]));
}

export function measure(y,width,height) {
  if(y.length!==width*height) throw Error('Wrong image size');
  const contrast=[];
  for(let row=0;row<height;row+=8) for(let col=0;col<width;col+=8){
    let n=0,total=0,squares=0;
    for(let j=row;j<Math.min(row+8,height);j++) for(let i=col;i<Math.min(col+8,width);i++){
      const v=y[j*width+i];
      n++; total+=v; squares+=v*v;
    }
    contrast.push(Math.sqrt(Math.max(0,squares/n-(total/n)**2)));
  }
  return {luminance:distribution(y),localRms8:distribution(contrast)};
}

// Rerun just the output quad into linear half-float, before transfer and dither.
// Render targets disable automatic tone mapping, so invoke the same AgX explicitly.
function exposure(T,r,scene,camera,mesh,prefix) {
  const output=mesh.material;
  const {width,height}=r.domElement;
  const target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:false});
  const data=new Uint16Array(width*height*4);
  const result={exposure:output.uniforms.toneMappingExposure.value};
  if(r.toneMapping!==T.AgXToneMapping) throw Error('Unexpected output transform');
  try {
    for(const stage of ['preTonemap','pregrade']){
      const transform=stage==='pregrade'?'gl_FragColor.rgb=AgXToneMapping(gl_FragColor.rgb);':'';
      mesh.material=new T.ShaderMaterial({uniforms:output.uniforms,vertexShader:output.vertexShader,
        fragmentShader:T.ShaderChunk.tonemapping_pars_fragment+'\n'+prefix+transform+'}',
        depthTest:false,depthWrite:false,toneMapped:false});
      r.setRenderTarget(target);
      r.render(scene,camera);
      r.readRenderTargetPixels(target,0,0,width,height,data);
      if(!data[3]) throw Error('HDR readback failed');
      const f=T.DataUtils.fromHalfFloat;
      const y=Float32Array.from({length:width*height},(_,i)=>
        .2126*f(data[4*i])+.7152*f(data[4*i+1])+.0722*f(data[4*i+2]));
      result[stage]=measure(y,width,height);
      mesh.material.dispose();
      mesh.material=output;
    }
    return result;
  } finally {
    if(mesh.material!==output) mesh.material.dispose();
    mesh.material=output;
    r.setRenderTarget(null);
    target.dispose();
  }
}

export function accumulate(map,prev,current) {
  for(let i=0;i<map.length;i++) map[i]=Math.max(map[i],Math.abs(current[i]-prev[i]));
}

export async function sequence(g,count) {
  const T=await import('three');
  const {renderer:r,postfx:post,camera:c}=g;
  if(!post || g._shaderError) throw Error('Motion measurements require postfx');
  const {width,height}=r.domElement;
  const canvas=Object.assign(document.createElement('canvas'),{width,height});
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const base=c.quaternion.clone();
  const step=.6*Math.tan(c.fov*Math.PI/360)/height;
  const map=new Float32Array(width*height), images=[];
  let previous,metrics,clock;
  g.scene.root.traverseVisible(o=>{
    const uniforms=o.material?.uniforms;
    if(uniforms?.cloudHeight) clock=uniforms.clock;
  });
  const initialTime=clock?.value;
  try {
    post.reset();
    for(let i=-4;i<count;i++){
      if(clock) clock.value=Math.max(i,0)/60;
      c.quaternion.copy(base);
      c.rotateY(Math.max(i,0)*step);
      c.updateMatrixWorld();
      post.render(g.scene.root,c,1/60);
      if(i<0) continue;
      ctx.drawImage(r.domElement,0,0);
      images.push(canvas.toDataURL());
      const pixels=ctx.getImageData(0,0,width,height).data;
      const y=Float32Array.from({length:map.length},(_,j)=>
        (.2126*pixels[4*j]+.7152*pixels[4*j+1]+.0722*pixels[4*j+2])/255);
      if(previous) accumulate(map,previous,y);
      previous=y;
      if(!i) metrics=r.isWebGPURenderer ? {...post.finish.diagnostics}
        : post.inspectOutput((...args)=>exposure(T,r,...args));
    }
    const heat=ctx.createImageData(width,height);
    map.forEach((v,i)=>heat.data.set([v*255*8,v*255*8,v*255*8,255],4*i));
    ctx.putImageData(heat,0,0);
    return {images,flicker:canvas.toDataURL(),metrics,width,height,stepRadians:step,
      cloudStepSeconds:clock?1/60:0,diagnostics:post.diagnostics,peakDelta:distribution(map)};
  } finally {
    if(clock) clock.value=initialTime;
    c.quaternion.copy(base);
    c.updateMatrixWorld();
    post.reset();
  }
}
