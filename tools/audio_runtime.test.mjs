import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setImmediate } from 'node:timers/promises';

registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
} });

class Param {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  setTargetAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.target = value; }
  exponentialRampToValueAtTime(value, time) {
    assert(value > 0 && this.target > 0, 'Exponential fades need positive endpoints');
    this.fadeEnd = time;
  }
  cancelScheduledValues() {}
}
class Node {
  constructor() {
    for (const k of ['gain', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release', 'frequency', 'detune', 'Q', 'delayTime', 'playbackRate', 'positionX', 'positionY', 'positionZ']) this[k] = new Param();
  }
  connect(node) { (this.outputs ??= []).push(node); return node; }
  disconnect() { this.outputs = []; }
}
class Context {
  state = 'suspended'; currentTime = 0; destination = new Node(); sources = []; gains = []; panners = []; oscillators = [];
  constructor() { contexts.push(this); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  createGain() { const gain = new Node(); this.gains.push(gain); return gain; }
  createDynamicsCompressor() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createDelay() { return new Node(); }
  createStereoPanner() { return new Node(); }
  createPanner() { const panner = new Node(); this.panners.push(panner); return panner; }
  createOscillator() {
    const osc = new Node();
    osc.type = 'sine';
    osc.start = time => { osc.startTime = time; };
    osc.stop = time => { osc.stopTime = time; };
    this.oscillators.push(osc);
    return osc;
  }
  createBufferSource() {
    const source = new Node();
    source.start = time => { source.startTime = time; };
    source.stop = (time = this.currentTime) => { source.stopTime = time; };
    this.sources.push(source);
    return source;
  }
  decodeAudioData(src) {
    return Promise.resolve({ src, duration: src.endsWith('static.mp3') ? .8 : 5, length: 220500, numberOfChannels: 1 });
  }
  advance(time) {
    this.currentTime = time;
    for (const s of this.sources) {
      if (s.ended || s.startTime === undefined) continue;
      if (s.stopTime <= time || (!s.loop && s.startTime + s.buffer.duration <= time)) {
        s.ended = true; s.onended?.();
      }
    }
  }
}

const contexts = [], requests = [], pending = new Map(), missing = new Set();
const response = src => ({ ok: !missing.has(src), status: 404, arrayBuffer: async () => src });
globalThis.window = new EventTarget();
window.AudioContext = Context;
globalThis.document = new EventTarget();
document.hidden = false;
globalThis.fetch = async src => {
  assert.match(src, /^assets\/audio\//, 'Audio never fetches a network stream');
  requests.push(src);
  if (pending.has(src)) await pending.get(src);
  return response(src);
};

const audio = await import('../src/sounds.js');
const radio = await import('../src/radio.js');
const { NpcChatter, WORLD_EXCHANGES } = await import('../src/npcChatter.js');
const { television, TELEVISION_CHANNELS } = await import('../src/television.js');
const { BootScene } = await import('../src/scenes/BootScene.js');
const { createSeasonalAudio } = await import('../src/seasonalAudio.js');
const click = audio.SOUNDS.click.src;
const clickCount = ctx => ctx.sources.filter(s => s.buffer?.src === click).length;

// Cold startup has no blocked AudioContext or asset requests. Unlock on input;
// cancellation and updates must reach a loop that is still decoding.
audio.soundAmbient('street');
audio.sound('click');
assert.equal(contexts.length, 0);
assert.equal(requests.length, 0);
assert.ok(audio.soundUnlock());
const ctx = contexts.at(-1);
const asset = audio.SOUNDS.carIdle.src;
let unblock;
pending.set(asset, new Promise(resolve => { unblock = resolve; }));
const abandoned = audio.soundLoop('carIdle', 'car', 'sfx', .001);
audio.soundStop('car');
const live = audio.soundLoop('carIdle', 'car', 'sfx', .001);
audio.soundUpdate('car', { volume: .3, playbackRate: 1.2 });
unblock(); pending.delete(asset);
assert.equal(await abandoned, null);
assert.ok(await live);
const engine = ctx.sources.filter(s => s.buffer.src === asset);
assert.equal(engine.length, 1);
assert.equal(engine[0].playbackRate.value, 1.2);
assert.equal(engine[0].outputs[0].gain.value, .3);
audio.soundStop('car');
assert.equal(engine[0].stopTime, ctx.currentTime);

// A fast zone crossing cannot leave a late-decoding weather bed behind.
audio.soundAmbient({ zone: 'street', weather: 'rain' });
audio.soundAmbient({ zone: 'suite' });
await setImmediate();
assert.ok(ctx.sources.some(s => s.buffer.src === audio.SOUNDS['ambient-suite'].src));
assert.ok(!ctx.sources.some(s => s.buffer.src === audio.SOUNDS['ambient-rain'].src));

// Moving towards the window opens up the exterior bed, without restarting it.
audio.soundAmbient({zone:'suite',weather:'rain',windowed:true});
await setImmediate();
const exterior=ctx.sources.filter(s=>s.buffer.src===audio.SOUNDS['ambient-street'].src && !s.stopTime);
assert.equal(exterior.length,1);
const filter=exterior[0].outputs[0];
assert.equal(filter.type,'lowpass');
audio.soundWindowMix(.1);
const quiet=filter.outputs[0].gain.value;
audio.soundWindowMix(.95);
assert.ok(filter.outputs[0].gain.value>quiet && filter.outputs[0].gain.value<.25);
audio.soundAmbient({zone:'gallery'});
assert.ok(exterior[0].stopTime>ctx.currentTime);

const indoors={tube:{mode:'street'},interiors:{activeId:'lidl',x:0,s:1}};
const zone=spec=>BootScene.prototype.ambienceZoneFor.call(indoors,{spec});
assert.equal(zone({}),'retail');
indoors.interiors.activeId='outlet-prezzo';
assert.ok(audio.AMBIENCE_ZONES[zone({outlet:true})].spots.includes('spot-cutlery'));
const step=spec=>BootScene.prototype.surfaceForZone.call(indoors,'suite',{spec});
indoors.interiors.activeId='felda-bronze-studio';
assert.equal(step({width:3.4,bronze:true,bath:{end:2.37,partition:-.2}}),'wood');
indoors.interiors.x=-1;
assert.equal(step({width:3.4,bronze:true,bath:{end:2.37,partition:-.2}}),'tile');
indoors.interiors.s=3;
assert.equal(step({width:3.4,bronze:true,bath:{end:2.37,partition:-.2}}),'carpet');

// The radio skips a failed ident, starts the available programme, and remembers
// a tuner choice independently for two shops sharing the outlet default.
assert.equal(radio.radioContext({ roomId: 'scape-common', spec: { suite: true, amenity: true } }), 'common');
assert.equal(radio.radioContext({ roomId: 'raffles', inCourtyard: true }), null);
assert.equal(radio.radioContext({ roomId: 'station', tubeMode: 'platform' }), null);
assert.equal(radio.radioStation('novotel').id, 'chill');
const travel = radio.RADIO_STATIONS.find(s => s.id === 'travel');
missing.add(travel.ident);
const warn = console.warn;
console.warn = (...args) => { if (!String(args[0]).includes(travel.ident)) warn(...args); };
radio.radioUnlock(); radio.radioPlayback('station');
await setImmediate(); radio.radioUpdate();
assert.ok(ctx.sources.some(s => s.buffer.src === travel.tracks[0]));
ctx.advance(4.9); radio.radioUpdate(); await setImmediate(); radio.radioUpdate();
assert.ok(ctx.sources.some(s => s.buffer.src === travel.tracks[1]));
console.warn = warn;
radio.radioPlayback('outlet', 'shop-A');
assert.equal(radio.radioCycle().id, 'travel');
radio.radioPlayback('outlet', 'shop-B');
assert.equal(radio.radioStation().id, 'outlet');
radio.radioPlayback(null);
radio.radioPlayback('outlet', 'shop-A');
assert.equal(radio.radioStation().id, 'travel');
const order = Array.from({ length: radio.RADIO_STATIONS.length }, () => radio.radioCycle().id);
assert.deepEqual(order, ['chill', 'bbc1', 'bbc4', 'capital', 'ldn19', 'raffles', 'boxpark', 'market', 'outlet', 'travel']);
// A phone on the same station still needs a non-positional session. Repeating
// the same command must not restart it; changes below it belong to the shop.
radio.radioPhoneStation('travel');
await setImmediate(); ctx.advance(ctx.currentTime+1); radio.radioUpdate();
const playing = ctx.sources.length;
radio.radioPhoneStation('travel'); radio.radioUnlock(); radio.radioUpdate();
assert.equal(ctx.sources.length,playing);
radio.radioPlayback('outlet','shop-B');
assert.equal(radio.radioStation().id,'travel');
assert.equal(radio.radioCycle().id,'travel');
assert.equal(radio.radioStation().id,'travel');
radio.radioPhoneStation('capital');
radio.radioPhone(false);
assert.equal(radio.radioStation().id,'travel');
radio.radioPhone(true);
assert.equal(radio.radioStation().id,'capital');
radio.radioPlayback(null);
radio.radioPhoneReset();
assert.equal(radio.radioStation(),null);
assert.equal(radio.radioPhoneActive(),false);
radio.radioPhone(true);
assert.equal(radio.radioStation().id,'ldn19');
radio.radioPhoneReset();
radio.radioPlayback('outlet','shop-A');
assert.equal(radio.radioStation().id,'travel');
const stationRequest = radio.radioStation();
const pendingCount = ctx.sources.length;
radio.radioPlayback(null);
await setImmediate(); radio.radioUpdate();
assert.equal(ctx.sources.length, pendingCount, `Late assets from ${stationRequest.id} should not start after exit`);

// Chatter follows ordered lines and hands back the mix; opening a menu or PA
// interrupts it without allowing another line or hidden caption to leak.
const heard = [];
const chatter = new NpcChatter({ onCaption: cue => heard.push(cue.speaker) });
const area = { zone: 'boxpark', anchor: { x: 1, y: 1.6, z: 2 }, evening: true };
const lines = WORLD_EXCHANGES.find(e => e.id === 'boxpark').lines;
chatter.update(8, { ...area, menuOpen: true });
await setImmediate(); assert.deepEqual(heard, []);
chatter.update(6, area);
await setImmediate(); assert.deepEqual(heard, [lines[0].speaker]);
assert.equal(audio.busGain('radio'), .4);
ctx.advance(ctx.currentTime+5.5); chatter.update(.1, area); await setImmediate();
assert.deepEqual(heard, lines.map(l => l.speaker));
await audio.playPA(['gap']);
assert.equal(chatter.playing, false);
assert.ok(audio.busGain('music') < .5);
audio.silencePA(); assert.equal(audio.busGain('music'), .9);
chatter.dispose();

// Chatter uses a seeded draw and will not replay one of the five most recent
// exchanges, even when the same place is the only nearby candidate.
const streetContext={zone:'street',x:-4,s:246,y:1.6,anchor:{x:0,y:1.6,z:-246}};
const firstChat=new NpcChatter({seed:917,onCaption:()=>{}});
const secondChat=new NpcChatter({seed:917,onCaption:()=>{}});
firstChat.cooldown=secondChat.cooldown=0;
firstChat.update(0,streetContext);secondChat.update(0,streetContext);
const firstId=firstChat.run?.exchangeId;
assert.equal(firstId,secondChat.run?.exchangeId,'same seed and context should select the same exchange');
firstChat.stop();secondChat.stop();
firstChat.cooldown=secondChat.cooldown=0;
firstChat.update(0,streetContext);secondChat.update(0,streetContext);
assert.notEqual(firstChat.run?.exchangeId,firstId,'recent conversation should not repeat');
assert.equal(firstChat.run?.exchangeId,secondChat.run?.exchangeId);
firstChat.dispose();secondChat.dispose();
const contextualChat=new NpcChatter({seed:22,onCaption:()=>{}});
contextualChat.cooldown=0;
contextualChat.update(0,{zone:'boxpark',anchor:{x:1,y:1.6,z:2},evening:false});
assert.equal(contextualChat.run,null,'night-time dialogue should not play during the day');
contextualChat.update(0,{zone:'boxpark',anchor:{x:1,y:1.6,z:2},evening:true});
assert.equal(contextualChat.run?.exchangeId,'boxpark');
contextualChat.stop();contextualChat.cooldown=0;
const sourcesBeforeRevisit=ctx.sources.length;
const revisitCaptions=[];
contextualChat.onCaption=cue=>revisitCaptions.push(cue.text);
contextualChat.update(0,area);
await setImmediate();
assert.equal(contextualChat.run?.exchangeId,'boxpark-b');
assert.equal(revisitCaptions.length,1);
assert.notEqual(revisitCaptions[0],lines[0].text);
assert.equal(ctx.sources.length,sourcesBeforeRevisit,'alternate captions must not replay the original recording');
contextualChat.stop();contextualChat.cooldown=0;
contextualChat.update(0,{zone:'thames',anchor:{x:1,y:1.6,z:2},evening:false,weather:{wet:true}});
assert.equal(contextualChat.run,null,'morning river dialogue should be suppressed in wet weather');
contextualChat.update(0,{zone:'thames',anchor:{x:1,y:1.6,z:2},evening:false,weather:{wet:false}});
assert.equal(contextualChat.run?.exchangeId,'thames-walk');
contextualChat.dispose();

// The nearby TV uses local recorded dialogue, keeps the exact line position
// through pause/resume, switches channels from controls and pauses off-screen.
class MockElement extends EventTarget {
  style={setProperty(){}}; classList={add(){}}; children=[]; attributes={}; hidden=false; className=''; textContent=''; parent=null;
  appendChild(child){child.parent=this;this.children.push(child);return child;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  getAttribute(name){return this.attributes[name]??null;}
  click(){const event=new Event('click');Object.defineProperty(event,'detail',{value:1});this.dispatchEvent(event);}
}
const hudRoot=new MockElement();
document.documentElement=new MockElement();
document.getElementById=()=>hudRoot;
document.createElement=tag=>new MockElement(tag);
const canvasContext={save(){},restore(){},setTransform(){},fillRect(){},beginPath(){},arc(){},fill(){},stroke(){},moveTo(){},lineTo(){},quadraticCurveTo(){},fillText(){}};
const canvas={width:640,height:360,getContext:()=>canvasContext};
const tvAudios=[];
class MockAudio extends EventTarget {
  src='';currentTime=0;duration=8;paused=true;preload='';volume=1;
  constructor(){super();tvAudios.push(this);}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
  load(){this.currentTime=0;}
  removeAttribute(name){if(name==='src')this.src='';}
}
globalThis.Audio=MockAudio;
const THREE=await import('three');
const tvTexture=new THREE.CanvasTexture(canvas);tvTexture.userData.television=true;
const tvScreen=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({map:tvTexture}));
tvScreen.position.z=-5;
const tvRoom=new THREE.Group();tvRoom.add(tvScreen);
const tvCamera=new THREE.PerspectiveCamera(50,1,.1,100);tvCamera.position.set(0,0,0);tvCamera.updateMatrixWorld(true);
const tvSignal=new AbortController();
const updateTv=television(tvCamera,tvSignal.signal);
assert.equal(TELEVISION_CHANNELS.length,3);
assert.equal(updateTv(0,tvRoom,false,{weather:{label:'Rain',wet:true},evening:true}),true);
const controls=hudRoot.children.filter(child=>child.className.includes('tv-control'));
const tvAudio=tvAudios.at(-1);
assert.equal(controls.length,3);
controls[1].click();await Promise.resolve();
assert.equal(tvAudio.paused,false);
assert.equal(tvAudio.src,TELEVISION_CHANNELS[0].clips[0].clip);
tvAudio.currentTime=2.35;controls[1].click();
assert.equal(tvAudio.paused,true);assert.equal(tvAudio.currentTime,2.35);
controls[1].click();assert.equal(tvAudio.paused,false);assert.equal(tvAudio.currentTime,2.35);
controls[2].click();assert.equal(tvAudio.src,TELEVISION_CHANNELS[1].clips[0].clip);assert.equal(tvAudio.paused,false);
// A source replacement can reject the previous play after the next one starts.
const originalPlay=tvAudio.play;
let rejectOld;
tvAudio.play=()=>new Promise((resolve,reject)=>{rejectOld=reject;});
controls[2].click();
tvAudio.play=originalPlay;
controls[2].click();
rejectOld(new Error('interrupted by channel switch'));
await Promise.resolve();
assert.equal(controls[1].title,'Pause television');
for(const clip of TELEVISION_CHANNELS[0].clips){
  assert.equal(tvAudio.src,clip.clip);
  tvAudio.dispatchEvent(new Event('ended'));
}
assert.equal(controls[1].title,'Play television');
controls[1].click();
assert.equal(tvAudio.src,TELEVISION_CHANNELS[0].clips[0].clip);
assert.equal(updateTv(0,tvRoom,true,{}),false);assert.equal(tvAudio.paused,true);
tvSignal.abort();

document.hidden = true; document.dispatchEvent(new Event('visibilitychange'));
assert.equal(ctx.state, 'suspended');
audio.sound('click'); await setImmediate(); assert.equal(clickCount(ctx), 0);
document.hidden = false; document.dispatchEvent(new Event('visibilitychange'));
assert.equal(ctx.state, 'running');
audio.sound('click'); await setImmediate(); assert.equal(clickCount(ctx), 1);
// Seasonal cues play recorded assets on the shared sfx bus and do not start
// while the player is indoors. Entries without a src are ignored.
const cueCount = () => ctx.sources.filter(s => s.buffer?.src?.includes('/sfx/seasonal/')).length;
const cuesBefore = cueCount();
const season = createSeasonalAudio('autumn');
season.select('christmas');
await setImmediate(); await setImmediate();
assert.ok(ctx.sources.some(s => s.buffer.src === audio.SOUNDS['seasonal-christmas'].src));
assert.equal(cueCount(), cuesBefore + 1, 'Season change should play one recorded cue');
season.update(28, false);
await setImmediate(); await setImmediate();
assert.equal(cueCount(), cuesBefore + 1, 'No indoor repeat');
season.update(28, true);
await setImmediate(); await setImmediate();
assert.equal(cueCount(), cuesBefore + 2, 'Outdoor repeat');
season.dispose();
const beforeInvalid = requests.length;
audio.soundNow(null); audio.soundNow({});
assert.equal(requests.length, beforeInvalid);
radio.radioDispose(); audio.soundDispose();
assert.equal(ctx.state, 'closed');
assert.equal(radio.radioStation('outlet').id, 'outlet');
assert.ok(audio.soundUnlock());
audio.sound('click'); await setImmediate();
assert.equal(clickCount(contexts.at(-1)), 1);
assert.equal(clickCount(ctx), 1);
audio.soundDispose();
assert.equal(typeof BootScene.prototype.update, 'function');
console.log('Audio runtime checks passed: unlock, asynchronous loops, weather changes, radio tuning, deterministic chatter, TV pause/resume and channel controls, PA priority, visibility and restart.');
