// Adapted from © OpenStreetMap contributors, ODbL 1.0. See docs/LONDON_ATLAS.md.
// Metres in the station's rotated frame. Shoreline way 4082706.
export const lake = [
  [73,1768],[77,1780],[73,1788],[64,1799],[57,1802],[52,1800],[47,1802],
  [42,1802],[39,1811],[27,1845],[17,1866],[2,1875],[1,1876],[1,1878],
  [-25,1882],[-29,1881],[-64,1873],[-72,1869],[-89,1862],[-107,1852],[-135,1838],
  [-152,1830],[-153,1829],[-159,1823],[-174,1809],[-178,1808],[-184,1805],[-190,1799],
  [-195,1783],[-202,1777],[-219,1764],[-227,1760],[-249,1744],[-254,1742],[-278,1731],
  [-303,1723],[-342,1717],[-368,1726],[-381,1736],[-388,1746],[-386,1754],[-381,1769],
  [-373,1774],[-358,1771],[-341,1766],[-325,1757],[-314,1756],[-302,1761],[-278,1777],
  [-274,1780],[-269,1782],[-265,1784],[-262,1783],[-259,1785],[-259,1788],[-257,1789],
  [-250,1791],[-248,1794],[-250,1797],[-250,1801],[-245,1805],[-239,1806],[-232,1811],
  [-229,1810],[-227,1810],[-226,1811],[-223,1820],[-212,1828],[-204,1834],[-196,1839],
  [-192,1840],[-191,1842],[-189,1845],[-190,1846],[-189,1849],[-172,1870],[-164,1880],
  [-157,1891],[-153,1895],[-149,1902],[-147,1905],[-143,1916],[-139,1924],[-135,1929],
  [-128,1940],[-121,1950],[-111,1965],[-103,1974],[-95,1983],[-95,1986],[-90,1990],
  [-88,1992],[-86,1995],[-81,1999],[-76,2012],[-64,2023],[-64,2023],[-61,2025],
  [-59,2029],[-51,2038],[-45,2046],[-41,2051],[-39,2056],[-37,2061],[-36,2063],
  [-32,2066],[-30,2069],[-29,2071],[-30,2072],[-32,2073],[-34,2073],[-34,2074],
  [-34,2075],[-30,2079],[-28,2088],[-32,2089],[-35,2095],[-28,2124],[-25,2132],
  [-25,2133],[-20,2144],[-16,2153],[-12,2161],[-7,2173],[-4,2187],[-3,2195],
  [-5,2215],[-13,2253],[-19,2268],[-25,2283],[-29,2287],[-29,2291],[-33,2302],
  [-35,2307],[-39,2308],[-54,2329],[-71,2348],[-79,2352],[-94,2361],[-117,2370],
  [-142,2378],[-144,2382],[-173,2388],[-175,2384],[-179,2384],[-188,2384],[-195,2381],
  [-203,2374],[-214,2363],[-222,2361],[-230,2361],[-240,2361],[-251,2363],[-270,2373],
  [-273,2377],[-289,2378],[-308,2365],[-334,2355],[-351,2351],[-358,2352],[-362,2356],
  [-359,2362],[-350,2367],[-336,2372],[-326,2373],[-313,2381],[-288,2385],[-273,2385],
  [-267,2393],[-258,2399],[-243,2404],[-229,2406],[-194,2408],[-131,2391],[-114,2386],
  [-98,2379],[-83,2372],[-66,2361],[-54,2350],[-41,2338],[-23,2312],[-7,2292],
  [-4,2288],[8,2268],[21,2243],[28,2227],[34,2206],[48,2135],[52,2099],
  [56,2071],[64,2008],[71,1988],[77,1972],[123,1915],[130,1905],[131,1898],
  [132,1888],[125,1873],[124,1860],[125,1851],[121,1842],[123,1827],[122,1823],
  [122,1807],[122,1776],[126,1763],[130,1755],[139,1729],[157,1688],[160,1681],
  [161,1678],[162,1672],[162,1670],[163,1666],[162,1663],[162,1661],[161,1659],
  [160,1657],[158,1656],[156,1654],[153,1653],[151,1652],[149,1651],[148,1652],
  [145,1651],[142,1653],[137,1657],[132,1660],[125,1668],[122,1671],[114,1679],
  [111,1687],[96,1722],[95,1727],[91,1736],[88,1746],[73,1768],
];

