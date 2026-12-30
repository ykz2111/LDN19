import { InterchangeRun } from './interchange.js';
import { BAKER_ENTRIES, bakerStreetAt, nearBakerEntry } from './bakerPlan.js';
import { atWharf } from './wharfPlan.js';
import { riverside, point as riverPoint } from './thamesPlan.js';
import { addText, addButton, setDirectoryOpen } from './hud.js';
import { registerIcons } from './icons.js';
import { announcement, announcementCaption } from './announcements.js';
import { traction, soundUnlock, playPA, silencePA, sound, soundFootstep, soundLoop, soundStop } from './sounds.js';
import { buildWorld } from './railway.js';
import { passengerGroup } from './railPassengers.js';
import { buildCar } from './rollingStock.js';
import { TubeLife, BUSKERS, POEMS, TRIVIA } from './tubeLife.js';
import {
  MUSIC_CHANNELS, updateTubeAudio, playBuskerTip, silenceTubeAudio
} from './tubeAudio.js';
import {
  JUB_STOPS, WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, WESTMINSTER_INDEX,
  WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX, CANARY_WHARF_INDEX,
  NORTH_GREENWICH_INDEX, JLE_START, STATION_META,
  serviceTerminus, serviceContains, isInterchange, isJleStation,
  directionLabel, stationExit, nextStop, legSeconds, stationS,
  islandX, trackX, platform, PITCH, DOORS
} from './railPlan.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const keys = ['KeyT', 'KeyC', 'KeyX', 'KeyH'];
const doorway = DOORS[2];
const riding = p => p.bicycle?.mounted || p.scooters?.mounted || p.traffic?.mounted;

const THAMES_PORTALS = [
  { stop: WESTMINSTER_INDEX, ...riverPoint([-55, -8]), radius: 16, exitYaw: -0.41 },
  { stop: WATERLOO_INDEX, ...riverPoint([415, -290]), radius: 14, exitYaw: 2.08 },
  { stop: SOUTHWARK_INDEX, ...riverPoint([1790, -910]), radius: 14, exitYaw: 0 },
  { stop: LONDON_BRIDGE_INDEX, ...riverPoint([2810, -818]), radius: 16, exitYaw: Math.PI }
];

export function nearbyStation(p) {
  if (p.interiors?.active) {
    if (p.interiors.activeId === 'greenwich' && p.interiors.s <= 18) return NORTH_GREENWICH_INDEX;
    return null;
  }
  if (nearBakerEntry(p.x, p.s)) return BAKER_INDEX;
  if (atWharf(p.s)) {
    if (p.y < -4 && Math.hypot(p.x, p.s - 4050) < 6) return CANARY_WHARF_INDEX;
    if (p.y >= -1 && Math.hypot(p.x, p.s - 4073) < 6) return CANARY_WHARF_INDEX;
    return null;
  }
  if (riverside(p.x, p.s) && !p.upperBridge) {
    for (const portal of THAMES_PORTALS) {
      if (Math.hypot(p.x - portal.x, p.s - portal.s) < portal.radius) return portal.stop;
    }
    return null;
  }
  if (!bakerStreetAt(p.x, p.s) && p.s <= 7 && Math.abs(p.x) <= 28) return WEMBLEY_INDEX;
  return null;
}

