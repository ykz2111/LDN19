// Multi-voice NPC conversations and busker replies. Exchanges are short
// multi-turn scenes with a separate clip per line. Playback is spatial, ducks
// radio/music by 8 dB while a conversation runs, and publishes one caption per
// line through the HUD toast callback.
//
// Conversations are keyed to location (tube stop, world zone, anchor point)
// so the same exchange never plays in two different places, and each location
// carries several variants so a revisit does not repeat the same chat.

import { soundGraph, duckBus, onPAState } from './sounds.js';
import {
  WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, BOND_INDEX, GREEN_PARK_INDEX,
  WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX,
  CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX,
} from './railPlan.js';

const line = (speaker, text, file) => ({ speaker, text, clip: `assets/audio/npc/${file}.mp3` });

// ---------------------------------------------------------------- Tube
// Each exchange is anchored to a stop (or a train), so the conversation heard
// on the Wembley platform differs from the one heard on the carriage.

export const TUBE_EXCHANGES = [
  {
    id: 'wembley-platform', area: 'tube', stops: [WEMBLEY_INDEX], zone: 'platform',
    lines: [
      line('Maya', '“Heading back to Felda or Raffles? I’m grabbing dinner at BOXPARK before the rain hits.”', 'tube/wembley-platform-01'),
      line('Jonah', '“Good plan. I’ll drop my bag and meet you by the food hall in ten.”', 'tube/wembley-platform-02'),
    ],
  },
  {
    id: 'wembley-platform-b', area: 'tube', stops: [WEMBLEY_INDEX], zone: 'platform',
    lines: [
      line('Maya', '“The arch is lit up already. It must be match day.”', 'tube/wembley-platform-01'),
      line('Jonah', '“I’ll grab a programme on the concourse before we head up.”', 'tube/wembley-platform-02'),
    ],
  },
  {
    id: 'wembley-carriage', area: 'tube', stops: null, zone: 'train',
    lines: [
      line('Callum', '“Took the Metropolitan up to Wembley Park. You can already see the stadium arch lit up.”', 'tube/wembley-carriage-01'),
      line('Priya', '“It looks brilliant from this side. I hope the match is a good one.”', 'tube/wembley-carriage-02'),
    ],
  },
  {
    id: 'wembley-carriage-b', area: 'tube', stops: null, zone: 'train',
    lines: [
      line('Callum', '“Last train out of Wembley after the show. It’s properly quiet now.”', 'tube/wembley-carriage-01'),
      line('Priya', '“I’ll take quiet after ninety minutes of chanting any day.”', 'tube/wembley-carriage-02'),
    ],
  },
  {
    id: 'finchley-road', area: 'tube', stops: [FINCHLEY], zone: 'platform',
    lines: [
      line('Daniel', '“Cross-platform interchange at Finchley Road. The fast Metropolitan is right across the island.”', 'tube/finchley-road-01'),
      line('Ruth', '“Perfect. That saves me five minutes before the studio crit.”', 'tube/finchley-road-02'),
    ],
  },
  {
    id: 'finchley-road-b', area: 'tube', stops: [FINCHLEY], zone: 'platform',
    lines: [
      line('Daniel', '“Bakerloo north or Metropolitan fast — pick your poison.”', 'tube/finchley-road-01'),
      line('Ruth', '“Fast it is. I’m already late for the studio.”', 'tube/finchley-road-02'),
    ],
  },
  {
    id: 'baker-street', area: 'tube', stops: [BAKER_INDEX], zone: 'platform',
    lines: [
      line('Priya', '“Studio crit ran late at thirty-five Marylebone Road. Did you catch the show in Ambika P three?”', 'tube/baker-street-01'),
      line('Arthur', '“Not yet. I’ll pop over after a look at the eighteen sixty-three vaults on platforms five and six.”', 'tube/baker-street-02'),
    ],
  },
  {
    id: 'baker-street-b', area: 'tube', stops: [BAKER_INDEX], zone: 'platform',
    lines: [
      line('Priya', '“Marylebone Road at rush hour. Never again.”', 'tube/baker-street-01'),
      line('Arthur', '“Meet me at the vaults instead. Quieter, and the acoustics are proper.”', 'tube/baker-street-02'),
    ],
  },
  {
    id: 'bond-street', area: 'tube', stops: [BOND_INDEX], zone: 'platform',
    lines: [
      line('Sloe', '“Bond Street to Oxford Street in one stop. Are we looking for the exhibition first?”', 'tube/bond-street-01'),
      line('Nina', '“Coffee first. Then the exhibition, then the shops.”', 'tube/bond-street-02'),
    ],
  },
  {
    id: 'bond-street-b', area: 'tube', stops: [BOND_INDEX], zone: 'platform',
    lines: [
      line('Sloe', '“Oxford Street is rammed. I’m cutting through the arcades.”', 'tube/bond-street-01'),
      line('Nina', "“Meet you at the top of the escalator. Don't get lost.”", 'tube/bond-street-02'),
    ],
  },
  {
    id: 'westminster', area: 'tube', stops: [WESTMINSTER_INDEX], zone: 'platform',
    lines: [
      line('Evan', '“Wait until you see Westminster station. Giant concrete beams, and Big Ben straight outside.”', 'tube/westminster-01'),
      line('Mira', '“We’re crossing the bridge and walking all the way to Tower Bridge after this.”', 'tube/westminster-02'),
    ],
  },
  {
    id: 'westminster-b', area: 'tube', stops: [WESTMINSTER_INDEX], zone: 'platform',
    lines: [
      line('Evan', '“The Jubilee line platforms are the deepest on the network.”', 'tube/westminster-01'),
      line('Mira', '“I’ll take the escalator. Stairs are for tourists.”', 'tube/westminster-02'),
    ],
  },
  {
    id: 'waterloo', area: 'tube', stops: [WATERLOO_INDEX], zone: 'platform',
    lines: [
      line('Clara', '“Exit at Waterloo for the Southbank Book Market. The stalls are right under the bridge.”', 'tube/waterloo-01'),
      line('Theo', '“Then Tate Modern after? I’ve wanted to see the gallery all week.”', 'tube/waterloo-02'),
    ],
  },
  {
    id: 'waterloo-b', area: 'tube', stops: [WATERLOO_INDEX], zone: 'platform',
    lines: [
      line('Clara', '“I always get turned around in Waterloo. Follow the signs for the Southbank.”', 'tube/waterloo-01'),
      line('Theo', '“Tate Modern’s on the other side. We’ll cross by the river.”', 'tube/waterloo-02'),
    ],
  },
  {
    id: 'london-bridge', area: 'tube', stops: [LONDON_BRIDGE_INDEX], zone: 'platform',
    lines: [
      line('Sofia', '“I picked up warm sourdough and spiced cider at Borough Market right outside London Bridge.”', 'tube/london-bridge-01'),
      line('Ben', '“Look straight up when you leave. The Shard disappears into the cloud.”', 'tube/london-bridge-02'),
    ],
  },
  {
    id: 'london-bridge-b', area: 'tube', stops: [LONDON_BRIDGE_INDEX], zone: 'platform',
    lines: [
      line('Sofia', '“Borough Market closes at five. We should have come earlier.”', 'tube/london-bridge-01'),
      line('Ben', '“The Shard’s still open. Drinks with a view instead.”', 'tube/london-bridge-02'),
    ],
  },
  {
    id: 'canary-wharf', area: 'tube', stops: [CANARY_WHARF_INDEX], zone: 'platform',
    lines: [
      line('Owen', '“Canary Wharf station still feels like a glass and concrete spaceship every morning.”', 'tube/canary-wharf-01'),
      line('Meera', '“Take the escalators straight up to Reuters Plaza, or cut through Jubilee Place if it rains.”', 'tube/canary-wharf-02'),
    ],
  },
  {
    id: 'canary-wharf-b', area: 'tube', stops: [CANARY_WHARF_INDEX], zone: 'platform',
    lines: [
      line('Owen', '“Six clocks in Reuters Plaza and never two the same time.”', 'tube/canary-wharf-01'),
      line('Meera', '“I set my watch by the DLR arrival board instead.”', 'tube/canary-wharf-02'),
    ],
  },
  {
    id: 'north-greenwich', area: 'tube', stops: [NORTH_GREENWICH_INDEX], zone: 'platform',
    lines: [
      line('Luca', '“Blue mosaic tiles mean we’ve made it to North Greenwich. Doors at The O two open soon.”', 'tube/north-greenwich-01'),
      line('Amber', '“Two huge venues on one silver line. I love how quick the Jubilee is.”', 'tube/north-greenwich-02'),
    ],
  },
  {
    id: 'north-greenwich-b', area: 'tube', stops: [NORTH_GREENWICH_INDEX], zone: 'platform',
    lines: [
      line('Luca', '“The Emirates Air Line’s just over the water if you want a view.”', 'tube/north-greenwich-01'),
      line('Amber', '“I’m saving my legs for the venue. Jubilee straight up.”', 'tube/north-greenwich-02'),
    ],
  },
];

