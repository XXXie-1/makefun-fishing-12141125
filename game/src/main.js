// Boot and the real-time loop. The world advances in fixed 1/60 s steps; the scene repaints every
// animation frame. `?shot=cover|fight|journal|spots` stages a real state for the four screenshots
// and sets window.__shotReady once those frames have been painted.

import { clamp } from './random.js';
import { FIELD, MODE } from './config.js';
import {
  advanceTime, beginCharge, buyUpgrade, createWorld, cycleLure, cycleRod, dismissResult,
  nextDay, releaseCast, resetToAim, selectLure, selectRod, selectSpot, selectTime, startDay,
  strike, update,
} from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { hitHud, hitJournal, hitShop, hitSpots, hitSummary } from './ui.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 0x71de;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.toField);

if (shot) stageShot(world, shot);
else world.mode = MODE.TITLE;

let last = performance.now();
let accumulator = 0;
let lastDown = false;
let shotFrames = 0;
let announced = false;

function announce(message) {
  if (status) status.textContent = message;
}

function active() {
  return world.mode === MODE.AIM || world.mode === MODE.WAIT || world.mode === MODE.BITE
    || world.mode === MODE.FIGHT || world.mode === MODE.LANDED || world.mode === MODE.LOST;
}

function startGame() {
  startDay(world, 1);
  announce('Tidewater. Move to aim, hold to charge, release to cast. Hold to reel, release on a surge.');
}

function openOverlay(mode, message) {
  if (world.mode === MODE.TITLE || world.mode === MODE.FIGHT) return false;
  if (world.mode === mode) return false;
  world.overlayReturn = world.mode;
  world.mode = mode;
  if (message) announce(message);
  return true;
}

function closeOverlay() {
  const back = world.overlayReturn ?? MODE.AIM;
  world.overlayReturn = null;
  if (back === MODE.SUMMARY) {
    world.mode = MODE.SUMMARY;
  } else if ((back === MODE.LANDED || back === MODE.LOST) && world.result) {
    world.mode = back;
  } else {
    resetToAim(world);
  }
  announce('Back on the water.');
}

function useJournal() {
  if (world.mode === MODE.JOURNAL) closeOverlay();
  else if (openOverlay(MODE.JOURNAL, 'Field journal. The day is paused.')) {
    announce('Field journal. Click an upgrade to buy it, or Tab to close.');
  }
}

function useMap() {
  if (world.mode === MODE.SPOTS) closeOverlay();
  else if (openOverlay(MODE.SPOTS, 'The three grounds. Choose water, light and tackle.')) {
    announce('Chart of the three grounds. Choose a spot, light, rod or lure.');
  }
}

function useShop() {
  if (world.mode === MODE.SHOP) closeOverlay();
  else if (openOverlay(MODE.SHOP, 'The tackle shed.')) announce('Tackle shed. Click an upgrade to buy it.');
}

function buy(id) {
  const result = buyUpgrade(world, id);
  announce(result.ok ? result.message : result.reason);
  world.message = result.ok
    ? { title: 'Tackle upgraded', sub: result.message, life: 2.6, max: 2.6, tone: 'good' }
    : { title: 'The shed says no', sub: result.reason, life: 2.2, max: 2.2, tone: 'warn' };
}

function handleKey(code) {
  if (world.mode === MODE.TITLE) {
    if (code === 'Space' || code === 'Enter' || code === 'KeyJ') startGame();
    return;
  }

  if (code === 'Escape') {
    if (world.mode === MODE.JOURNAL || world.mode === MODE.SPOTS || world.mode === MODE.SHOP) closeOverlay();
    return;
  }
  if (code === 'Tab') {
    useJournal();
    return;
  }
  if (code === 'KeyM') {
    useMap();
    return;
  }
  if (code === 'KeyB') {
    useShop();
    return;
  }
  if (code === 'KeyT') {
    if (world.mode !== MODE.FIGHT) advanceTime(world);
    return;
  }
  if (code === 'KeyR') {
    if (world.mode === MODE.AIM) cycleRod(world);
    return;
  }
  if (code === 'KeyL') {
    if (world.mode === MODE.AIM) cycleLure(world);
    return;
  }
  if (world.mode === MODE.SPOTS && /^Digit[1-3]$/.test(code)) {
    selectSpot(world, Number(code.slice(-1)) - 1);
    return;
  }
  if (code === 'ArrowLeft' || code === 'KeyA') {
    world.aimX = clamp(world.aimX - 34, 470, 1110);
    return;
  }
  if (code === 'ArrowRight' || code === 'KeyD') {
    world.aimX = clamp(world.aimX + 34, 470, 1110);
    return;
  }

  if (code === 'Space' || code === 'Enter') {
    if (world.mode === MODE.AIM) {
      beginCharge(world, world.aimX);
      announce('Charging a cast.');
    } else if (world.mode === MODE.WAIT || world.mode === MODE.BITE) {
      const outcome = strike(world);
      announce(outcome === 'hooked' ? 'Fish on. Hold to reel, release when it runs.' : 'Nothing hooked.');
    } else if (world.mode === MODE.LANDED || world.mode === MODE.LOST) {
      dismissResult(world);
    }
  }
}

