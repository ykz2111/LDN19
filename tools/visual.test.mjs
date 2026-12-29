import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,accumulate} from './visual.mjs';
import {summarize} from './phone.mjs';

test('linear HDR, tile edges and local contrast',()=>{
  const values=Float32Array.from({length:72},(_,i)=>i%9===8?4:i%9%2);
  const {luminance,localRms8}=measure(values,9,8);
  assert.equal(luminance.p99,4);
  assert.equal(localRms8.p1,0);
  assert.equal(localRms8.p99,.5);
  assert.throws(()=>measure([NaN],1,1));
});
test('flicker retains the peak absolute step per pixel',()=>{
  const map=new Float32Array(2);
  accumulate(map,[1,0],[.5,0]);
  accumulate(map,[.5,0],[.25,1]);
  assert.deepEqual([...map],[.5,1]);
});
test('sustained cadence includes stalls',()=>{
  assert.ok(summarize(Array(1800).fill(33)).meets30fps);
  const slow=summarize([...Array(90).fill(16),...Array(10).fill(120)]);
  assert.equal(slow.ms.p95,120);
  assert.equal(slow.stallsOver100ms,10);
  assert.equal(slow.meets30fps,false);
});

test('phone recorder separates warmup and three walks',async t=>{
  const {install}=await import('./phone.mjs');
  let next,button,link;
  const mock={navigator:{maxTouchPoints:5},innerWidth:390,innerHeight:844,
    requestAnimationFrame:fn=>{next=fn;},
    document:{body:{append:b=>{button=b;}},createElement:tag=>tag==='a'?(link={}):{style:{}},
      addEventListener(){},removeEventListener(){}}};
  for(const [key,value] of Object.entries(mock)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  install({quality:{name:'auto',mobile:true,profile:{level:0},scale:.8},
    scene:{x:1,y:0,s:4070},renderer:{domElement:{width:390,height:844}}},'synthetic');
  button.onclick();
  for(let now=0;now<=210000;now+=20) next(now);
  const report=await (await fetch(link.href)).json();
  URL.revokeObjectURL(link.href);
  assert.equal(report.warmup.durationMs,30000);
  assert.deepEqual(report.runs.map(r=>r.durationMs),[60000,60000,60000]);
  assert.equal(report.runs[0].samples[0].scale,.8);
});
