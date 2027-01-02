import {PHONE_WIDTH as W,PHONE_HEIGHT as H,clockLabel,hitRegion,snakeStart,snakeStep,snakeTurn,snakeInterval,FILTERS} from './phonePlan.js';
import {RADIO_STATIONS,radioPhoneActive,radioStation} from './radio.js';
import {forecasts} from './weather.js';

const APPS=['Camera','Photos','Maps','Radio','Messages','Snake'];
const palette={bg:'#0a1727',pane:'#182d42',white:'#f4f3ed',muted:'#b6c8d3',gold:'#f2c97c',pink:'#f28aaa'};
function text(ctx,value,x,y,size=19,color=palette.white,align='left',weight=600){
  ctx.fillStyle=color;ctx.font=`${weight} ${size}px Cabin,system-ui,sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(value),x,y);
}
function box(ctx,x,y,w,h,color,r=16){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function crop(ctx,image,x,y,w,h){
  if(!image?.width||!image?.height)return;
  const scale=Math.max(w/image.width,h/image.height),sw=w/scale,sh=h/scale;
  ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,x,y,w,h);
}
export function createPhoneApps(phone) {
  const ctx=phone.screen.getContext('2d',{alpha:false});
  const images=new Map();let regions=[],lastApp='',lastClock='',lastView=-Infinity,elapsed=0,lastMessageCount=-1;
  let photoId=null,wallpaperId=null,grid=false,filter=0,lens=1,focus=null,flash=0;
  let selected=0,showFocus=false,messagePage=0;
  let snake=snakeStart(),snakeTime=0,best=0;
  try{best=Number(localStorage.getItem('ldn19.snake.best'))||0;wallpaperId=Number(localStorage.getItem('ldn19.phone.wallpaper'))||null;}catch{}
  phone.app='Home';
  function image(photo,small=false){
    if(!photo)return null;
    const key=`${photo.id}:${small}`,url=phone.roll.urlFor(photo,small);
    if(!images.has(key)){const img=new Image();img.onload=()=>{phone.dirty=true;};img.src=url;images.set(key,img);}
    return images.get(key);
  }
  function button(label,x,y,w,h,action,color=palette.pane,size=18){
    box(ctx,x,y,w,h,color,12);text(ctx,label,x+w/2,y+h/2,size,palette.white,'center');
    regions.push({x,y,w,h,action});
  }
  function title(name){text(ctx,name,26,86,30,palette.white,'left',750);button('‹',285,60,54,48,()=>home(),palette.pane,32);}
  function home(){if(phone.app==='Camera')phone.setZoom(1);phone.app='Home';photoId=null;selected=0;showFocus=false;phone.dirty=true;}
  function open(name){if(phone.app==='Camera')phone.setZoom(1);phone.app=name;photoId=null;selected=0;showFocus=false;phone.dirty=true;}
  function back(){if(phone.app==='Photos'&&photoId!=null){photoId=null;phone.dirty=true;}else if(phone.app!=='Home')home();else phone.hide();}
  function photo(){return phone.roll.photos.find(item=>item.id===photoId);}
  function paintHome(){
    const weather=forecasts[phone.scene.weatherIndex];
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,phone.scene.evening?'#091b3d':weather?.wet?'#344961':weather?.snow?'#8aa5b7':'#2e617d');sky.addColorStop(.52,phone.scene.evening?'#a56b7e':weather?.wet?'#677c88':'#d99d84');sky.addColorStop(1,'#112538');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#102236';for(let i=0;i<11;i++){const height=80+(i*83%135);ctx.fillRect(i*38,H-250-height,30,height);}
    const chosen=phone.roll.photos.find(item=>item.id===wallpaperId);if(chosen)crop(ctx,image(chosen),0,0,W,H);
    box(ctx,19,116,322,142,'#071724aa',22);text(ctx,clockLabel(phone.seconds).split(' · ')[1],38,167,48);text(ctx,`LONDON · ${forecasts[phone.scene.weatherIndex]?.label||'2019'}`,40,218,17,palette.white);
    APPS.forEach((app,i)=>{
      const x=22+(i%3)*110,y=357+Math.floor(i/3)*130;
      const colors=['#547e9a','#cb856c','#489978','#a66e9b','#6581a2','#79a484'];
      box(ctx,x,y,92,86,colors[i],20);text(ctx,['◎','▣','◇','♫','●','▦'][i],x+46,y+42,39,'#fff','center');
      text(ctx,app,x+46,y+103,16,'#fff','center');regions.push({x,y,w:92,h:112,action:()=>open(app)});
    });
    box(ctx,90,680,180,4,'#ffffffaa',3);
  }
  function camera(){
    ctx.fillStyle='#05090e';ctx.fillRect(0,0,W,H);
    crop(ctx,phone.view,0,124,W,526);
    if(grid){ctx.strokeStyle='#ffffff88';ctx.lineWidth=1;for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(i*120,124);ctx.lineTo(i*120,650);ctx.moveTo(0,124+i*526/3);ctx.lineTo(360,124+i*526/3);ctx.stroke();}}
    if(focus){ctx.strokeStyle='#f8dca0';ctx.lineWidth=3;ctx.strokeRect(focus.x-25,focus.y-25,50,50);}
    if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash})`;ctx.fillRect(0,124,W,526);}
    regions.push({x:0,y:124,w:W,h:526,action:(x,y)=>{focus={x,y};phone.dirty=true;}});
    text(ctx,'CAMERA',22,83,18);button(grid?'GRID ON':'GRID',235,61,103,44,()=>{grid=!grid;phone.dirty=true;});
    FILTERS.forEach((name,i)=>{const x=8+i*70;button(name,x,655,68,35,()=>{filter=i;phone.dirty=true;},i===filter?'#af745e':'#27394b',12);});
    [0.5,1,2].forEach((value,i)=>button(`${value}×`,69+i*76,704,64,51,()=>{lens=value;phone.setZoom(value);phone.dirty=true;},lens===value?'#9d5a48':'#203a4e',18));
    button('●',282,700,58,58,()=>phone.shutter(FILTERS[filter]),'#e9e9df',43);
  }
  function photos(){
    title('Photos');const all=phone.roll.photos;
    if(photoId!=null){const item=photo();if(!item){photoId=null;return;}
      crop(ctx,image(item),12,145,336,424);
      box(ctx,12,578,336,74,palette.pane);text(ctx,item.place||'London',22,600,17);text(ctx,`${item.date} · ${item.filter}`,22,630,14,palette.muted);
      button('Wallpaper',18,675,155,60,()=>{wallpaperId=item.id;try{localStorage.setItem('ldn19.phone.wallpaper',item.id);}catch{}phone.dirty=true;});
      button('Delete',185,675,155,60,()=>{phone.roll.remove(item.id);if(wallpaperId===item.id){wallpaperId=null;try{localStorage.removeItem('ldn19.phone.wallpaper');}catch{}}images.delete(`${item.id}:false`);images.delete(`${item.id}:true`);photoId=null;phone.dirty=true;},'#723b43');return;
    }
    if(!all.length){text(ctx,'No photos yet',180,354,25,palette.white,'center');text(ctx,'Open Camera to capture London.',180,393,16,palette.muted,'center');return;}
    all.slice().reverse().forEach((item,i)=>{const x=16+(i%3)*112,y=128+Math.floor(i/3)*78;
      if(y>H-76)return;
      box(ctx,x,y,104,72,palette.pane,8);crop(ctx,image(item,true),x,y,104,72);
      regions.push({x,y,w:104,h:72,action:()=>{photoId=item.id;phone.dirty=true;}});
    });
  }
  function maps(){
    title('Maps');const map=phone.scene.localMap;
    text(ctx,map.zone==='river'?'THAMES WALK':map.zone==='estate'||map.zone==='mall'?'CANARY WHARF':map.zone?'MARYLEBONE':'WEMBLEY PARK',20,123,17,palette.gold);
    box(ctx,16,145,328,218,palette.pane);
    if(phone.map.canvas.width)ctx.drawImage(phone.map.canvas,16,145,328,218);
    text(ctx,'NEAR YOU · TAP TO PLOT A ROUTE',20,397,15,palette.muted);
    const pos=map.player;
    const closest=[...map.destinations].sort((a,b)=>Math.hypot(a.x-pos.x,a.s-pos.s)-Math.hypot(b.x-pos.x,b.s-pos.s)).slice(0,4);
    closest.forEach((item,i)=>{const y=418+i*63;const distance=Math.round(Math.hypot(item.x-pos.x,item.s-pos.s));
      button(`${item.name.slice(0,25)}  ·  ${distance}m`,16,y,328,55,()=>{map.selectDestination(item.id);phone.dirty=true;},map.destination?.id===item.id?'#365d65':palette.pane,14);
    });
    button('Open full map',16,689,328,56,()=>{phone.hide();phone.scene.setMapOpen(true);});
  }
  function radio(){
    title('Radio');const current=radioPhoneActive()?radioStation():null;
    box(ctx,16,126,328,118,palette.pane);text(ctx,current?.label||'Radio is off',180,176,20,palette.white,'center');
    button(current?'Pause':'Play',35,259,290,52,()=>{phone.toggleRadio();phone.dirty=true;});
    RADIO_STATIONS.forEach((station,i)=>{const y=328+i*39;if(y>H-45)return;
      button(station.label,15,y,330,35,()=>{phone.tuneRadio(station.id);phone.dirty=true;},current?.id===station.id?'#3b6170':palette.pane,15);
    });
  }
  function messages(){
    title('Messages');const thread=phone.scene.tuesday?.messages;
    if(!thread?.length){text(ctx,'Nothing yet',180,323,25,palette.white,'center');text(ctx,'Start an ordinary Tuesday',180,363,17,palette.muted,'center');text(ctx,'in World settings.',180,394,17,palette.muted,'center');return;}
    text(ctx,'COURSE GROUP · TUESDAY',20,125,14,palette.gold);
    const pages=Math.ceil(thread.length/7);messagePage=Math.min(messagePage,pages-1);
    thread.slice(messagePage*7,(messagePage+1)*7).forEach((entry,i)=>{const y=153+i*74;box(ctx,16,y,328,68,entry.personal?'#4c4658':palette.pane,13);
      text(ctx,`${entry.at} · ${entry.sender}`,25,y+17,13,palette.gold);
      const body=entry.body||'A personal memory';text(ctx,body.slice(0,38),25,y+42,15);
    });
    if(pages>1){
      button('‹ Earlier',17,688,153,49,()=>{messagePage=Math.max(0,messagePage-1);phone.dirty=true;});
      button('Later ›',190,688,153,49,()=>{messagePage=Math.min(pages-1,messagePage+1);phone.dirty=true;});
    }
  }
  function snakeScreen(){
    title('Snake');text(ctx,`SCORE ${snake.score}    BEST ${best}`,22,123,18,palette.gold);
    const cell=12,ox=54,oy=151;
    box(ctx,ox-8,oy-8,21*cell+16,27*cell+16,'#152c31',8);
    ctx.fillStyle='#1f3839';ctx.fillRect(ox,oy,21*cell,27*cell);
    ctx.fillStyle='#e7ae6f';if(snake.fruit)ctx.fillRect(ox+snake.fruit.x*cell+2,oy+snake.fruit.y*cell+2,cell-4,cell-4);
    ctx.fillStyle='#83d2a3';snake.body.forEach(part=>ctx.fillRect(ox+part.x*cell+1,oy+part.y*cell+1,cell-2,cell-2));
    if(snake.over){box(ctx,83,299,195,70,'#0a1a25ee');text(ctx,'GAME OVER',180,334,23,palette.white,'center');}
    button(snake.over?'Restart':snake.paused?'Resume':'Pause',104,500,152,45,()=>{
      snake=snake.over?snakeStart():{...snake,paused:!snake.paused};snakeTime=0;phone.dirty=true;
    });
    for(const [label,x,y,dir] of [['↑',148,559,'up'],['←',82,620,'left'],['↓',148,620,'down'],['→',214,620,'right']])button(label,x,y,63,54,()=>turn(dir),palette.pane,28);
    text(ctx,'Swipe or use arrow keys',180,715,16,palette.muted,'center');
  }
  function turn(direction){snake=snakeTurn(snake,direction);phone.dirty=true;}
  function paint(){
    regions=[];ctx.fillStyle=palette.bg;ctx.fillRect(0,0,W,H);
    switch(phone.app){case 'Home':paintHome();break;case 'Camera':camera();break;case 'Photos':photos();break;case 'Maps':maps();break;case 'Radio':radio();break;case 'Messages':messages();break;case 'Snake':snakeScreen();break;}
    box(ctx,0,0,W,38,'#061424bb',0);text(ctx,clockLabel(phone.seconds).split(' · ')[1],18,19,16);text(ctx,'▰  ●●●',338,19,15,palette.white,'right');
    if(phone.app!=='Home')button('⌂',134,751,92,25,home,'#ffffff30',22);
    if(showFocus && regions.length){selected=Math.min(selected,regions.length-1);const r=regions[selected];ctx.strokeStyle='#ffdc96';ctx.lineWidth=3;ctx.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4);}
    ctx.fillStyle='#ffffff';ctx.fillRect(139,775,82,3);phone.texture.needsUpdate=true;phone.dirty=false;
  }
  function tap(x,y){const region=hitRegion(regions,x,y);if(!region)return false;showFocus=false;region.action(x,y);phone.click();return true;}
  function key(event){const code=event.code;
    if(code==='Escape'||code==='Backspace'){back();return true;}
    if(phone.app==='Home'&&/^Digit[1-6]$/.test(code)){open(APPS[Number(code.slice(-1))-1]);return true;}
    if(phone.app==='Camera'){
      if(code==='Space'||code==='Enter'){phone.shutter(FILTERS[filter]);return true;}
      if(code==='ArrowLeft'||code==='ArrowRight'){lens=[.5,1,2][Math.max(0,Math.min(2,[.5,1,2].indexOf(lens)+(code==='ArrowRight'?1:-1)))];phone.setZoom(lens);phone.dirty=true;return true;}
      if(code==='ArrowUp'||code==='ArrowDown'){filter=(filter+(code==='ArrowDown'?1:4))%5;phone.dirty=true;return true;}
    }
    if(phone.app==='Snake'){
      const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[code];
      if(direction){turn(direction);return true;}
      if(code==='Space'||code==='Enter'){snake=snake.over?snakeStart():{...snake,paused:!snake.paused};phone.dirty=true;return true;}
    }
    if(phone.app==='Radio'&&code==='Space'){phone.toggleRadio();phone.dirty=true;return true;}
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
      selected=(selected+(code==='ArrowUp'||code==='ArrowLeft'?-1:1)+regions.length)%Math.max(1,regions.length);
      showFocus=true;phone.dirty=true;return true;
    }
    if(code==='Enter'||code==='Space'){
      const target=regions[selected];if(!target)return false;
      target.action(target.x+target.w/2,target.y+target.h/2);phone.click();phone.dirty=true;return true;
    }
    return false;
  }
  function update(dt){
    elapsed+=dt;
    if(phone.app==='Snake'&&!snake.over&&!snake.paused){snakeTime+=dt;if(snakeTime>=snakeInterval(snake.score)){
      snakeTime=0;snake=snakeStep(snake);if(snake.score>best){best=snake.score;try{localStorage.setItem('ldn19.snake.best',String(best));}catch{}}phone.dirty=true;
    }}
    if(phone.app==='Camera'&&elapsed-lastView>=.1){lastView=elapsed;phone.requestView();}
    if(phone.app!==lastApp||clockLabel(phone.seconds)!==lastClock){lastApp=phone.app;lastClock=clockLabel(phone.seconds);phone.dirty=true;}
    if(phone.app==='Messages'&&phone.scene.tuesday?.messages.length!==lastMessageCount){lastMessageCount=phone.scene.tuesday?.messages.length;phone.dirty=true;}
    if(phone.dirty)paint();
    if(flash>0){flash=Math.max(0,flash-dt*4);phone.dirty=true;}
  }
  function swipe(dx,dy){
    if(phone.app==='Snake'&&Math.hypot(dx,dy)>25)turn(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
    if(phone.app==='Messages'&&Math.abs(dy)>35){messagePage=Math.max(0,messagePage+(dy<0?1:-1));phone.dirty=true;}
  }
  return {update,tap,key,back,swipe,home,open,flash(){flash=.85;phone.dirty=true;},get filter(){return FILTERS[filter]},dispose(){images.clear();}};
}
