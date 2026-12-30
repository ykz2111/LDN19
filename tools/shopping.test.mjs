import test from 'node:test';
import assert from 'node:assert/strict';
import { Shopping, fridgeAt, money, SHOPS, FOOD } from '../src/shopping.js';

// The saved receipt is the same payload the browser writes to local storage.
function game() {
  let save = null;
  const load = () => new Shopping(save, value => { save = value; });
  return { shop: load(), load };
}

test('shops charge their own prices, only on checkout, and purchases travel together', () => {
  const { shop, load } = game();
  assert.equal(shop.quote('lidl', { milk: 2, apples: 1 }).total, 280);
  assert.equal(shop.wallet, 3000);
  assert.equal(shop.bagSize, 0);
  assert.ok(shop.checkout('lidl', { milk: 2, apples: 1 }));
  assert.ok(shop.checkout('quadrant', { milk: 1 }));
  const resumed = load();
  assert.equal(money(resumed.wallet), '£26.10');
  assert.deepEqual(resumed.bag, { milk: 3, apples: 1 });
});

test('checkout is all or nothing for unknown, unavailable, over-budget or oversized orders', () => {
  const { shop } = game();
  for (const [id, goods] of [
    ['lidl', {}], ['lidl', { milk: -2 }], ['lidl', { milk: .5 }],
    ['lidl', { milk: 1, missing: 1 }], ['market', { milk: 1 }],
    ['station', { apples: 1 }], ['lidl', { milk: 13 }], ['boxpark', { ramen: 6 }]
  ]) assert.equal(shop.checkout(id, goods), false);
  assert.equal(shop.wallet, 3000);
  assert.equal(shop.bagSize, 0);
  shop.checkout('lidl', { milk: 11 });
  assert.equal(shop.checkout('lidl', { apples: 2 }), false);
  assert.equal(shop.bagSize, 11);
});

test('stock, take back and eat exactly once; different flats keep separate shelves', () => {
  const { shop, load } = game();
  const home = 'felda-ensuite', other = 'scape-bronze-studio';
  shop.checkout('lidl', { milk: 2, apples: 1 });
  assert.equal(shop.store(home, 'milk'), 1);
  assert.equal(shop.store(other), 2);
  const resumed = load();
  assert.equal(resumed.bagSize, 0);
  assert.deepEqual(resumed.fridge(home), { milk: 1 });
  assert.deepEqual(resumed.fridge(other), { milk: 1, apples: 1 });
  assert.ok(resumed.take(other, 'apples'));
  assert.equal(resumed.take(other, 'apples'), false);
  assert.ok(resumed.eat('apples'));
  assert.equal(resumed.eat('apples'), false);
  assert.ok(resumed.eat('milk', home));
  assert.deepEqual(load().fridge(home), {});
  assert.equal(load().fridge(other).milk, 1);
  assert.equal(load().wallet, 2720);
});

test('the last fridge space is filled without deleting surplus; a full bag cannot take food', () => {
  const { shop } = game();
  const id = 'raffles-bronze-ensuite';
  for (const n of [12, 11]) {
    assert.ok(shop.checkout('lidl', { milk: n }));
    assert.equal(shop.store(id), n);
  }
  shop.morning();
  assert.ok(shop.checkout('lidl', { apples: 12 }));
  assert.equal(shop.take(id, 'milk'), false);
  assert.equal(shop.store(id), 1);
  assert.equal(shop.store(id), 0);
  assert.equal(shop.bag.apples, 11);
  assert.deepEqual(shop.fridge(id), { milk: 23, apples: 1 });
});

test('morning restores spending money, not inventory; damaged saves and unavailable storage are safe', () => {
  const { shop, load } = game();
  shop.checkout('lidl', { milk: 1 });
  shop.morning(); shop.morning();
  assert.equal(load().wallet, 3000);
  assert.equal(load().bag.milk, 1);
  const local = new Shopping('{', () => { throw Error('Storage disabled'); });
  assert.ok(local.checkout('lidl', { milk: 1 }));
  assert.equal(local.bagSize, 1);
  const damaged = new Shopping('{"wallet":-1,"bag":{"milk":-1,"unknown":9},"fridges":null}');
  assert.equal(damaged.bagSize, 0);
  assert.equal(damaged.wallet, 3000);
});

test('studio fridges do not leak through a corridor or into a non-residential room', () => {
  const room = { activeId:'raffles-block-c', x:-1, s:-1, active:{spec:{suite:true, zones:[
    {minX:-3,maxX:0,minS:0,maxS:5,fridgeId:'C1'},
    {minX:0,maxX:3,minS:0,maxS:5,fridgeId:'C2'}
  ]}} };
  assert.equal(fridgeAt(room), null);
  room.s=1;
  assert.equal(fridgeAt(room), 'raffles-block-c:C1');
  room.x=1;
  assert.equal(fridgeAt(room), 'raffles-block-c:C2');
  assert.equal(fridgeAt({activeId:'felda-ensuite',active:{spec:{suite:true}}}), 'felda-ensuite');
  assert.equal(fridgeAt({activeId:'scape-common',active:{spec:{suite:true,amenity:true}}}), null);
  assert.equal(fridgeAt({activeId:'station',active:{spec:{}}}), null);
});


test('each offered food can be purchased, stored and retrieved for consumption', () => {
  for (const [shop, prices] of Object.entries(SHOPS)) {
    for (const [product, price] of Object.entries(prices)) {
      const { shop: goods, load } = game();
      assert.ok(FOOD[product]?.[0], `Missing food label at ${shop}: ${product}`);
      assert.ok(goods.checkout(shop, { [product]:1 }));
      assert.equal(goods.store('novotel-superior-queen'), 1);
      const resumed = load();
      assert.equal(resumed.wallet, 3000 - price);
      assert.ok(resumed.take('novotel-superior-queen', product));
      assert.ok(resumed.eat(product));
      assert.equal(load().bagSize, 0);
    }
  }
});
