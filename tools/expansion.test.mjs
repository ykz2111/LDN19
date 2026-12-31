import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../src/railPlan.js';
import { announcement, announcementCaption } from '../src/announcements.js';

// Follow the ride state through each stop rather than just inspecting the stop list.
function ride(lineId, back = false) {
  const start = plan.LINES[lineId];
  assert.ok(start, `Missing ${lineId}`);
  let stop = back ? start.southTerminus : start.northTerminus;
  const result = [];
  for (let guard = 0; guard < 60; guard++) {
    result.push(plan.stationName(stop));
    if (stop === plan.lineTerminus(lineId, back)) return result;
    const next = plan.lineNext(lineId, stop, back);
    assert.notEqual(next, stop, `stuck at ${result.at(-1)}`);
    const metres = plan.stationS(next, lineId) - plan.stationS(stop, lineId);
    assert.ok((back ? -metres : metres) >= 180, `${lineId} platform spacing at ${result.at(-1)}`);
    assert.ok(plan.lineLegSeconds(lineId, stop, next) > 0);
    assert.ok(announcementCaption(lineId === 'met', next, true).includes(plan.stationName(next)));
    if (next >= 20) assert.deepEqual(announcement(false, next, true), []);
    const arrival = plan.lineArrival(lineId, next, back);
    assert.equal(plan.stationS(next, lineId), plan.stationS(arrival.stop, arrival.lineId));
    ({ lineId, back, stop } = arrival);
  }
  assert.fail('ride never terminated');
}

test('new platforms never extend the Jubilee or corrupt recorded calls', () => {
  assert.equal(plan.serviceIndices(false).length, 20);
  assert.equal(plan.nextStop(19, false, false), 19);
  assert.equal(plan.isJleStation(plan.NORTHWICK_INDEX), false);
  assert.deepEqual(ride('jubilee', true), plan.JUB_STOPS.toReversed());
  assert.deepEqual(ride('met'), ['Wembley Park', 'Finchley Road', 'Baker Street']);
});

test('all departures are reachable at every interchange, without changing stations', () => {
  for (const [stop, line, expected] of [
    [9, 'met', ['jubilee','bakerloo','metAll','metCity']],
    [0, 'jubilee', ['met','metAll']], [11,'jubilee',['piccadilly','piccadillyT4']],
    [plan.OXFORD_CIRCUS_INDEX, 'bakerloo', []],
    [plan.TFL_T23_INDEX, 'tflRail', ['heathrowExpress','piccadilly','shuttle','tflCentral']],
    [plan.TFL_PADDINGTON_INDEX, 'tflRail', ['bakerloo','tflCentral','heathrowExpress']]
  ]) {
    const available = plan.transferOptions(line, stop);
    for (const id of expected) assert.ok(available.some(x => x.lineId === id), `${id} from ${stop}`);
    for (const opt of available) {
      assert.equal(plan.stationName(opt.stop), plan.stationName(stop));
      assert.ok(plan.lineContains(opt.lineId, opt.stop));
    }
  }
});

test('north-west and West End stops support alighting, reboarding and returns', () => {
  assert.deepEqual(ride('metAll', true), ['Baker Street','Finchley Road','Wembley Park','Preston Road','Northwick Park','Harrow-on-the-Hill']);
  assert.deepEqual(ride('metFast', true), ['Baker Street','Finchley Road','Wembley Park','Harrow-on-the-Hill']);
  assert.deepEqual(ride('metCity'), ['Baker Street','Great Portland Street']);
  assert.deepEqual(ride('bakerloo').slice(-3), ['Baker Street',"Regent's Park",'Oxford Circus']);
  for (const id of ['bakerloo','metCity','metAll','metFast','piccadilly','heathrowExpress','tflRail','shuttle','tflCentral']) {
    assert.deepEqual(ride(id,true),ride(id).toReversed());
  }
  assert.equal(plan.stationExit(plan.PRESTON_INDEX), null);
  assert.equal(plan.stationExit(plan.METALL_WEMBLEY_INDEX).district, 'wembley');
  assert.equal(plan.stationExit(plan.BAKERLOO_BAKER_INDEX).district, 'baker');
});

test('westbound T4 service continues via Central and Hatton Cross without reversing the loop', () => {
  const west = ['Green Park','Hyde Park Corner','Knightsbridge','South Kensington','Gloucester Road',"Earl's Court",'Barons Court','Hammersmith','Acton Town','South Ealing','Northfields','Boston Manor','Osterley','Hounslow East','Hounslow Central','Hounslow West','Hatton Cross'];
  const central = 'Heathrow Terminals 2 & 3';
  assert.deepEqual(ride('piccadilly'), [...west,central,'Heathrow Terminal 5']);
  assert.deepEqual(ride('piccadillyT4'), [...west,'Heathrow Terminal 4',central,...west.toReversed()]);
  assert.deepEqual(ride('shuttle'), [central,'Heathrow Terminal 4']);
  assert.deepEqual(ride('heathrowExpress'), ['Paddington',central,'Heathrow Terminal 5']);
  assert.deepEqual(ride('tflRail'), [...ride('tflCentral'),'Heathrow Terminal 4']);
  assert.equal(plan.transferOptions('piccadilly',plan.HEATHROW_T23_INDEX).some(x=>x.lineId==='piccadillyT4'),false);
  assert.equal(plan.railFare('shuttle',plan.TFL_T4_INDEX,plan.TFL_T23_INDEX),'Free transfer');
  assert.equal(plan.railFare('piccadilly',plan.HEATHROW_T23_INDEX,plan.HEATHROW_T5_INDEX),'Tube fare');
});


test('no orphan platforms or arrivals-only options on departure boards', () => {
  plan.PLATFORM_NAMES.forEach((name,stop)=>{
    const lines=plan.linesAtStation(stop);
    assert.ok(lines.length && Number.isFinite(plan.stationS(stop)),name);
    const rows=plan.departuresAt(lines[0],stop);
    assert.ok(rows.length,name+' has no way home');
    for (const row of rows) {
      assert.notEqual(row.stop,row.next);
      assert.equal(plan.stationName(row.stop),name);
      assert.ok(!row.back || !row.line.oneWay);
    }
  });
});
