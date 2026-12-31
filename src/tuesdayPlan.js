// An illustrative term-time Tuesday, not a reconstruction of a student's records.
// Local minutes on 12 November 2019 (GMT). No device dates, timers or deadlines.
export const HOMES = {
  'felda-ensuite':'Felda House',
  'scape-bronze-studio':'Scape Wembley',
  'raffles-bronze-ensuite':'Raffles House'
};
export const MEMORIES = {wake:'Waking up', baker:'Baker Street', seminar:'Seminar', lunch:'Café', study:'Library', home:'Back in halls'};
export const SAMPLE = Object.freeze({
  version:1, home:'felda-ensuite', mate:'Maya', other:'Sam', module:'Urban design', room:'A1',
  start:'10:00', lunch:'12:30', study:'14:00', finish:'16:30', memory:'baker', note:'', photo:''
});
const minutes = time => Number(time.slice(0,2))*60 + Number(time.slice(3));
export const clock = n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const times = ['start','lunch','study','finish'];
export function validTimes(plan) {
  if(!plan || typeof plan!=='object')return false;
  return times.every((key,i)=>typeof plan[key]==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(plan[key]) &&
    (i===0 ? minutes(plan.start)>=120 : minutes(plan[key])>minutes(plan[times[i-1]])));
}

// Only accept fields we display. Never load an image URL from a saved plan.
export function readPlan(value) {
  let p;
  try { p=JSON.parse(value); } catch { return SAMPLE; }
  if(p?.version!==1 || !validTimes(p) || !Object.hasOwn(HOMES,p.home) || !Object.hasOwn(MEMORIES,p.memory) ||
    !/^[AB][123]$/.test(p.room) || ['home','memory','room','mate','other','module','note'].some(k=>typeof p[k]!=='string'))return SAMPLE;
  const field=(k,len)=>p[k].trim().slice(0,len)||SAMPLE[k];
  const photo=typeof p.photo==='string' && p.photo.length<1000000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(p.photo) ? p.photo : '';
  return {version:1,home:p.home,room:p.room,photo,memory:p.memory,mate:field('mate',20),other:field('other',20),
    module:field('module',40),note:field('note',120),start:p.start,lunch:p.lunch,study:p.study,finish:p.finish};
}

// Anchors in the existing public rooms, in their local x/forward frame. A seat is
// a view only: the player's collision body stays on the clear side of the table.
export function timetable(p) {
  const side=p.room[0]==='A'?-1:1, row=Number(p.room[1]);
  const s=8+(row-1)*9-1.75;
  return [
    {id:'wake',at:minutes(p.start)-100,title:HOMES[p.home],place:'Wembley Park → Baker Street',travel:p.home},
    {id:'seminar',at:minutes(p.start),title:p.module,place:`3F · Seminar ${p.room}`,zone:`Seminar ${p.room}`,
      room:'westminster-teaching',travel:'campus-3-interior',hint:`${side<0?'Left':'Right'} off the main aisle, door ${row}. Look for the desk nearest the corridor.`,
      seat:{x:side*8,s,yaw:side*.54},friends:[[side*13,s,-side*.65]],action:'Take the saved seat'},
    {id:'lunch',at:minutes(p.lunch),title:'Lunch with '+p.mate,place:'2F · Marylebone café',zone:'Marylebone café',
      room:'westminster-food',travel:'campus-2-interior',hint:'Take the right-hand door opposite the common room. First table inside.',
      seat:{x:5.4,s:16.2,yaw:1.12},friends:[[10.4,16.2,-.8]],action:'Sit down for lunch'},
    {id:'study',at:minutes(p.study),title:'Library',place:'1F · Group study',zone:'Group study',
      room:'westminster-library',travel:'campus-1-interior',hint:'Past the stacks on the right, at the back table in Group study.',
      seat:{x:10,s:27.4,yaw:-.32},friends:[[9,27.4,.42],[11,27.4,-.42]],action:'Settle in with the group'},
    {id:'home',at:minutes(p.finish),title:'Head home',place:'Baker Street → '+HOMES[p.home],travel:p.home}
  ];
}

export class Tuesday {
  constructor(plan) {
    this.plan=plan;
    this.rows=timetable(plan);
    this.minute=this.rows[0].at;
    this.index=1;
    this.messages=[];
    this.seen=new Set();
    this.seated=false;
    this.once('wake',[[plan.other,`anyone else still in bed? ${plan.module} at ${plan.start} right?`]]);
  }
  get next(){return this.rows[this.index];}
  get evening(){return this.minute>=16*60+15 || this.minute<7*60+15;}
  get weather(){return this.minute>=15*60+45?'Rain':'Overcast';}
  get complete(){return this.index===this.rows.length;}
  get seatedView(){return this.seated?this.next.seat:null;}
  once(place,lines) {
    if(this.seen.has(place))return;
    this.seen.add(place);
    const at=clock(this.minute);
    for(const [sender,body] of lines)this.messages.push({sender,body,at});
    const {memory,photo,note}=this.plan;
    if(place===memory && (photo||note))this.messages.push({sender:MEMORIES[place],body:note,photo,at,personal:true});
  }
  advance(dt,riding) {
    // Rail segments already run at 30×. On foot leave room to wander at 10×.
    if(!this.complete)this.minute=Math.min(1439,this.minute+Math.max(0,dt)*(riding?30:10)/60);
  }
  visit(room,zone,atBaker) {
    if(this.complete)return;
    const p=this.plan;
    if(this.index===1 && atBaker && !this.seen.has('baker')){
      this.once('baker',[[p.other,'where are you?'],[p.mate,`upstairs in ${p.room}, not the usual room`],[p.mate,'saved you the seat by the door']]);
    }
    if(this.index===1 && room==='westminster' && !this.seen.has('foyer')){
      this.once('foyer',[[p.other,`lifts at the back. third floor, ${p.room}`]]);
    }
    const row=this.next;
    if(row.id==='home'){
      if(room===p.home){
        this.once('home',[[p.mate,'made it back?'],[p.other,'same time tomorrow?']]);
        this.index++;
      }else if(atBaker && !this.seen.has('return'))this.once('return',[[p.other,'get the Met if you can. fewer stops']]);
    }else if(room===row.room && zone===row.zone && !this.seen.has(row.id)){
      const line={seminar:'by the door, just there!', lunch:'your tea’s getting cold', study:'saved the middle seat. there’s a plug under the table'};
      this.once(row.id,[[p.mate,line[row.id]]]);
    }
  }
  canSit(interior) {
    const row=this.next;
    return !!row?.seat && interior.activeId===row.room && interior.currentZone===row.zone &&
      Math.hypot(interior.x-row.seat.x,interior.s-row.seat.s)<3.05;
  }
  sit(interior) {
    if(this.seated||!this.canSit(interior))return false;
    this.minute=Math.max(this.minute,this.next.at);
    this.visit(interior.activeId,interior.currentZone,false);
    this.seated=true;
    return true;
  }
  finishSession() {
    if(!this.seated)return false;
    this.seated=false;
    this.index++;
    this.minute=Math.max(this.minute,this.next.at);
    const p=this.plan;
    const lines={
      lunch:[[p.mate,'café on 2? I’ll grab us a table']],
      study:[[p.other,'got the table at the back of group study. bring your charger']],
      home:[[p.mate,this.weather==='Rain'?'it’s raining. share my umbrella to Baker Street?':'walking to Baker Street together?']]
    };
    this.once('next-'+this.next.id,lines[this.next.id]);
    return true;
  }
}