export class Tube {
  constructor(p, on) {
    this.p = p;
    this.street = p.root.children.filter(o => !o.isLight && o.geometry?.type !== 'SphereGeometry');
    this.mode = 'street';
    this.stop = WEMBLEY_INDEX;
    this.back = this.met = false;
    this.life = new TubeLife();
    this.paCaption = '';
    this.paCaptionTimer = 0;
    this.railJointClock = 0;

    const icons = ['train-front', 'arrow-left-right', 'log-out', 'landmark', 'headphones', 'music', 'x'];
    registerIcons(icons);
    this.info = addText('');
    this.info.classList.add('tube-info');
    this.run = new InterchangeRun();
    this.info.innerHTML =
      '<div aria-live="polite"></div>' +
      '<div class="rail-meter"><i></i></div>' +
      '<div class="rail-goal" role="status"></div>' +
      '<div class="rail-controls">' +
      '<button type="button" class="rail-run" aria-keyshortcuts="J"></button>' +
      '<button type="button" class="rail-dir" aria-keyshortcuts="R"></button>' +
      '</div>';
    [this.message, this.meter, this.goal, this.controlsRow] = this.info.children;
    [this.runButton, this.dirButton] = this.controlsRow.children;
    this.runButton.addEventListener('click', () => { soundUnlock(); sound('click'); this.toggleRun(); });
    this.dirButton.addEventListener('click', () => { soundUnlock(); sound('click'); this.reverseDirection(); });

    // Compact live overheard conversation / PA subtitle toast below tube-info.
    this.chatter = addText('');
    this.chatter.classList.add('tube-chatter');
    this.chatter.hidden = true;
    this.chatter.setAttribute('aria-live', 'polite');

    // Entertainment, music, chatter, poems & trivia lounge toggle + busker tip button.
    this.loungeButton = addButton({
      icon: 'headphones', label: 'Tube lounge: music, chatter & trivia',
      className: 'hud-button tube-lounge-toggle',
      onPress: () => this.setLoungeOpen(!this.loungeOpen)
    });
    this.loungeButton.title = 'Tube Lounge · Music, Trivia & Poems (K)';
    this.loungeButton.setAttribute('aria-keyshortcuts', 'K');
    this.loungeButton.hidden = true;

    this.buskerButton = addButton({
      icon: 'music', label: 'Tip busker',
      className: 'hud-button tube-busker-action',
      onPress: () => this.tipNearbyBusker()
    });
    this.buskerButton.setAttribute('aria-keyshortcuts', 'E');
    this.buskerButton.hidden = true;

    this.loungePanel = addText('');
    this.loungePanel.className = 'tube-lounge-overlay';
    this.loungePanel.hidden = true;
    this.loungePanel.setAttribute('role', 'dialog');
    this.loungePanel.setAttribute('aria-modal', 'true');
    this.loungePanel.setAttribute('aria-label', 'Underground music, conversations and entertainment');
    this.loungePanel.addEventListener('click', e => {
      if (e.target === this.loungePanel) this.setLoungeOpen(false);
    });

    this.actions = icons.slice(0, 4).map((icon, i) => {
      const button = addButton({
        icon, label: icon, onPress: () => this.act(i),
        className: `hud-button tube-action tube-action-${i}${i === 0 ? ' tube-action--primary' : ''}`
      });
      button.setAttribute('aria-keyshortcuts', keys[i].slice(-1));
      const badge = document.createElement('span');
      badge.className = 'tube-action-chip';
      badge.setAttribute('aria-hidden', 'true');
      button.appendChild(badge);
      return button;
    });

    on(window, 'keydown', e => {
      if (p.teleport?.isOpen || p.localMap?.isOpen || p.sleeping) return;
      if (this.loungeOpen) {
        if (e.code === 'Escape' || e.code === 'KeyK') {
          e.preventDefault();
          if (!e.repeat) this.setLoungeOpen(false);
        }
        return;
      }
      if (p.interiors?.active) {
        if (e.code === 'KeyT' && !e.repeat && !this.actions[0].hidden && p.interiors.activeId === 'greenwich') {
          this.act(0);
        }
        return;
      }
      if (e.code === 'KeyJ' && !e.repeat && !this.runButton.hidden) this.toggleRun();
      if (e.code === 'KeyR' && !e.repeat && this.mode === 'platform' && !this.dirButton.hidden) {
        e.preventDefault();
        this.reverseDirection();
        return;
      }
      if (e.code === 'KeyK' && !e.repeat && this.mode !== 'street') {
        e.preventDefault();
        this.setLoungeOpen(true);
        return;
      }
      if (e.code === 'KeyU' && !e.repeat && this.mode !== 'street') {
        e.preventDefault();
        this.cycleMusic();
        return;
      }
      if (e.code === 'KeyE' && !e.repeat && this.mode !== 'street') {
        e.preventDefault();
        if (!this.buskerButton.hidden) this.tipNearbyBusker();
        else this.listenConversation();
        return;
      }
      const i = keys.indexOf(e.code);
      if (i >= 0 && !e.repeat && !this.actions[i].hidden) this.act(i);
    });
    this.show();
  }

  get home() { return this.stop === WEMBLEY_INDEX; }
  get baker() { return this.stop === BAKER_INDEX; }
  get interchange() { return isInterchange(this.stop); }
  get hasExit() { return !!stationExit(this.stop); }
  get destinationIndex() { return serviceTerminus(this.met, this.back); }
  get nextStationIndex() { return nextStop(this.stop, this.met, this.back); }
  get currentPlatform() { return platform(this.stop, this.met, this.back); }
  get side() { return (this.met ? 1 : -1) * (this.back ? -1 : 1); }
  get line() { return this.met ? 'Metropolitan' : 'Jubilee'; }
  get onPlatform() { return ['platform', 'heritage', 'exit'].includes(this.mode); }
  get loungeOpen() { return !!this.life.panelOpen; }

  setLoungeOpen(open) {
    const next = !!open && this.mode !== 'street';
    this.life.panelOpen = next;
    if (next) {
      this.p.release();
      this.renderLounge();
    }
    setDirectoryOpen(this.loungePanel, this.loungeButton, next, this.loungePanel.querySelector('button'));
  }

  cycleMusic() {
    soundUnlock();
    const ch = this.life.cycleChannel();
    this.paCaption = `Music · ${ch.label} — ${ch.desc}`;
    this.paCaptionTimer = 3.2;
    this.syncChatter();
    if (this.loungeOpen) this.renderLounge();
  }

  // Same coordinates as the rendered busker on the platform pitch.
  buskerPosition(busker = this.life.buskerAt(this.stop, this.met, this.matchDay)) {
    if (!busker || this.mode !== 'platform') return null;
    const sign = this.side > 0 ? 1 : -1;
    return { x: islandX(this.back) + sign * .58, y: 1.53, z: -stationS(this.stop) - sign * busker.s, range: 28 };
  }

  conversationSource() {
    const p = this.p.game.camera.position;
    const inCar = this.mode === 'ride' || this.mode === 'arrived';
    if (inCar && this.car) {
      const x = this.car.position.x + .9;
      const offset = p.z < this.car.position.z ? 2.8 : -2.8;
      const z = p.z - this.car.position.z + offset;
      const moving = () => ({ x, y: 1.46, z: this.car.position.z + z });
      return { position: moving(), moving };
    }
    return { position: { x: islandX(this.back) + .55, y: 1.56, z: p.z - 4.5 } };
  }

  listenConversation() {
    soundUnlock();
    const chat = this.life.triggerConversation(this.stop, { mode: this.mode, speak: true });
    if (chat?.exchange && !this.p.npcChatter?.blocked) {
      if (this.loungeOpen) this.setLoungeOpen(false);
      this.p.npcChatter?.playExchange(chat.exchange, this.conversationSource());
    } else if (this.loungeOpen) this.renderLounge();
    this.syncChatter();
  }

  tipNearbyBusker() {
    soundUnlock();
    const position = this.buskerPosition();
    if (!position || this.p.game.camera.position.distanceTo(position) > 12) return;
    const busker = this.life.tipBusker(this.stop);
    if (!busker) return;
    if (this.loungeOpen) this.setLoungeOpen(false);
    playBuskerTip(this.stop, position);
    this.syncChatter();
  }

