// Estimated local inserts for the staged Marylebone block. The OSM lane/mews
// candidates are outside these bounds, so these are not direct surveyed traces.
export const MARYLEBONE_GRID = {
  lane: [[-136,2548],[-138,2534],[-141,2521],[-139,2507],[-142,2492],[-143,2476],[-143,2460]],
  mews: [[-139,2507],[-133,2505],[-126,2503],[-120,2502]],
  // A short paving inlay only: it signifies the buried Tyburn, not open water
  // and not a surveyed alignment.
  tyburn: [[-140,2510],[-140,2520],[-139,2531]],
  laneWidth: 3.6,
  mewsWidth: 3.2
};
MARYLEBONE_GRID.paths = [MARYLEBONE_GRID.lane, MARYLEBONE_GRID.mews];

export function distanceToGridLine(x,s,line) {
  let nearest=Infinity;
  for(let i=1;i<line.length;i++){
    const [ax,as]=line[i-1],[bx,bs]=line[i],dx=bx-ax,ds=bs-as;
    const lenSq=dx*dx+ds*ds;
    const t=lenSq?Math.max(0,Math.min(1,((x-ax)*dx+(s-as)*ds)/lenSq)):0;
    nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,s-as-t*ds));
  }
  return nearest;
}

export function addMaryleboneGrid({box}) {
  const pave=(points,width,color=0xffffff,key='paving')=>{
    for(let i=1;i<points.length;i++){
      const [x0,s0]=points[i-1],[x1,s1]=points[i];
      const dx=x1-x0,ds=s1-s0,len=Math.hypot(dx,ds);
      if(!len)continue;
      box((x0+x1)*.5,.035,(s0+s1)*.5,width,.045,len+.28,color,key,false,Math.atan2(dx,-ds));
    }
  };
  pave(MARYLEBONE_GRID.lane,MARYLEBONE_GRID.laneWidth);
  pave(MARYLEBONE_GRID.mews,MARYLEBONE_GRID.mewsWidth,0xd9d2c4,'stone');
  // Short slate-blue inlays hint at the buried river without reading as open water.
  for(let i=1;i<MARYLEBONE_GRID.tyburn.length;i++){
    const [x0,s0]=MARYLEBONE_GRID.tyburn[i-1],[x1,s1]=MARYLEBONE_GRID.tyburn[i];
    const dx=x1-x0,ds=s1-s0,len=Math.hypot(dx,ds),angle=Math.atan2(dx,-ds);
    for(let d=0;d<len;d+=2.4){
      const run=Math.min(1.1,len-d),mid=d+run*.5,t=mid/len;
      box(x0+dx*t,.035,s0+ds*t,.13,.045,run,0x526d73,'metal-dark',false,angle);
    }
  }
}
