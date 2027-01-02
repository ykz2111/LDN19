// Device ceilings are independent of a user's preference for detail. A
// performance override starts below them and never exceeds its own ceiling.
export const preferences = ['auto','cinematic','performance'];
export function qualityProfile(mobile, preference='auto', level=0) {
  const performance = preference==='performance';
  const low = mobile || performance;
  const maxScale = (mobile ? .90 : 1) - (performance ? .14 : 0);
  return {
    preference, mobile, level, minScale:mobile?.55:.70, maxScale,
    startScale:preference==='cinematic'?maxScale:Math.min(maxScale,mobile?.84:.96),
    pixelRatio:performance?1:mobile?1.5:2, shadow:low?1024:preference==='cinematic' && level<2?3072:2048,
    // The three-cascade sun atlas re-renders every caster in the city. Refreshing
    // it at 30 Hz on the default profile is visually identical on static streets
    // and halves that geometry cost; cinematic keeps every frame.
    shadowInterval:preference==='cinematic' && level<2 ? 1 : level>=1 ? (low?4:3) : (low?4:2),
    maxActors:Math.round((mobile?16:40)*(level>=2?.55:1)*(performance?.75:1)),
    detail:(mobile?.78:1)*(performance?.8:1)*(level>=4?.66:1),
    bloom:level>=3?0:low?1:2
  };
}

export class AdaptiveQuality {
  constructor(mobile, preference) {
    this.mobile=mobile;
    this.select(preference);
  }
  select(name) {
    this.name=preferences.includes(name)?name:'auto';
    this.profile=qualityProfile(this.mobile,this.name);
    this.scale=this.profile.startScale;
    this.resetSamples();
  }
  resetSamples() {
    this.frames=this.seconds=this.calm=this.slow=0;
    this.hitch=false;
  }
  sample(dt) {
    // Use real frame intervals, not the simulation's clamped delta. Discard
    // one-off stalls but recognise consecutive very slow frames as load.
    if (!(dt>0) || dt>.25) { this.resetSamples(); return false; }
    if (dt>.08 && !this.hitch) {
      this.resetSamples();
      this.hitch=true;
      return false;
    }
    this.hitch=dt>.08;
    this.seconds+=dt;
    if (++this.frames<45 && this.seconds<1.5) return false;
    const duration=this.seconds, mean=duration/this.frames;
    this.frames=this.seconds=0;
    let {minScale,maxScale,level}=this.profile;
    const before=this.scale;
    if (mean>(this.mobile?.036:.019)) {
      this.calm=0;
      if (++this.slow<2) return false;
      this.slow=0;
      if (before>minScale) this.scale=Math.max(minScale,before-.07);
      else level=Math.min(4,level+1);
    } else if (mean<(this.mobile?.030:.0173)) {
      this.slow=0;
      // Measure headroom in seconds; a 120 Hz device must not climb twice as fast.
      this.calm+=duration;
      if (this.calm<4.5) return false;
      this.calm=0;
      if (level>0) level--;
      else this.scale=Math.min(maxScale,before+.05);
    } else {
      this.slow=0;
      this.calm=0;
    }
    if (level===this.profile.level) return before!==this.scale;
    this.profile=qualityProfile(this.mobile,this.name,level);
    return true;
  }
}

export function readPreference(key) {
  try { return localStorage.getItem('ldn19.'+key); } catch { return null; }
}
export function savePreference(key,value) {
  try { localStorage.setItem('ldn19.'+key,value); } catch { /* Private browsing */ }
}
