import {
  WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, BOND_INDEX, GREEN_PARK_INDEX,
  WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX,
  BERMONDSEY_INDEX, CANADA_WATER_INDEX, CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX,
  PLATFORM_NAMES
} from './railPlan.js';
import { MUSIC_CHANNELS } from './tubeAudio.js';
import { TUBE_EXCHANGES, dialogueVariants } from './npcChatter.js';

// Licensed TfL buskers stationed at major Jubilee interchanges and destinations.
export const BUSKERS = {
  [WEMBLEY_INDEX]: {
    name: 'Samir Patel', act: 'Acoustic Keys & Loops', instrument: 'keys', style: 'keys',
    s: -11, songTitle: 'Olympic Way Sunset',
    greeting: 'Warming up the platform for Wembley crowds.',
    tipReply: 'Cheers! Enjoy the walk down Olympic Way!'
  },
  [BAKER_INDEX]: {
    name: 'Clara Vance', act: 'Folk Fingerpicking', instrument: 'guitar', style: 'guitar',
    s: -11, songTitle: 'Marylebone Rain',
    greeting: 'Playing acoustic folk outside the 1863 vaults.',
    tipReply: 'Thank you kindly! Mind the gap on Platform 7!'
  },
  [GREEN_PARK_INDEX]: {
    name: 'Hannah Lind', act: 'Handpan & Harmonics', instrument: 'handpan', style: 'handpan',
    s: -11, songTitle: 'Autumn Leaves in St James',
    greeting: 'Meditative handpan echoing through the Jubilee concourse.',
    tipReply: 'Thanks so much — lovely acoustics down here!'
  },
  [WESTMINSTER_INDEX]: {
    name: 'Marcus Reid', act: 'Tenor Saxophone Jazz', instrument: 'sax', style: 'sax',
    s: -11, songTitle: 'Midnight by Big Ben',
    greeting: 'Echoing jazz across Westminster’s concrete struts.',
    tipReply: 'Much appreciated! Enjoy Parliament Square upstairs!'
  },
  [WATERLOO_INDEX]: {
    name: 'Elena Costa', act: 'Chamber Harp', instrument: 'harp', style: 'harp',
    s: -11, songTitle: 'Southbank Promenade',
    greeting: 'Shimmering harp for the Southbank commuters.',
    tipReply: 'Thank you! Have a brilliant evening by the river!'
  },
  [SOUTHWARK_INDEX]: {
    name: 'Toby Marsh', act: 'Acoustic Guitar', instrument: 'guitar', style: 'guitar',
    s: -11, songTitle: 'Blue Glass Blues',
    greeting: 'Acoustic ballads beneath Southwark’s blue glass.',
    tipReply: 'Nice one, thanks! Tate Modern’s just up the road!'
  },
  [LONDON_BRIDGE_INDEX]: {
    name: 'Nadia Osei', act: 'Vocal Beatbox Groove', instrument: 'beatbox', style: 'beatbox',
    s: -11, songTitle: 'Borough Market Groove',
    greeting: 'Human beatbox for the London Bridge rush.',
    tipReply: 'Thank you! Grab a coffee at Borough Market!'
  },
  [CANARY_WHARF_INDEX]: {
    name: 'Devon Brooks', act: 'Smooth Docklands Sax', instrument: 'sax', style: 'sax',
    s: -11, songTitle: 'Reuters Plaza After Five',
    greeting: 'Late-afternoon jazz under Norman Foster’s arches.',
    tipReply: 'Cheers! Watch the six clocks up in Reuters Plaza!'
  },
  [NORTH_GREENWICH_INDEX]: {
    name: 'Jules Mercer', act: 'Arena Warm-Up Keys', instrument: 'keys', style: 'keys',
    s: -11, songTitle: 'Peninsula Encore',
    greeting: 'Getting the North Greenwich crowd ready for The O₂!',
    tipReply: 'Legend! Have an unreal night at The O₂!'
  }
};

// Multi-voice overheard conversations used on platforms and carriages. Each
// exchange holds its own per-line clips; Tube passes the exchange to
// src/npcChatter.js for spatial playback and captions.
export const CONVERSATIONS = TUBE_EXCHANGES;
const dialogue = dialogueVariants(CONVERSATIONS);

export const POEMS = [
  {
    title: 'Silver Beneath the Thames',
    author: 'LDN19 Underground Anthology',
    lines: [
      'A rising chord of traction hums,',
      'past brick and iron, tile and glass;',
      'from Wembley’s arch to Greenwich drums,',
      'we count the rivers as we pass.'
    ]
  },
  {
    title: 'Cross-Platform at Finchley Road',
    author: 'LDN19 Underground Anthology',
    lines: [
      'Six paces wide between two speeds,',
      'magenta steel and Jubilee grey;',
      'the doors part wide for morning needs,',
      'and carry half North-West away.'
    ]
  },
  {
    title: 'Canary Wharf at Dusk',
    author: 'LDN19 Underground Anthology',
    lines: [
      'Curved ribs of glass catch autumn rain,',
      'six plaza clocks tick calm and bright;',
      'below the towers, train by train,',
      'the caverns glow with silver light.'
    ]
  },
  {
    title: '1863 Vaults',
    author: 'LDN19 Underground Anthology',
    lines: [
      'Warm yellow brick and crescent light,',
      'where steam once curled past Baker Street;',
      'still arched above the modern flight',
      'of London’s ceaseless, hurrying feet.'
    ]
  },
  {
    title: 'Peninsula Blue',
    author: 'LDN19 Underground Anthology',
    lines: [
      'Cobalt mosaic, angled steel,',
      'twelve golden masts against the sky;',
      'the bass begins before you feel',
      'the evening Thames breeze drifting by.'
    ]
  }
];

