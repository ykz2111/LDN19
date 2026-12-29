import { addButton, addText, setDirectoryOpen } from './hud.js';
import { registerIcons } from './icons.js';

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

    registerIcons(['map-pin', 'x']);
    this.toggleButton = addButton({
      icon: 'map-pin', label: 'Open teleport destinations', className: 'hud-button teleport-toggle',
      onPress: () => this.onToggle(!this.isOpen)
    });
    this.toggleButton.title = 'Teleport destinations (G)';
    this.toggleButton.setAttribute('aria-keyshortcuts', 'G');

    this.panel = addText('', { inset: '0' });
    this.panel.className = 'teleport-overlay';
    this.panel.hidden = true;
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-label', 'Teleport destinations');
    this.panel.addEventListener('click', event => { if (event.target === this.panel) this.onToggle(false); });
    this.panel.innerHTML = `<div class="teleport-card">
      <header class="teleport-head"><div><div class="teleport-kicker">LONDON · QUICK TRAVEL</div><h2>Teleport</h2></div></header>
      <div class="teleport-list"></div>
      <footer class="teleport-foot"><span>STREET · INTERIORS · COURTYARDS</span><span>${touch ? 'TAP TO GO' : 'ARROWS · ENTER · G/ESC'}</span></footer>
    </div>`;

    const card = this.panel.querySelector('.teleport-card');
    this.closeButton = addButton({
      icon: 'x', label: 'Close teleport destinations', className: 'hud-button teleport-close',
      onPress: () => this.onToggle(false)
    });
    card.querySelector('.teleport-head').appendChild(this.closeButton);

    this.list = this.panel.querySelector('.teleport-list');
    let lastGroup = null;
    destinations.forEach((destination, index) => {
      if (destination.group !== lastGroup) {
        const heading = document.createElement('div');
        heading.className = 'teleport-group';
        heading.textContent = destination.group;
        heading.style.setProperty('--i', String(Math.min(index, 12)));
        this.list.appendChild(heading);
        lastGroup = destination.group;
      }
      const button = addButton({
        label: `Teleport to ${destination.name}`, className: 'teleport-destination',
        style: { position: 'relative', width: '100%' }, activateOnClick: true, onPress: () => this.choose(destination.id)
      });
      button.style.setProperty('--i', String(Math.min(index, 12)));
      button.innerHTML = `<strong>${destination.name}</strong><span>${destination.kind}</span>`;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('focus', () => this.highlight(index));
      this.list.appendChild(button);
      this.buttons.push(button);
    });
  }

  destination(id) {
    return this.destinations.find(destination => destination.id === id) || null;
  }

  setOpen(open) {
    this.isOpen = !!open;
    setDirectoryOpen(this.panel, this.toggleButton, this.isOpen, this.buttons[Math.max(0, this.selected)]);
    this.toggleButton.setAttribute('aria-label', this.isOpen ? 'Close teleport destinations' : 'Open teleport destinations');
    if (this.isOpen) this.highlight(this.selected >= 0 ? this.selected : 0);
  }

  choose(id) {
    const destination = this.destination(id);
    if (destination) this.onChoose(id, destination);
  }

  highlight(index) {
    if (!this.buttons.length) return;
    this.selected = ((index % this.buttons.length) + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((button, i) => {
      const selected = i === this.selected;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    this.buttons[this.selected].focus({ preventScroll: true });
    this.buttons[this.selected].scrollIntoView?.({ block: 'nearest' });
  }

  step(delta) {
    if (!this.isOpen) return;
    this.highlight((this.selected < 0 ? 0 : this.selected) + delta);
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
