import { addButton, addText } from './hud.js';

// A small directory in the lobby, not a blocking screen. Room names and
// shortcuts sit beside the two icon controls; the whole row accepts a tap.
export function tourMenu(tours, touch, enter) {
  const menu = addText('');
  menu.className = 'tour-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Room tours');
  menu.innerHTML = '<small>ROOM TOURS</small>';
  const keys = ['E', 'Q', '1', '2', '3', '4', '5'];
  tours.forEach((tour, i) => {
    const row = document.createElement('div');
    const key = keys[i] || '';
    row.innerHTML = `<strong>${tour.tourTitle}</strong><span>${tour.detail}</span>`;
    if (!touch && key) row.innerHTML += `<kbd>${key}</kbd>`;
    const visit = () => enter(tour.id);
    const button = addButton({
      icon: tour.studio ? 'cooking-pot' : 'bed-double', label: `Tour ${tour.name}`,
      className: 'hud-button tour-action', onPress: visit
    });
    if (key) button.setAttribute('aria-keyshortcuts', key);
    row.appendChild(button);
    menu.appendChild(row);
  });
  return menu;
}