  renderLounge() {
    const tab = this.life.activeTab;
    const busker = this.life.buskerAt(this.stop, this.met, this.matchDay);
    const poem = POEMS[this.life.poemIndex];
    const q = TRIVIA[this.life.triviaIndex];
    const ans = this.life.lastAnswer;

    const tabsHtml = [
      ['audio', 'Music'],
      ['chat', 'Chatter'],
      ['trivia', 'Trivia'],
      ['poems', 'Poems & Line']
    ].map(([id, label]) =>
      `<button type="button" class="lounge-tab${tab === id ? ' is-active' : ''}" data-tab="${id}">${label}</button>`
    ).join('');

    let bodyHtml = '';
    if (tab === 'audio') {
      const buskerHtml = busker
        ? `<div class="lounge-busker">
            <div><small>LIVE ON PLATFORM · ${JUB_STOPS[this.stop].toUpperCase()}</small>
            <strong>${busker.name} · ${busker.act}</strong>
            <span>Now playing: “${busker.songTitle}”</span></div>
            <button type="button" class="lounge-action" data-tip="1">Tip £1 (${this.life.tipsGiven})</button>
          </div>`
        : `<div class="lounge-note">No busker pitch at ${JUB_STOPS[this.stop]}. Try Baker Street, Green Park, Westminster, Waterloo, Southwark, London Bridge, Canary Wharf or North Greenwich!</div>`;
      const channelsHtml = MUSIC_CHANNELS.map(c =>
        `<button type="button" class="lounge-channel${this.life.channel.id === c.id ? ' is-selected' : ''}" data-channel="${c.id}">
          <strong>${c.label}</strong><span>${c.desc}</span>
        </button>`
      ).join('');
      bodyHtml = `${buskerHtml}<div class="lounge-section-title">AUDIO CHANNEL (U TO CYCLE)</div><div class="lounge-list">${channelsHtml}</div>`;
    } else if (tab === 'chat') {
      const items = this.life.chatHistory.length
        ? this.life.chatHistory.map(c =>
            `<div class="lounge-quote"><small>${c.speaker} · ${c.where}</small><p>${c.text}</p></div>`
          ).join('')
        : `<div class="lounge-note">Tap “Listen in” to overhear nearby Londoners on the platform or carriage.</div>`;
      bodyHtml = `<div class="lounge-row"><button type="button" class="lounge-action" data-chat="1">Listen in (E)</button></div><div class="lounge-list">${items}</div>`;
    } else if (tab === 'trivia') {
      const optionsHtml = q.options.map((opt, idx) => {
        const cls = ans
          ? (idx === q.answer ? ' is-correct' : idx === ans.choiceIndex ? ' is-wrong' : '')
          : '';
        return `<button type="button" class="lounge-option${cls}" data-choice="${idx}" ${ans ? 'disabled' : ''}>${opt}</button>`;
      }).join('');
      const feedback = ans
        ? `<div class="lounge-fact"><strong>${ans.correct ? 'Correct!' : 'Not quite!'}</strong> ${ans.fact}
            <button type="button" class="lounge-action" data-next-trivia="1">Next question</button></div>`
        : '';
      bodyHtml = `<div class="lounge-score">SCORE ${this.life.triviaScore} / ${this.life.triviaAnswered} · Q${this.life.triviaIndex + 1}/${TRIVIA.length}</div>
        <div class="lounge-question">${q.q}</div>
        <div class="lounge-options">${optionsHtml}</div>${feedback}`;
    } else {
      const stopsHtml = JUB_STOPS.map((name, i) => {
        const ex = stationExit(i);
        const cur = i === this.stop;
        const metStop = serviceContains(i, true);
        return `<div class="lounge-stop${cur ? ' is-here' : ''}">
          <span class="lounge-dot${metStop ? ' is-met' : ''}"></span>
          <strong>${name}</strong>
          <span>${cur ? 'HERE' : ex ? ex.exitAction.replace('Exit to ', '') : (i >= JLE_START ? 'JLE · PEDs' : '')}</span>
        </div>`;
      }).join('');
      bodyHtml = `<div class="lounge-poem">
          <small>POEMS ON THE UNDERGROUND</small>
          <h3>${poem.title}</h3>
          <p>${poem.lines.join('<br>')}</p>
          <div class="lounge-poem-foot"><span>${poem.author}</span><button type="button" class="lounge-action" data-next-poem="1">Next poem</button></div>
        </div>
        <div class="lounge-section-title">JUBILEE &amp; METROPOLITAN CORRIDOR (${JUB_STOPS.length} STOPS)</div>
        <div class="lounge-stops">${stopsHtml}</div>`;
    }

    this.loungePanel.innerHTML = `<div class="tube-lounge-card">
      <header class="tube-lounge-head">
        <div><div class="teleport-kicker">UNDERGROUND CULTURE &amp; ENTERTAINMENT</div><h2>${JUB_STOPS[this.stop]} · ${this.line}</h2></div>
        <button type="button" class="hud-button tube-lounge-close" aria-label="Close Tube lounge" style="background-image:var(--icon-x)"></button>
      </header>
      <nav class="lounge-tabs" role="tablist">${tabsHtml}</nav>
      <div class="lounge-body">${bodyHtml}</div>
      <footer class="teleport-foot"><span>MUSIC · BUSKERS · CHATTER · TRIVIA · POEMS</span><span>${this.p.touch ? 'TAP × TO CLOSE' : 'K OR ESC TO CLOSE'}</span></footer>
    </div>`;

    this.loungePanel.querySelector('.tube-lounge-close')?.addEventListener('click', () => this.setLoungeOpen(false));
    this.loungePanel.querySelectorAll('[data-tab]').forEach(btn =>
      btn.addEventListener('click', () => { this.life.activeTab = btn.dataset.tab; this.renderLounge(); })
    );
    this.loungePanel.querySelectorAll('[data-channel]').forEach(btn =>
      btn.addEventListener('click', () => { soundUnlock(); this.life.setChannel(btn.dataset.channel); this.renderLounge(); })
    );
    this.loungePanel.querySelector('[data-tip]')?.addEventListener('click', () => this.tipNearbyBusker());
    this.loungePanel.querySelector('[data-chat]')?.addEventListener('click', () => this.listenConversation());
    this.loungePanel.querySelectorAll('[data-choice]').forEach(btn =>
      btn.addEventListener('click', () => { sound('click'); this.life.answerTrivia(Number(btn.dataset.choice)); this.renderLounge(); })
    );
    this.loungePanel.querySelector('[data-next-trivia]')?.addEventListener('click', () => { sound('click'); this.life.nextTrivia(); this.renderLounge(); });
    this.loungePanel.querySelector('[data-next-poem]')?.addEventListener('click', () => { sound('click'); this.life.nextPoem(); this.renderLounge(); });
  }