// ---------------------------------------------------------------- World
// World exchanges are keyed to zone and (optionally) an anchor point, so a
// chat in the park is never the same as one in the station hall or the outlet.

export const WORLD_EXCHANGES = [
  {
    id: 'olympic-arena', area: 'world', zones: ['street', 'arena'],
    anchors: [{ x: -4, s: 246, radius: 12 }, { x: 222, s: 562, radius: 12 }],
    lines: [
      line('Mum', '“The stadium arch is huge today. Keep together on Olympic Way.”', 'world/olympic-arena-01'),
      line('Dad', '“Arena Square is just ahead. We’ll grab a photo by the OVO Arena before the show.”', 'world/olympic-arena-02'),
      line('Lily', '“And then we can walk down to the designer outlet after lunch.”', 'world/olympic-arena-03'),
    ],
  },
  {
    id: 'olympic-arena-b', area: 'world', zones: ['street', 'arena'],
    anchors: [{ x: -4, s: 246, radius: 12 }, { x: 222, s: 562, radius: 12 }],
    lines: [
      line('Mum', '“Look up — the arch is lit in team colours tonight.”', 'world/olympic-arena-01'),
      line('Dad', '“We’ll meet by the OVO Arena after the match, same spot as last time.”', 'world/olympic-arena-02'),
      line('Lily', '“Can we get chips at the outlet on the way back?”', 'world/olympic-arena-03'),
    ],
  },
  {
    id: 'boxpark', area: 'world', zones: ['boxpark'], anchor: null, when: { evening: true },
    lines: [
      line('Rhys', '“BOXPARK Radio is playing again. The food hall is packed tonight.”', 'world/boxpark-01'),
      line('Zara', '“I’ve got the table by the window. Order the halloumi wrap, trust me.”', 'world/boxpark-02'),
    ],
  },
  {
    id: 'boxpark-b', area: 'world', zones: ['boxpark'], anchor: null, when: { evening: true },
    lines: [
      line('Rhys', '“They’ve got a new stall on the left — Korean fried chicken.”', 'world/boxpark-01'),
      line('Zara', '“Save me a seat. I’m on my way with drinks.”', 'world/boxpark-02'),
    ],
  },
  {
    id: 'market', area: 'world', zones: ['market'], anchor: null, when: { evening: false },
    lines: [
      line('Trader', '“Fresh bread, still warm. Last few loaves of the afternoon.”', 'world/market-01'),
      line('Customer', '“I’ll take one, and a slice of the lemon cake as well, please.”', 'world/market-02'),
    ],
  },
  {
    id: 'market-b', area: 'world', zones: ['market'], anchor: null, when: { evening: false },
    lines: [
      line('Trader', '“Try the spiced apple loaf — it came out ten minutes ago.”', 'world/market-01'),
      line('Customer', '“One of those, and whatever cake is going.”', 'world/market-02'),
    ],
  },
  {
    id: 'student-halls', area: 'world', zones: ['street', 'hall'],
    anchors: [{ x: -139.7, s: 155, radius: 12 }, { x: -113.3, s: 225, radius: 12 }],
    lines: [
      line('Ava', '“Laundry room queue at Felda is ridiculous today. I’m waiting for the six o’clock slot.”', 'world/student-halls-01'),
      line('Noah', '“Come to the Scape common room instead. LDN nineteen Student Radio is on and there’s space.”', 'world/student-halls-02'),
      line('Ella', '“Bring snacks. I’ve got a deadline and absolutely no intention of finishing it tonight.”', 'world/student-halls-03'),
    ],
  },
  {
    id: 'student-halls-b', area: 'world', zones: ['street', 'hall'],
    anchors: [{ x: -139.7, s: 155, radius: 12 }, { x: -113.3, s: 225, radius: 12 }],
    lines: [
      line('Ava', '“Someone left their washing in the dryer again. Felda life.”', 'world/student-halls-01'),
      line('Noah', '“Common room’s free. Student Radio’s playing and there’s a sofa.”', 'world/student-halls-02'),
      line('Ella', '“I’m not leaving until this essay is done. Pass the snacks.”', 'world/student-halls-03'),
    ],
  },
  {
    id: 'outlet', area: 'world', zones: ['outlet'], anchor: null,
    lines: [
      line('Grace', '“Designer Outlet Radio always makes me spend more than I planned.”', 'world/outlet-01'),
      line('Sam', '“Look, the blue coat is half price. That counts as saving money.”', 'world/outlet-02'),
    ],
  },
  {
    id: 'outlet-b', area: 'world', zones: ['outlet'], anchor: null,
    lines: [
      line('Grace', '“I came in for socks and I’m leaving with a coat. Again.”', 'world/outlet-01'),
      line('Sam', '“Half price is half price. That’s basic maths.”', 'world/outlet-02'),
    ],
  },
  {
    id: 'thames-walk', area: 'world', zones: ['thames'], anchor: null, when: { evening: false, dry: true },
    lines: [
      line('Tourist', '“Hold still by the railing. I want the river and Big Ben in the same photo.”', 'world/thames-walk-01'),
      line('Jogger', '“Lovely morning for it. The gulls are out and the boat is coming under the bridge.”', 'world/thames-walk-02'),
    ],
  },
  {
    id: 'thames-walk-b', area: 'world', zones: ['thames'], anchor: null, when: { evening: false, dry: true },
    lines: [
      line('Tourist', '“Can you get the dome in the shot too? Just the edge of it.”', 'world/thames-walk-01'),
      line('Jogger', '“The river bus is early today. I’ll wave as it passes.”', 'world/thames-walk-02'),
    ],
  },
  {
    id: 'regents-park', area: 'world', zones: ['park'], anchor: null, when: { evening: false },
    lines: [
      line('Dog walker', '“The lake is just beyond the trees. The ducks have been very vocal this morning.”', 'world/regents-park-01'),
      line('Local', '“It’s peaceful here after the Marylebone Road traffic. Listen to those birds.”', 'world/regents-park-02'),
    ],
  },
  {
    id: 'regents-park-b', area: 'world', zones: ['park'], anchor: null, when: { evening: false },
    lines: [
      line('Dog walker', '“She’s chasing the gulls again. Not much lake left in winter.”', 'world/regents-park-01'),
      line('Local', '“Still, it’s green. That’s what counts after a week at a desk.”', 'world/regents-park-02'),
    ],
  },
  {
    id: 'canary-wharf-realm', area: 'world', zones: ['wharf', 'wharf-mall'], anchor: null,
    lines: [
      line('Analyst', '“Meeting in One Canada Square at nine. The wind between these towers is brutal today.”', 'world/canary-wharf-realm-01'),
      line('Colleague', '“Cut through Jubilee Place. It’s warm, and the coffee place on the lower level opens early.”', 'world/canary-wharf-realm-02'),
    ],
  },
  {
    id: 'canary-wharf-realm-b', area: 'world', zones: ['wharf', 'wharf-mall'], anchor: null,
    lines: [
      line('Analyst', '“The Jubilee Place food court does a decent breakfast roll.”', 'world/canary-wharf-realm-01'),
      line('Colleague', '“I’ll meet you at the lower-level coffee place before the meeting.”', 'world/canary-wharf-realm-02'),
    ],
  },
  {
    id: 'novotel-lobby', area: 'world', zones: ['hotel'], anchor: null, when: { evening: true },
    lines: [
      line('Guest', '“Is Chill FM always on in the Novotel lobby? It’s a lovely way to arrive in Wembley.”', 'world/novotel-lobby-01'),
      line('Receptionist', '“Every evening. If you’re heading to the arena, Olympic Way is a two-minute walk.”', 'world/novotel-lobby-02'),
    ],
  },
  {
    id: 'novotel-lobby-b', area: 'world', zones: ['hotel'], anchor: null, when: { evening: true },
    lines: [
      line('Guest', '“Check-in was fast. The room’s overlooking Olympic Way.”', 'world/novotel-lobby-01'),
      line('Receptionist', '“Arena events start at seven. Olympic Way’s two minutes out the door.”', 'world/novotel-lobby-02'),
    ],
  },
  {
    id: 'station-hall', area: 'world', zones: ['station'], anchor: null, when: { dry: true },
    lines: [
      line('Commuter', '“Wembley Park Travel Radio says drizzle later. Did you bring a coat?”', 'world/station-hall-01'),
      line('Visitor', '“No, but I’ve got a ticket to The O two. I’ll risk it and take the Jubilee.”', 'world/station-hall-02'),
    ],
  },
  {
    id: 'station-hall-b', area: 'world', zones: ['station'], anchor: null, when: { dry: true },
    lines: [
      line('Commuter', '“The Jubilee’s running well this evening. No delays on the board.”', 'world/station-hall-01'),
      line('Visitor', '“Good. I’m headed to The O two and I don’t want to miss the support act.”', 'world/station-hall-02'),
    ],
  },
  {
    id: 'campus-foyer', area: 'world', zones: ['student'], anchor: null,
    lines: [
      line('Student', '“The crit is upstairs in the architecture studio. Did you see the Ambika P three show yet?”', 'world/campus-foyer-01'),
      line('Tutor', '“Take the rear lift to the fourth floor. Bring your sketchbook and be ready to talk.”', 'world/campus-foyer-02'),
    ],
  },
  {
    id: 'campus-foyer-b', area: 'world', zones: ['student'], anchor: null,
    lines: [
      line('Student', '“Ambika P three’s open until six. I’m going between crits.”', 'world/campus-foyer-01'),
      line('Tutor', '“Fourth floor, rear lift. Don’t be late — the panel’s waiting.”', 'world/campus-foyer-02'),
    ],
  },
  {
    id: 'stadium', area: 'world', zones: ['stadium', 'pitch'], anchor: null,
    lines: [
      line('Supporter', '“Listen to that crowd. Wembley is absolutely rocking today.”', 'world/stadium-01'),
      line('Steward', '“Keep moving along the podium, please. Spanish Steps are just to the right.”', 'world/stadium-02'),
    ],
  },
  {
    id: 'stadium-b', area: 'world', zones: ['stadium', 'pitch'], anchor: null,
    lines: [
      line('Supporter', '“That was a brilliant goal. You could hear it from the concourse.”', 'world/stadium-01'),
      line('Steward', '“Please keep to the right towards Spanish Steps. No stopping on the podium.”', 'world/stadium-02'),
    ],
  },
  {
    id: 'o2-arena', area: 'world', zones: ['o2'], anchor: null, when: { evening: true },
    lines: [
      line('Concertgoer', '“The O two looks incredible all lit up. Our seats are on the upper level.”', 'world/o2-arena-01'),
      line('Friend', '“Let’s grab a drink on Entertainment Avenue before the support act starts.”', 'world/o2-arena-02'),
    ],
  },
  {
    id: 'o2-arena-b', area: 'world', zones: ['o2'], anchor: null, when: { evening: true },
    lines: [
      line('Concertgoer', '“Upper level seats — we can see the whole rig from here.”', 'world/o2-arena-01'),
      line('Friend', '“Entertainment Avenue first. One drink before the doors open.”', 'world/o2-arena-02'),
    ],
  },
];

