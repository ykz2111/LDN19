// Local east/south metres relative to Westminster. Heights above model water.
export const point = ([e,n]) => ({x:-11000-e,s:6800+n});
export const riverside = (x,s) => x < -10000 && s > 5000 && s < 7500;
export const south = [[310,60],[365,-85],[415,-290],[500,-490],[610,-620],[860,-800],[1120,-890],[1450,-925],[1790,-910],[2050,-835],[2280,-795],[2490,-790],[2660,-824],[2810,-850],[3020,-825],[3220,-765],[3400,-712],[3580,-655],[3640,-635]];
export const north = [[0,0],[64,-155],[125,-380],[216,-625],[380,-835],[690,-1050],[1060,-1185],[1440,-1200],[1790,-1175],[2050,-1100],[2280,-1055],[2490,-1040],[2660,-1074],[2810,-1100],[3020,-1075],[3220,-1015],[3400,-962],[3580,-905],[3640,-885]];
export const landing=10;
export function deck(i,L,t){
 const run=Math.max(0,Math.min(t,1-t)*L-landing);
 return 5+(i===17?3.5:5)*Math.min(1,run/(L/3.25-landing));
}
export const spans = [0,8,13,17];
export const square = [[-270,12],[-170,12],[-55,0],[0,0]];
export const engine = [3580,-585];
const approaches=[[south[17],engine,8],[square[2],[-55,-12],4],[south[13],[2810,-811],6],[south[11],[2610,-765],5]];
export const walks = [south,north,square,...spans.map(i=>[north[i],south[i]]),...approaches.map(([a,b])=>[a,b])].map(line=>({
 width:0,points:line.map(p=>{const {x,s}=point(p);return [x,s]})
}));
export const stops = [
 ['westminster','Westminster Underground',square[2],Math.PI],
 ['abbey','Parliament Square · Abbey',square[0],0],
 ['clock','Palace of Westminster · Big Ben',north[0],.65],
 ['county','County Hall',south[1],-1.25],
 ['eye','London Eye',south[2],2.08],
 ['books','Southbank Centre · Book Market',south[4],-.7],
 ['tate','Tate Modern · Millennium Bridge',south[8],0],
 ['globe',"Shakespeare’s Globe",south[9],0],
 ['borough','Borough Market · Cathedral',[2610,-765],0],
 ['london','London Bridge station · Shard',[2810,-820],0],
 ['hays','Hay’s Galleria',south[14],0],
 ['hall','City Hall',south[16],0],
 ['tower','Tower Bridge · Exhibition',[3580,-749],Math.PI],
 ['engines','Engine Rooms',engine,Math.PI],
 ['fort','Tower of London',north[16],Math.PI]
].map(([id,name,p,yaw])=>({id:'river-'+id,name,...point(p),yaw,type:['westminster','london'].includes(id)?'station':'theatre'}));

export function riverPlace(x,s){
 const near=stops.find(p=>Math.hypot(x-p.x,s-p.s)<60);
 return near?.name || 'Thames Path';
}
export const lifts=[-811,-749];
export function lift(x,s,upper){
 if(Math.abs(x+14580)>7||!lifts.some(n=>Math.abs(s-6800-n)<6))return null;
 return {label:upper?'Tower Bridge · Road level':'Exhibition · Glass walkways'};
}
export function floor(x,s,upper=false){
 const e=-11000-x,n=s-6800;
 if(upper)return Math.abs(e-3580)<6.6 && n>=-816 && n<=-744 &&
   (Math.abs(n+780)>28 || Math.abs(Math.abs(e-3580)-4)<1.86) ? 42:null;
 for(const [[a,b],[u,v],width] of approaches){
  const dx=u-a,ds=v-b,L=Math.hypot(dx,ds),along=((e-a)*dx+(n-b)*ds)/L;
  if(along>=0 && along<=L+.5 && Math.abs((e-a)*ds-(n-b)*dx)<width*L)return 5;
 }
 if(e>=-277&&e<=0&&Math.abs(n-Math.min(12,-e*.1))<9)return 5;
 for(const i of spans){
  const [a,b]=north[i],dx=south[i][0]-a,ds=south[i][1]-b,L=Math.hypot(dx,ds);
  const t=((e-a)*dx+(n-b)*ds)/(L*L);
  if(t>=0&&t<=1&&Math.abs((e-a)*ds-(n-b)*dx)<L*(i===8?3.5:8))
   return deck(i,L,t);
 }
 for(const bank of [south,north])for(let i=1;i<bank.length;i++){
  const [a,b]=bank[i-1],dx=bank[i][0]-a,ds=bank[i][1]-b;
  const t=Math.max(0,Math.min(1,((e-a)*dx+(n-b)*ds)/(dx*dx+ds*ds)));
  if(Math.hypot(e-a-t*dx,n-b-t*ds)<8)return 5;
 }
 return null;
}