  syncChatter() {
    if (this.mode === 'street' || this.mode === 'exit') {
      this.chatter.hidden = true;
      return;
    }
    if (this.paCaptionTimer > 0 && this.paCaption) {
      this.chatter.hidden = false;
      this.chatter.innerHTML = `<small>PA</small> ${this.paCaption}`;
      return;
    }
    const c = this.life.currentChat;
    if (c && !this.p.npcChatter) {
      this.chatter.hidden = false;
      this.chatter.innerHTML = `<small>${c.speaker}</small> ${c.text}`;
      return;
    }
    this.chatter.hidden = true;
  }

  toggleRun() {
    if (this.mode === 'street' || this.runButton.hidden) return;
    if (this.run.active) this.run.reset();
    else {
      this.back = this.baker;
      this.run.start(this);
      this.stand();
    }
    this.show();
  }

  reverseDirection() {
    if (this.mode !== 'platform') return;
    if (this.home || (this.baker && this.met) || this.stop === NORTH_GREENWICH_INDEX) return;
    this.back = !this.back;
    this.stand();
  }

  setMatchDay(active) { this.matchDay = !!active; }

  buildRailway() {
    this.layers = buildWorld();
    this.world = this.layers.world;
    this.passengers = passengerGroup(this.layers.common);
    this.railTime = 0;
    this.festiveGroup = this.p.festive?.attachTo(this.world, 'tube');
    this.stock = [buildCar(false), buildCar(true)];
    this.world.add(...this.stock.map(t => t.car));
    this.p.root.add(this.world);
  }

  enterAt(stop, { met = null, back = null } = {}) {
    const p = this.p;
    if (p.done || riding(p)) return false;
    soundUnlock();
    sound('gateBeep');
    sound('gateClack', null, .10);
    if (p.interiors?.active) p.interiors.cancel();
    if (!this.world) this.buildRailway();
    this.street.forEach(o => o.visible = false);
    if (p.thames?.district) p.thames.district.visible = false;
    if (p.estate?.group) p.estate.group.visible = false;
    this.world.visible = true;
    for (const el of [p.tip, p.prompt, p.doorButton, p.bikeButton, p.scooterButton, p.carButton, p.liftButton]) {
      if (el) el.hidden = true;
    }
    this.stop = clamp(stop, 0, JUB_STOPS.length - 1);
    const defaultMet = this.stop === BAKER_INDEX;
    this.met = met != null ? (met && serviceContains(this.stop, true)) : defaultMet;
    const defaultBack = this.stop === BAKER_INDEX || this.stop === NORTH_GREENWICH_INDEX;
    this.back = back != null ? !!back : defaultBack;
    this.stand();
    return true;
  }

