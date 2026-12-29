import {addButton} from './hud.js';
import {registerIcons} from './icons.js';
import {readPreference, savePreference} from './quality.js';

export function presentation(scene) {
  registerIcons(['pause','play']);
  const dialog=document.createElement('dialog');
  dialog.className='presentation';
  dialog.setAttribute('aria-labelledby','presentation-heading');
  dialog.innerHTML=`
    <form method="dialog">
      <header><div><small>LONDON &nbsp; / &nbsp; PAUSED</small><h2 id="presentation-heading">World settings</h2></div></header>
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
      <footer>${scene.touch?'Stick to move · Drag to look · Tap the map to route':'WASD · Move &nbsp; Shift · Sprint &nbsp; M · Map &nbsp; G · Travel'}</footer>
    </form>`;
  document.body.append(dialog);
  const resume=addButton({className:'hud-button resume',icon:'play',label:'Resume',onPress:()=>dialog.close()});
  resume.autofocus=true;
  dialog.querySelector('header').append(resume);
  const controls=dialog.querySelector('.conditions');
  controls.append(scene.weatherButton,scene.seasonButton,scene.timeButton,scene.festiveButton);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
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
