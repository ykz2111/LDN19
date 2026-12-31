import { addButton, addText, setDirectoryOpen } from './hud.js';
import { registerIcons } from './icons.js';

const searchText = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

// A quick-travel directory for the street, residence receptions and the open
// courtyards. It reuses the local-map visual language and works by tap/click,
// arrow keys and Enter, with G as the toggle shortcut.
export class TeleportMenu {
  constructor(destinations, touch, onToggle, onChoose) {
    this.destinations = destinations;
    this.touch = touch;
    this.onToggle = onToggle;
    this.onChoose = onChoose;
    this.isOpen = false;
    this.selected = -1;
    this.buttons = [];

    registerIcons(['map-pin', 'x', 'search']);
    this.toggleButton = addButton({
      icon: 'map-pin', label: 'Open teleport destinations', className: 'hud-button teleport-toggle',
      onPress: () => this.onToggle(!this.isOpen)
    });
    this.toggleButton.title = 'Teleport destinations (G)';
    this.toggleButton.setAttribute('aria-keyshortcuts', 'G');

    this.panel = addText('');
    this.panel.className = 'teleport-overlay';
    this.panel.hidden = true;
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-label', 'Teleport destinations');
    this.panel.addEventListener('click', event => { if (event.target === this.panel) this.onToggle(false); });
    this.panel.innerHTML = `<div class="teleport-card">
      <header class="teleport-head"><div><h2>London travel directory</h2><span class="teleport-sub">Streets · Campuses · Courtyards · Stations</span></div></header>
      <input type="search" class="travel-search" placeholder="Search London places…" aria-label="Search places" autocomplete="off" enterkeyhint="go">
      <div class="teleport-list"></div>
      <div class="travel-empty" role="status" hidden>No matching places</div>
      <footer class="teleport-foot"><span>STREET · INTERIORS · COURTYARDS</span><span>${touch ? 'TAP TO GO' : 'ARROWS · ENTER · G/ESC'}</span></footer>
    </div>`;

    const card = this.panel.querySelector('.teleport-card');
    this.closeButton = addButton({
      icon: 'x', label: 'Close teleport destinations', className: 'hud-button teleport-close',
      onPress: () => this.onToggle(false)
    });
    card.querySelector('.teleport-head').appendChild(this.closeButton);

    this.list = this.panel.querySelector('.teleport-list');
    this.search = this.panel.querySelector('.travel-search');
    this.empty = this.panel.querySelector('.travel-empty');
    this.search.addEventListener('input', () => this.filter());
    this.search.addEventListener('keydown', e => {
      e.stopPropagation(); // Letter shortcuts must not close the directory while typing.
      if (e.isComposing) return;
      if (e.code === 'Escape') { e.preventDefault(); this.onToggle(false); }
      if (e.key === 'Enter') { e.preventDefault(); this.confirm(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.highlight(e.key === 'ArrowDown' ? this.matches[0] : this.matches.at(-1));
      }
    });
    this.groups = [];
    let lastGroup = null;
    destinations.forEach((destination, index) => {
      if (destination.group !== lastGroup) {
        const heading = document.createElement('div');
        heading.className = 'teleport-group';
        heading.textContent = destination.group;
        heading.style.setProperty('--i', String(Math.min(index, 12)));
        this.list.appendChild(heading);
        this.groups.push({heading, rows:[]});
        lastGroup = destination.group;
      }
      const button = addButton({
        label: `Teleport to ${destination.name}`, className: 'teleport-destination',
        activateOnClick: true, onPress: () => this.choose(destination.id)
      });
      button.style.setProperty('--i', String(Math.min(index, 12)));
      button.innerHTML = `<strong>${destination.name}</strong><span>${destination.kind}</span>`;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('focus', () => this.highlight(index, false));
      this.list.appendChild(button);
      this.groups.at(-1).rows.push(button);
      this.buttons.push(button);
    });
    this.matches = this.buttons.map((_,i) => i);
  }

  filter() {
    const words = searchText(this.search.value.trim()).split(/\s+/);
    this.matches = [];
    this.buttons.forEach((button,i) => {
      const d = this.destinations[i];
      const label = searchText(`${d.name} ${d.kind ?? ''} ${d.group} ${d.keywords ?? ''}`);
      button.hidden = !words.every(word => label.includes(word));
      if (!button.hidden) this.matches.push(i);
    });
    for (const {heading,rows} of this.groups) heading.hidden = rows.every(row=>row.hidden);
    this.empty.hidden = this.matches.length > 0;
    this.list.scrollTop = 0;
    this.highlight(this.matches[0], false);
  }

  destination(id) {
    return this.destinations.find(destination => destination.id === id) || null;
  }

  setOpen(open) {
    this.isOpen = !!open;
    if (this.isOpen && this.search.value) {
      this.search.value = '';
      this.filter();
    }
    const index = Math.max(0, this.selected);
    setDirectoryOpen(this.panel, this.toggleButton, this.isOpen, this.buttons[index]);
    this.toggleButton.setAttribute('aria-label', this.isOpen ? 'Close teleport destinations' : 'Open teleport destinations');
    if (this.isOpen) this.highlight(index, this.touch);
  }

  choose(id) {
    const destination = this.destination(id);
    if (destination) this.onChoose(id, destination);
  }

  highlight(index, focus = true) {
    const previous = this.buttons[this.selected];
    previous?.classList.remove('is-selected');
    previous?.setAttribute('aria-pressed','false');
    this.selected = index ?? -1;
    const next = this.buttons[this.selected];
    if (!next) return;
    next.classList.add('is-selected');
    next.setAttribute('aria-pressed','true');
    if (focus) next.focus({preventScroll:true});
    next.scrollIntoView?.({block:'nearest'});
  }

  step(delta) {
    if (!this.isOpen || !this.matches.length) return;
    const position = this.matches.indexOf(this.selected);
    this.highlight(this.matches[(position + delta + this.matches.length) % this.matches.length]);
  }

  confirm() {
    if (!this.isOpen) return;
    const destination = this.destinations[this.selected];
    if (destination) this.choose(destination.id);
  }

  dispose() {
    this.panel.remove();
    this.toggleButton.remove();
  }
}