  show() {
    const p = this.p, m = this.mode, street = m === 'street', platformMode = m === 'platform', arrived = m === 'arrived';
    const heritage = m === 'heritage', exiting = m === 'exit';
    const terminal = platformMode && this.stop === this.destinationIndex;
    const next = JUB_STOPS[this.nextStationIndex];
    const change = this.interchange ? 'Change line' : 'Reverse';
    const exitMeta = stationExit(this.stop);
    const exitLabel = exiting ? 'Skip to street'
      : (heritage || (platformMode && exitMeta))
        ? (this.home || this.baker || heritage ? 'Exit' : exitMeta.exitAction)
        : '';
    const nearStop = street ? nearbyStation(p) : null;
    const streetName = nearStop != null ? JUB_STOPS[nearStop] : (bakerStreetAt(p.x, p.s) ? 'Baker Street' : 'Wembley Park');

    const labels = [
      street ? 'Enter ' + streetName + ' platforms' : platformMode ? (terminal ? 'Board return' : 'Board') : arrived ? (this.continuous ? 'Continue' : 'Alight') : '',
      platformMode ? change : arrived && this.continuous ? 'Alight' : '',
      exitLabel,
      heritage ? 'Return' : platformMode && this.baker ? 'Visit 5–6' : ''
    ];
    const shortChips = [
      street ? 'Tube' : platformMode ? (terminal ? 'Return' : 'Board') : arrived ? (this.continuous ? 'Next' : 'Alight') : '',
      platformMode ? (this.interchange ? 'Line' : 'Flip') : arrived && this.continuous ? 'Alight' : '',
      exiting ? 'Skip' : exitLabel ? 'Exit' : '',
      heritage ? 'Back' : platformMode && this.baker ? '5–6' : ''
    ];

    // Highlight the right next action during an active Finchley Road interchange challenge.
    let targetIndex = -1;
    if (this.run.active && (platformMode || arrived)) {
      if (arrived) {
        targetIndex = this.run.shouldAlight(this) ? (this.continuous ? 1 : 0) : 0;
      } else if (platformMode) {
        targetIndex = (this.stop === FINCHLEY && this.run.firstLine === this.met) ? 1 : 0;
      }
    }

    this.actions.forEach((action, i) => {
      action.hidden = !labels[i];
      action.classList.toggle('rail-target', targetIndex === i);
      action.setAttribute('aria-label', labels[i]);
      action.title = labels[i];
      const chip = action.querySelector('.tube-action-chip');
      if (chip) chip.textContent = p.touch ? shortChips[i] : '';
    });

    this.info.hidden = street;
    this.loungeButton.hidden = street || exiting;
    if (street) {
      this.buskerButton.hidden = true;
      this.chatter.hidden = true;
      if (this.loungeOpen) this.setLoungeOpen(false);
    }
    p.bar.hidden = !street;
    if (p.pad) p.pad.hidden = !(street || platformMode || heritage || m === 'ride' || arrived);
    p.showSprint?.();
    if (street) {
      this.run.reset();
      this.runButton.hidden = true;
      this.dirButton.hidden = true;
      return;
    }

    const { common, met, jub, archive, exit } = this.layers;
    common.visible = !(heritage || exiting);
    met.visible = common.visible && this.met;
    jub.visible = common.visible && !this.met;
    archive.visible = heritage;
    exit.visible = exiting;
    this.layers.updateVisibility(stationS(this.stop), jub.visible);

    // Both trains flank the same direction island at Finchley Road.
    this.stock.forEach((t, i) => {
      const selected = i === Number(this.met);
      const waiting = this.stop === FINCHLEY && m !== 'ride';
      t.car.visible = common.visible && (selected || waiting);
      if (t.car.visible) {
        const dest = JUB_STOPS[serviceTerminus(!!i, this.back)];
        const text = selected && m === 'ride' ? 'Next stop: ' + next
          : selected && (arrived || m === 'leave' || terminal) ? 'This is ' + JUB_STOPS[this.stop]
          : 'To ' + dest;
        t.setMessage(text);
      }
      if (waiting && !selected) {
        t.car.position.set(trackX(!!i, this.back), 0, -stationS(FINCHLEY));
        t.lamp.position.z = -doorway;
        this.setDoors(t.doors, -this.side, 1);
      }
    });
    const { car, doors, lamp } = this.stock[Number(this.met)];
    Object.assign(this, { car, doors, lamp });

    const actions = labels.map((text, i) => text ? (p.touch ? '' : keys[i].slice(-1) + ' ') + text : '').filter(Boolean).join(' · ');
    const title = this.line + ' · ' + JUB_STOPS[this.stop];
    const dir = directionLabel(this.stop, this.met, this.back);
    const destName = JUB_STOPS[this.destinationIndex];
    const exitInfo = STATION_META[this.stop]?.exitLabel || 'Marylebone Road';
    const message = {
      platform: [title, 'Platform ' + this.currentPlatform + ' · ' + (terminal ? 'Arrivals' : dir + ' → ' + next)],
      board: [this.line, 'Boarding for ' + destName],
      close: [title, 'Doors closing'],
      ride: [this.line + '  /  ' + (this.met ? 'S8' : '1996 Stock'), 'Next stop · ' + next + '  (To ' + destName + ')'],
      arrived: [title, 'Platform ' + this.currentPlatform + (this.continuous ? ' · Next ' + next : ' · End of route')],
      leave: [title, 'Stepping onto platform ' + this.currentPlatform],
      heritage: ['Baker Street · Platforms 5–6', '1863 vaults · Circle / Hammersmith & City'],
      exit: [JUB_STOPS[this.stop] + ' · Way out', exitInfo]
    }[m];
    this.message.textContent = [...message, actions].filter(Boolean).join('\n');
    this.meter.hidden = m !== 'ride';
    this.meter.firstChild.style.transform = 'scaleX(0)';
    this.meter.style.backgroundColor = this.met ? '#742448' : '#526272';
    this.goal.textContent = this.run.hint(this);
    this.runButton.hidden = !this.run.active && !(platformMode && (this.home || this.baker));
    const canFlipInterchange = platformMode && !this.run.active &&
      ((this.baker && !this.met) || this.stop === FINCHLEY);
    this.dirButton.hidden = !canFlipInterchange;
    if (!this.dirButton.hidden) {
      const otherDir = directionLabel(this.stop, this.met, !this.back);
      const otherNext = JUB_STOPS[nextStop(this.stop, this.met, !this.back)];
      this.dirButton.textContent = (p.touch ? '' : 'R · ') + '⇄ ' + otherDir + ' (' + otherNext + ')';
    }
    this.updateClock();
    this.syncChatter();
  }

  updateClock() {
    if (this.runButton.hidden) return;
    const label = (this.p.touch ? '' : 'J · ') + (this.run.active ? this.run.elapsed.toFixed(1) + ' s · Cancel run' : 'Start interchange run');
    if (this.runButton.textContent !== label) this.runButton.textContent = label;
  }

