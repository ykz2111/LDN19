import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS, filterPixel, filterPixels, clockLabel, addPhoto, hitRegion, snakeStart, snakeTurn, snakeStep, snakeInterval, phoneSession, phoneLayout, screenDensity } from '../src/phonePlan.js';
import { createPhoneRoll, canvasBlob } from '../src/phoneRoll.js';

test('filtering preserves original and produces grayscale mono', () => {
  assert.deepEqual(filterPixel('Original', 200, 80, 20), [200, 80, 20]);
  const mono = filterPixel('Mono', 200, 80, 20);
  assert.equal(mono[0], mono[1]);
  assert.equal(mono[1], mono[2]);
  assert.notDeepEqual(filterPixel('Warm', 200, 80, 20), [200, 80, 20]);
});

test('fictional clock advances from Monday 11 November 2019', () => {
  assert.equal(clockLabel(0), 'Mon 11 Nov 2019 · 10:09');
  assert.equal(clockLabel(86400), 'Tue 12 Nov 2019 · 10:09');
});

test('roll keeps the newest 24 photos and discards oldest first', () => {
  const initial = Array.from({length: 24}, (_, id) => ({id}));
  const next = addPhoto(initial, {id: 24});
  assert.equal(next.length, 24);
  assert.deepEqual(next.map(photo => photo.id), Array.from({length: 24}, (_, i) => i + 1));
  assert.equal(initial[0].id, 0);
});

test('screen hit regions use screen coordinates and reject gaps', () => {
  const regions = [{x: 20, y: 30, w: 60, h: 40, action: 'camera'}];
  assert.equal(hitRegion(regions, 25, 45)?.action, 'camera');
  assert.equal(hitRegion(regions, 100, 45), null);
});

test('snake rejects reverse, grows on fruit and hits walls', () => {
  let game = snakeStart(() => 0);
  const oldHead = game.body[0];
  assert.equal(snakeTurn(game, 'left').direction, 'right');
  game = {...game, fruit: {x: oldHead.x + 1, y: oldHead.y}};
  const grown = snakeStep(game, () => 0);
  assert.equal(grown.score, 1);
  assert.equal(grown.body.length, game.body.length + 1);
  assert.ok(snakeInterval(8) < snakeInterval(0));
  assert.equal(snakeStep({...game, body: [{x: 20, y: 0}], fruit: {x: 2, y: 2}}).over, true);
});

test('snake collides with its own occupied body but can enter the vacated tail', () => {
  const game = {...snakeStart(), direction: 'right', body: [{x: 4, y: 4}, {x: 4, y: 5}, {x: 5, y: 5}, {x: 5, y: 4}], fruit: {x: 0, y: 0}};
  assert.equal(snakeStep(game).over, false);
  assert.equal(snakeStep({...game, body: [...game.body, {x: 6, y: 4}]}).over, true);
});


test('viewfinder and saved frame apply the original RGB transforms in place, preserving alpha', () => {
  for (const filter of FILTERS) {
    const pixels = new Uint8ClampedArray(256 * 4), expected = [];
    for (let r=0; r<256; r++) {
      const g = 255-r, b = r*67 % 256;
      pixels.set([r,g,b,r],r*4);
      expected.push(...filterPixel(filter,r,g,b),r);
    }
    filterPixels(filter,pixels);
    assert.deepEqual([...pixels],expected,filter);
  }
});

test('two turns between steps form a corner; repeats, reversals and a third turn cannot replace them', () => {
  let game = snakeTurn(snakeStart(() => 0),'up');
  for (const d of ['up','down','left','down']) game=snakeTurn(game,d);
  game=snakeStep(game);
  assert.deepEqual(game.body[0],{x:10,y:12});
  game=snakeStep(game);
  assert.deepEqual(game.body[0],{x:9,y:12});
  assert.deepEqual(snakeStep(game).body[0],{x:8,y:12});
  assert.equal(snakeTurn({...game,paused:true},'up').queued.length,0);
});

test('closing restores the previous map route, never an unrelated or cross-district route', () => {
  const map={zone:'river',destination:{id:'pier'},selectDestination(id){this.destination={id};},clearRoute(){this.destination=null;}};
  const first=phoneSession();
  first.lens=2; first.filter=3;
  first.plot(map,'bridge'); first.plot(map,'steps');
  assert.equal(map.destination.id,'steps');
  first.restore(map);
  assert.equal(map.destination.id,'pier');
  const next=phoneSession();
  assert.equal(next.lens,1); assert.equal(next.filter,0);
  map.clearRoute(); next.plot(map,'bridge'); next.restore(map);
  assert.equal(map.destination,null);
  next.plot(map,'boat');map.selectDestination('park');next.restore(map);
  assert.equal(map.destination.id,'park');
  next.plot(map,'boat');map.zone='estate';next.restore(map);
  assert.equal(map.destination.id,'boat');
});

test('handset clears the HUD rail and leaves room for movement, even on short screens', () => {
  for (const [w,h] of [[320,568],[393,852],[568,320],[844,390],[1280,800]]) {
    const wide=w>h, inset=wide?36:0;
    const frame=phoneLayout(w,h,{left:inset,right:inset,top:wide?0:44,bottom:22});
    assert.ok(frame.width>=176 && frame.height>=206);
    assert.ok(frame.x>=inset && frame.x+frame.width<=w-inset-64);
    assert.ok(frame.y>=(wide?0:44) && frame.y+frame.height<=h-22);
    assert.ok(frame.x>=inset+132 || frame.y+frame.height<=h-22-140);
  }
  assert.ok(screenDensity({mobile:true},3)<=1.5);
  assert.ok(screenDensity({mobile:false},2)>screenDensity({mobile:false,level:3},2));
});

test('without IndexedDB, photos stay in memory and evictions and deletions revoke both URLs', async () => {
  const roll=createPhoneRoll(); await roll.load();
  const blob=new Blob(['test']);
  const first={id:1,blob,thumb:blob};
  await roll.add(first);
  assert.equal(roll.persistent,false);
  const urls=[roll.urlFor(first),roll.urlFor(first,true)];
  for(let id=2;id<=25;id++)await roll.add({id,blob,thumb:blob});
  assert.equal(roll.photos[0].id,2);
  for(const url of urls)await assert.rejects(fetch(url));
  const last=roll.urlFor(roll.photos.at(-1));
  await roll.remove(25); await assert.rejects(fetch(last));
  roll.dispose();
  await assert.rejects(canvasBlob({toBlob(callback){callback(null);}}));
});
