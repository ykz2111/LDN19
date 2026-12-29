import {distribution} from './visual.mjs';

export function summarize(intervals) {
  const ms=distribution(intervals);
  const durationMs=intervals.reduce((a,b)=>a+b,0);
  const fps=1000*intervals.length/durationMs;
  return {ms,durationMs,fps,frames:intervals.length,stallsOver100ms:intervals.filter(x=>x>100).length,
    meets30fps:fps>=30 && ms.p95<=1000/30};
}

export function install(g,model) {
  const button=document.createElement('button');
  button.style.cssText='position:fixed;top:10%;left:5%;z-index:99999;background:white;color:black;padding:10px';
  document.body.append(button);
  button.textContent='Start phone walk';
  button.onclick=()=>{
    if(!navigator.maxTouchPoints || !g.quality.mobile || !model.trim() || navigator.webdriver){
      button.textContent='Physical touch phone and model required';
      return;
    }
    button.disabled=true;
    const profile=g.quality.name;
    const report={model,profile,agent:navigator.userAgent,date:new Date().toISOString(),
      deviceEvidence:'operator supplied',navigation:performance.getEntriesByType('navigation')[0]?.toJSON(),
      viewport:[innerWidth,innerHeight],runs:[]};
    let start,last,phase=0,intervals=[],samples=[],invalid=false;
    const abort=()=>{invalid=true;};
    document.addEventListener('visibilitychange',abort);
    function tick(now){
      if(invalid || profile!==g.quality.name || document.hidden || g._shaderError){
        document.removeEventListener('visibilitychange',abort);
        button.textContent='Interrupted · retry';
        button.disabled=false;
        return;
      }
      start??=now;
      if(last!==undefined) intervals.push(now-last);
      last=now;
      const elapsed=now-start, duration=phase?60000:30000;
      if(elapsed>=samples.length*1000){
        const {width,height}=g.renderer.domElement;
        const {x,s,y}=g.scene;
        samples.push({elapsed,width,height,x,s,y,scale:g.quality.scale,level:g.quality.profile.level});
        button.textContent=(phase?'Walk '+phase+'/3':'Warm up')+' · '+Math.ceil((duration-elapsed)/1000)+'s';
      }
      if(elapsed>=duration){
        const run={...summarize(intervals),samples};
        if(phase) report.runs.push(run);
        else report.warmup=run;
        start=now; intervals=[]; samples=[];
        if(++phase===4){
          document.removeEventListener('visibilitychange',abort);
          const link=document.createElement('a');
          link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
          link.download='phone-'+profile+'.json';
          button.textContent='Save phone report';
          button.onclick=()=>link.click();
          button.disabled=false;
          return;
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };
}
