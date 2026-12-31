import {addButton} from './hud.js';
import {registerIcons} from './icons.js';
import {readPreference, savePreference} from './quality.js';
import {walkTime} from './wembleyWalk.js';

export function presentation(scene) {
  registerIcons(['pause','play']);
  const dialog=document.createElement('dialog');
  dialog.className='presentation';
  dialog.setAttribute('aria-labelledby','presentation-heading');
  dialog.innerHTML=`
    <form method="dialog">
      <header><div><small>LONDON &nbsp; / &nbsp; PAUSED</small><h2 id="presentation-heading">World settings</h2></div></header>
      <div class="tuesday-entry"><div><strong>An ordinary Tuesday</strong><span>Build a personal, editable student day.</span></div></div>
      <fieldset class="conditions"><legend>Conditions</legend></fieldset>
      <fieldset><legend>Wembley Stadium</legend>
        <label><input type="radio" name="event" value="everyday">Everyday</label>
        <label><input type="radio" name="event" value="matchday">Match Day</label>
      </fieldset>
      <fieldset><legend>Graphics</legend>
        <label><input type="radio" name="quality" value="auto">Auto</label>
        <label><input type="radio" name="quality" value="cinematic">Cinematic</label>
        <label><input type="radio" name="quality" value="performance">Performance</label>
      </fieldset>
      <p aria-live="polite"></p>
      <div class="walk-restart"><div><strong>Restart Wembley walk</strong><span></span></div></div>
      <footer>${scene.touch?'Stick to move · Map for routes · Bag for shopping':'WASD · Move &nbsp; Shift · Sprint &nbsp; M · Map &nbsp; G · Travel &nbsp; I · Shopping'}</footer>
    </form>`;
  document.body.append(dialog);
  const resume=addButton({className:'hud-button resume',icon:'play',label:'Resume',onPress:()=>dialog.close()});
  resume.autofocus=true;
  dialog.querySelector('header').append(resume);
  const day=dialog.querySelector('.tuesday-entry');
  const calendar=addButton({className:'hud-button tuesday-entry-button',icon:'calendar-days',label:'Open An ordinary Tuesday',onPress:()=>{
    dialog.close();scene.tuesday.open();
  }});
  calendar.setAttribute('aria-keyshortcuts','L');
  day.append(calendar);
  const controls=dialog.querySelector('.conditions');
  controls.append(scene.weatherButton,scene.seasonButton,scene.timeButton,scene.festiveButton);
  const walk=dialog.querySelector('.walk-restart');
  const restart=()=>{
    if(!dialog.open || scene.sleeping)return;
    dialog.close();
    // Travel performs the same clean dismount / street return from every mode.
    if(scene.teleportTo('street-station'))scene.choose(0);
  };
  const reset=addButton({className:'hud-button',icon:'rotate-ccw',label:'Restart walk at Wembley Park station',onPress:restart});
  reset.setAttribute('aria-keyshortcuts','R');
  walk.append(reset);
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.code==='KeyR'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();if(!e.repeat)restart()}
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>scene.release());
  function open(){
    scene.release();
    sync();
    dialog.showModal();
  }
  const button=addButton({className:'hud-button presentation-toggle',label:'Pause and open world settings',icon:'pause',onPress:open});
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-keyshortcuts','Escape');
  const form=dialog.querySelector('form');
  const description={auto:'Adjusts resolution and detail for this device.',cinematic:'Starts at the highest resolution for this device.',performance:'Reduces reflections, shadows and rendering resolution.'};
  function sync(){
    const best=scene.walk.best;
    walk.querySelector('span').textContent=(scene.touch?'':'R · ')+(best?'Best '+walkTime(best[2]):'On foot for a personal best');
    reset.disabled=!!scene.sleeping;
    scene.timeButton.textContent=scene.evening?'Daylight':'Evening';
    scene.festiveButton.textContent='Festive';
    scene.festiveButton.setAttribute('aria-pressed',String(!!scene.festive.enabled));
    form.elements.event.value=scene.stadiumMode;
    form.elements.quality.value=scene.game.quality.name;
    form.querySelector('p').textContent=description[scene.game.quality.name];
    button.classList.toggle('matchday',scene.stadiumMode==='matchday');
    button.title='Pause and open world settings'+(scene.touch?'':' (Esc)');
  }
  controls.addEventListener('click',sync);
  dialog.onchange=e=>{
    if(e.target.name==='event')scene.setStadiumMode(e.target.value);
    else scene.game.setQuality(e.target.value);
    sync();
  };
  scene.setStadiumMode=mode=>{
    const match=mode==='matchday';
    scene.stadiumMode=match?'matchday':'everyday';
    scene.world.stadium.setMode(scene.stadiumMode);
    scene.interiors.matchDay=match;
    scene.population.setMatchDay?.(match);
    scene.tube.setMatchDay(match);
    savePreference('stadium',scene.stadiumMode);
    scene.game.cameraHistory.cut();
    sync();
  };
  scene.setStadiumMode(readPreference('stadium'));
  return {dialog,open,sync,dispose(){dialog.remove();button.remove();}};
}
