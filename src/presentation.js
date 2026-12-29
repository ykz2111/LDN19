import {addButton} from './hud.js';
import {registerIcons} from './icons.js';
import {readPreference, savePreference} from './quality.js';

export function presentation(scene) {
  registerIcons(['sliders-horizontal']);
  const dialog=document.createElement('dialog');
  dialog.className='presentation';
  dialog.setAttribute('aria-labelledby','presentation-heading');
  dialog.innerHTML=`
    <form method="dialog">
      <header><h2 id="presentation-heading">World settings</h2><button aria-label="Close settings">×</button></header>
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
    </form>`;
  document.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  const button=addButton({className:'hud-button presentation-toggle',label:'World settings',icon:'sliders-horizontal',
    onPress(){scene.release();dialog.showModal();}});
  button.setAttribute('aria-haspopup','dialog');
  const form=dialog.querySelector('form');
  const description={auto:'Adjusts resolution and detail for this device.',cinematic:'Starts at the highest resolution for this device.',performance:'Reduces reflections, shadows and rendering resolution.'};
  function sync(){
    form.elements.event.value=scene.stadiumMode;
    form.elements.quality.value=scene.game.quality.name;
    form.querySelector('p').textContent=description[scene.game.quality.name];
    button.classList.toggle('matchday',scene.stadiumMode==='matchday');
    button.title='World settings · '+(scene.stadiumMode==='matchday'?'Match Day':'Everyday');
  }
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
  return {dialog,sync,dispose(){dialog.remove();button.remove();}};
}