export const lakeLevel = -.165;
export const gate = [49,2283], fork = [25,2258], landing = [6,2291], far = [-27,2264];
export const approach = [[74,2536],[74,2370],[76,2325],[75,2296],[68,2291],[63,2292],[56,2300],gate];
export const crossing = [gate,[30,2265],fork,landing,far];
export const eastBank = [far,[-29,2269],[-42,2289],[-62,2314],[-84,2336],[-110,2351],[-128,2357],[-149,2362],[-178,2372],[-186,2373],[-196,2369],[-214,2352],[-225,2348],[-241,2345],[-269,2342]];
export const westBank = [landing,[-8,2314],[-27,2337],[-37,2347],[-49,2359],[-66,2370],[-84,2380],[-112,2393],[-134,2404],[-156,2415],[-169,2422],[-181,2423],[-202,2420],[-220,2416],[-238,2415],[-257,2418],[-277,2423]];
export const york = [eastBank.at(-1),[-276,2361],[-278,2373],[-278,2390],[-278,2406],westBank.at(-1)];
export const northBank = [far,[-25,2250],[-20,2233],[-16,2208],[-26,2185],[-53,2142],[-85,2118],[-137,2104],[-189,2099]];
export const garden = [-365,1995];
export const gardenWalk = [northBank.at(-1),[-230,2075],[-289,2050],[-320,1995],garden,[-365,2040],[-344,2105],[-321,2178],[-302,2288],eastBank.at(-1)];
export const gardenRing = Array.from({length:33},(_,i)=>[garden[0]+45*Math.cos(Math.PI*i/16),garden[1]+45*Math.sin(Math.PI*i/16)]);
export const paths = [approach.slice(1),crossing,eastBank,westBank,york,northBank,gardenWalk,gardenRing,
  [[-410,1995],garden,[-365,1950]], [fork,[42,2199],[52,2138],[60,2087],[75,1988]]];

// Estimated Regent’s Park rail line at the northern edge of the staged block.
// Openings at westBank (x = -73..-63) and Clarence Gate (x = 68..80) keep the
// mapped lakeside and entrance approaches clear in both geometry and collision.
export const PARK_BOUNDARY_RAILS = [
  [[-148,2371.2],[-73,2371.2]], [[-63,2371.2],[68,2371.2]], [[80,2371.2],[140,2371.2]],
  [[-25.6,2372],[-88,2450]], [[-148,2450],[-88,2450]]
];

export function parkRailOpeningAt(x,s) {
  return paths.some(line=>nearLine(x,s,line,1.5));
}

export function parkBoundaryBlockedAt(x,s) {
  if(parkRailOpeningAt(x,s))return false;
  return PARK_BOUNDARY_RAILS.some(line=>nearLine(x,s,line,.48));
}

export function parkRailSections(line) {
  const sections=[];
  // Keep the end posts 60 cm back from the collision opening, measured
  // along the rail. Short remnants can disappear entirely after trimming.
  const setback=.6;
  for(let i=1;i<line.length;i++){
    const [x0,s0]=line[i-1],[x1,s1]=line[i];
    const length=Math.hypot(x1-x0,s1-s0);
    if(!length)continue;
    const ux=(x1-x0)/length,us=(s1-s0)/length;
    const at=d=>[x0+ux*d,s0+us*d];
    const open=d=>parkRailOpeningAt(x0+ux*d,s0+us*d);
    const count=Math.ceil(length/.25);
    let inGap=open(0),start=0;
    for(let j=1;j<=count;j++){
      let lo=length*(j-1)/count,hi=length*j/count;
      if(open(hi)===inGap)continue;
      // The lower bound stays on the previous side of either transition.
      while(hi-lo>1e-6){
        const mid=(lo+hi)/2;
        if(open(mid)===inGap)lo=mid;else hi=mid;
      }
      const edge=(lo+hi)/2;
      if(inGap)start=edge+setback;
      else if(edge-setback>start)sections.push([at(start),at(edge-setback)]);
      inGap=!inGap;
    }
    if(!inGap&&start<length)sections.push([at(start),at(length)]);
  }
  return sections;
}

export const roads = [
  [[84,2370],[85,2340],[83,2290],[83,2259],[89,2195],[100,2080],[120,2010]],
  [[85,2340],[98,2334],[159,2290],[205,2250]],
  [[83,2259],[72,2277],[57,2288],[42,2304],[-80,2441],[-120,2455],[-500,2455]],
  [[83,2259],[103,2253],[113,2200],[89,2195]],
];
export const parkStops = [
  ['park','Clarence Gate',gate],['bridge','Clarence Bridge',far],['lake','Boating Lake',eastBank[5]],
  ['gardens','Queen Mary’s Gardens',garden],['york','York Bridge',york[0]]
].map(([id,name,[x,s]])=>({id,name,x,s,type:'theatre'}));

