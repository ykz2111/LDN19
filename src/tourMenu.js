import { addButton, addText } from './hud.js';

// A small directory in the lobby, not a blocking screen. Room names and
// shortcuts sit beside the two icon controls; the whole row accepts a tap.
export function tourMenu(tours, touch, enter) {
  const menu = addText('');
  menu.className = 'tour-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Room tours');
  menu.innerHTML = '<small>ROOM TOURS</small>';
  tours.forEach((tour, i) => {
    const row = document.createElement('div');
    const key = i ? 'Q' : 'E';
    row.innerHTML = `<strong>${tour.tourTitle}</strong><span>${tour.detail}</span>`;
    if (!touch) row.innerHTML += `<kbd>${key}</kbd>`;
    const visit = () => enter(tour.id);
    const button = addButton({
      icon: tour.studio ? 'cooking-pot' : 'bed-double', label: `Tour ${tour.name}`,
      className: 'hud-button tour-action', onPress: visit
    });
    button.setAttribute('aria-keyshortcuts', key);
    // Keyboard and assistive activation have no preceding pointerdown.
    button.addEventListener('click', event => { if (!event.detail) visit(); });
    row.appendChild(button);
    menu.appendChild(row);
  });
  return menu;
}
