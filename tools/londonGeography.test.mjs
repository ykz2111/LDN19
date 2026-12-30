import test from 'node:test';
import assert from 'node:assert/strict';
import { BAKER_STOPS } from '../src/bakerPlan.js';
import { towers, surfaceStops, walkable } from '../src/wharfPlan.js';
import { UNITS } from '../src/retailParkPlan.js';
import { stops, floor, walks, north, south, point, spans, riverPlace } from '../src/thamesPlan.js';

const stop = id => stops.find(s => s.id === 'river-'+id);

test('Jubilee exits are station destinations, not Tube entrances on the Eye and Tate forecourts', () => {
  const origin=stop('westminster');
  for (const [id,east,southMetres] of [
    ['bond',-1725,-1444], ['green-park',-1244,-626],
    ['bermondsey',4249,354], ['canada-water',5202,363],
    ['waterloo',700,-220], ['southwark',1355,-328], ['london',2498,-490]]) {
    const s=stop(id);
    assert.equal(s?.type,'station',id);
    assert.ok(Math.hypot(s.x-origin.x+east,s.s-origin.s-southMetres)<2, id+' offset from Westminster');
    assert.equal(floor(s.x,s.s),5);
    assert.equal(riverPlace(s.x,s.s),s.name);
    assert.ok(walks.some(w=>w.points.some(([x,z])=>Math.hypot(x-s.x,z-s.s)<7)),id+' disconnected');
  }
  assert.ok(stop('waterloo').x < stop('eye').x - 150);
  assert.ok(stop('southwark').s > stop('tate').s + 300);
});

test('Waterloo, Blackfriars and Southwark crossings connect the two banks on foot', () => {
  for(const [i,name] of [[4,'Waterloo'],[7,'Blackfriars'],[10,'Southwark']]) {
    assert.ok(spans.includes(i),name);
    const a=point(north[i]), b=point(south[i]);
    const x=(a.x+b.x)/2,s=(a.s+b.s)/2;
    assert.ok(floor(x,s)>5);
    assert.equal(riverPlace(x,s),name+' Bridge');
    assert.ok(walks.some(w=>w.points[0][0]===a.x && w.points[0][1]===a.s && w.points.at(-1)[0]===b.x && w.points.at(-1)[1]===b.s));
  }
  assert.equal(floor(-12793,5756),null,'Millennium Bridge is a narrow footbridge, not a road');
});

test('the former planetarium is on the station side of the wax museum', () => {
  const x = id => BAKER_STOPS.find(s=>s.id===id).x;
  assert.ok(x('baker-main') > x('dome') && x('dome') > x('wax'));
});

test('Stadium Retail Park fascia agrees with the named retailer', () => {
  assert.equal(UNITS.currys.sign, 'CURRYS PC WORLD');
});

test('Canary Wharf: Cabot Square west, Bank Street towers south, Upper Bank Street east', () => {
  const [x,z] = towers.find(t=>t[5]==='One Canada Square');
  const bank = towers.find(t=>t[5]==='25 Bank Street');
  const upper = towers.find(t=>t[5]==='10 Upper Bank Street');
  assert.ok(bank && bank[0]>x && bank[1]>z);
  assert.ok(upper && upper[0]<x && upper[1]>z);
  const cabot = surfaceStops.find(s=>s.name==='Cabot Square');
  assert.ok(cabot && cabot.x>x && walkable(cabot.x,cabot.s,0));
});