export const NPC_EXCHANGES = [...TUBE_EXCHANGES, ...WORLD_EXCHANGES];

export const BUSKER_REPLY_BY_STOP = {
  [WEMBLEY_INDEX]: { key: 'wembley', speaker: 'Samir Patel · Busker', text: 'Cheers! Enjoy the walk down Olympic Way!' },
  [BAKER_INDEX]: { key: 'baker', speaker: 'Clara Vance · Busker', text: 'Thank you kindly! Mind the gap on Platform seven!' },
  [GREEN_PARK_INDEX]: { key: 'green-park', speaker: 'Hannah Lind · Busker', text: 'Thanks so much. Lovely acoustics down here!' },
  [WESTMINSTER_INDEX]: { key: 'westminster', speaker: 'Marcus Reid · Busker', text: 'Much appreciated! Enjoy Parliament Square upstairs!' },
  [WATERLOO_INDEX]: { key: 'waterloo', speaker: 'Elena Costa · Busker', text: 'Thank you! Have a brilliant evening by the river!' },
  [SOUTHWARK_INDEX]: { key: 'southwark', speaker: 'Toby Marsh · Busker', text: 'Nice one, thanks! Tate Modern is just up the road!' },
  [LONDON_BRIDGE_INDEX]: { key: 'london-bridge', speaker: 'Nadia Osei · Busker', text: 'Thank you! Grab a coffee at Borough Market!' },
  [CANARY_WHARF_INDEX]: { key: 'canary-wharf', speaker: 'Devon Brooks · Busker', text: 'Cheers! Watch the six clocks up in Reuters Plaza!' },
  [NORTH_GREENWICH_INDEX]: { key: 'north-greenwich', speaker: 'Jules Mercer · Busker', text: 'Legend! Have an unreal night at The O two!' },
};

