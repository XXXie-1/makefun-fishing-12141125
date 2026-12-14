// The four real screens behind the screenshot queries. Each one is a normal world state built
// from the same fish, spots, rods, lures and catches the game uses; the renderer paints it exactly
// as it paints a live fight. `?shot=cover|fight|journal|spots`.

import { FISH, LURES, MODE, SPOTS, TIMES } from './config.js';
import { spawnSplash } from './world.js';

function fishById(id) {
  return FISH.find((fish) => fish.id === id) ?? FISH[0];
}

function record(speciesId, weight, length, value, timeIndex, spotIndex, lureId, day = 1) {
  const species = fishById(speciesId);
  return {
    id: `${speciesId}-${weight}-${timeIndex}`,
    species,
    name: species.name,
    shape: species.shape,
    colors: species,
    weight,
    length,
    value,
    time: TIMES[timeIndex].name,
    timeId: TIMES[timeIndex].id,
    spot: SPOTS[spotIndex].name,
    lure: LURES.find((lure) => lure.id === lureId)?.name ?? LURES[0].name,
    day,
  };
}

function setCatchList(world, list, coins) {
  world.dayCatches = list;
  world.catches = list.slice();
  world.coins = coins;
  world.totalEarned = list.reduce((sum, entry) => sum + entry.value, 0);
  world.stats.landed = list.length;
  world.stats.casts = Math.max(list.length + 2, 8);
}

function scatterSplash(world, x, y, count, strength) {
  spawnSplash(world, x, y, count, strength, '#e6f7ee');
  for (const particle of world.particles) {
    particle.x += (world.random() - 0.5) * 72 * strength;
    particle.y -= world.random() * 54 * strength;
    particle.vx *= 0.7;
    particle.vy = -Math.abs(particle.vy) * 0.9;
  }
  world.ripples.push({ x, y, r: 18, life: 1.2, max: 1.2, power: 1.2 });
  world.ripples.push({ x: x + 18, y: y + 4, r: 8, life: 0.9, max: 0.9, power: 0.6 });
}

function fightState(world, speciesId, weight, length, value, x, y, tension, progress, surge, timeIndex, spotIndex, rodIndex, lureIndex) {
  world.mode = MODE.FIGHT;
  world.timeIndex = timeIndex;
  world.spotIndex = spotIndex;
  world.rodIndex = rodIndex;
  world.lureIndex = lureIndex;
  const species = fishById(speciesId);
  world.fish = {
    species,
    weight,
    length,
    value,
    power: species.power,
    x,
    y,
    angle: -0.08,
  };
  world.fight = {
    tension,
    progress,
    surge,
    nextSurge: 2.2,
    held: false,
    lastTap: -10,
    mashCount: 0,
    flash: surge > 0 ? 0.2 : 0,
    warning: '',
    stamina: 1 - progress * 0.88,
    outcome: null,
    elapsed: 2.4,
  };
  world.float.visible = false;
  world.message = null;
  world.hint = surge > 0 ? 'SURGE · RELEASE' : 'Hold to reel · release on the run';
}

export function stageShot(world, name) {
  world.shot = name;
  world.message = null;
  world.clock = 12.4;

  if (name === 'cover') {
    const catches = [
      record('sea-trout', 4.8, 61, 31, 2, 0, 'minnow'),
      record('silver-bream', 2.6, 47, 21, 2, 0, 'spoon'),
      record('marsh-pike', 7.9, 88, 44, 3, 0, 'minnow'),
      record('bluefin-trevally', 11.6, 74, 64, 3, 1, 'spoon'),
      record('coral-grouper', 13.2, 86, 58, 3, 1, 'jig'),
      record('moon-snapper', 8.4, 68, 49, 4, 1, 'glow'),
      record('tidal-tarpon', 28.4, 142, 186, 3, 1, 'spoon'),
    ];
    setCatchList(world, catches, 284);
    fightState(world, 'tidal-tarpon', 28.4, 142, 186, 826, 310, 0.84, 0.74, 0, 3, 1, 1, 0);
    world.fish.angle = -0.11;
    world.dayCatches = catches;
    scatterSplash(world, 826, 274, 34, 1.6);
    return;
  }

  if (name === 'fight') {
    const catches = [
      record('sea-trout', 3.9, 55, 27, 0, 0, 'minnow'),
      record('silver-bream', 2.1, 43, 18, 0, 0, 'spoon'),
      record('marsh-pike', 6.8, 81, 39, 1, 0, 'minnow'),
      record('marsh-pike', 4.4, 69, 30, 1, 0, 'spoon'),
      record('sea-trout', 4.2, 57, 29, 1, 0, 'minnow'),
    ];
    setCatchList(world, catches, 148);
    fightState(world, 'marsh-pike', 9.2, 91, 47, 796, 432, 0.62, 0.47, 0.95, 1, 0, 0, 1);
    world.fish.angle = 0.10;
    scatterSplash(world, 796, 272, 9, 0.5);
    return;
  }

  if (name === 'journal') {
    const catches = [
      record('sea-trout', 4.2, 58, 29, 0, 2, 'glow'),
      record('ghost-carp', 9.4, 84, 39, 4, 2, 'glow'),
      record('lantern-eel', 5.6, 112, 41, 4, 2, 'glow'),
      record('moon-snapper', 7.8, 66, 31, 4, 2, 'jig'),
      record('night-ray', 14.8, 121, 58, 4, 2, 'glow'),
      record('ghost-carp', 11.2, 91, 44, 4, 2, 'spoon'),
      record('lantern-eel', 4.8, 104, 37, 4, 2, 'jig'),
      record('moon-snapper', 10.6, 73, 49, 4, 2, 'glow'),
    ];
    setCatchList(world, catches, 312);
    world.mode = MODE.JOURNAL;
    world.timeIndex = 4;
    world.spotIndex = 2;
    world.rodIndex = 2;
    world.lureIndex = 3;
    world.hint = '';
    return;
  }

  if (name === 'spots') {
    const catches = [
      record('sea-trout', 3.4, 51, 24, 0, 0, 'minnow'),
      record('silver-bream', 2.2, 44, 18, 0, 0, 'spoon'),
      record('marsh-pike', 5.2, 73, 33, 0, 0, 'minnow'),
    ];
    setCatchList(world, catches, 184);
    world.mode = MODE.SPOTS;
    world.timeIndex = 0;
    world.spotIndex = 0;
    world.rodIndex = 0;
    world.lureIndex = 0;
    world.hint = '';
    return;
  }

  world.mode = MODE.TITLE;
}
