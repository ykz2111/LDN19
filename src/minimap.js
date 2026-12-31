// A single rotating crop from a cached local street plan. Coordinates follow
// coords.js (+x west, +s south); at yaw zero the player looks south.
import { origin, towers } from './wharfPlan.js';
import { STADIUM_CX, STADIUM_CS, STADIUM_RX, STADIUM_RS } from './coords.js';

const W=224, H=144, CX=W/2, CY=H*.58, TILE=448, DPR=2;
const colours={station:'#5cc6ff',bike:'#56e3af',residence:'#f6c382',shop:'#f99892',outlet:'#d7a6ff',theatre:'#f982a8',podium:'#f5d565'};
const gold='#f5d565';

function path(points) {
  const line=new Path2D();
  for(const [x,s] of points)line.lineTo(x,s);
  return line;
}

function disc(ctx,x,y,r,fill,edge='#101923',width=1.6){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();
}

export class Minimap {
  constructor(button,walls){
    this.canvas=document.createElement('canvas');
    this.canvas.width=W*DPR;this.canvas.height=H*DPR;
    this.canvas.setAttribute('aria-hidden','true');
    button.append(this.canvas);
    this.ctx=this.canvas.getContext('2d',{alpha:false});
    this.tile=document.createElement('canvas');
    this.tile.width=this.tile.height=TILE*DPR;
    this.tileContext=this.tile.getContext('2d',{alpha:false});
    this.blocks=walls.filter(([a,b,c,d])=>b-a>3 && d-c>3);
    this.next=0;
  }

  district(zone,streets,water,stops){
    this.zone=zone;
    this.zoom=zone==='river' ? .42 : zone==='mall' ? 1.25 : .84;
    this.roads=streets.map(({points,width,name})=>({line:path(points),name,size:width?Math.max(6,width*.63):4.5}));
    this.water=water && path(water);
    this.stops=stops;
    this.tileX=null;
  }

  paintTile(x,s){
    const ctx=this.tileContext, k=this.zoom*DPR;
    this.tileX=x;this.tileS=s;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#132230';ctx.fillRect(0,0,this.tile.width,this.tile.height);
    ctx.setTransform(k,0,0,k,this.tile.width/2-x*k,this.tile.height/2-s*k);
    if(this.zone===true){ctx.fillStyle='#1c3b31';ctx.fillRect(-700,1830,1050,680);}
    if(this.water){ctx.fillStyle='#1a4d73';ctx.fill(this.water);}
    if(this.zone==='estate'){
      ctx.fillStyle='#1a4d73';ctx.fillRect(-180,origin-134,360,24);ctx.fillRect(-180,origin+112,360,200);
      ctx.fillStyle='#2a3e4f';
      for(const [a,b,w,d] of towers)ctx.fillRect(a-w/2,b+origin-d/2,w,d);
    }else if(!this.zone || this.zone===true){
      ctx.fillStyle='#283a4b';ctx.strokeStyle='#101b26';ctx.lineWidth=1.5;
      const limit=TILE/(2*this.zoom);
      for(const [a,b,c,d] of this.blocks){
        if(a>x+limit||b<x-limit||c>s+limit||d<s-limit)continue;
        ctx.fillRect(a,c,b-a,d-c);ctx.strokeRect(a,c,b-a,d-c);
      }
      if(!this.zone){
        ctx.beginPath();ctx.ellipse(STADIUM_CX,STADIUM_CS,STADIUM_RX,STADIUM_RS,0,0,Math.PI*2);
        ctx.fillStyle='#2c4054';ctx.fill();ctx.strokeStyle='#a8becf';ctx.lineWidth=5.5;ctx.stroke();
        ctx.fillStyle='#285746';ctx.fillRect(STADIUM_CX-34,STADIUM_CS-52,68,104);
      }
    }
    ctx.lineJoin=ctx.lineCap='round';
    for(const outline of [true,false]){
      for(const {line,size,name} of this.roads){
        ctx.strokeStyle=outline?'#0d1823':name==='Wealdstone Brook'?'#4ba2bc':name==='Regent’s Park rail edge'?'#cfbf96':name==='Buried Tyburn · estimated'?'#758d94':size<5?'#8ba4b4':'#d7e3eb';
        ctx.lineWidth=(size+(outline?3:0))/this.zoom;ctx.stroke(line);
      }
    }
  }