function handlePress(x, y) {
  if (world.mode === MODE.TITLE) {
    startGame();
    return;
  }
  if (world.mode === MODE.JOURNAL) {
    const hit = hitJournal(x, y);
    if (hit?.action === 'close') closeOverlay();
    else if (hit?.action === 'upgrade') buy(hit.id);
    return;
  }
  if (world.mode === MODE.SPOTS) {
    const hit = hitSpots(x, y);
    if (!hit) return;
    if (hit.action === 'close') closeOverlay();
    else if (hit.action === 'spot') selectSpot(world, hit.index);
    else if (hit.action === 'time') selectTime(world, hit.index);
    else if (hit.action === 'rod') selectRod(world, hit.index);
    else if (hit.action === 'lure') selectLure(world, hit.index);
    return;
  }
  if (world.mode === MODE.SHOP) {
    const hit = hitShop(x, y);
    if (hit?.action === 'close') closeOverlay();
    else if (hit?.action === 'upgrade') buy(hit.id);
    return;
  }
  if (world.mode === MODE.SUMMARY) {
    const hit = hitSummary(x, y);
    if (hit?.action === 'next') {
      nextDay(world);
      announce(`Day ${world.day}. The water is waiting.`);
    } else if (hit?.action === 'journal') {
      world.overlayReturn = MODE.SUMMARY;
      world.mode = MODE.JOURNAL;
    }
    return;
  }
  if (world.mode === MODE.LANDED || world.mode === MODE.LOST) {
    dismissResult(world);
    return;
  }

  const hud = hitHud(x, y);
  if (hud === 'journal') {
    useJournal();
    return;
  }
  if (hud === 'map') {
    useMap();
    return;
  }

  if (world.mode === MODE.AIM) {
    world.aimX = clamp(x, 470, 1110);
    beginCharge(world, world.aimX);
    announce('Charging a cast. Release to send it.');
  } else if (world.mode === MODE.WAIT || world.mode === MODE.BITE) {
    const outcome = strike(world);
    announce(outcome === 'hooked' ? 'Fish on. Hold to reel, release when it runs.' : 'Nothing hooked.');
  }
}

function handleRelease() {
  if (world.mode === MODE.AIM && world.cast.charging) {
    releaseCast(world);
    announce('Cast. Watch the float; strike when it goes under.');
  }
}

function handleInput() {
  let key = input.takeKey();
  while (key !== null) {
    handleKey(key);
    key = input.takeKey();
  }
  let press = input.takePressed();
  while (press !== null) {
    handlePress(press.x, press.y);
    press = input.takePressed();
  }
  let release = input.takeReleased();
  while (release !== null) {
    handleRelease();
    release = input.takeReleased();
  }

  if (world.mode === MODE.AIM) {
    world.aimX = clamp(input.x, 470, 1110);
  }

  if (lastDown && !input.down) handleRelease();
  lastDown = input.down;
}

function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;

  if (shot) {
    world.clock += 0.012;
    renderer.draw(world);
    shotFrames += 1;
    if (shotFrames >= 4) window.__shotReady = true;
    return;
  }

  handleInput();
  accumulator += delta;
  let steps = 0;
  while (accumulator >= STEP && steps < 8) {
    if (active()) update(world, STEP, input.down);
    accumulator -= STEP;
    steps += 1;
  }
  if (accumulator > STEP * 2) accumulator = 0;

  renderer.draw(world);

  if (!announced) {
    announced = true;
    if (world.mode === MODE.TITLE) announce('Tidewater. Click or press Space to start.');
  }
}

canvas.addEventListener('pointermove', () => {
  if (world.mode === MODE.AIM) world.aimX = clamp(input.x, 470, 1110);
});

window.__tidewater = {
  world,
  renderer,
  startGame,
  stage(name) {
    stageShot(world, name);
    shotFrames = 0;
    window.__shotReady = false;
  },
  FIELD,
};

requestAnimationFrame(frame);
