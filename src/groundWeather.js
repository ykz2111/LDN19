// Outdoor surface history in game seconds. A change of forecast only changes
// the rates. Snow, the thin water film and standing water evolve separately.
const unit = value => Math.max(0, Math.min(1, Number(value) || 0));
const approach = (value, target, dt, seconds) =>
  value + (target - value) * -Math.expm1(-dt / seconds);

export function createGroundWeather() {
  const snow = {value:0}, film = {value:0}, puddles = {value:0}, ice = {value:0};
  function restore(state) {
    // Older sleep saves contained just the snow fraction.
    snow.value = unit(state?.snow ?? state);
    film.value = unit(state?.film);
    puddles.value = Math.min(film.value,unit(state?.puddles));
    ice.value = unit(state?.ice);
  }
  function advance(dt, mode, evening=false, winter=false) {
    if (!Number.isFinite(dt) || dt<=0) return;
    // Small steps keep meltwater and freeze/thaw coupling stable even for
    // accelerated time in tests. No wall-clock catch-up when a tab wakes.
    while (dt>1e-9) {
      const t=Math.min(dt,1);
      dt-=t;
      const cold=!!mode.snow || winter;
      const prior=snow.value;
      const melt=mode.wet?135:winter?640:evening?450:mode.fog?360:245;
      snow.value=approach(prior,mode.snow?1:0,t,mode.snow?94:melt);
      const oldIce=ice.value;
      const frost=cold && !mode.wet ? Math.min(1,.52*snow.value+.84*film.value):0;
      ice.value=approach(oldIce,frost,t,cold?58:132);
      const runoff=Math.max(0,prior-snow.value)*1.48+Math.max(0,oldIce-ice.value)*.62;
      const drying=mode.snow?142:evening?268:mode.fog?215:128;
      film.value=unit(approach(film.value,mode.wet?1:0,t,mode.wet?16:drying)+runoff);
      const fill=mode.wet?Math.max(0,(film.value-.2)/.8):0;
      puddles.value=Math.min(film.value,approach(puddles.value,fill,t,mode.wet?45:drying*.72)+runoff*.37);
    }
  }
  function snapshot() {
    return {snow:snow.value,film:film.value,puddles:puddles.value,ice:ice.value};
  }
  return {snow,film,puddles,ice,restore,snapshot,advance,
    get slip(){return unit(.09*film.value+.46*snow.value+.84*ice.value);}};
}