  update({x,s,yaw},route,checkpoint){
    if(!this.ctx||!this.tileContext)return;
    const z=this.zoom, now=performance.now();
    if(this.tileX!==null && route?.points.at(-1)===this.route?.points.at(-1) && checkpoint===this.checkpoint){
      if(now<this.next || (route===this.route && Math.abs(x-this.x)+Math.abs(s-this.s)<.12 && Math.abs(yaw-this.yaw)<.003))return;
    }
    this.x=x;this.s=s;this.yaw=yaw;this.route=route;this.checkpoint=checkpoint;
    this.next=now+1000/30;
    if(this.tileX===null||Math.max(Math.abs(x-this.tileX),Math.abs(s-this.tileS))*z>72)this.paintTile(x,s);
    const ctx=this.ctx, c=Math.cos(yaw), sn=Math.sin(yaw);
    ctx.setTransform(DPR,0,0,DPR,CX*DPR,CY*DPR);
    ctx.save();
    ctx.rotate(-yaw);
    ctx.drawImage(this.tile,(this.tileX-x)*z-TILE/2,(s-this.tileS)*z-TILE/2,TILE,TILE);
    const points=route?.points;
    if(points || checkpoint){
      ctx.beginPath();ctx.moveTo(0,0);
      if(points){
        for(let i=1;i<points.length;i++)ctx.lineTo((points[i].x-x)*z,(s-points[i].s)*z);
      }else ctx.lineTo((checkpoint.x-x)*z,(s-checkpoint.s)*z);
      ctx.lineJoin=ctx.lineCap='round';
      if(!points)ctx.setLineDash([6,8]); // Checkpoint bearing, not a walkable route.
      ctx.strokeStyle='#372f21';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle=gold;ctx.lineWidth=3.5;ctx.stroke();
      if(!points)ctx.setLineDash([]);
    }
    for(const stop of this.stops){
      const dx=(stop.x-x)*z,dy=(s-stop.s)*z;
      if(dx*dx+dy*dy>21000 || dx*dx+dy*dy<130)continue;
      disc(ctx,dx,dy,stop.type==='station'?5.5:3.9,colours[stop.type]??'#f1f5f9');
    }
    ctx.restore();
    // The map is heading-up: a soft forward wedge makes the view direction
    // legible without adding another label over the street canvas.
    const cone=ctx.createRadialGradient(0,0,10,0,0,58);
    cone.addColorStop(0,'rgba(122,206,255,.20)');cone.addColorStop(0.55,'rgba(122,206,255,.09)');cone.addColorStop(1,'rgba(122,206,255,0)');
    ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,58,-Math.PI/2-.52,-Math.PI/2+.52);ctx.closePath();ctx.fill();
    const target=points?.at(-1)??checkpoint;
    if(target){
      const a=(target.x-x)*z,b=(s-target.s)*z, dx=c*a+sn*b,dy=c*b-sn*a;
      const factor=Math.max(1,Math.abs(dx)/(CX-10),dy/(H-CY-10),-dy/(CY-10));
      if(Math.hypot(dx,dy)>9)disc(ctx,dx/factor,dy/factor,6,'#16212a',gold,3);
    }
    // North is -s. Keep the letter upright and on the edge as the view rotates.
    const r=1/Math.max(Math.abs(sn)/(CX-13),c/(H-CY-13),-c/(CY-13));
    disc(ctx,r*sn,r*c,9.5,'#0b1622','#e8f0f6',1.2);
    ctx.fillStyle='#f5d565';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 11px Cabin, system-ui, sans-serif';
    ctx.fillText('N',r*sn,r*c+.6);
    disc(ctx,0,0,12.5,'#091726cc','#ffffffaa',1.2);
    ctx.beginPath();ctx.moveTo(0,-10.5);ctx.lineTo(7.5,7.5);ctx.lineTo(0,4.5);ctx.lineTo(-7.5,7.5);ctx.closePath();
    ctx.strokeStyle='#07121c';ctx.lineWidth=2.6;ctx.stroke();ctx.fillStyle='#ffffff';ctx.fill();
  }
}
