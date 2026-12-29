import { FINCHLEY, JUB_STOPS, BAKER_INDEX } from './railPlan.js';
import { sound } from './sounds.js';

const seconds = t => t.toFixed(1) + ' s';

// A run is only valid if the player alights, changes line on the island
// and boards in the original direction. Changing the selector is free.
export class InterchangeRun {
  constructor() {
    this.reset();
  }

  reset() {
    this.active=false;
    this.elapsed=0;
    this.firstLine=null;
    this.changed=false;
    this.result='';
  }

  start(tube) {
    this.reset();
    this.active=true;
    this.back=tube.baker;
    this.goal=this.back ? 0 : BAKER_INDEX;
  }

  end(message, won=false) {
    this.active=false;
    this.result=message;
    sound(won ? 'complete' : 'deny');
  }

  board(tube) {
    if (!this.active) { this.reset(); return; }
    if (this.firstLine===null) this.firstLine=tube.met;
    else if (tube.back!==this.back) this.end('Run ended · reversed direction');
    else if (tube.stop===FINCHLEY) {
      if (tube.met===this.firstLine) this.end('Run ended · missed the change');
      else { this.changed=true; sound('click'); }
    }
  }

  alight(tube) {
    if (!this.active || tube.stop!==this.goal || !this.changed) return;
    const key='ldn19.interchange.'+Number(this.back)+'.'+Number(this.firstLine);
    let best=this.elapsed;
    try {
      const previous=Number(localStorage.getItem(key));
      if (previous>0) best=Math.min(previous,best);
      localStorage.setItem(key,String(best));
    } catch { /* The run still finishes when storage is disabled. */ }
    this.end('Complete · '+seconds(this.elapsed)+' · Best '+seconds(best),true);
  }

  hint(tube) {
    if (!this.active) return this.result;
    if (this.changed) return '2/2 · Alight at '+JUB_STOPS[this.goal];
    if (tube.stop!==FINCHLEY) return '1/2 · Change at Finchley Road';
    if (tube.mode==='arrived') return 'Alight here to switch lines';
    if (tube.mode==='leave') return 'Change at Finchley Road';
    const target=this.firstLine ? 'Jubilee' : 'Metropolitan';
    return (tube.met===this.firstLine ? 'Change to ' : 'Board ')+target;
  }
}