export const TRIVIA = [
  {
    q: 'In what year did the Jubilee Line Extension (Westminster to Stratford) open?',
    options: ['1979', '1999', '2006', '2012'],
    answer: 1,
    fact: 'The Jubilee Line Extension opened in stages throughout 1999, adding full-height platform edge doors from Westminster to North Greenwich.'
  },
  {
    q: 'Which architect designed the cathedral-like Canary Wharf Jubilee station?',
    options: ['Norman Foster', 'Charles Holden', 'John Fowler', 'Christopher Wren'],
    answer: 0,
    fact: 'Foster + Partners designed Canary Wharf station with sweeping glazed canopies and massive elliptical concrete columns.'
  },
  {
    q: 'Which station lets you step directly across one island between Jubilee and Metropolitan trains?',
    options: ['Bond Street', 'Finchley Road', 'Southwark', 'Canada Water'],
    answer: 1,
    fact: 'Finchley Road offers same-direction cross-platform interchange between local Jubilee and fast Metropolitan trains.'
  },
  {
    q: 'Which London landmark stands right outside North Greenwich station?',
    options: ['Wembley Stadium', 'Madame Tussauds', 'The O₂ Arena', 'Tower of London'],
    answer: 2,
    fact: 'North Greenwich serves Peninsula Square and The O₂, supported by twelve 100-metre yellow masts.'
  },
  {
    q: 'What year did the original Metropolitan Railway vaults at Baker Street (Platforms 5–6) open?',
    options: ['1863', '1890', '1906', '1932'],
    answer: 0,
    fact: 'John Fowler’s brick vaults opened on 10 January 1863 as part of the world’s first underground railway.'
  },
  {
    q: 'Which station on the Jubilee Line Extension is famous for its cobalt-blue tiles and angled V-columns?',
    options: ['Bermondsey', 'North Greenwich', 'Waterloo', 'London Bridge'],
    answer: 1,
    fact: 'Will Alsop’s North Greenwich station uses over 400,000 cobalt-blue mosaic tiles and dramatic tilted V-columns.'
  },
  {
    q: 'How many carriages make up a Metropolitan line S8 Stock train?',
    options: ['6 cars', '7 cars', '8 cars', '10 cars'],
    answer: 2,
    fact: 'Metropolitan S8 trains are 8-car open-gangway sub-surface trains, while Jubilee 1996 Stock trains have 7 cars.'
  },
  {
    q: 'Which feature first appeared on London Underground platforms on the Jubilee Line Extension?',
    options: ['Escalators', 'Platform edge doors', 'Oyster readers', 'Roundel signs'],
    answer: 1,
    fact: 'The 1999 JLE introduced full-height glazed platform edge doors from Westminster to North Greenwich.'
  },
  {
    q: 'Which major museum and gallery is a short riverside walk from Southwark station?',
    options: ['Tate Modern', 'Natural History Museum', 'British Museum', 'Science Museum'],
    answer: 0,
    fact: 'Southwark connects directly to Bankside, Tate Modern, and the Millennium Bridge.'
  },
  {
    q: 'What distinguishes the sound of Jubilee 1996 Stock trains as they accelerate?',
    options: ['Steam whistle', 'Stepped GTO traction inverter whine', 'Diesel rumble', 'Silent magnetic levitation'],
    answer: 1,
    fact: 'The 1996 Stock’s Alstom GTO thyristor traction inverters produce a distinctive stepped ascending pitch.'
  }
];

export function platformTicker(stop, met) {
  const busker = BUSKERS[stop];
  const base = [
    'GOOD SERVICE ON JUBILEE & METROPOLITAN LINES',
    'MIND THE GAP BETWEEN THE TRAIN AND THE PLATFORM',
    'LIVE AT THE O₂ TONIGHT · DIRECT VIA NORTH GREENWICH',
    'POEMS ON THE UNDERGROUND · READ IN EVERY CARRIAGE'
  ];
  if (busker) base.unshift(`LIVE BUSKER ON PLATFORM · ${busker.name.toUpperCase()} (${busker.act.toUpperCase()})`);
  if (stop === WESTMINSTER_INDEX) base.unshift('WAY OUT FOR PARLIAMENT SQUARE, BIG BEN & THAMES WALK');
  else if (stop === LONDON_BRIDGE_INDEX) base.unshift('WAY OUT FOR BOROUGH MARKET, THE SHARD & TOWER BRIDGE');
  else if (stop === CANARY_WHARF_INDEX) base.unshift('ESCALATORS TO REUTERS PLAZA, ONE CANADA SQUARE & B1 MALL');
  else if (stop === NORTH_GREENWICH_INDEX) base.unshift('EXIT FOR THE O₂ ARENA & PENINSULA SQUARE · ALL CHANGE');
  else if (stop === FINCHLEY) base.unshift('CROSS-PLATFORM INTERCHANGE · JUBILEE & METROPOLITAN');
  else if (stop === BAKER_INDEX) base.unshift('PLATFORMS 5–6 · 1863 HERITAGE VAULTS · REGENT’S PARK');
  else if (met) base.unshift('METROPOLITAN LINE S8 · FAST SERVICE VIA FINCHLEY ROAD');
  return base;
}