  phase(mode) {
    const camera = this.p.game.camera;
    if (this.mode === 'street' && mode !== 'street') {
      this.streetFar = camera.far;
      camera.far = 350;
      camera.updateProjectionMatrix();
    } else if (mode === 'street' && this.streetFar) {
      camera.far = this.streetFar;
      camera.updateProjectionMatrix();
    }
    if (mode === 'board' || (mode === 'close' && this.mode === 'arrived')) this.run.board(this);
    if (mode === 'platform' && this.mode === 'leave') this.run.alight(this);
    if (mode !== this.mode || mode === 'platform') this.p.npcChatter?.stop();
    if (mode === 'platform' || mode === 'ride') this.walked = 0;
    if (mode === 'board') {
      sound('trainDoorOpen');
      soundFootstep('station', false, .22);
      soundFootstep('train', false, 1.48);
      playPA(['doors']);
      this.paCaption = 'Please stand clear of the doors.';
      this.paCaptionTimer = 2.4;
    } else if (mode === 'close') {
      sound('trainChime');
      sound('trainDoorClose', null, .3);
    } else if (mode === 'ride') {
      this.railJointClock = 0;
      this.brakeCue = false;
      playPA(announcement(this.met, this.nextStationIndex, false), .26);
      this.paCaption = announcementCaption(this.met, this.nextStationIndex, false);
      this.paCaptionTimer = 3.6;
    } else if (mode === 'arrived') {
      sound('trainDoorOpen');
      playPA(announcement(this.met, this.stop, true), .2);
      this.paCaption = announcementCaption(this.met, this.stop, true);
      this.paCaptionTimer = 4.5;
    } else if (mode === 'leave') {
      soundFootstep('train', false, .25);
      soundFootstep('station', false, 1.48);
    } else if (mode === 'heritage') {
      playPA(['gap']);
      this.paCaption = 'Please mind the gap between the train and the platform.';
      this.paCaptionTimer = 3.2;
    } else if (mode === 'street' || mode === 'exit' || (mode === 'platform' && this.mode !== 'leave')) {
      silencePA();
      this.paCaption = '';
      this.paCaptionTimer = 0;
    }
    if (mode === 'street' || mode === 'exit') silenceTubeAudio();
    if (mode === 'exit') soundLoop('escalatorHum', 'tube-escalator', 'sfx', .8);
    if (mode === 'street') soundStop('tube-escalator', .24);
    this.mode = mode;
    this.elapsed = 0;
    this.p.release();
    this.show();
  }

  // `viaHall` is the player-facing exit from a platform: into Wembley's ticket
  // hall, onto Thames Walk / Baker Street / Canary Wharf B1, or directly into
  // The O₂ venue at North Greenwich. Scripted resets (`viaHall=false`) restore
  // street state without entering an interior.
  exitToStreet(viaHall = false) {
    const p = this.p;
    const stop = this.stop;
    traction(false, 0);
    silenceTubeAudio();
    if (this.loungeOpen) this.setLoungeOpen(false);
    if (viaHall && (stop === WEMBLEY_INDEX || stop === CANARY_WHARF_INDEX)) {
      sound('gateBeep');
      sound('gateClack', null, .10);
    }
    if (this.world) this.world.visible = false;
    this.street.forEach(o => o.visible = true);

    if (stop === NORTH_GREENWICH_INDEX && viaHall) {
      this.phase('street');
      p.free = 1;
      p.enterBuilding('greenwich');
      p._greenwichReturnToTube = true;
      p.interiors.x = 0;
      p.interiors.s = 6;
      p.yaw = 0;
      p.pitch = .14;
      p.game.postfx?.reset();
      this.syncVenueEntry(true);
      return;
    }

    if (stop === BAKER_INDEX) {
      if (viaHall) p.free = 1;
      p.x = BAKER_ENTRIES[0].x;
      p.s = BAKER_ENTRIES[0].s;
      p.y = p.groundAt(p.x, p.s);
      p.yaw = 0;
    } else if (stop === CANARY_WHARF_INDEX) {
      if (viaHall) p.free = 1;
      p.x = 0;
      p.s = 4051;
      p.y = -5;
      p.yaw = 0;
    } else {
      const portal = THAMES_PORTALS.find(entry => entry.stop === stop);
      if (portal) {
        if (viaHall) p.free = 1;
        p.upperBridge = false;
        p.x = portal.x;
        p.s = portal.s;
        p.y = p.groundAt(p.x, p.s);
        p.yaw = portal.exitYaw;
      } else {
        p.x = 0;
        p.s = 0;
        p.y = p.groundAt(p.x, p.s);
        p.yaw = 0;
      }
    }
    p.v = 0;
    p.pitch = .055;
    this.phase('street');
    p.game.postfx?.reset();
    this.update(0, 0, 0);
    if (viaHall && stop === WEMBLEY_INDEX) p.arriveInStationHall?.();
  }

  stand(arriving = false) {
    // Stay on the arrival island until a return service is requested.
    // Separate service endpoints: Met terminates at Baker Street, Jubilee at North Greenwich.
    if (!arriving) {
      if (this.stop === WEMBLEY_INDEX) this.back = false;
      else if (this.stop === serviceTerminus(this.met, false)) this.back = true;
    }
    this.continuous = false;
    this.local = doorway;
    this.x = 0;
    this.s = arriving ? doorway : -3;
    this.p.pitch = .055;
    this.p.yaw = this.side * .45;
    this.phase('platform');
    this.p.game.postfx?.reset();
  }

