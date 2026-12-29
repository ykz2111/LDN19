import assert from 'node:assert/strict';
import {createGroundWeather} from '../src/groundWeather.js';

const tracks=[];
for (const fps of [20,60,144]) {
  const ground=createGroundWeather();
  const run=(seconds,mode,night=false,winter=false)=>{
    for(let i=0;i<seconds*fps;i++)ground.advance(1/fps,mode,night,winter);
    return ground.snapshot();
  };
  const rain={wet:true},flakes={snow:true},clear={};
  const first=run(1,rain);
  assert(first.film>0&&first.film<.1&&first.puddles===0);
  const wet=run(89,rain);
  assert(wet.film>.9&&wet.puddles>.6);
  const afterRain=run(10,clear);
  assert(afterRain.film>.85 && afterRain.puddles>wet.puddles*.85);
  const firstFlakes=run(1,flakes);
  assert(firstFlakes.snow>0&&firstFlakes.snow<.03&&firstFlakes.film>.75);
  const dust=run(29,flakes);
  assert(dust.snow>.2 && dust.snow<.32);
  const settled=run(210,flakes);
  assert(settled.snow>.9 && settled.ice>.4);
  const winter=run(30,clear,true,true);
  assert(winter.snow>settled.snow*.94 && ground.slip>.6);
  const thaw=run(30,clear);
  assert(thaw.snow>winter.snow*.86 && thaw.film>winter.film);
  const saved=createGroundWeather();
  saved.restore(thaw);
  assert.deepEqual(saved.snapshot(),thaw);
  saved.restore(.75);
  assert.deepEqual(saved.snapshot(),{snow:.75,film:0,puddles:0,ice:0});
  const dry=run(2100,clear);
  assert(Object.values(dry).every(x=>x>=0&&x<.004));
  tracks.push({first,wet,afterRain,firstFlakes,dust,settled,winter,thaw,dry});
}
for(const [event,values] of Object.entries(tracks[0])) {
  for(const key of Object.keys(values))
    assert(Math.abs(values[key]-tracks[2][event][key])<.001,event+' at 20 vs 144 Hz');
}
console.log('Wetness, pooling, gradual accumulation, winter retention, thaw, save compatibility and independent frame rates passed.');