export class TubeLife {
  constructor() {
    this.channelIndex = 0; // 'live'
    this.poemIndex = 0;
    this.triviaIndex = 0;
    this.triviaScore = 0;
    this.triviaAnswered = 0;
    this.lastAnswer = null;
    this.tipsGiven = 0;
    this.currentChat = null;
    this.chatTimer = 0;
    this.nextChatIn = 3.5;
    this.chatHistory = [];
    this.panelOpen = false;
    this.activeTab = 'audio';
    this.heard = new Set();
  }

  get channel() {
    return MUSIC_CHANNELS[this.channelIndex];
  }

  setChannel(id) {
    const idx = MUSIC_CHANNELS.findIndex(c => c.id === id);
    if (idx >= 0) this.channelIndex = idx;
    return this.channel;
  }

  cycleChannel() {
    this.channelIndex = (this.channelIndex + 1) % MUSIC_CHANNELS.length;
    return this.channel;
  }

  buskerAt(stop, met, matchDay) {
    if (stop === WEMBLEY_INDEX && !matchDay && met) return null;
    return BUSKERS[stop] || null;
  }

  pickConversation(stop, mode = 'platform') {
    const train = mode === 'ride' || mode === 'arrived';
    const local = dialogue.filter(c => c.zone === 'platform' && c.stops?.includes(stop));
    const carriage = dialogue.filter(c => c.zone === 'train');
    const pool = !train && local.length ? local : carriage;
    const eligible = pool.filter(c => !this.heard.has(c.id));
    if (!eligible.length) for (const c of pool) this.heard.delete(c.id);
    const item = (eligible.length ? eligible : pool)[0];
    if (item) this.heard.add(item.id);
    return item;
  }

  triggerConversation(stop, { mode = 'platform', speak = false } = {}) {
    const item = this.pickConversation(stop, mode);
    if (!item) return null;
    const where = mode === 'ride' || mode === 'arrived' ? 'On board' : PLATFORM_NAMES[stop];
    const speaker = item.lines.map(line => line.speaker).join(' & ');
    const text = item.lines.map(line => line.text).join(' ');
    this.currentChat = {
      speaker,
      where,
      text,
      exchange: item,
      clip: speak ? item.lines[0]?.clip || null : null
    };
    this.chatTimer = 7.5;
    this.nextChatIn = 30 + Math.random() * 30;
    this.chatHistory.unshift({ speaker, where, text });
    if (this.chatHistory.length > 6) this.chatHistory.pop();
    return this.currentChat;
  }

  tipBusker(stop) {
    const busker = BUSKERS[stop];
    if (!busker) return null;
    this.tipsGiven++;
    this.currentChat = {
      speaker: `${busker.name} · Busker`,
      where: PLATFORM_NAMES[stop],
      text: `“${busker.tipReply}”`,
      clip: null
    };
    this.chatTimer = 6.5;
    this.chatHistory.unshift({ speaker: this.currentChat.speaker, where: PLATFORM_NAMES[stop], text: this.currentChat.text });
    if (this.chatHistory.length > 6) this.chatHistory.pop();
    return busker;
  }

  answerTrivia(choiceIndex) {
    const item = TRIVIA[this.triviaIndex];
    const correct = choiceIndex === item.answer;
    this.triviaAnswered++;
    if (correct) this.triviaScore++;
    this.lastAnswer = { choiceIndex, correct, fact: item.fact };
    return this.lastAnswer;
  }

  nextTrivia() {
    this.triviaIndex = (this.triviaIndex + 1) % TRIVIA.length;
    this.lastAnswer = null;
    return TRIVIA[this.triviaIndex];
  }

  nextPoem() {
    this.poemIndex = (this.poemIndex + 1) % POEMS.length;
    return POEMS[this.poemIndex];
  }

  tick(dt, stop, mode, canSpawn = true) {
    let spawned = null;
    if (this.chatTimer > 0) {
      this.chatTimer = Math.max(0, this.chatTimer - dt);
      if (this.chatTimer === 0) this.currentChat = null;
    } else if (canSpawn && (mode === 'platform' || mode === 'ride' || mode === 'arrived')) {
      this.nextChatIn -= dt;
      if (this.nextChatIn <= 0) {
        spawned = this.triggerConversation(stop, { mode, speak: true });
      }
    }
    return spawned;
  }
}