  act(i) {
    const p = this.p;
    if (this.actions[i]?.hidden || p.done) return;
    if (p.interiors?.active && !(this.mode === 'street' && i === 0 && p.interiors.activeId === 'greenwich')) return;
    soundUnlock();
    if (this.mode === 'street') {
      if (i !== 0 || riding(p)) return;
      const near = nearbyStation(p);
      this.enterAt(near ?? (bakerStreetAt(p.x, p.s) ? BAKER_INDEX : WEMBLEY_INDEX));
    } else if (i === 2) {
      const exitMeta = stationExit(this.stop);
      if (this.mode === 'exit' || !exitMeta?.escalator) return this.exitToStreet(true);
      this.layers.setExitSign('Way out  ↑', exitMeta.exitLabel || JUB_STOPS[this.stop]);
      p.yaw = 0; p.pitch = .34;
      this.phase('exit');
      p.game.postfx?.reset();
    } else if (i === 3) {
      if (this.mode === 'heritage') return this.stand(true);
      this.x = 0; this.s = -4;
      p.yaw = .28; p.pitch = .23;
      this.phase('heritage');
      p.game.postfx?.reset();
    } else if (this.mode === 'platform') {
      if (i === 1) {
        if (this.interchange) this.met = !this.met;
        else this.back = !this.back;
        this.stand();
      } else {
        if (this.stop === this.destinationIndex) this.stand();
        this.continuous = true;
        p.pitch = -.04; p.yaw = this.side * 1.35;
        this.phase('board');
      }
    } else if (this.mode === 'arrived') {
      if (i === 0 && this.continuous) this.phase('close');
      else {
        this.fromSeat = this.local;
        p.pitch = 0; p.yaw = -this.side * Math.PI / 2;
        this.phase('leave');
      }
    }
  }

  // Shown when standing on Peninsula Square near the North Greenwich station pavilion.
  syncVenueEntry(nearNorthGreenwich) {
    if (this.mode !== 'street') return;
    const action = this.actions[0];
    action.hidden = !nearNorthGreenwich || this.p.done;
    if (!action.hidden) {
      action.title = 'Enter North Greenwich platforms';
      action.setAttribute('aria-label', action.title);
      const chip = action.querySelector('.tube-action-chip');
      if (chip) chip.textContent = this.p.touch ? 'Tube' : '';
    }
  }

  walk(dt, a, b, heritage) {
    const speed = dt * (this.p.sprinting ? 5.12 : 3.2) / Math.max(1, Math.hypot(a, b)), yaw = this.p.yaw;
    const x = clamp(this.x + speed * (a * Math.cos(yaw) + b * Math.sin(yaw)), -2.05, 2.05);
    const s = clamp(this.s + speed * (b * Math.cos(yaw) - a * Math.sin(yaw)), -35, 35);
    const blocked = (u, v) => {
      if (!heritage && (this.stop <= FINCHLEY || this.met)) {
        if (Math.abs(u - .65) < .31 && Math.abs(v - 4 - 8 * Math.round((v - 4) / 8)) < .32) return true;
        if (Math.abs(u) < .3 && (Math.abs(v + 16) < 1.9 || Math.abs(v - 28) < 1.9)) return true;
      }
      return Math.abs(u - .85) < .5 && (Math.abs(v + 22) < 1.15 || Math.abs(v - 14) < 1.15 ||
        Math.abs(v - 21) < .5 || Math.abs(v + 31) < .5);
    };
    const movedX = this.x, movedS = this.s;
    if (!blocked(x, this.s)) this.x = x;
    if (!blocked(this.x, s)) this.s = s;
    this.walked = (this.walked || 0) + Math.hypot(movedX - this.x, movedS - this.s);
    if (this.walked >= 1.38) { this.walked = 0; soundFootstep('station', !!this.p.sprinting); }
  }

  setDoors(doors, side, open) {
    for (const door of doors) {
      const slide = door.side === -side ? .735 * open : 0;
      for (const leaf of door.leaves) leaf.mesh.position.z = leaf.baseZ + leaf.dir * slide;
    }
  }

