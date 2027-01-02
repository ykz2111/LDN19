import { addButton, hide, label, text } from './hud.js';
import { registerIcons } from './icons.js';
import { haptic } from './haptics.js';
import { SHOPS, FOOD, BAG_LIMIT, FRIDGE_LIMIT, ALLOWANCE, money, quantity, fridgeAt } from './shopping.js';

// The current interior decides what the player can do. Only paid items go
// into scene.groceries; each visit to a till starts with an empty basket.
export function shoppingMenu(scene) {
  registerIcons([...new Set(['shopping-bag', 'shopping-basket', 'refrigerator', 'store', 'credit-card',
    'plus', 'minus', 'x', 'arrow-down-to-line', 'utensils', ...Object.values(FOOD).map(item => item[2])])]);
  const button = addButton({ icon:'shopping-bag', label:'Shopping bag', className:'hud-button shopping-toggle', onPress:open });
  button.setAttribute('aria-keyshortcuts', 'I');
  button.setAttribute('aria-haspopup', 'dialog');
  const dialog = document.createElement('dialog');
  dialog.className = 'shopping-menu';
  dialog.setAttribute('aria-labelledby', 'shopping-title');
  dialog.innerHTML = `<header><div><h2 id="shopping-title"></h2><span class="shopping-sub"></span></div></header>
    <div class="shopping-totals"></div><div class="shopping-list"></div>
    <footer><div><strong></strong><p role="status" aria-live="polite"></p></div></footer>`;
  document.body.append(dialog);
  const header = dialog.querySelector('header'), title = header.querySelector('h2');
  const summary = dialog.querySelector('.shopping-totals'), list = dialog.querySelector('.shopping-list');
  const footer = dialog.querySelector('footer'), status = footer.querySelector('p');
  let shop, home, basket, browsing, currentIcon, bagCount;
  const shelves = new Map();

  function control(parent, icon, name, onPress, disabled = false) {
    const action = addButton({ icon, label:name, className:'stock-action', onPress });
    action.disabled = disabled;
    action.title = name;
    parent.append(action);
    return action;
  }
  const switchView = control(header, 'shopping-bag', 'View shopping bag', () => {
    browsing = !browsing;
    render('', true);
  });
  const close = control(header, 'x', 'Close shopping', () => dialog.close());
  close.autofocus = true;
  const submit = control(footer, 'credit-card', 'Pay for basket', confirm);

  function sync(force = false) {
    const i = scene.interiors;
    const hidden = scene.done || scene.sleeping || scene.tube.mode !== 'street' ||
      (scene.tourMenu && !scene.tourMenu.hidden) || scene.traffic.mounted || scene.scooters.mounted || scene.bicycle.mounted;
    hide(button, hidden);
    if (hidden) return;
    const store = SHOPS[i.activeId], fridge = !store && fridgeAt(i);
    const icon = store ? 'shopping-basket' : fridge ? 'refrigerator' : 'shopping-bag';
    if (currentIcon !== icon || force) {
      currentIcon = icon;
      button.style.backgroundImage = `var(--icon-${icon})`;
      button.dataset.mode = icon;
      const name = store ? 'Shop for food' : fridge ? 'Open fridge' : 'Shopping bag';
      label(button, name);
      button.title = name + (scene.touch ? '' : ' (I)');
    }
    if (force || bagCount == null) {
      bagCount = scene.groceries.bagSize;
      button.dataset.count = String(bagCount);
    }
  }

  function open() {
    if (scene.paused || scene.sleeping) return;
    scene.phone?.hide();
    sync(true);
    if (button.hidden) return;
    scene.release();
    const i = scene.interiors;
    shop = SHOPS[i.activeId] ? i.activeId : null;
    home = fridgeAt(i);
    basket = {};
    browsing = !!shop;
    render('', true);
    dialog.showModal();
    list.scrollTop = 0;
  }

  // Reuse the game's travel list rather than offering a second set of doors.
  function find(term) {
    dialog.close();
    scene.setTeleportOpen(true);
    const travel = scene.teleport;
    travel.search.value = term;
    travel.filter();
    travel.highlight(travel.matches[0]);
  }

  function confirm() {
    const goods = scene.groceries;
    if (browsing) {
      const { count, total } = goods.quote(shop, basket);
      if (!goods.checkout(shop, basket)) return;
      basket = {};
      browsing = false;
      haptic('checkout');
      render(`Paid ${money(total)} · ${count} added to bag`, true);
    } else if (home) {
      const n = goods.store(home);
      if (n) haptic('tick');
      render(`${n} stored${goods.bagSize ? ' · Fridge full' : ' · Bag unpacked'}`, true);
    }
  }

  function line(id, info) {
    const [name, portion, icon] = FOOD[id];
    const row = document.createElement('div');
    row.className = 'stock-line';
    row.innerHTML = `<i aria-hidden="true"></i><div><strong>${name}</strong><span>${portion} · ${info}</span></div>`;
    row.firstChild.style.setProperty('--food-icon', `var(--icon-${icon})`);
    list.append(row);
    return row;
  }

  function shelf(id, price) {
    const row = line(id, money(price));
    const minus = control(row, 'minus', 'Remove '+FOOD[id][0], () => {
      if (basket[id] === 1) delete basket[id]; else basket[id]--;
      updateBasket();
    });
    const amount = document.createElement('b');
    row.append(amount);
    const plus = control(row, 'plus', 'Add '+FOOD[id][0], () => {
      basket[id] = (basket[id] ?? 0) + 1;
      updateBasket();
    });
    shelves.set(id, {row, minus, amount, plus});
  }

  // Keep the focused stepper and scroll position stable across rapid taps.
  function updateBasket() {
    const goods = scene.groceries;
    const { error, total, count } = goods.quote(shop, basket);
    for (const [id, {row, minus, amount, plus}] of shelves) {
      const n = basket[id] ?? 0;
      text(amount, String(n));
      row.classList.toggle('in-basket', n > 0);
      minus.disabled = !n;
      plus.disabled = goods.bagSize + count >= BAG_LIMIT;
    }
    submit.disabled = !!error;
    text(footer.querySelector('strong'), `Pay ${money(total)} · ${count} ${count === 1 ? 'item' : 'items'}`);
    text(status, goods.bagSize === BAG_LIMIT ? 'Bag full · Open your bag' : error || `After checkout: ${money(goods.wallet - total)}`);
  }

  function inventory(items, inside) {
    const goods = scene.groceries;
    const heading = document.createElement('h3');
    const count = quantity(items);
    heading.textContent = `${inside ? 'Fridge' : 'Bag'} · ${count} / ${inside ? FRIDGE_LIMIT : BAG_LIMIT}`;
    list.append(heading);
    if (!count) {
      const empty = document.createElement('p');
      empty.textContent = inside ? 'No food stored here yet.' : home ? 'Your bag is empty.' : 'Buy food in a shop, then unpack it at your accommodation.';
      list.append(empty);
    }
    for (const [id, n] of Object.entries(items)) {
      const name = FOOD[id][0];
      const row = line(id, `× ${n}`);
      if (home) {
        if (inside) control(row, 'shopping-bag', 'Take '+name, () => {
          if (goods.take(home, id)) render(`Packed · ${name}`);
        }, goods.bagSize >= BAG_LIMIT);
        else control(row, 'refrigerator', 'Store '+name, () => {
          if (goods.store(home, id)) render(`Stored · ${name}`);
        }, quantity(goods.fridge(home)) >= FRIDGE_LIMIT);
      }
      control(row, 'utensils', `Consume ${name} from ${inside ? 'fridge' : 'bag'}`, () => {
        if (goods.eat(id, inside ? home : null)) render(`Consumed · ${name}`);
      });
    }
  }

  function destinations() {
    const links = document.createElement('div');
    links.className = 'stock-destinations';
    for (const [icon, caption, filter] of [['store','Food shops','groceries'],['refrigerator','Fridges','fridge']]) {
      const choice = document.createElement('div');
      control(choice, icon, 'Find '+caption.toLowerCase(), () => find(filter));
      choice.append(caption);
      links.append(choice);
    }
    list.append(links);
  }

  function render(message = '', resetScroll = false) {
    const goods = scene.groceries, i = scene.interiors;
    const scroll = resetScroll ? 0 : list.scrollTop;
    const focus = dialog.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
    text(header.querySelector('.shopping-sub'), browsing ? 'Wembley · Checkout' : home ? 'Kitchen · Fridge' : 'London · Inventory');
    text(title, browsing ? i.active.spec.name : home ? (home.includes(':') ? 'Raffles · Studio '+home.split(':')[1] : i.active.spec.name) : 'Shopping bag');
    hide(switchView, !shop);
    switchView.style.backgroundImage = `var(--icon-${browsing ? 'shopping-bag' : 'shopping-basket'})`;
    switchView.title = browsing ? 'View shopping bag' : 'Back to shop';
    label(switchView, switchView.title);
    summary.innerHTML = `<span>Wallet <b>${money(goods.wallet)}</b></span><span>Bag <b>${goods.bagSize}/${BAG_LIMIT}</b></span>`;
    list.replaceChildren();
    shelves.clear();
    hide(submit, !browsing && !home);
    if (browsing) {
      for (const [id, price] of Object.entries(SHOPS[shop])) shelf(id, price);
      submit.title = 'Pay for basket';
      submit.style.backgroundImage = 'var(--icon-credit-card)';
      updateBasket();
    } else {
      let action, hint;
      if (!home) destinations();
      inventory(goods.bag, false);
      if (home) {
        const contents = goods.fridge(home), free = FRIDGE_LIMIT - quantity(contents);
        inventory(contents, true);
        destinations();
        submit.title = 'Stock fridge from bag';
        submit.style.backgroundImage = 'var(--icon-arrow-down-to-line)';
        submit.disabled = !free || !goods.bagSize;
        action = !free ? 'Fridge full' : goods.bagSize ? `Unpack ${Math.min(free, goods.bagSize)} into fridge` : quantity(contents) ? 'Fridge · '+quantity(contents)+'/'+FRIDGE_LIMIT : 'Fridge empty';
        hint = goods.bagSize ? 'Fridge to store one · Cutlery to eat' : quantity(contents) ? 'Bag to take · Cutlery to eat' : 'Visit a food shop to fill your bag.';
      } else {
        const hallway = i.activeId === 'raffles-block-c' || i.activeId === 'raffles-block-d';
        action = shop ? 'Basket to keep shopping' : hallway ? 'Studio hallway' : 'Daily grocery budget';
        hint = hallway ? 'Step inside a studio to access its fridge.' : `Sleep until morning to refill to ${money(ALLOWANCE)}.`;
      }
      text(footer.querySelector('strong'), action);
      text(status, message || hint);
    }
    label(submit, submit.title);
    if (dialog.open) {
      list.scrollTop = scroll;
      const same = [...dialog.querySelectorAll('button:not(:disabled):not([hidden])')].find(el => el.getAttribute('aria-label') === focus);
      (same ?? close).focus({preventScroll:true});
    }
    sync(true);
  }

  dialog.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.code === 'KeyI' || e.code === 'Escape') {
      e.preventDefault();
      if (!e.repeat) dialog.close();
    } else if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault();
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    scene.release();
    basket = {};
    shelves.clear();
    list.replaceChildren();
  });
  return { button, dialog, open, sync, dispose(){ dialog.remove(); button.remove(); } };
}
