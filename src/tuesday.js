import {addButton,addText,addToast,hide,label,text} from './hud.js';
import {registerIcons} from './icons.js';
import {HOMES,MEMORIES,SAMPLE,Tuesday,clock,readPlan,validTimes} from './tuesdayPlan.js';
import {forecasts} from './weather.js';
import {bakerStreetAt} from './bakerStreet.js';

const STORAGE_KEY='ldn19.tuesday';
const memoryOptions=Object.entries(MEMORIES);
const homeOptions=Object.entries(HOMES);
const toMinutes=value=>Number(value.slice(0,2))*60+Number(value.slice(3));

function storedPlan(){
 try{return readPlan(localStorage.getItem(STORAGE_KEY)||'null')}
 catch{return SAMPLE}
}
function saveStoredPlan(plan){
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(plan));return true}
 catch{return false}
}
function optionRows(items){return items.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}

export function tuesdayMode(scene){
 registerIcons(['calendar-days','messages-square','armchair','arrow-right','x','play','save','trash-2']);
 let saved=storedPlan(),day=null,unread=0,lastMessageCount=0,storyWeather=null,storyEvening=null;

 const status=addText('');
 status.className='tuesday-status';status.hidden=true;status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 status.innerHTML='<small></small><strong></strong><span></span>';
 const [statusDate,statusClock,statusGoal]=status.children;
 const notice=addToast({className:'caption-toast tuesday-notice'});
 const messageButton=addButton({icon:'messages-square',label:'Open Tuesday messages',className:'hud-button tuesday-messages-toggle',onPress:openMessages});
 const actionButton=addButton({icon:'armchair',label:'Take the saved seat',className:'hud-button tuesday-action',onPress:act});
 messageButton.hidden=actionButton.hidden=true;
  messageButton.setAttribute('aria-keyshortcuts','J');
  actionButton.setAttribute('aria-keyshortcuts','F');

 const dialog=document.createElement('dialog');
 dialog.className='tuesday-dialog';
 dialog.setAttribute('aria-labelledby','tuesday-heading');
 dialog.innerHTML=`
  <section class="tuesday-card">
   <header class="tuesday-head">
    <div><h2 id="tuesday-heading">An ordinary Tuesday</h2><span class="tuesday-sub">Marylebone &nbsp;·&nbsp; Tuesday 12 November 2019</span></div>
   </header>
   <p class="tuesday-intro">Start in student halls, ride the Jubilee to Baker Street, find your seminar, meet friends for lunch and settle into the library. Names and memories are yours to change; this is an illustrative day, not a claim about your exact timetable or the weather in 2019.</p>
   <form class="tuesday-form" autocomplete="off">
    <div class="tuesday-fields">
     <label>My hall<select name="home">${optionRows(homeOptions)}</select></label>
     <label>Friend who saved a seat<input name="mate" maxlength="20" autocomplete="off"></label>
     <label>Course friend<input name="other" maxlength="20" autocomplete="off"></label>
     <label>Seminar / module<input name="module" maxlength="40" autocomplete="off"></label>
     <label>Room<select name="room"><option>A1</option><option>A2</option><option>A3</option><option>B1</option><option>B2</option><option>B3</option></select></label>
     <label>Seminar begins<input type="time" name="start" required></label>
     <label>Lunch<input type="time" name="lunch" required></label>
     <label>Library study<input type="time" name="study" required></label>
     <label>Leave campus<input type="time" name="finish" required></label>
     <label class="tuesday-wide">A moment to remember<select name="memory">${optionRows(memoryOptions)}</select></label>
     <label class="tuesday-wide">A note for that moment<textarea name="note" maxlength="120" rows="2" placeholder="The walk in the drizzle, the coffee smell, a joke from class…"></textarea></label>
     <label class="tuesday-wide tuesday-photo-label">Attach one personal JPEG<input type="file" accept="image/jpeg,.jpg,.jpeg" name="photo-file"></label>
    </div>
    <p class="tuesday-preview" aria-live="polite"></p>
    <p class="tuesday-local">Your note and optional photo stay in this browser’s local storage. The sunset and rain are mood cues, not historical weather records.</p>
    <p class="tuesday-form-status" role="status" aria-live="polite"></p>
    <footer class="tuesday-commands"></footer>
   </form>
  </section>`;
 document.body.append(dialog);
 const form=dialog.querySelector('form');
 const formStatus=dialog.querySelector('.tuesday-form-status');
 const preview=dialog.querySelector('.tuesday-preview');
 const photoLabel=dialog.querySelector('.tuesday-photo-label');
 let draftPhoto=saved.photo||'';

 const closeAction=dialogAction(dialog.querySelector('.tuesday-head'),'x','Close Tuesday setup',()=>dialog.close(),'tuesday-close');
 const commands=dialog.querySelector('.tuesday-commands');
 const cancelAction=dialogAction(commands,'x','Close without starting',()=>dialog.close(),'tuesday-secondary');
 const saveAction=dialogAction(commands,'save','Save details',saveDetails,'tuesday-secondary');
 const startAction=dialogAction(commands,'play','Start this Tuesday',startDay,'tuesday-primary');

 const messages=document.createElement('dialog');
 messages.className='tuesday-dialog tuesday-journal';
 messages.setAttribute('aria-labelledby','tuesday-journal-heading');
 messages.innerHTML=`<section class="tuesday-card">
  <header class="tuesday-head"><div><h2 id="tuesday-journal-heading">Messages</h2><span class="tuesday-sub">12 November 2019 &nbsp;·&nbsp; Course group</span></div></header>
  <div class="tuesday-thread" aria-live="polite"></div>
  <footer class="tuesday-commands"></footer>
 </section>`;
 document.body.append(messages);
 const thread=messages.querySelector('.tuesday-thread');
 const closeMessages=dialogAction(messages.querySelector('.tuesday-commands'),'x','Close messages',()=>messages.close(),'tuesday-secondary');
 const messageCloseHeader=dialogAction(messages.querySelector('.tuesday-head'),'x','Close messages',()=>messages.close(),'tuesday-close');

 function fillForm(plan){
  for(const key of ['home','mate','other','module','room','start','lunch','study','finish','memory','note'])form.elements[key].value=plan[key];
  form.elements['photo-file'].value='';
  draftPhoto=plan.photo||'';
  photoLabel.dataset.attached=draftPhoto?'true':'false';
  photoLabel.querySelector('input').setAttribute('aria-label',draftPhoto?'Choose a different JPEG; one is already saved':'Choose one personal JPEG');
   clearPhoto.hidden=!draftPhoto;
  updatePreview();
 }
 function updatePreview(){
  const start=form.elements.start.value||SAMPLE.start;
  const wake=clock(Math.max(0,toMinutes(start)-100));
  text(preview,`Wake around ${wake} · seminar ${start} · lunch ${form.elements.lunch.value||SAMPLE.lunch} · library ${form.elements.study.value||SAMPLE.study} · halls ${form.elements.finish.value||SAMPLE.finish}`);
 }
 function formPlan(){
  const draft={version:1,home:form.elements.home.value,mate:form.elements.mate.value,other:form.elements.other.value,
   module:form.elements.module.value,room:form.elements.room.value,start:form.elements.start.value,
   lunch:form.elements.lunch.value,study:form.elements.study.value,finish:form.elements.finish.value,
   memory:form.elements.memory.value,note:form.elements.note.value,photo:draftPhoto};
  if(!validTimes(draft)){
   text(formStatus,'Set valid times in order: seminar, lunch, study, then leaving campus.');
   return null;
  }
  return readPlan(JSON.stringify(draft));
 }
 function saveDetails(){
  const plan=formPlan();if(!plan)return;
  saved=plan;
  const persisted=saveStoredPlan(plan);
  text(formStatus,day
   ?`Saved${persisted?' on this device':' for this visit'}. Your current Tuesday continues unchanged; start again to use these edits.`
   :persisted?'Saved on this device. Start when you are ready.':'Could not save in this browser; the details are kept for this visit.');
 }
 function startDay(){
  const plan=formPlan();if(!plan)return;
  if(scene.sleeping){text(formStatus,'Finish the sleep transition before starting the day.');return;}
  const destination=scene.teleport?.destination(plan.home);
  if(!destination){text(formStatus,'That hall is not available in the current world.');return;}
  saved=plan;saveStoredPlan(plan);
  day=new Tuesday(plan);unread=0;lastMessageCount=0;storyWeather=storyEvening=null;notice.hide();
  scene.interiors.campusVisit=day.next;
  dialog.close();
  if(!scene.teleportTo(plan.home,destination)){
   day=null;scene.interiors.campusVisit=null;text(formStatus,'Could not return to the selected hall.');dialog.showModal();return;
  }
  applyStoryEnvironment(true);
  sync();notifyNewMessages();
 }
 function renderMessages(){
  thread.replaceChildren();
  if(!day?.messages.length){
   const empty=document.createElement('p');empty.className='tuesday-empty';empty.textContent='Nothing yet. The first message arrives as you get ready.';thread.append(empty);return;
  }
  for(const message of day.messages){
   const article=document.createElement('article');article.className=`tuesday-message${message.personal?' is-memory':''}`;
   const meta=document.createElement('small');meta.textContent=`${message.at} · ${message.sender}`;article.append(meta);
   if(message.body){const body=document.createElement('p');body.textContent=message.body;article.append(body);}
   if(message.photo){const photo=document.createElement('img');photo.src=message.photo;photo.alt='Personal photo attached to this memory';photo.loading='lazy';article.append(photo);}
   thread.append(article);
  }
  thread.scrollTop=thread.scrollHeight;
 }
 function openMessages(){
  if(!day)return;
  scene.phone?.hide();renderMessages();markRead();messages.showModal();closeMessages.button.focus({preventScroll:true});
 }
 function markRead(){
  if(!unread)return;
  unread=0;notice.hide();sync();
 }
 function open(){
  scene.phone?.hide();fillForm(day?.plan||saved);
  text(formStatus,day?'You are partway through a Tuesday. Starting again resets the day; Save details leaves this one unchanged.':'');
  startAction.caption.textContent=day?'Start a fresh Tuesday':'Start this Tuesday';
  dialog.showModal();
  form.elements.home.focus({preventScroll:true});
 }
 function goal(){
  const row=day?.next;
  if(!row)return 'Back in halls · Tuesday complete';
  const interior=scene.interiors?.activeId;
  if(row.id==='seminar'){
   if(interior==='westminster')return 'M35 · Lift to 3F';
   if(scene.tube?.mode==='street'&&bakerStreetAt(scene.x,scene.s))return 'Cross Marylebone Road · M35';
   if(scene.tube?.mode==='ride')return 'Jubilee · Baker Street';
   return 'Wembley Park → Baker Street';
  }
  if(row.id==='home')return `${HOMES[day.plan.home]} · Wembley Park`;
  return row.place;
 }
 function applyStoryEnvironment(force=false){
  if(!day)return;
  const evening=day.evening,weather=day.weather;
  if(force||evening!==storyEvening){storyEvening=evening;if(scene.evening!==evening)scene.setEvening(evening);}
  if(force||weather!==storyWeather){
   storyWeather=weather;
   const index=forecasts.findIndex(item=>item.label===weather);
   if(index>=0&&scene.weatherIndex!==index){
    scene.weatherIndex=index;scene.world.setWeather(forecasts[index]);
    scene.setFestive(scene.season==='christmas'||!!forecasts[index].snow);scene.weatherLabel();
    scene.game.cameraHistory.cut();
   }
  }
 }
 function notifyNewMessages(){
  if(!day)return;
  if(day.messages.length===lastMessageCount)return;
  const fresh=day.messages.slice(lastMessageCount);
  if(!fresh.length)return;
  lastMessageCount=day.messages.length;
  unread+=fresh.length;
  const latest=fresh[fresh.length-1];
  notice.show({kicker:`${latest.at} · ${latest.sender}`,text:latest.body||(latest.personal?'A personal moment, saved for later.':'A message from your course group.'),duration:5600});
  sync();
 }
 function syncAction(){
  if(day?.seated&&!day.canSit(scene.interiors))day.seated=false;
  const row=day?.next;
  const available=!!row?.seat&&(day.seated||day.canSit(scene.interiors));
  hide(actionButton,!scene.touch||!available);
  if(!available)return;
  const caption=day.seated?`Continue to ${day.next?.id==='seminar'?'the next part of class':day.next?.title||'the next stop'}`:row.action||'Take the saved seat';
  const icon=day.seated?'arrow-right':'armchair';
  if(actionButton.title!==caption){
   actionButton.style.backgroundImage=`var(--icon-${icon})`;
   label(actionButton,caption);
   actionButton.title=caption;
  }
 }
 function sync(){
  hide(status,!day);
  hide(messageButton,!day);
  if(!day){hide(actionButton,true);return;}
  text(statusDate,'TUESDAY · 12 NOV 2019');
  text(statusClock,clock(day.minute));
  text(statusGoal,goal());
  const messageLabel=unread?`Open Tuesday messages · ${unread} unread`:'Open Tuesday messages';
  if(messageButton.title!==messageLabel){
   label(messageButton,messageLabel);messageButton.title=messageLabel;
   messageButton.dataset.count=unread?String(unread):'';
  }
  syncAction();
 }
 function act(){
  if(!day)return false;
  if(day.seated){
   if(!day.finishSession())return false;
   scene.interiors.campusVisit=day.next||null;
  }else{
   if(!day.sit(scene.interiors))return false;
  }
  sync();notifyNewMessages();return true;
 }
 function update(dt){
  if(!day)return;
  if(!scene.sleeping){
   const riding=scene.tube?.mode==='ride';
   day.advance(dt,riding);
   const atBaker=scene.tube?.mode==='street'&&!scene.interiors?.active&&bakerStreetAt(scene.x,scene.s);
   day.visit(scene.interiors?.activeId,scene.interiors?.currentZone,atBaker);
   scene.interiors.campusVisit=day.next||null;
   applyStoryEnvironment();
   notifyNewMessages();
  }
  sync();
 }
 function onKeyDown(event){
  if(event.defaultPrevented||event.repeat||event.metaKey||event.ctrlKey||event.altKey)return;
  const target=event.target;
  if(target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName||''))return;
  const onTube=scene.tube&&scene.tube.mode!=='street';
  if(event.code==='KeyJ'&&day&&!scene.paused&&!onTube){event.preventDefault();openMessages();}
  else if(event.code==='KeyL'&&!messages.open&&!dialog.open&&!scene.shopping?.dialog.open&&!scene.localMap?.isOpen&&!scene.teleport?.isOpen&&!scene.levelMenu&&!scene.tube?.loungeOpen&&(scene.presentation?.dialog.open||!onTube)){
   event.preventDefault();if(scene.presentation?.dialog.open)scene.presentation.dialog.close();open();
  }
 }
 window.addEventListener('keydown',onKeyDown,{signal:scene.ctrl.signal});
 for(const name of ['start','lunch','study','finish'])form.elements[name].addEventListener('input',updatePreview);
 form.addEventListener('submit',event=>event.preventDefault());
 form.addEventListener('keydown',event=>event.stopPropagation());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>scene.release());
 messages.addEventListener('click',event=>{if(event.target===messages)messages.close();});
 messages.addEventListener('keydown',event=>event.stopPropagation());
 messages.addEventListener('close',()=>scene.release());
 form.elements['photo-file'].addEventListener('change',event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(file.size>720000){event.target.value='';text(formStatus,'Choose a JPEG under 700 KB so it can stay in this browser.');return;}
  if(file.type!=='image/jpeg'){event.target.value='';text(formStatus,'Choose a JPEG image.');return;}
  const reader=new FileReader();
  reader.onload=()=>{
   const value=String(reader.result||'');
   if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)){text(formStatus,'That photo could not be read as a JPEG.');return;}
   draftPhoto=value;photoLabel.dataset.attached='true';text(formStatus,'Photo attached to the selected memory.');
  };
  reader.onerror=()=>text(formStatus,'That photo could not be read.');
  reader.readAsDataURL(file);
 });
 const clearPhoto=document.createElement('button');
 clearPhoto.type='button';clearPhoto.className='tuesday-clear-photo';clearPhoto.textContent='Remove saved photo';clearPhoto.hidden=true;
 clearPhoto.addEventListener('click',()=>{draftPhoto='';form.elements['photo-file'].value='';photoLabel.dataset.attached='false';clearPhoto.hidden=true;text(formStatus,'Saved photo removed from this draft.');});
 photoLabel.append(clearPhoto);
 form.addEventListener('input',()=>{clearPhoto.hidden=!draftPhoto;});
 fillForm(saved);

 return {
  get isOpen(){return dialog.open||messages.open;},
  get active(){return !!day;},
  get messages(){return day?.messages.slice()||[];},
  get messageCount(){return day?.messages.length||0;},
  get unread(){return unread;},
  markRead,
  get time(){return day?clock(day.minute):null;},
  open,
  update,
  action:act,
  handleAction(){if(day?.canSit(scene.interiors))return act();return false;},
  dispose(){notice.dispose();status.remove();messageButton.remove();actionButton.remove();dialog.remove();messages.remove();}
 };
}

function dialogAction(parent,icon,caption,onPress,className){
 const wrapper=document.createElement('div');wrapper.className='tuesday-command '+className;
 const button=addButton({icon,label:caption,className:'tuesday-icon-button',onPress});
 const textLabel=document.createElement('span');textLabel.textContent=caption;
 wrapper.append(button,textLabel);parent.append(wrapper);
 return {wrapper,button,caption:textLabel};
}
