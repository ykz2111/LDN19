// Town prices are gameplay values in whole pence. Only the current shop sets
// prices; an unpaid basket never becomes part of a save or follows the player.
export const BAG_LIMIT = 12, FRIDGE_LIMIT = 24, ALLOWANCE = 3000;
export const money = pence => `£${(pence / 100).toFixed(2)}`;
export const quantity = items => Object.values(items).reduce((n, count) => n + count, 0);
export const FOOD = {
  milk:    ['Whole milk', '1 litre', 'milk'],
  apples:  ['Gala apples', '4 pack', 'apple'],
  eggs:    ['Free-range eggs', '6 pack', 'egg'],
  juice:   ['Orange juice', '1 litre', 'glass-water'],
  cheese:  ['Mature cheddar', '250 g', 'milk'],
  yogurt:  ['Greek yoghurt', '450 g', 'cup-soda'],
  greens:  ['Salad leaves', '150 g', 'salad'],
  carrots: ['Carrots', '500 g', 'carrot'],
  grapes:  ['Red grapes', '350 g', 'grape'],
  wrap:    ['Chicken wrap', '1 wrap', 'sandwich'],
  pizza:   ['Margherita', '1 pizza', 'pizza'],
  water:   ['Spring water', '500 ml', 'glass-water'],
  cake:    ['Chocolate cake', '1 slice', 'cake-slice'],
  burger:  ['Cheeseburger', '1 burger', 'sandwich'],
  ramen:   ['Chicken ramen', '1 bowl', 'soup'],
  shake:   ['Vanilla shake', '330 ml', 'cup-soda'],
  pasta:   ['Tomato pasta', '1 portion', 'utensils'],
  sushi:   ['Salmon sushi', '6 pieces', 'fish']
};

export const SHOPS = {
  lidl:      { milk: 95, apples: 90, eggs: 125, juice: 110, carrots: 45, cheese: 175, yogurt: 89, pizza: 165 },
  quadrant:  { milk: 110, eggs: 145, apples: 120, juice: 135, cheese: 215, wrap: 230, pizza: 240, water: 70 },
  sainsburys:{ milk: 115, yogurt: 105, greens: 95, grapes: 150, juice: 155, wrap: 240, pasta: 275, sushi: 320 },
  butlers:   { cheese: 265, eggs: 175, milk: 125, wrap: 295, juice: 185, cake: 210 },
  market:    { apples: 85, carrots: 40, grapes: 130, greens: 70, juice: 180, cake: 175 },
  boxpark:   { ramen: 650, burger: 550, pizza: 600, shake: 335, water: 100 },
  mcdonalds: { burger: 119, wrap: 249, shake: 169, water: 99 },
  'outlet-wagamama': { ramen: 895, juice: 275, water: 150 },
  'outlet-prezzo':   { pasta: 750, pizza: 895, greens: 275, water: 150 },
  'outlet-treatz':   { cake: 395, shake: 450, water: 125 }
};

// One fridge per flat or studio, not per entrance. Raffles C/D each stage
// multiple private studios side by side, with a neutral corridor between them.
export function fridgeAt({ activeId, active, x, s }) {
  const spec = active?.spec;
  if (!spec?.suite || spec.amenity) return null;
  if (activeId !== 'raffles-block-c' && activeId !== 'raffles-block-d') return activeId;
  const studio = spec.zones.find(z => z.fridgeId && x >= z.minX && x <= z.maxX && s >= z.minS && s <= z.maxS);
  return studio ? `${activeId}:${studio.fridgeId}` : null;
}

function restore(items, limit) {
  const valid = {};
  for (const [id, n] of Object.entries(items ?? {})) {
    if (Object.hasOwn(FOOD, id) && Number.isInteger(n) && n > 0 && n <= limit) {
      valid[id] = n;
      limit -= n;
    }
  }
  return valid;
}

function move(from, to, id, n) {
  from[id] -= n;
  if (!from[id]) delete from[id];
  if (to) to[id] = (to[id] ?? 0) + n;
}

export class Shopping {
  constructor(raw, save) {
    this.save = save;
    let data;
    try { data = JSON.parse(raw); } catch { /* Start with an empty bag. */ }
    this.wallet = Number.isSafeInteger(data?.wallet) && data.wallet >= 0 ? data.wallet : ALLOWANCE;
    this.bag = restore(data?.bag, BAG_LIMIT);
    this.fridges = Object.create(null);
    for (const [key, items] of Object.entries(data?.fridges ?? {})) {
      this.fridges[key] = restore(items, FRIDGE_LIMIT);
    }
  }

  get bagSize() { return quantity(this.bag); }
  fridge(key) { return this.fridges[key] ?? {}; }

  commit() {
    const { wallet, bag, fridges } = this;
    try { this.save?.(JSON.stringify({ wallet, bag, fridges })); }
    catch { /* Keep the game playable with storage disabled. */ }
  }

  quote(shop, basket) {
    let total = 0, count = 0;
    const prices = SHOPS[shop];
    for (const [id, n] of Object.entries(basket ?? {})) {
      if (!Number.isInteger(prices?.[id]) || !Number.isSafeInteger(n) || n <= 0) {
        return { total: 0, count: 0, error: 'Item unavailable' };
      }
      count += n;
      total += n * prices[id];
    }
    const error = !count ? 'Choose items with +' : count + this.bagSize > BAG_LIMIT ? 'Not enough bag space'
      : total > this.wallet ? 'Not enough money' : '';
    return { total, count, error };
  }

  checkout(shop, basket) {
    const { total, error } = this.quote(shop, basket);
    if (error) return false;
    this.wallet -= total;
    for (const [id, n] of Object.entries(basket)) this.bag[id] = (this.bag[id] ?? 0) + n;
    this.commit();
    return true;
  }

  // Store one unit, or fill the remaining shelves from the whole bag.
  store(key, item) {
    if (!key) return 0;
    const fridge = this.fridges[key] ??= {};
    let room = FRIDGE_LIMIT - quantity(fridge), stored = 0;
    for (const [id, count] of Object.entries(this.bag)) {
      if (!room) break;
      if (item && id !== item) continue;
      const n = item ? 1 : Math.min(count, room);
      move(this.bag, fridge, id, n);
      room -= n;
      stored += n;
    }
    if (stored) this.commit();
    return stored;
  }

  take(key, item) {
    const fridge = this.fridge(key);
    if (!(fridge[item] > 0) || this.bagSize >= BAG_LIMIT) return false;
    move(fridge, this.bag, item, 1);
    this.commit();
    return true;
  }

  eat(item, key = null) {
    const source = key ? this.fridge(key) : this.bag;
    if (!(source[item] > 0)) return false;
    move(source, null, item, 1);
    this.commit();
    return true;
  }

  morning() {
    if (this.wallet >= ALLOWANCE) return false;
    this.wallet = ALLOWANCE;
    this.commit();
    return true;
  }
}
