// The on-screen layer: buttons, readouts, anything the player reads or presses.
//
// Three renders geometry and nothing else — it has no text and no hit-testing,
// so a score drawn "in the game" would be a texture you cannot read at a glance
// and a button would be a raycast against a quad. Both are DOM elements here
// instead, sitting over the canvas in #hud. Raycasting stays for what it is
// actually good at: tapping objects in the world.

import {sound, soundUnlock} from './sounds.js';

const hud = () => document.getElementById('hud');

/// A round touch button, positioned with CSS.
///
/// `icon` is a symbol name from src/icons.js — call registerIcons(['play'])
/// once at startup to publish each one as a CSS variable, and the button just
/// points at it and stays sharp at any size.
///
/// Only held controls fire on contact. Opening a menu on touch-down can
/// deliver the subsequent synthetic click to a different button underneath.
export function addButton({ icon, label, onPress, onRelease, activateOnClick = !onRelease, style = {}, className = 'hud-button' }) {
  const button = document.createElement('button');
  button.className = className;
  button.type = 'button';
  if (icon) button.style.backgroundImage = `var(--icon-${icon})`;
  // Every control needs a name for VoiceOver even though it shows a symbol.
  button.setAttribute('aria-label', label ?? icon ?? 'button');
  Object.assign(button.style, style);

  // Scrollable rows wait for release. Native keyboard and assistive clicks
  // have no preceding pointer press, so handle those here for every control.
  button.addEventListener('click', event => {
    if (!activateOnClick && event.detail !== 0) return;
    soundUnlock();
    sound('click');
    onPress?.(event);
    onRelease?.(event);
  });
  // A held control (Run) must stay active until keyup, even when focus moves.
  if (onRelease) {
    let held = false;
    const release = event => {
      if (!held) return;
      held = false;
      onRelease(event);
    };
    button.addEventListener('keydown', event => {
      if (event.code !== 'Space' && event.code !== 'Enter') return;
      event.preventDefault();
      if (event.repeat || held) return;
      held = true;
      soundUnlock();
      sound('click');
      onPress?.(event);
    });
    button.addEventListener('keyup', event => {
      if (event.code === 'Space' || event.code === 'Enter') release(event);
    });
    button.addEventListener('blur', release);
  }
  if (!activateOnClick) button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    soundUnlock();
    sound('click');
    // Without capture, a thumb that slides off the button never delivers its
    // pointerup and the control sticks down forever.
    button.setPointerCapture(event.pointerId);
    onPress?.(event);
  });

  if (onRelease) {
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, (event) => onRelease(event));
    }
  }

  hud().appendChild(button);
  return button;
}

// Isolate the open directory from the other game controls in the tab order.
export function setDirectoryOpen(panel, toggle, open, initialFocus) {
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  for (const child of hud().children) {
    if (child !== panel) child.inert = open;
  }
  (open ? initialFocus : toggle).focus({ preventScroll: true });
}

/// A text readout — score, timer, lives.
export function addText(text, style = {}) {
  const element = document.createElement('div');
  element.className = 'hud-text';
  element.textContent = text;
  Object.assign(element.style, { position: 'absolute', ...style });
  hud().appendChild(element);
  return element;
}

/// A reusable caption toast for radio tuning and NPC conversation lines.
/// `show` accepts a string or { kicker, speaker, text, duration }.
export function addToast({ className = 'caption-toast' } = {}) {
  const element = document.createElement('div');
  element.className = className;
  element.setAttribute('role', 'status');
  element.setAttribute('aria-live', 'polite');
  element.setAttribute('aria-atomic', 'true');
  element.hidden = true;
  hud().appendChild(element);
  let timer = null;
  const hide = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    element.hidden = true;
  };
  const show = (content, options = {}) => {
    const value = typeof content === 'string' ? { text: content, ...options } : { ...content };
    const parts = [];
    if (value.kicker) {
      const kicker = document.createElement('small');
      kicker.textContent = value.kicker;
      parts.push(kicker);
    }
    if (value.speaker) {
      const speaker = document.createElement('strong');
      speaker.textContent = value.speaker;
      parts.push(speaker);
    }
    const text = document.createElement('span');
    text.textContent = value.text || '';
    parts.push(text);
    element.replaceChildren(...parts);
    element.hidden = false;
    if (timer) clearTimeout(timer);
    const ms = Math.max(1200, Number(value.duration) || 4500);
    timer = setTimeout(hide, ms);
  };
  const dispose = () => {
    hide();
    element.remove();
  };
  return { element, show, hide, dispose };
}

/// Empties the layer. Call when a scene tears down, or its buttons outlive it.
export function clearHUD() {
  hud().replaceChildren();
}