let activeChatter = null;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const RECENT_EXCHANGE_SECONDS = 150;
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
function fitsConditions(exchange, context) {
  const when = exchange.when;
  if (!when) return true;
  if (when.evening !== undefined && !!context.evening !== when.evening) return false;
  if (when.dry && (context.weather?.wet || context.weather?.snow)) return false;
  return true;
}

export class NpcChatter {
  constructor({ camera = null, onCaption, onClear, seed = 20191105 } = {}) {
    this.camera = camera;
    this.onCaption = onCaption;
    this.onClear = onClear;
    this.random = seededRandom(seed);
    this.cooldown = 6;
    this.used = new Set();
    this.elapsed = 0;
    this.recent = new Map();
    // Per-location memory: stops the same exchange dominating one area.
    this.locationSeen = new Map();
    this.run = null;
    this.captionVisible = false;
    this.paActive = false;
    this.unsubscribe = onPAState(active => {
      this.paActive = active;
      if (active) this.stop();
    });
    activeChatter = this;
  }

  get playing() { return !!this.run; }
  get blocked() { return this.paActive || !soundGraph(); }

  dispose() {
    this.stop();
    this.unsubscribe();
    if (activeChatter === this) activeChatter = null;
  }

  update(dt, ctx = {}) {
    const blocked = ctx.sleeping || ctx.menuOpen || globalThis.document?.hidden;
    const run = this.run;
    if (blocked || (run?.area === 'world' && (ctx.disableWorld || run.place !== ctx.place ||
      (this.camera && distance(this.camera.position, run.position) > 16)))) this.stop();
    if (blocked) return;
    this.elapsed += Math.max(0, dt);
    for (const [id, playedAt] of this.recent) {
      if (this.elapsed - playedAt > RECENT_EXCHANGE_SECONDS) this.recent.delete(id);
    }
    // Forget location history older than the recent window so a location can
    // recycle its variants after a decent gap.
    const locationKey = ctx.place ?? ctx.zone ?? 'unknown';
    for (const [key, info] of this.locationSeen) {
      if (this.elapsed - info.at > RECENT_EXCHANGE_SECONDS) this.locationSeen.delete(key);
    }
    this.advance();
    if (ctx.disableWorld || this.playing || this.blocked) return;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown > 0) return;
    const near = ctx.nearby?.[0];
    const camera = this.camera?.position;
    const source = near ? { x: near.x, y: near.y, z: -near.s } : ctx.anchor;
    const candidates = [];
    for (const exchange of WORLD_EXCHANGES) {
      if (!exchange.zones.includes(ctx.zone) || !fitsConditions(exchange, ctx)) continue;
      const anchor = (exchange.anchors || (exchange.anchor ? [exchange.anchor] : [])).find(a =>
        Math.hypot(ctx.x - a.x, ctx.s - a.s) <= a.radius);
      if ((exchange.anchors || exchange.anchor) && !anchor && !ctx.anchor) continue;
      const position = source || (anchor && { x: anchor.x, y: (ctx.y ?? 0) + 1.55, z: -anchor.s });
      if (position && (!camera || distance(camera, position) <= 12)) candidates.push({ exchange, position });
    }
    if (!candidates.length) return;
    const fresh = candidates.filter(({ exchange }) => !this.recent.has(exchange.id));
    if (!fresh.length) { this.cooldown = 3; return; }
    // Prefer exchanges not yet heard at this location, so the same place does
    // not keep repeating the same conversation.
    const seenHere = this.locationSeen.get(locationKey) ?? new Set();
    const unfoundHere = fresh.filter(({ exchange }) => !seenHere.has(exchange.id));
    const poolSource = unfoundHere.length ? unfoundHere : fresh;
    let pool = poolSource.filter(({ exchange }) => !this.used.has(exchange.id));
    if (!pool.length) { this.used.clear(); pool = poolSource; }
    const { exchange, position } = pool[Math.floor(this.random() * pool.length)];
    if (this.playExchange(exchange, { position, place: ctx.place })) {
      this.used.add(exchange.id);
      this.recent.set(exchange.id, this.elapsed);
      if (!seenHere.has(exchange.id)) seenHere.add(exchange.id);
      this.locationSeen.set(locationKey, seenHere);
      this.cooldown = 30 + this.random() * 30;
    }
  }

  playExchange(exchange, { position, place, delay = 0, moving = null } = {}) {
    const graph = soundGraph();
    if (this.paActive || !graph || !position || !exchange?.lines?.length) return false;
    this.stop();
    const run = this.run = { graph, position, place, moving, area: exchange.area, exchangeId: exchange.id,
      lines: exchange.lines, index: 0, next: Infinity, buffers: null, voice: null };
    void Promise.all(run.lines.map(entry => graph.loadBuffer(entry.clip))).then(buffers => {
      if (this.run !== run) return;
      run.buffers = buffers;
      run.next = graph.audio.currentTime + delay;
      this.advance();
    });
    return true;
  }

  advance() {
    const run = this.run;
    if (!run?.buffers || run.graph.audio.state !== 'running') return;
    if (run.moving) {
      run.position = run.moving();
      run.voice?.update({ position: run.position });
    }
    const now = run.graph.audio.currentTime;
    if (now < run.next) return;
    if (run.index >= run.lines.length) { this.stop(false); return; }
    const entry = run.lines[run.index];
    const buffer = run.buffers[run.index++];
    const duration = buffer?.duration ?? 4.2;
    if (buffer) {
      for (const bus of ['music', 'radio']) duckBus(bus, .4, 'npc');
      const mouth = run.index % 2 ? -.42 : .42;
      run.voice = run.graph.playBuffer(buffer, { bus: 'voice', volume: .92,
        position: { x: run.position.x + mouth, y: (run.position.y || 1.5), z: run.position.z, range: 12, voice: true },
        fadeIn: .03 });
    }
    this.captionVisible = true;
    this.onCaption?.({ speaker: entry.speaker, text: entry.text,
      kicker: run.area === 'tube' ? 'Overheard on the Underground' : null,
      duration: 1000 * Math.max(4.2, duration + .25) });
    run.next = now + duration + .32;
  }

  stop(clear = true) {
    const run = this.run;
    if (run) {
      this.run = null;
      run.voice?.stop(.07);
      for (const bus of ['music', 'radio']) duckBus(bus, 1, 'npc');
    }
    if (clear && this.captionVisible) {
      this.captionVisible = false;
      this.onClear?.();
    }
  }
}

export function playBuskerReply(stop, position) {
  const entry = BUSKER_REPLY_BY_STOP[stop];
  if (!entry) return false;
  return activeChatter?.playExchange({ area: 'tube', lines: [line(entry.speaker, `“${entry.text}”`, `buskers/${entry.key}`)] }, { position, delay: .16 }) ?? false;
}

export function stopNpcChatter(area) {
  if (!area || activeChatter?.run?.area === area) activeChatter?.stop();
}
