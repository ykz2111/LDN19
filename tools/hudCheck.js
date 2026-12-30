// Run from the game page on a fresh street start, not as part of the game loop:
// const {checkHUD, profileWalk} = await import('./tools/hudCheck.js');
// await checkHUD(game); await profileWalk(game);
const frame = () => new Promise((resolve, reject) => {
  const start = performance.now();
  const poll = () => {
    if (performance.now() - start > 10000) return reject(Error('Game did not advance'));
    if (window.game.renderer.info.render.frame !== before) resolve(performance.now());
    else setTimeout(poll, 4);
  };
  const before = window.game.renderer.info.render.frame;
  poll();
});

function check(ok, message) {
  if (!ok) throw Error(message);
}

function hit(button) {
  const {left, top, width, height} = button.getBoundingClientRect();
  return width >= 44 && height >= 44 && button.contains(document.elementFromPoint(left + width/2, top + height/2));
}

export async function checkHUD({scene:s}) {
  const map = s.localMap;
  check(!s.interiors.active && !map.zone && !map.isOpen, 'Start at Wembley Park');
  const radar = map.toggleButton.querySelector('canvas');
  check(radar && hit(map.toggleButton), 'Minimap missing or covered');
  const snapshot = () => radar.toDataURL();
  const still = snapshot();
  const writes = new MutationObserver(() => {});
  writes.observe(s.bar, {subtree:true, childList:true, characterData:true, attributes:true});
  try {
    s.update(0);
    check(writes.takeRecords().length === 0, 'Unchanged location or timer rewritten');
  } finally { writes.disconnect(); }
  map.toggleButton.click();
  check(map.isOpen && hit(map.closeButton), 'Minimap must open full map');
  const start = s.t;
  s.update(0.1);
  check(s.t === start, 'Walking timer runs behind the map');
  const goal = map.destinations.findIndex(d => d.id === 'podium');
  map.destinationButtons[goal].click();
  check(map.route?.distance > 600, 'No route to the stadium');
  map.closeButton.click();
  await frame();
  check(!map.isOpen && snapshot() !== still, 'Selecting a route leaves minimap unchanged');
  const routeView = snapshot();
  s.yaw = Math.PI / 2;
  for (let i=0;i<8 && snapshot()===routeView;i++) await frame();
  check(snapshot() !== routeView, 'Minimap did not rotate when turning right');
  s.yaw = 0;
  map.toggleButton.click();
  const clear = map.panel.querySelector('[aria-label="Clear route"]');
  check(clear && hit(clear), 'No accessible route reset');
  clear.click();
  check(!map.destination && !map.guidance && !map.routePath.getAttribute('d'), 'Route stayed active after reset');
  map.closeButton.click();
  s.teleport.toggleButton.click();
  const filter = s.teleport.panel.querySelector('input[type="search"]');
  check(filter, 'No travel search');
  filter.value = 'baker';
  filter.dispatchEvent(new Event('input',{bubbles:true}));
  const results = s.teleport.buttons.filter(b => b.getClientRects().length);
  check(results.length && results.length < s.teleport.buttons.length && results.some(b=>/baker street/i.test(b.textContent)), 'Travel filter did not narrow results to include Baker Street');
  s.teleport.closeButton.click();
  check(hit(map.toggleButton), 'Did not restore map input after travel dialog');
  return 'HUD checks passed';
}

// Compare identical walks in the same viewport and graphics mode. Count all
// WebGL passes, not just the final screen quad. Sampling is opt-in only.
export async function profileWalk(g, frames=60) {
  const {scene:s, renderer, quality} = g;
  const {info} = renderer;
  check(!s.interiors.active && !s.localMap.zone && !s.localMap.isOpen && !s.teleport.isOpen, 'Start outdoors in Wembley');
  s.teleportTo('street-station');
  s.setSprint(false);
  for(let i=0;i<8;i++) await frame();
  const before = info.autoReset;
  const times = [];
  let writes = 0;
  const observer = new MutationObserver(records => { writes += records.length; });
  observer.observe(document.querySelector('#hud'), {subtree:true, childList:true, attributes:true, characterData:true});
  try {
    info.autoReset = false;
    info.reset();
    s.keys.add('KeyW');
    let last = performance.now();
    for (let i=0; i<frames; ++i) {
      const now = await frame();
      times.push(now-last);
      last = now;
    }
    check(s.s > 0, 'No forward motion');
    const fps = frames*1000/times.reduce((a,b)=>a+b,0);
    return {frames, fps, p95ms:times.sort((a,b)=>a-b)[Math.ceil(.95*frames)-1], hudWritesPerFrame:writes/frames,
      callsPerFrame:info.render.calls/frames, trianglesPerFrame:info.render.triangles/frames, ...info.memory,
      viewport:[innerWidth,innerHeight], dpr:renderer.getPixelRatio(), scale:quality.scale, level:quality.profile.level,
      profile:quality.name, distance:s.s, shaderError:g._shaderError};
  } finally {
    s.keys.delete('KeyW');
    observer.disconnect();
    info.autoReset = before;
    info.reset();
  }
}
