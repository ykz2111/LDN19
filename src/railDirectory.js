import {stationName, linePlatform, lineDirection} from './railPlan.js';
import {addButton} from './hud.js';

// Snapshot the current local plan on opening. No extra animation loop or
// camera; the same obstacle bounds and selected footpath drive the guidance.
function diagram(tube) {
  const place=tube.place;
  const canvas=document.createElement('canvas');
  const [a,b,c,d]=place.bounds;
  canvas.width=680; canvas.height=520;
  canvas.setAttribute('aria-label','Walking map · amber is your position, numbers match the list');
  const g=canvas.getContext('2d');
  const scale=Math.min(624/(b-a),464/(d-c));
  const X=x=>340+(x-(a+b)/2)*scale, Y=s=>260-(s-(c+d)/2)*scale;
  g.fillStyle='#0b1c2a';g.fillRect(0,0,680,520);
  g.fillStyle='#243e50';g.fillRect(X(a),Y(d),scale*(b-a),scale*(d-c));
  for(const [x0,x1,s0,s1] of place.roofs) {
    g.fillStyle='#345568';g.fillRect(X(x0),Y(s1),scale*(x1-x0),scale*(s1-s0));
  }
  g.fillStyle='#829dac';
  for(const [x0,x1,s0,s1] of place.boxes)g.fillRect(X(x0),Y(s1),Math.max(2,scale*(x1-x0)),Math.max(2,scale*(s1-s0)));
  g.strokeStyle='#ffcb73';g.lineWidth=4;g.beginPath();g.moveTo(X(tube.px),Y(tube.ps));
  for(const [x,s] of tube.path) g.lineTo(X(x),Y(s));
  g.stroke();
  g.font='bold 19px system-ui';g.textAlign='center';g.textBaseline='middle';
  const placed=[];
  place.pins.forEach((pin,i)=>{
    const x=X(pin.x),y=Y(pin.s);
    let u=x,v=y;
    for(let n=1;n<80 && placed.some(([l,t])=>Math.hypot(u-l,v-t)<33);n++) {
      u=x+Math.sin(n*2.4)*12*Math.sqrt(n);v=y+Math.cos(n*2.4)*12*Math.sqrt(n);
    }
    placed.push([u,v]);
    g.strokeStyle='#d3f0e9';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    g.fillStyle=pin===tube.destination?'#ffcf84':'#d5f3ed';g.beginPath();g.arc(u,v,15,0,2*Math.PI);g.fill();
    g.fillStyle='#081928';g.fillText(String(i+1),u,v);
  });
  g.translate(X(tube.px),Y(tube.ps));g.rotate(tube.p.yaw);
  g.fillStyle='#ffc45c';g.strokeStyle='#102236';g.lineWidth=3;
  g.beginPath();g.moveTo(0,-17);g.lineTo(10,9);g.lineTo(0,4);g.lineTo(-10,9);g.closePath();g.fill();g.stroke();
  return canvas;
}

export function renderChoices(tube,rows,choose) {
  const place=tube.place, panel=tube.loungePanel;
  panel.setAttribute('aria-label',place?'Walking directions':'Train departures');
  panel.innerHTML=`<div class="tube-lounge-card rail-directory">
    <header class="tube-lounge-head"><div><h2>${place?.name ?? stationName(tube.stop)}</h2><span class="teleport-sub">${place?`On foot · ${rows.filter(row=>tube.visits.has(row.id)).length} of ${rows.length} visited`:'Platforms · Choose a service'}</span></div></header>
    <div class="lounge-body"></div>
    <footer class="teleport-foot"><span>${place?'Choose a walking route':'Select a platform, then board'}</span><span>${tube.p.touch?'':'Esc · Close'}</span></footer></div>`;
  const close=addButton({icon:'x',label:'Close directory',className:'hud-button tube-lounge-close',onPress:()=>tube.setLoungeOpen(false)});
  panel.querySelector('header').append(close);
  const list=panel.querySelector('.lounge-body');
  if(place)list.append(diagram(tube));
  rows.forEach((row,i)=>{
    const button=addButton({label:place?row.name:row.line.name+' to '+stationName(row.dest),className:'lounge-channel',onPress:()=>choose(row)});
    const mark=document.createElement('i'), title=document.createElement('strong'), sub=document.createElement('span');
    if(place) {
      mark.textContent=i+1;button.style.setProperty('--line','#316b70');
      title.textContent=row.name;
      sub.textContent=row.kind+(tube.visits.has(row.id)?' · Visited':'');
      if(tube.destination===row)button.classList.add('is-selected');
    } else {
      const {line,stop,back,next,dest,fare}=row;
      mark.textContent=linePlatform(line.id,stop,back);button.style.setProperty('--line',line.colour);
      title.textContent=line.name+' · '+stationName(dest);
      sub.textContent=[line.service || lineDirection(line.id,back,stop),'Next: '+stationName(next),fare].join(' · ');
      if(line.id===tube.lineId && back===tube.back)button.classList.add('is-selected');
    }
    button.setAttribute('aria-label',title.textContent+' · '+sub.textContent);
    button.append(mark,title,sub);list.append(button);
  });
  list.onkeydown=e=>{
    if(e.code!=='ArrowUp' && e.code!=='ArrowDown')return;
    e.preventDefault();
    const buttons=[...list.querySelectorAll('button')];
    buttons[(buttons.indexOf(e.target)+(e.code==='ArrowUp'?-1:1)+buttons.length)%buttons.length]?.focus();
  };
}