  update(dt, a, b) {
    const p = this.p, m = this.mode;
    if (m === 'street') {
      const near = !p.done && !p.interiors?.active && !riding(p) ? nearbyStation(p) : null;
      const action = this.actions[0];
      const hidden = near == null;
      if (!hidden) {
        const title = 'Enter ' + JUB_STOPS[near] + ' platforms';
        if (action.title !== title) {
          action.title = title;
          action.setAttribute('aria-label', title);
          const chip = action.querySelector('.tube-action-chip');
          if (chip) chip.textContent = p.touch ? 'Tube' : '';
        }
      }
      action.hidden = hidden;
      return false;
    }
    if (this.loungeOpen) { a = 0; b = 0; }
    if (this.run.active) { this.run.elapsed += dt; this.updateClock(); }
    this.elapsed += dt;
    this.railTime += Math.min(.1, dt);
    const t = this.elapsed, c = p.game.camera, track = trackX(this.met, this.back), centre = islandX(this.back);
    let s = stationS(this.stop), x = track, local = this.local, open = 1;
    let velocity = 0, accel = 0;
    if (m === 'exit') {
      const distance = -2 + 23 * ease(t / 5);
      c.position.set(0, 1.56 + clamp(distance, 0, 15.36) * .5, -distance);
      c.rotation.set(.39 * (1 - ease((distance - 12) / 6)), -p.yaw, 0, 'YXZ');
      if (t >= 5) this.exitToStreet(true);
      return true;
    }
    if (m === 'platform' || m === 'heritage') {
      this.walk(dt, a, b, m === 'heritage');
      x = centre + this.x; local = this.s;
      if (m === 'heritage') {
        c.position.set(this.x, 1.56, -local);
        c.rotation.set(p.pitch, -p.yaw, 0, 'YXZ');
        this.updateLife(dt, false, 0);
        return true;
      }
    } else if (m === 'board') {
      x = centre + this.x * (1 - ease(t)) + (track - centre) * ease(t - 1);
      local = this.s + (doorway - this.s) * ease(t);
      if (t >= 2) this.phase('close');
    } else if (m === 'close') {
      open = 1 - ease(t / .75);
      if (t >= .75) {
        p.yaw = this.side * 1.08; p.pitch = 0;
        this.phase('ride');
      }
    } else if (m === 'ride') {
      const next = this.nextStationIndex, f = clamp(t / legSeconds(this.stop, next, this.met), 0, 1);
      this.meter.firstChild.style.transform = 'scaleX(' + ease(f) + ')';
      s += (stationS(next) - s) * ease(f);
      velocity = Math.sin(Math.PI * f);
      accel = (this.back ? -1 : 1) * Math.sin(2 * Math.PI * f);
      open = 0;
      traction(this.met, f === 1 ? 0 : Math.sin(Math.PI * f));
      this.railJointClock += dt * velocity;
      if (this.railJointClock >= 1.65) { this.railJointClock -= 1.65; sound('railJoint'); }
      if (!this.brakeCue && f >= .83) { this.brakeCue = true; sound('trainBrake'); }
      if (f === 1) {
        this.stop = next;
        this.continuous = next !== this.destinationIndex;
        p.yaw = -this.side * 1.4;
        this.phase('arrived');
      }
    } else if (m === 'arrived') open = ease(t / .65);
    else if (m === 'leave') {
      local = this.fromSeat + (doorway - this.fromSeat) * ease(t);
      x = track + (centre - track) * ease(t - 1);
      if (t >= 2) {
        this.stand(true);
        return this.update(0, 0, 0);
      }
    }
    if (m === 'ride' || m === 'arrived') {
      const speed = dt * 2.7 / Math.max(1, Math.hypot(a, b));
      const ds = speed * (b * Math.cos(p.yaw) - a * Math.sin(p.yaw));
      const before = local;
      this.local = local = clamp(local + ds, this.met ? -3.5 * PITCH - 9 : -9, this.met ? 3.5 * PITCH + 9 : 9);
      this.walked = (this.walked || 0) + Math.abs(local - before);
      if (this.walked >= 1.3) { this.walked -= 1.3; soundFootstep('train'); }
    }
    this.car.position.set(track, 0, -s);
    this.lamp.position.z = -this.local;
    this.setDoors(this.doors, this.side, open);
    c.position.set(x, 1.56, -s - local);
    c.rotation.set(p.pitch, -p.yaw, 0, 'YXZ');

    // Distance-cull deep/JLE stations & update billboards and synchronized JLE platform edge doors.
    this.layers.updateVisibility(s, !this.met && this.layers.jub.visible);
    this.layers.updateBillboards(this.railTime);
    const nearest = clamp(Math.round(s / stationS(1)), 0, JUB_STOPS.length - 1);
    const platformS = stationS(nearest);
    const nearPlatform = Math.abs(platformS - s) < 74;
    const pedActive = nearPlatform && isJleStation(nearest, this.met) && this.layers.jub.visible;
    const pedTrackSide = -Math.sign(centre);
    const pedOpen = Math.abs(platformS - s) < 2 ? open : 0;
    this.layers.pedDoors.update(pedActive, centre + pedTrackSide * 2.42, platformS, pedOpen);

    const shade = ease((s + local - stationS(FINCHLEY) - 70) / 38);
    const time = this.railTime, back = this.back, matchDay = this.matchDay;
    for (const stock of this.stock) if (stock.car.visible) {
      const current = stock.car === this.car;
      stock.animate({
        camera: c, time, back, matchDay, s: -stock.car.position.z, local,
        velocity: current ? velocity : 0, accel: current ? accel : 0,
        shade, closing: current && m === 'close', open: current ? open : 1
      });
    }
    const { root } = this.passengers;
    const activeBusker = !this.met || nearest === WEMBLEY_INDEX || nearest === BAKER_INDEX
      ? this.life.buskerAt(nearest, this.met, matchDay) : null;
    root.visible = nearPlatform;
    if (root.visible) {
      root.position.set(centre, 0, -platformS);
      root.rotation.y = this.side > 0 ? 0 : Math.PI;
      this.passengers.update(
        c, time, matchDay && nearest === 0, 0, m === 'leave' ? 1 - ease(t / 2) : open,
        nearest === FINCHLEY && this.stop === FINCHLEY && m !== 'ride' && open > .95,
        this.side, !!activeBusker
      );
    }

    const buskerPosition = this.buskerPosition(activeBusker);
    const distance = buskerPosition ? c.position.distanceTo(buskerPosition) : Infinity;
    this.updateLife(dt, activeBusker, buskerPosition, distance);
    return true;
  }

  updateLife(dt, busker, buskerPosition = null, buskerDist = Infinity) {
    if (this.paCaptionTimer > 0) {
      this.paCaptionTimer = Math.max(0, this.paCaptionTimer - dt);
      if (this.paCaptionTimer === 0) this.paCaption = '';
    }
    const showTip = !!(busker && this.mode === 'platform' && buskerDist < 12 && !this.loungeOpen);
    this.buskerButton.hidden = !showTip;
    if (showTip) {
      const label = `Tip ${busker.name} · ${busker.songTitle}`;
      if (this.buskerButton.title !== label) {
        this.buskerButton.title = label + (this.p.touch ? '' : ' (E)');
        this.buskerButton.setAttribute('aria-label', label);
      }
    }
    const chatter = this.p.npcChatter;
    const canSpeak = !this.loungeOpen && this.paCaptionTimer === 0 && !chatter?.blocked && !chatter?.playing;
    const spawned = this.life.tick(dt, this.stop, this.mode, canSpeak);
    if (spawned?.exchange) chatter?.playExchange(spawned.exchange, this.conversationSource());
    updateTubeAudio(dt, {
      active: this.mode !== 'street' && this.mode !== 'exit',
      channel: this.life.channel.id,
      buskerStyle: busker?.style,
      buskerPosition,
      buskerProximity: Math.max(0, 1 - buskerDist / 28),
    });
    this.syncChatter();
  }
}
