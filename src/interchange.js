import { FINCHLEY, JUB_STOPS, BAKER_INDEX, WEMBLEY_INDEX } from './railPlan.js';
import { sound } from './sounds.js';

const seconds = t => t.toFixed(1) + ' s';

// A run is only valid if the player alights, changes line on the island
// and boards in the original direction. Changing the selector is free.
// Preserved strictly on the Wembley Park ↔ Baker Street shared corridor even
// now that Jubilee continues south/east to North Greenwich.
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
    this.back=tube.stop===BAKER_INDEX;
    this.goal=this.back ? WEMBLEY_INDEX : BAKER_INDEX;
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
    } else if (this.changed && tube.stop===this.goal) {
      this.end('Run ended · rode past '+JUB_STOPS[this.goal]);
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

  shouldAlight(tube) {
    if (!this.active || tube.mode!=='arrived') return false;
    if (!this.changed && tube.stop===FINCHLEY) return true;
    if (this.changed && tube.stop===this.goal) return true;
    return false;
  }

  hint(tube) {
    if (!this.active) return this.result;
    if (this.changed) {
      if (tube.stop===this.goal && tube.mode==='arrived') return '2/2 · Alight here at '+JUB_STOPS[this.goal];
      return '2/2 · Alight at '+JUB_STOPS[this.goal];
    }
    if (tube.stop!==FINCHLEY) return '1/2 · Change at Finchley Road';
    if (tube.mode==='arrived') return 'Alight here to switch lines';
    if (tube.mode==='leave') return 'Change at Finchley Road';
    const target=this.firstLine ? 'Jubilee' : 'Metropolitan';
    return (tube.met===this.firstLine ? 'Change to ' : 'Board ')+target;
  }
}
