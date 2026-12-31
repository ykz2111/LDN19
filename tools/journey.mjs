// Device-level input replay. Only read state and DOM layout. Drive the game
// through the same buttons, touch gestures and keyboard events as a player.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export async function playJourney(cdp, options) {
  const checks = [];
  const read = expr => cdp.eval('(() => {const s=game.scene, I=s.interiors; return (' + expr + ')})()');
  const frames = count => cdp.eval('window.__verify.waitFrames(' + count + ')', 30000);
  const position = async selector => read(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el || el.hidden) throw new Error('Control unavailable: ' + ${JSON.stringify(selector)});
    const {x,y,width,height}=el.getBoundingClientRect();
    const cx=x+width/2,cy=y+height/2;
    const top = document.elementFromPoint(cx,cy);
    if(!top || !el.contains(top)) throw new Error('Covered button '+el.outerHTML.slice(0,100)+' at '+cx+','+cy+' behind '+top?.className);
    return { x:cx, y:cy };
  })()`);
  const dispatch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints}, 30000);
  async function press(selector) {
    const p = await position(selector);
    if (options.touch) {
      await dispatch('touchStart', p);
      await dispatch('touchEnd');
    } else {
      for (const type of ['mousePressed','mouseReleased'])
        await cdp.send('Input.dispatchMouseEvent', {...p, type, button:'left', clickCount:1});
    }
    await frames(3);
  }
  async function key(code, repeat=false) {
    const data={code, key:code.replace(/^Key/,'').toLowerCase()};
    await cdp.send('Input.dispatchKeyEvent', {...data, type:'keyDown'});
    if (repeat) await cdp.send('Input.dispatchKeyEvent', {...data, type:'keyDown', autoRepeat:true});
    await cdp.send('Input.dispatchKeyEvent', {...data, type:'keyUp'});
    await frames(3);
  }
  async function capture(name) {
    if (!options.screenshots) return;
    const png = await cdp.send('Page.captureScreenshot', {format:'png'}, 60000);
    fs.writeFileSync(path.join(options.out, 'play-' + name + '.png'), Buffer.from(png.data, 'base64'));
  }
  async function travel(id) {
    await press('.teleport-toggle');
    assert(await read('s.teleport.isOpen'));
    // Scroll a long directory to the named row, then hit-test and tap it.
    const index = await read('s.teleport.destinations.findIndex(d=>d.id===' + JSON.stringify(id) + ')');
    assert(index>=0, 'Unknown destination '+id);
    const selector = await read(`(() => {
      const row=s.teleport.buttons[${index}];
      row.scrollIntoView({block:'center'});
      return '.teleport-list > :nth-child('+(Array.from(row.parentNode.children).indexOf(row)+1)+')';
    })()`);
    await frames(2);
    await press(selector);
    assert(!await read('s.teleport.isOpen'));
  }
  async function until(condition, timeout=8000) {
    const ok = await read(`new Promise(resolve=>{
      const end=performance.now()+${timeout};
      function tick() {
        if (${condition}) resolve(true);
        else if(performance.now()>end) resolve(false);
        else requestAnimationFrame(tick);
      }
      tick();
    })`);
    assert(ok, 'Timed out waiting for '+condition+' at '+JSON.stringify(await read('[I.activeId,I.x,I.s,s.ax,s.az,s.yaw]')));
  }
  async function move(b, condition) {
    if(options.touch) {
      const p=await position('.pad');
      await dispatch('touchStart',p);
      await dispatch('touchMove',{x:p.x,y:p.y-b*46});
      try { await until(condition); } finally { await dispatch('touchEnd'); }
    } else {
      const data={code:b>0?'KeyW':'KeyS',key:b>0?'w':'s'};
      await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',...data});
      try { await until(condition); } finally { await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',...data}); }
    }
    await frames(2);
    assert(await read('s.ax===0 && s.az===0 && !s.keys.size'),'Movement stuck after release');
  }
  const record=(id,detail)=>checks.push({kind:'journey',id,status:'pass',detail});
  let stage = 'start';
  try {
    await frames(3);
    await capture('start');
    assert(await read('s.touch === '+!!options.touch));
    stage='sprint';
    const sprint=()=>options.touch?press('.sprint-action'):key('ShiftLeft',true);
    const indicator=options.touch?"s.sprintButton.getAttribute('aria-pressed')==='true'":"!s.sprintBadge.hidden";
    assert.equal(await read('s.sprinting'),false);
    await sprint();
    assert(await read('s.sprinting && '+indicator),'Sprint should latch on release');
    await capture('sprinting');
    await sprint();
    assert.equal(await read('s.sprinting || '+indicator),false);
    await key('ShiftRight',true);
    assert(await read('s.sprinting'),'Right Shift toggles once despite keyboard repeat');
    await sprint();
    assert.equal(await read('s.sprinting'),false);
    record('sprint-toggle','Press, release, repeat and switch off using the same sprint state.');
    stage='station';
    if(options.touch) await press('.door-action'); else await key('KeyF',true);
    assert.equal(await read('I.activeId'),'station');
    await until("s.currentSoundZone==='station'");
    await capture('station');
    if(options.touch) await press('.door-action'); else await key('KeyF');
    assert.equal(await read('I.activeId'),null);
    await press('.tube-action:not([hidden])');
    await until("s.tube.mode==='platform'&&s.currentSoundZone==='platform'");
    await capture('platform');
    await press('.tube-action[aria-keyshortcuts="X"]');
    await until("I.activeId==='station'&&s.currentSoundZone==='station'");
    if(options.touch) await press('.door-action'); else await key('KeyF');
    await until("!I.active&&s.currentSoundZone==='street'");
    record('station-roundtrip','Street, ticket hall, platform and return via paid gates.');
    stage='winter';
    await press('.presentation-toggle');
    assert(await read('s.paused'));
    await press('.festive-toggle');
    assert(await read("s.festive.enabled && s.season==='christmas' && s.festiveButton.getAttribute('aria-pressed')==='true'"), 'Winter season and decorations stay in sync while paused.');
    await press('.festive-toggle');
    assert(await read("!s.festive.enabled && s.season==='autumn' && s.festiveButton.getAttribute('aria-pressed')==='false'"), 'Turning winter off restores the default season and decoration state.');
    await press('.resume');
    assert(!await read('s.paused'));
    record('winter-toggle','Two separate presses enable and disable winter.');
    for (const id of ['felda','raffles','scape']) {
      stage=id;
      await travel(id+'-reception');
      assert.equal(await read('I.activeId'),id);
      await capture(id+'-lobby');
      await press('.tour-heading');
      assert(await read("document.querySelector('#room-choices').hidden"));
      await press('.tour-heading');
      await press('#room-choices > :first-child .tour-action');
      const room=id==='felda'?'felda-ensuite':id==='raffles'?'raffles-bronze-ensuite':'scape-bronze-studio';
      assert.equal(await read('I.activeId'), room);
      await capture(id+'-bedroom');
      if (id!=='scape') {
        await move(-1, 'I.s < -.76');
        assert.match(await read('I.currentZone'), /Hallway/);
        await capture(id+'-threshold');
        const latch = () => options.touch?press('.door-action'):key('KeyE',true);
        // A slow input round trip can carry us beyond the 1.1 m interaction radius.
        // Walk back to the jamb and still require the correct door and both latch states.
        if(await read('!I.localDoor && I.s < -1.05'))await move(1,'I.s >= -.9');
        assert.match(await read('I.localDoor?.name')||'',/fire-door-.*-A/);
        await latch();
        await until('I.localDoor?.value===0');
        await latch();
        await until('I.localDoor?.value===1');
        await move(1,'I.s>.66');
        assert.match(await read('I.currentZone'),/Room A/);
      }
      if(options.touch) await press('.suite-return'); else await key('Escape');
      assert.equal(await read('I.activeId'),id);
      await press('#room-choices > :nth-child(2) .tour-action');
      assert.equal(await read('I.activeId'),id==='raffles'?'raffles-block-a':id+'-common');
      await press('.suite-return');
      assert.equal(await read('I.activeId'),id);
      record(id+'-visit','Reception, first bedroom, return, shared facilities, return.');
    }
    stage='park';
    await travel('street-park');
    await press('.local-map-toggle');
    await press('.local-map-head .map-destination');
    assert(await read('s.localMap.realPace'));
    await capture('park-map');
    await press('.local-map-close');
    await move(1,'s.s<2282');
    if(options.touch){
      await press('.local-map-toggle');
      await press('.local-map-head .map-destination');
      await press('.local-map-close');
    }else await key('KeyP');
    assert(await read('!s.localMap.realPace'));
    record('park-walk','Enter Clarence Gate at walking pace and restore normal speed.');
    await travel('street-station');
    assert(await read('!I.active && s.s===0 && !s.teleport.isOpen'));
    record('restart','Return to the starting landing in the same tab.');
  } catch (error) {
    await capture('failure');
    checks.push({kind:'journey',id:stage,status:'fail',detail:error.message});
    console.error(error);
  }
  return checks;
}
