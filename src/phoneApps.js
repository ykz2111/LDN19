import {clockLabel,phoneSession,snakeStart,snakeStep,snakeTurn,snakeInterval,FILTERS} from './phonePlan.js';
import {RADIO_STATIONS,radioPhoneActive,radioPhone,radioPhoneStation,radioStation} from './radio.js';
import {forecasts} from './forecasts.js';
import {registerIcons} from './icons.js';
import {addButton,text,hide,label} from './hud.js';
import {haptic} from './haptics.js';

const APPS=['Camera','Photos','Maps','Radio','Messages','Snake'];
const symbols=['camera','images','map','radio','messages-square','gamepad-2'];
const lenses=[.5,1,2];
const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
const wallpaperKey='ldn19.phone.wallpaper',bestKey='ldn19.snake.best';
function read(key){try{return Number(localStorage.getItem(key))||0;}catch{return 0;}}
function save(key,value){
  try{if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,String(value));return true;}
  catch{return false;}
}
function part(parent,tag,cls,value){
  const el=document.createElement(tag);el.className=cls;
  if(value!=null)el.textContent=value;
  parent.append(el);return el;
}
function button(parent,icon,name,action,cls=''){
  const el=addButton({icon,label:name,className:'phone-key '+cls,onPress:e=>{haptic('tick');action(e);}});
  el.title=name;parent.append(el);return el;
}
function symbol(el,name){el.style.backgroundImage=`var(--icon-${name})`;}
function pressed(el,value){if(el.getAttribute('aria-pressed')!==String(value))el.setAttribute('aria-pressed',String(value));}
function cycle(i,d,n){return (i+d+n)%n;}