export function projection(x,s,[a,b],[c,d]) {
  const dx=c-a, ds=d-b, length=Math.hypot(dx,ds);
  const t=Math.max(0,Math.min(1,((x-a)*dx+(s-b)*ds)/(length*length)));
  return {t, distance:Math.hypot(x-a-dx*t,s-b-ds*t),length};
}
export function nearLine(x,s,line,r) {
  return line.some((p,i)=>i && projection(x,s,line[i-1],p).distance<r);
}
export function inLake(x,s) {
  if(x>175 || x< -388 || s>2410 || s<1651) return false;
  let inside=false;
  for(let i=1;i<lake.length;i++){
    const [a,b]=lake[i-1], [c,d]=lake[i];
    if((b>s)!==(d>s) && x<a+(c-a)*(s-b)/(d-b)) inside=!inside;
  }
  return inside;
}
export const spans = [
  {a:landing,b:far,width:3.4,rise:.87,ramp:7},
  {a:york[1],b:york[4],width:8,rise:.64,ramp:10}
];
export function deckHeight(span,t) {
  return .06+span.rise*Math.min(1,Math.min(t,1-t)*Math.hypot(span.b[0]-span.a[0],span.b[1]-span.a[1])/span.ramp);
}
export function parkFloor(x,s) {
  for(const span of spans){
    const {t,distance}=projection(x,s,span.a,span.b);
    if(distance<span.width/2-.28) return deckHeight(span,t);
  }
  return null;
}
export function parkAt(x,s) {
  return x>=-465 && x<=137 && s>=1900 && s<2450 &&
    (s<2372 || (x< -12 && s<Math.min(2450,2340-x*1.25)));
}
export function parkBlocked(x,s) {
  if(parkFloor(x,s)!=null)return false;
  if(parkBoundaryBlockedAt(x,s))return true;
  if(inLake(x,s))return true;
  if(spans.some(({a,b,width})=>{
    const {t,distance}=projection(x,s,a,b);
    return t>.03 && t<.97 && distance<width/2+.24;
  }))return true;
  if(hitsProp(x,s))return true;
  if(x>98 && x<122 && s>2345 && s<=2400)return true;
  if(x>116 && x<136 && s>2195 && s<2254)return true;
  return fences.some(line=>nearLine(x,s,line,.38));
}

// Scenery positions also own their collision footprint, even outside the detail radius.
export const fences = [[[53,2280],[69,2267],[77,2250]],[[46,2286],[22,2313],[-8,2347]]];
export const props = [];
const solids = new Map();
function add(kind,x,s,r,angle=0) {
  props.push({kind,x,s,angle});
  const key=Math.floor(x/16)+':'+Math.floor(s/16);
  if(!solids.has(key))solids.set(key,[]);
  solids.get(key).push([x,s,r]);
}
function hitsProp(x,s) {
  for(let i=Math.floor((x-2)/16);i<=Math.floor((x+2)/16);i++){
    for(let j=Math.floor((s-2)/16);j<=Math.floor((s+2)/16);j++){
      const items=solids.get(i+':'+j);
      if(items?.some(([a,b,r])=>(x-a)**2+(s-b)**2<r*r))return true;
    }
  }
  return false;
}
let seed=1911;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(const line of [eastBank,westBank,northBank,gardenWalk,gardenRing,crossing,paths.at(-1)]){
  for(let i=1;i<line.length;i++){
    const [x,s]=line[i-1], dx=line[i][0]-x, ds=line[i][1]-s;
    const length=Math.hypot(dx,ds),angle=Math.atan2(ds,dx);
    for(let d=length/2;d<length;d+=38){
      const a=x+(dx*d-ds*3.4)/length,b=s+(ds*d+dx*3.4)/length;
      if(inLake(a,b)||paths.some(p=>nearLine(a,b,p,3)))continue;
      add(i%3?'bench':'lamp',a,b,1.3,angle);
    }
  }
}
for(let i=0;i<1650;i++){
  const x=random()*660-545,s=random()*595+1840;
  if(s>Math.min(2430,2345-x*1.35) || (x>95 && s>2190) || inLake(x,s) || Math.hypot(x+365,s-1995)<56 ||
    paths.some(p=>nearLine(x,s,p,4)) || roads.some(p=>nearLine(x,s,p,10)) || hitsProp(x,s))continue;
  add('tree',x,s,.6,random()*6.28);
}
for(let i=0;i<12;i++){
  const a=(i+.5)*Math.PI/6;
  for(let r=13;r<=35;r+=5)add('rose',garden[0]+r*Math.cos(a),garden[1]+r*Math.sin(a),2,a);
}

// A planted margin along the open shore, leaving landings and path junctions clear.
for(let i=1;i<lake.length;i++){
  const [x,s]=lake[i-1],[a,b]=lake[i];
  const length=Math.hypot(a-x,b-s);
  if(s<1880 || random()<.34)continue;
  for(let d=0;d<length;d+=1.35){
    const u=x+(a-x)*d/length,v=s+(b-s)*d/length;
    if(!paths.some(line=>nearLine(u,v,line,4)))props.push({x:u,s:v,kind:'reeds',angle:random()*6});
  }
}

// Retain the open shore between the benches and the lake. Plant the
// opposite side of the west-bank walk where the mapped verge allows it.
for(let i=1;i<westBank.length;i++){
  const [x,s]=westBank[i-1],[u,v]=westBank[i];
  const length=Math.hypot(u-x,v-s);
  for(let d=4;d<length;d+=10+random()*5){
    const offset=5.5+random()*2;
    const px=x+((u-x)*d+(v-s)*offset)/length;
    const ps=s+((v-s)*d-(u-x)*offset)/length;
    if(!parkAt(px,ps)||inLake(px,ps)||hitsProp(px,ps)||
      paths.some(p=>nearLine(px,ps,p,4))||roads.some(p=>nearLine(px,ps,p,9)))continue;
    add('tree',px,ps,.6,random()*6.28);
  }
}
