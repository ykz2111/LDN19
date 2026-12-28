import { addButton, addText } from './hud.js';
import { registerIcons } from './icons.js';

// A small directory in the lobby, not a blocking screen. Room names and
// shortcuts sit beside the two icon controls; the whole row accepts a tap.
export function tourMenu(tours, touch, enter) {
  const menu = addText('');
  menu.className = 'tour-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Room tours');
  registerIcons(['sofa']);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'tour-heading';
  toggle.textContent = 'Rooms & facilities';
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-controls', 'room-choices');
  const choices = document.createElement('div');
  choices.id = 'room-choices';
  toggle.addEventListener('click', () => {
    choices.hidden = !choices.hidden;
    toggle.setAttribute('aria-expanded', String(!choices.hidden));
  });
  menu.append(toggle, choices);
  const keys = ['E', 'Q', '1', '2', '3', '4', '5'];
  tours.forEach((tour, i) => {
    const row = document.createElement('div');
    const key = keys[i] || '';
    row.innerHTML = `<strong>${tour.tourTitle}</strong><span>${tour.detail}</span>`;
    if (!touch && key) row.innerHTML += `<kbd>${key}</kbd>`;
    const visit = () => enter(tour.id);
    const button = addButton({
      icon: tour.amenity ? 'sofa' : tour.studio ? 'cooking-pot' : 'bed-double', label: `Tour ${tour.name}`,
      className: 'hud-button tour-action', activateOnClick: true, onPress: visit
    });
    if (key) button.setAttribute('aria-keyshortcuts', key);
    row.appendChild(button);
    choices.appendChild(row);
  });
  return menu;
}