// Native HUD controls sit directly over the handset's glass. Only the active
// app owns DOM, and it updates individual changed values, never a frame tree.
export function createPhoneApps(phone){
  registerIcons([...symbols,'signal','battery-full','house','chevron-left','chevron-right','grid-3x3','aperture',
    'focus','wallpaper','trash-2','map-pin','play','pause','rotate-ccw','check','image-off','audio-lines',
    ...Object.values(directions).map(d=>'arrow-'+d)]);
  const {glass,roll,scene}=phone;
  const status=part(glass,'div','phone-status');
  const statusTime=part(status,'time','');
  part(status,'span','phone-network','LDN');
  symbol(part(status,'i',''),'signal');symbol(part(status,'i',''),'battery-full');
  const panel=part(glass,'section','phone-panel');
  const toast=part(glass,'div','phone-notice');toast.setAttribute('role','status');toast.hidden=true;
  let prefs=phoneSession(),wallpaperId=read(wallpaperKey),wallpaper=null;
  let best=read(bestKey),snake=null,snakeTime=0,gesture=null;
  let active=null,minute=-1,clock='',noticeTime=0,photoId=null,photoScroll=0,mini=null;
  phone.app='Home';

  function notify(message,seconds=2.2){
    if(!phone.visible)return;
    text(toast,message);hide(toast,false);noticeTime=seconds;
  }
  function title(name){
    const header=part(panel,'header','phone-title');
    if(photoId!=null)button(header,'chevron-left','Back to Photos',back);
    part(header,'strong','',name);
    button(header,'house','Phone home',home,'phone-home-key');
    return header;
  }
  function home(){open('Home');}
  function back(){
    if(photoId!=null)open('Photos');
    else if(phone.app!=='Home')home();
    else phone.hide();
  }
  function open(name,id=null){
    if(!phone.visible)return;
    endGesture();
    if(phone.app==='Camera'&&name!=='Camera')phone.setZoom(1);
    if(name!=='Photos')photoScroll=0;
    if(phone.app==='Camera')phone.view.remove();
    if(phone.app==='Maps')mini?.remove();
    phone.app=name;photoId=id;panel.replaceChildren();panel.dataset.app=name;
    active=null;
    switch(name){
      case 'Camera': active=camera();break;
      case 'Photos': photos();break;
      case 'Maps': active=maps();break;
      case 'Radio': active=radio();break;
      case 'Messages': active=messages();break;
      case 'Snake': active=snakeScreen();break;
      default: active=launcher();
    }
    glass.focus({preventScroll:true});
    update(0);
  }
  function reset(){
    endGesture();prefs.restore(scene.localMap);prefs=phoneSession();
    active=null;snake=null;snakeTime=0;photoId=null;photoScroll=0;
    phone.view.remove();mini?.remove();
    phone.app='Home';panel.replaceChildren();hide(toast,true);noticeTime=0;
  }
  function loadWallpaper(){
    if(wallpaperId===wallpaper?.id)return;
    wallpaper=null;phone.wallpaperDirty=true;
    const item=roll.photos.find(p=>p.id===wallpaperId);
    if(!item)return;
    const url=roll.urlFor(item);if(!url)return;
    const image=new Image();wallpaper={id:item.id,image};
    image.onload=()=>{if(wallpaper?.image===image)phone.wallpaperDirty=true;};
    image.onerror=()=>{if(wallpaper?.image===image){wallpaper=null;notify('Wallpaper unavailable');}};
    image.src=url;
  }
  function rollChanged(){
    if(wallpaperId&&!roll.photos.some(p=>p.id===wallpaperId)){
      wallpaperId=0;wallpaper=null;save(wallpaperKey,null);phone.wallpaperDirty=true;
    }
    if(!phone.visible)return;
    if(phone.app==='Home'&&wallpaperId)loadWallpaper();
    if(phone.app==='Photos'&&(!photoId||!roll.photos.some(p=>p.id===photoId)))open('Photos');
  }
  function launcher(){
    if(wallpaperId)loadWallpaper();
    const hero=part(panel,'div','phone-location');
    const time=part(hero,'time','');
    const weather=part(hero,'span','');
    const grid=part(panel,'div','phone-launcher');
    let badge,messagesKey,lastUnread=-1,forecast,evening;
    APPS.forEach((name,i)=>{
      const key=button(grid,null,name,()=>open(name),'phone-tile');
      key.setAttribute('aria-keyshortcuts',String(i+1));
      symbol(part(key,'i',''),symbols[i]);part(key,'span','',name);
      if(name==='Messages'){messagesKey=key;badge=part(key,'b','phone-count');}
    });
    return {update(){
      text(time,statusTime.textContent);
      if(forecast!==scene.weatherIndex||evening!==scene.evening){
        forecast=scene.weatherIndex;evening=scene.evening;
        const day=forecasts[forecast];
        text(weather,`London · ${day.label}`);symbol(weather,evening&&!day.wet?'moon':day.icon);
        if(!wallpaper)phone.wallpaperDirty=true;
      }
      const unread=scene.tuesday?.unread||0;
      if(lastUnread!==unread){
        lastUnread=unread;hide(badge,!unread);text(badge,String(unread));
        label(messagesKey,unread?`Messages · ${unread} unread`:'Messages');
      }
    }};
  }

  function camera(){
    const header=title('Camera');
    const grid=button(header,'grid-3x3','Viewfinder grid',()=>{prefs.grid=!prefs.grid;sync();});
    const view=part(panel,'div','phone-finder');
    view.append(phone.view);phone.view.hidden=true;
    const failure=part(view,'span','phone-empty','Preview unavailable');failure.hidden=true;
    const focus=button(view,null,'Focus viewfinder',e=>{
      const r=view.getBoundingClientRect();
      const x=e.detail?e.clientX-r.left:r.width/2,y=e.detail?e.clientY-r.top:r.height/2;
      reticle.style.left=Math.max(16,Math.min(r.width-16,x))+'px';
      reticle.style.top=Math.max(16,Math.min(r.height-16,y))+'px';reticle.hidden=false;
    },'phone-focus');
    const reticle=part(focus,'i','');symbol(reticle,'focus');reticle.hidden=true;
    const controls=part(panel,'div','phone-camera-keys');
    const filters=part(controls,'div','phone-filters');
    button(filters,'chevron-left','Previous filter',()=>changeFilter(-1));
    const look=part(filters,'strong','');
    button(filters,'chevron-right','Next filter',()=>changeFilter(1));
    const lens=button(controls,null,'Change lens',()=>changeLens(1),'phone-lens');
    const take=button(controls,'aperture','Take photo',shoot,'phone-shutter');
    button(controls,'images','Open Photos',()=>open('Photos'));
    let previewTime=Infinity;
    function sync(){
      phone.setZoom(prefs.lens);pressed(grid,prefs.grid);view.classList.toggle('grid',prefs.grid);
      text(look,FILTERS[prefs.filter]);text(lens,`${prefs.lens}×`);label(lens,`Lens ${prefs.lens}× · change lens`);
      previewTime=Infinity;
    }
    function changeLens(d){prefs.lens=lenses[cycle(lenses.indexOf(prefs.lens),d,lenses.length)];sync();}
    function changeFilter(d){prefs.filter=cycle(prefs.filter,d,FILTERS.length);sync();}
    function shoot(){phone.shutter(FILTERS[prefs.filter]);}
    sync();
    return {changeLens,changeFilter,shoot,
      flash(){
        if(!scene.reducedMotion.matches)view.animate?.([{opacity:.18},{opacity:1}],{duration:230});
        notify('Saving photo…',5);
      },
      preview(ok){hide(phone.view,!ok);hide(failure,ok);},
      update(dt){
        if(take.disabled!==phone.shotPending)take.disabled=phone.shotPending;
        previewTime+=dt;
        if(previewTime>=(phone.game.quality.profile.mobile?.18:.14)){previewTime=0;phone.requestView();}
      }
    };
  }
  function photoImage(parent,item,small){
    const img=part(parent,'img','');img.alt=item.place||'London';img.draggable=false;
    if(small)img.loading='lazy';
    const url=roll.urlFor(item,small);
    img.onerror=()=>{img.remove();symbol(parent,'image-off');};
    if(url)img.src=url;else img.onerror();
  }
  function photos(){
    const item=roll.photos.find(p=>p.id===photoId);
    title('Photos');
    if(item){
      const detail=part(panel,'div','phone-photo');photoImage(detail,item,false);
      const info=part(panel,'div','phone-meta');
      part(info,'strong','',item.place||'London');part(info,'span','',`${item.date} · ${item.filter}`);
      const actions=part(panel,'div','phone-actions');
      const wall=button(actions,'wallpaper','Set wallpaper',()=>{
        wallpaperId=item.id;loadWallpaper();pressed(wall,true);
        notify(save(wallpaperKey,item.id)&&roll.persistent?'Wallpaper set':'Wallpaper for this visit');
      });
      pressed(wall,item.id===wallpaperId);part(wall,'span','','Wallpaper');
      const remove=button(actions,'trash-2','Delete photo',async()=>{
        const saved=roll.persistent;
        const done=roll.remove(item.id);rollChanged();
        await done;
        if(phone.visible)notify(saved&&!roll.persistent?'Removed for this visit only':'Photo deleted');
      },'phone-delete');
      part(remove,'span','','Delete');return;
    }
    if(!roll.photos.length){
      part(panel,'p','phone-empty','No photos yet. Capture London with Camera.');
      button(panel,'camera','Open Camera',()=>open('Camera'));return;
    }
    const grid=part(panel,'div','phone-scroll phone-photos');
    for(let i=roll.photos.length-1;i>=0;i--){
      const photo=roll.photos[i];
      const key=button(grid,null,`${photo.place} · ${photo.date}`,()=>{photoScroll=grid.scrollTop;open('Photos',photo.id);});
      photoImage(key,photo,true);
    }
    grid.scrollTop=photoScroll;
  }

  function maps(){
    const local=scene.localMap;
    title('Maps');
    const list=part(panel,'div','phone-scroll');
    const area=part(list,'strong','phone-kicker');
    const map=part(list,'div','phone-map');
    // Reuse the street map's already-rendered tile, including when a cached
    // navigation module predates the handset. No second cartography pipeline.
    mini??=document.createElement('canvas');map.append(mini);
    const source=local.minimap.canvas;
    if(mini.width!==source.width||mini.height!==source.height){mini.width=source.width;mini.height=source.height;}
    const ctx=mini.getContext('2d',{alpha:false});
    const rows=part(list,'div','phone-places');
    const full=button(panel,'map','Open full map',()=>scene.setMapOpen(true),'phone-full-map');
    part(full,'span','','Full map');
    let stops,entries,elapsed=Infinity,x,s,target,lastPaint;
    function places(){
      stops=local.destinations;
      text(area,local.zone==='river'?'Thames Walk':local.zone==='estate'||local.zone==='mall'?'Canary Wharf':local.zone?'Marylebone':'Wembley Park');
      rows.replaceChildren();
      const distance=item=>Math.hypot(item.x-local.player.x,item.s-local.player.s);
      entries=[...local.destinations].sort((a,b)=>distance(a)-distance(b)).map(item=>{
        const key=button(rows,'map-pin',item.name,()=>{prefs.plot(local,item.id);sync();});
        part(key,'span','',item.name);
        return {key,item,metres:part(key,'small','')};
      });
      sync();
    }
    function sync(){
      target=local.destination;x=local.player.x;s=local.player.s;
      for(const {item,key,metres} of entries){
        pressed(key,target===item);text(metres,Math.round(Math.hypot(item.x-x,item.s-s))+' m');
      }
    }
    return {update(dt){
      elapsed+=dt;if(elapsed<.18)return;elapsed=0;
      if(stops!==local.destinations)places();
      else if(target!==local.destination||Math.abs(x-local.player.x)+Math.abs(s-local.player.s)>.6)sync();
      // Outside, syncNavigation draws the map. Indoors its HUD is just an icon.
      if(scene.interiors.active)local.minimap.update(local.player,local.route,null);
      if(lastPaint!==local.minimap.next){ctx.drawImage(source,0,0);lastPaint=local.minimap.next;}
    }};
  }
  function radio(){
    title('Radio');
    const playing=button(panel,'play','Play phone radio',toggle,'phone-playing');
    const name=part(playing,'span','');
    const list=part(panel,'div','phone-scroll');
    const keys=RADIO_STATIONS.map(station=>{
      const key=button(list,'radio',station.label,()=>tune(station));
      part(key,'span','',station.label);return key;
    });
    function sync(){
      const current=radioStation('phone'),on=radioPhoneActive();
      pressed(playing,on);symbol(playing,on?'pause':'play');
      text(name,current.label);label(playing,(on?'Pause ':'Play ')+current.label);
      keys.forEach((key,i)=>{
        const selected=RADIO_STATIONS[i]===current;
        pressed(key,selected);symbol(key,selected&&on?'audio-lines':'radio');
      });
    }
    function tune(station){radioPhoneStation(station.id);sync();}
    function toggle(){radioPhone(!radioPhoneActive());sync();}
    sync();
    return {toggle,next(){tune(RADIO_STATIONS[cycle(RADIO_STATIONS.indexOf(radioStation('phone')),1,keys.length)]);}};
  }
  function messages(){
    const day=scene.tuesday;
    title('Messages');
    const thread=part(panel,'div','phone-scroll phone-thread');thread.tabIndex=0;
    let count=-1;
    return {update(){
      if(count===day.messageCount)return;
      count=day.messageCount;thread.replaceChildren();
      if(!count){
        part(thread,'p','phone-empty',day.active?'No messages yet.':'Start an ordinary Tuesday in World settings.');return;
      }
      part(thread,'strong','phone-kicker','Tuesday · Course group');
      for(const entry of day.messages){
        const bubble=part(thread,'article',entry.personal?'memory':'');
        part(bubble,'small','',`${entry.at} · ${entry.sender}`);
        if(entry.body)part(bubble,'p','',entry.body);
        if(entry.photo){const img=part(bubble,'img','');img.src=entry.photo;img.alt='Personal memory';}
      }
      thread.scrollTop=thread.scrollHeight;day.markRead();
    }};
  }

  function endGesture(){
    if(!gesture)return;
    const {board,id}=gesture;gesture=null;
    if(board.hasPointerCapture(id))board.releasePointerCapture(id);
  }
  function snakeScreen(){
    snake??=snakeStart();
    const header=title('Snake');
    const control=button(header,'pause','Pause Snake',toggle);
    const score=part(panel,'div','phone-score');
    const play=part(panel,'div','phone-play');
    const board=part(play,'canvas','phone-board');board.width=252;board.height=324;
    const ctx=board.getContext('2d',{alpha:false});
    const banner=part(play,'strong','phone-over');
    const pad=part(panel,'div','phone-dpad');
    for(const dir of ['left','up','down','right'])button(pad,'arrow-'+dir,`Turn ${dir}`,()=>turn(dir));
    function draw(){
      const state=snake.over?'Game over':snake.paused?'Paused':'';
      text(score,`Score ${snake.score}     Best ${best}`);text(banner,state);hide(banner,!state);
      const icon=snake.over?'rotate-ccw':snake.paused?'play':'pause';
      if(control.dataset.icon!==icon){
        control.dataset.icon=icon;symbol(control,icon);
        label(control,control.title=snake.over?'Restart Snake':snake.paused?'Resume Snake':'Pause Snake');
      }
      ctx.fillStyle='#132e32';ctx.fillRect(0,0,252,324);
      ctx.fillStyle='#ffc776';if(snake.fruit)ctx.fillRect(snake.fruit.x*12+1,snake.fruit.y*12+1,10,10);
      snake.body.forEach((p,i)=>{ctx.fillStyle=i?'#80d3ad':'#f1fff0';ctx.fillRect(p.x*12+1,p.y*12+1,10,10);});
    }
    function turn(dir){snake=snakeTurn(snake,dir);}
    function toggle(){snake=snake.over?snakeStart():{...snake,paused:!snake.paused};snakeTime=0;draw();}
    board.onpointerdown=e=>{
      if(gesture||e.button!==0)return;
      gesture={board,id:e.pointerId,x:e.clientX,y:e.clientY};
      board.setPointerCapture(e.pointerId);
    };
    board.onpointerup=e=>{
      if(gesture?.id!==e.pointerId)return;
      const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;endGesture();
      if(Math.hypot(dx,dy)>12)turn(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
    };
    board.onpointercancel=board.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)endGesture();};
    draw();
    return {toggle,turn,update(dt){
      if(snake.over||snake.paused)return;
      snakeTime+=dt;if(snakeTime<snakeInterval(snake.score))return;
      snakeTime-=snakeInterval(snake.score);snake=snakeStep(snake);
      if(snake.score>best){best=snake.score;save(bestKey,best);}
      draw();
    }};
  }

  function key(event){
    const {code,target,repeat}=event;
    if(event.altKey||event.metaKey||event.ctrlKey)return false;
    if(code==='Escape'||code==='Backspace'){if(!repeat)back();return true;}
    if(/^Digit[1-6]$/.test(code)){if(!repeat)open(APPS[Number(code.slice(-1))-1]);return true;}
    const focused=target?.closest?.('button');
    if(focused&&!glass.contains(focused)&&(code==='Enter'||code==='Space'))return false;
    if(code==='KeyT'&&phone.app==='Radio'){if(!repeat)active.next();return true;}
    if(code==='KeyT'&&radioPhoneActive()){
      if(!repeat){
        const station=RADIO_STATIONS[cycle(RADIO_STATIONS.indexOf(radioStation('phone')),1,RADIO_STATIONS.length)];
        radioPhoneStation(station.id);notify(station.label);
      }
      return true;
    }
    if(code==='Space'||code==='Enter'){
      if(repeat)return true;
      if(focused&&(code==='Enter'||focused.matches(':focus-visible')))focused.click();
      else if(phone.app==='Camera')active.shoot();
      else if(phone.app==='Snake'||phone.app==='Radio')active.toggle();
      else (focused||panel.querySelector('button:not(.phone-home-key)')||panel.querySelector('button'))?.click();
      return true;
    }
    const dir=directions[code];if(!dir)return false;
    if(phone.app==='Snake'){if(!repeat)active.turn(dir);return true;}
    const vertical=dir==='up'||dir==='down',step=dir==='left'||dir==='up'?-1:1;
    if(phone.app==='Camera'){
      if(vertical)active.changeFilter(step);else active.changeLens(step);
    }else if(phone.app==='Messages')panel.querySelector('.phone-scroll').scrollBy(0,step*90);
    else{
      const keys=[...panel.querySelectorAll('button:not([disabled])')];
      const index=keys.indexOf(focused),cols=vertical&&(phone.app==='Home'||(phone.app==='Photos'&&!photoId))?3:1;
      const next=keys[index<0?(phone.app==='Home'?0:Math.min(1,keys.length-1)):cycle(index,step*cols,keys.length)];
      next?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest'});
    }
    return true;
  }
  function update(dt){
    const now=Math.floor(phone.seconds/60);
    if(now!==minute){minute=now;clock=clockLabel(phone.seconds).split(' · ')[1];}
    const current=scene.tuesday?.time||clock;
    text(statusTime,current);
    if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)hide(toast,true);}
    active?.update?.(dt);
  }
  return {update,key,back,home,open,reset,notify,rollChanged,
    flash(){active?.flash?.();},preview(ok){active?.preview?.(ok);},
    get filter(){return FILTERS[prefs.filter];},get wallpaper(){return wallpaper?.image;},
    dispose(){endGesture();wallpaper=null;mini=null;}
  };
}
