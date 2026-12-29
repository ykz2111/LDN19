import {addButton,addText,setDirectoryOpen} from './hud.js';
import {registerIcons} from './icons.js';
import {LEVEL_GROUPS,levelTargets} from './publicAccessPlan.js';

// One transient picker for all lift banks. It only issues a travel command;
// the room manager retains ownership of the visitor and their street return.
export function levelDirectory(group,trigger,touch,onSelect,onClose){
  const choices=levelTargets(group);
  const panel=addText('');
  panel.className='teleport-overlay level-directory';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',LEVEL_GROUPS[group].title);
  panel.innerHTML=`<div class="teleport-card"><header class="teleport-head"><div><div class="teleport-kicker">${group==='arena'?'PUBLIC SPACES':'LIFT DIRECTORY'}</div><h2></h2></div></header><div class="teleport-list"></div><footer class="teleport-foot">${touch?'Tap a destination':'Arrows · Enter · Esc to close'}</footer></div>`;
  panel.querySelector('h2').textContent=LEVEL_GROUPS[group].title;
  registerIcons(['x','arrow-right']);
  const close=()=>{setDirectoryOpen(panel,trigger,false);panel.remove();onClose();};
  const dismiss=addButton({icon:'x',label:'Close directory',className:'hud-button teleport-close',onPress:close});
  panel.querySelector('header').appendChild(dismiss);
  panel.addEventListener('click',e=>{if(e.target===panel)close();});
  let selected=0;
  const buttons=choices.map((item,index)=>{
    const button=addButton({icon:'arrow-right',label:item.label,className:'teleport-destination level-stop',onPress:()=>{close();onSelect(item);}});
    const title=document.createElement('strong');title.textContent=item.label;button.appendChild(title);
    button.addEventListener('focus',()=>{selected=index;});
    panel.querySelector('.teleport-list').appendChild(button);
    return button;
  });
  setDirectoryOpen(panel,trigger,true,buttons[0]);
  return {close,key(event){
    if(event.code==='Escape'){event.preventDefault();if(!event.repeat)close();return;}
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(event.code))return;
    event.preventDefault();
    if(event.repeat)return;
    const delta=event.code==='ArrowUp'||event.code==='ArrowLeft'?-1:1;
    buttons[(selected+delta+buttons.length)%buttons.length].focus();
  }};
}
