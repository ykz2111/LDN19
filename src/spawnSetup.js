// The load screen's spawn set-up. The arrival overlay is already on screen
// while the city loads; this replaces it with the choice of where the visit
// starts, the time of day, the season and the weather, and hands the pick to
// BootScene before the first frame is drawn.
//
// Everything is a real button in a dialog: tap or click, Tab and Enter, and the
// arrow keys move inside the list the focus is in. No game state is touched
// here — the choice is plain data that src/scenes/BootScene.js applies.
import { registerIcons } from './icons.js';
import { SEASONS } from './seasons.js';
import { forecasts } from './forecasts.js';
import { teleportDestinations } from './destinations.js';
import { TIMES, parseSpawnQuery, spawnOptions, normalizeSpawn } from './spawnConfig.js';

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

export function createSpawnSetup({ search = '', destinations = null } = {}) {
  const query = parseSpawnQuery(search);
  // Resolved once: the directory is the same list the in-game map-pin menu
  // opens, so every offered spawn is a place the player can really stand.
  const directory = destinations ?? teleportDestinations();
  const groups = spawnOptions(directory);
  let choice = normalizeSpawn(query.value, directory);
  // ?quickstart (and the phone benchmark's ?phoneCheck) goes straight in with
  // the default or the URL's flags, without touching the DOM.
  if (query.quickstart || !choice.spawnId) {
    return { loaded() {}, setStatus() {}, ready: async () => choice, close() {} };
  }

  registerIcons([
    'map-pin', 'sun', 'moon',
    ...TIMES.map(time => time.icon),
    ...SEASONS.map(season => season.icon),
    ...forecasts.map(forecast => forecast.icon)
  ]);

  const root = document.createElement('div');
  root.className = 'spawn-setup';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Choose where and when to begin');
  root.innerHTML = `<div class="spawn-card">
    <header class="spawn-head">
      <div class="spawn-hero">
        <div class="spawn-brand">
          <img class="spawn-emblem" src="assets/icon.png" width="52" height="52" alt="">
          <div>
            <h1>London</h1>
            <p class="spawn-era">November 2019 &nbsp;·&nbsp; Wembley Park to Canary Wharf &amp; Heathrow</p>
          </div>
        </div>
        <p class="spawn-status" role="status" aria-live="polite">Loading the city…</p>
      </div>
    </header>
    <div class="spawn-body">
      <section class="spawn-places" aria-label="Where to spawn">
        <h2>Starting point</h2>
        <div class="spawn-place-list"></div>
      </section>
      <section class="spawn-conditions" aria-label="Conditions">
        <fieldset class="spawn-set"><legend>Time of day</legend><div class="spawn-options" data-options="time"></div></fieldset>
        <fieldset class="spawn-set"><legend>Season</legend><div class="spawn-options" data-options="season"></div></fieldset>
        <fieldset class="spawn-set spawn-set--wide"><legend>Weather</legend><div class="spawn-options" data-options="weather"></div></fieldset>
      </section>
    </div>
    <footer class="spawn-foot">
      <span class="spawn-summary"></span>
      <button type="button" class="spawn-start" disabled>Loading the city…</button>
    </footer>
  </div>`;

  const status = root.querySelector('.spawn-status');
  const placeList = root.querySelector('.spawn-place-list');
  const summary = root.querySelector('.spawn-summary');
  const start = root.querySelector('.spawn-start');

  const placeButtons = [];
  for (const group of groups) {
    const heading = document.createElement('h3');
    heading.className = 'spawn-group';
    heading.textContent = group.label;
    placeList.appendChild(heading);
    for (const place of group.places) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'spawn-place';
      button.dataset.spawn = place.id;
      button.setAttribute('aria-pressed', 'false');
      button.innerHTML = `<strong>${escapeHTML(place.name)}</strong><span>${escapeHTML(place.note || place.destination.kind || '')}</span>`;
      button.addEventListener('click', () => select({ spawnId: place.id }));
      placeList.appendChild(button);
      placeButtons.push(button);
    }
  }

  const toggleButtons = [];
  const toggle = (container, dataset, attributes) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spawn-toggle';
    button.setAttribute(dataset, attributes.value);
    button.setAttribute('aria-pressed', 'false');
    if (attributes.icon) button.style.backgroundImage = `var(--icon-${attributes.icon})`;
    button.textContent = attributes.label;
    button.addEventListener('click', () => select(attributes.patch));
    container.appendChild(button);
    toggleButtons.push(button);
    return button;
  };
  const timeBox = root.querySelector('[data-options="time"]');
  const seasonBox = root.querySelector('[data-options="season"]');
  const weatherBox = root.querySelector('[data-options="weather"]');
  for (const time of TIMES) {
    toggle(timeBox, 'data-time', { value: time.id, label: time.label, icon: time.icon, patch: { evening: time.evening } });
  }
  for (const season of SEASONS) {
    toggle(seasonBox, 'data-season', { value: season.id, label: season.label, icon: season.icon, patch: { season: season.id } });
  }
  forecasts.forEach((forecast, index) => {
    toggle(weatherBox, 'data-weather', { value: String(index), label: forecast.label, icon: forecast.icon, patch: { weather: index } });
  });

  function select(patch) {
    choice = normalizeSpawn({ ...choice, ...patch }, directory);
    render();
  }

  function render() {
    const place = groups.flatMap(group => group.places).find(entry => entry.id === choice.spawnId);
    for (const button of placeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.spawn === choice.spawnId));
    }
    for (const button of toggleButtons) {
      const pressed = button.dataset.time != null ? (button.dataset.time === 'evening') === choice.evening
        : button.dataset.season != null ? button.dataset.season === choice.season
        : Number(button.dataset.weather) === choice.weatherIndex;
      button.setAttribute('aria-pressed', String(pressed));
    }
    const time = TIMES.find(entry => entry.evening === choice.evening)?.label || '';
    const season = SEASONS.find(entry => entry.id === choice.season)?.label || '';
    summary.textContent = `${place?.name || 'London'} · ${time} · ${season} · ${choice.weather}`;
  }

  // Arrow keys stay inside the list the focus is already in, matching the
  // map-pin directory. Tab still reaches every control.
  root.addEventListener('keydown', event => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button || button.disabled) return;
    if (button.classList.contains('spawn-place')) {
      event.preventDefault();
      const index = placeButtons.indexOf(button);
      placeButtons[(index + step + placeButtons.length) % placeButtons.length].focus();
    } else if (button.classList.contains('spawn-toggle')) {
      event.preventDefault();
      const siblings = [...button.parentElement.querySelectorAll('.spawn-toggle')];
      siblings[(siblings.indexOf(button) + step + siblings.length) % siblings.length].focus();
    }
  });

  let resolveChoice;
  const chosen = new Promise(resolve => { resolveChoice = resolve; });
  start.addEventListener('click', () => {
    if (start.disabled) return;
    resolveChoice(choice);
  });

  render();
  document.body.appendChild(root);
  document.getElementById('arrival')?.remove();
  placeButtons.find(button => button.getAttribute('aria-pressed') === 'true')?.scrollIntoView({ block: 'nearest' });

  return {
    /// Assets have finished: the city can be built and the trip can begin.
    loaded() {
      status.textContent = 'Pick a place, then enter London';
      start.disabled = false;
      start.textContent = 'Enter London';
      start.focus({ preventScroll: true });
    },
    setStatus(message) { status.textContent = message; },
    ready: () => chosen,
    close() { root.remove(); }
  };
}
