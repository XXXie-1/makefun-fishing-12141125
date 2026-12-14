// The water's rules, with no pixels in them. A cast is a charge and a flight; a bite is either a
// false tap or the real pull; a fight is a line-tension problem where holding through a surge,
// or hammering the button, is how the line breaks. The renderer only reads this state.

import {
  CATCHES_PER_LIGHT, DAY_GOAL, FISH, FIELD, LURES, MODE, RODS, SPOTS, STARTER_COINS, TIMES, UPGRADES,
} from './config.js';
import { clamp, createRandom, range } from './random.js';

const SAFE_LOW = 0.24;
const SAFE_HIGH = 0.78;

export function getTime(world) {
  return TIMES[world.timeIndex];
}

export function getSpot(world) {
  return SPOTS[world.spotIndex];
}

export function getRod(world) {
  return RODS[world.rodIndex];
}

export function getLure(world) {
  return LURES[world.lureIndex];
}

export function dayEarnings(world) {
  return world.dayCatches.reduce((sum, entry) => sum + entry.value, 0);
}

export function dayWeight(world) {
  return world.dayCatches.reduce((sum, entry) => sum + entry.weight, 0);
}

export function createWorld(seed = 0x71de) {
  const random = createRandom(seed);
  const world = {
    seed,
    random,
    clock: 0,
    mode: MODE.TITLE,
    day: 1,
    timeIndex: 0,
    spotIndex: 0,
    rodIndex: 0,
    lureIndex: 0,
    aimX: 760,
    coins: STARTER_COINS,
    totalEarned: 0,
    catches: [],
    dayCatches: [],
    cast: { charging: false, power: 0, flight: 0, fromX: 460, fromY: 326, toX: 800 },
    float: { visible: false, x: 800, y: 282, surfaceY: 282, depthY: 400, sink: 0, phase: 'idle' },
    bite: { phase: 'none', timer: 0, nibbles: 0 },
    fish: null,
    fight: null,
    result: null,
    particles: [],
    ripples: [],
    message: null,
    upgrades: { line: 0, lens: 0, well: 0, lamp: 0 },
    stats: { casts: 0, landed: 0, lost: 0 },
    hint: 'Move to aim · hold to cast · release',
    shot: null,
  };
  return world;
}

function message(world, title, sub = '', life = 2.2, tone = 'plain') {
  world.message = { title, sub, life, max: life, tone };
}

export function startDay(world, day = 1) {
  world.day = day;
  world.dayCatches = [];
  world.timeIndex = 0;
  world.mode = MODE.AIM;
  world.cast.charging = false;
  world.cast.power = 0;
  world.float.visible = false;
  world.bite = { phase: 'none', timer: 0, nibbles: 0 };
  world.fish = null;
  world.fight = null;
  world.result = null;
  world.particles.length = 0;
  world.ripples.length = 0;
  world.hint = 'Move to aim · hold to cast · release';
  message(world, 'A new day on the tide', 'Ten fish make a day. The light turns with every two.', 3.2);
}

export function nextDay(world) {
  startDay(world, world.day + 1);
  world.coins = Math.max(world.coins, 0);
}

function clearFishing(world) {
  world.cast.charging = false;
  world.cast.power = 0;
  world.float = { visible: false, x: 800, y: 282, surfaceY: 282, depthY: 400, sink: 0, phase: 'idle' };
  world.bite = { phase: 'none', timer: 0, nibbles: 0 };
  world.fish = null;
  world.fight = null;
  world.result = null;
  world.hint = 'Move to aim · hold to cast · release';
}

function keepOverlay(world) {
  return world.mode === MODE.SPOTS || world.mode === MODE.JOURNAL || world.mode === MODE.SHOP || world.mode === MODE.SUMMARY;
}

export function resetToAim(world) {
  clearFishing(world);
  world.mode = MODE.AIM;
}

export function beginCharge(world, aimX) {
  if (world.mode !== MODE.AIM) return;
  world.aimX = clamp(aimX, 470, 1110);
  world.cast.charging = true;
  world.cast.power = 0.12;
  world.mode = MODE.AIM;
  world.hint = 'Release to cast · a long hold reaches the far water';
}

function chooseSpecies(world) {
  const spot = getSpot(world);
  const time = getTime(world);
  const rod = getRod(world);
  const lure = getLure(world);
  const weighted = FISH.map((fish) => {
    let weight = 0.035;
    if (spot.fish.includes(fish.id)) weight += 1.0;
    if (fish.spots.includes(spot.id)) weight += 0.35;
    if (fish.times.includes(time.id)) weight += 0.72;
    if (fish.lures.includes(lure.id)) weight += 0.82;
    if (rod.prefers.includes(fish.id)) weight += 0.26;
    if (lure.prefers.includes(fish.id)) weight += 0.2;
    if (fish.rare) weight *= 0.18;
    return { fish, weight };
  });
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = world.random() * total;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return item.fish;
  }
  return weighted[weighted.length - 1].fish;
}

export function makeFish(world) {
  const species = chooseSpecies(world);
  const sizeRoll = 0.18 + 0.82 * world.random() ** 0.72;
  const weight = species.wt[0] + (species.wt[1] - species.wt[0]) * sizeRoll;
  const length = Math.round(species.len[0] + (species.len[1] - species.len[0]) * sizeRoll);
  const base = species.value[0] + (species.value[1] - species.value[0]) * sizeRoll;
  const bonus = 1 + world.upgrades.well * 0.12;
  return {
    species,
    length,
    weight: Math.round(weight * 10) / 10,
    value: Math.max(1, Math.round(base * bonus)),
    power: species.power * (0.86 + sizeRoll * 0.28),
    x: 800,
    y: 430,
    angle: 0,
  };
}

export function releaseCast(world) {
  if (world.mode !== MODE.AIM || !world.cast.charging) return false;
  const rod = getRod(world);
  const lure = getLure(world);
  const power = clamp(world.cast.power, 0.12, 1);
  const reach = clamp((0.18 + power * 0.82) * rod.cast + lure.cast, 0.12, 1);
  const toX = 470 + reach * 640;
  const near = (power * 0.7 + 0.3) * 0.62 + (1 - reach) * 0.1;
  const surfaceY = 272 + (1 - reach) * 44;
  const depth = (0.35 + lure.depth * 0.95) * rod.depth;
  const depthY = surfaceY + 58 + depth * 156 * (0.72 + near * 0.28);
  world.cast.charging = false;
  world.cast.flight = 0.001;
  world.cast.fromX = 456;
  world.cast.fromY = 326;
  world.cast.toX = toX;
  world.float.visible = false;
  world.float.x = toX;
  world.float.surfaceY = surfaceY;
  world.float.depthY = clamp(depthY, 330, 588);
  world.float.y = surfaceY;
  world.float.phase = 'flight';
  world.float.sink = 0;
  world.mode = MODE.WAIT;
  world.bite = { phase: 'none', timer: 0, nibbles: 0 };
  world.stats.casts += 1;
  world.hint = 'Watch the float. A tap is only a tap.';
  message(world, 'Cast', `${rod.short} · ${lure.name}`, 1.8);
  return true;
}

export function strike(world) {
  if (world.mode === MODE.BITE && world.bite.phase === 'real') {
    hookFish(world);
    return 'hooked';
  }
  if (world.mode === MODE.WAIT && world.bite.phase === 'nibble') {
    world.stats.lost += 1;
    world.mode = MODE.LOST;
    world.result = { kind: 'spooked', timer: 2.2 };
    spawnSplash(world, world.float.x, world.float.surfaceY, 9, 0.55, '#c9e5df');
    message(world, 'Too soon', 'That was a false tap. Let the next one pull the float under.', 2.8, 'warn');
    return 'spooked';
  }
  if (world.mode === MODE.WAIT) {
    world.stats.lost += 1;
    world.mode = MODE.LOST;
    world.result = { kind: 'spooked', timer: 1.8 };
    spawnSplash(world, world.float.x, world.float.surfaceY, 7, 0.4, '#c9e5df');
    message(world, 'Nothing there yet', 'Wait for the float to disappear, not just shiver.', 2.5, 'warn');
    return 'early';
  }
  return 'none';
}

function hookFish(world) {
  const fish = world.fish ?? makeFish(world);
  world.fish = fish;
  world.mode = MODE.FIGHT;
  world.float.visible = false;
  world.fight = {
    tension: 0.5,
    progress: 0.06,
    surge: 0,
    nextSurge: 1.5 + world.random() * 1.5,
    held: false,
    lastTap: -10,
    mashCount: 0,
    flash: 0,
    warning: '',
    stamina: 1,
    outcome: null,
    elapsed: 0,
  };
  spawnSplash(world, fish.x, world.float.surfaceY + 18, 24, 1.25, '#d8f1e8');
  message(world, 'Fish on', 'Hold to reel. Let go when it runs.', 2.4, 'good');
}

export function spawnSplash(world, x, y, count = 12, power = 1, color = '#d7ece7') {
  for (let index = 0; index < count; index += 1) {
    const angle = -Math.PI * (0.12 + world.random() * 0.76);
    const speed = (40 + world.random() * 190) * power;
    world.particles.push({
      x: x + (world.random() - 0.5) * 26 * power,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + world.random() * 0.7,
      max: 1.15,
      size: 1 + world.random() * 2.4,
      color,
    });
  }
  world.ripples.push({ x, y, r: 5, life: 1.4, max: 1.4, power });
}

export function spawnRipple(world, x, y, power = 1) {
  world.ripples.push({ x, y, r: 2, life: 1.2, max: 1.2, power });
}

function snapLine(world) {
  world.stats.lost += 1;
  world.mode = MODE.LOST;
  world.result = { kind: 'snapped', timer: 3.0 };
  spawnSplash(world, world.fish.x, world.fish.y - 12, 26, 1.3, '#d9ece7');
  message(world, 'The line parted', 'Too much tension. Give it line when it surges.', 3, 'bad');
  world.fish = null;
  world.fight = null;
}

function landFish(world) {
  const fish = world.fish;
  if (!fish) return;
  const record = {
    id: `${world.day}-${world.dayCatches.length}-${fish.species.id}`,
    species: fish.species,
    name: fish.species.name,
    shape: fish.species.shape,
    colors: fish.species,
    length: fish.length,
    weight: fish.weight,
    value: fish.value,
    time: getTime(world).name,
    timeId: getTime(world).id,
    spot: getSpot(world).name,
    lure: getLure(world).name,
    day: world.day,
  };
  world.catches.push(record);
  world.dayCatches.push(record);
  world.coins += record.value;
  world.totalEarned += record.value;
  world.stats.landed += 1;
  spawnSplash(world, fish.x, world.float.surfaceY + 6, 30, 1.5, '#e2f5ec');
  world.result = {
    kind: 'landed',
    catch: record,
    timer: 3.0,
    next: world.dayCatches.length >= DAY_GOAL ? 'summary' : 'aim',
  };
  world.mode = MODE.LANDED;
  message(world, record.name, `${record.weight.toFixed(1)} lb · $${record.value}`, 2.6, 'good');
  world.fish = null;
  world.fight = null;
}

export function dismissResult(world) {
  if (world.mode !== MODE.LANDED && world.mode !== MODE.LOST) return false;
  if (world.mode === MODE.LANDED) {
    if (world.result?.next === 'summary') {
      world.mode = MODE.SUMMARY;
      world.result = null;
      return true;
    }
    if (world.dayCatches.length > 0 && world.dayCatches.length % CATCHES_PER_LIGHT === 0 && world.timeIndex < TIMES.length - 1) {
      world.timeIndex += 1;
      const light = getTime(world);
      message(world, `${light.name} light`, 'The water changes colour. So do the fish.', 2.5);
    }
  }
  resetToAim(world);
  return true;
}

export function selectSpot(world, index) {
  if (index < 0 || index >= SPOTS.length) return false;
  world.spotIndex = index;
  if (keepOverlay(world)) clearFishing(world);
  else resetToAim(world);
  message(world, `Rowed to ${getSpot(world).name}`, getSpot(world).blurb, 2.6);
  return true;
}

export function selectTime(world, index) {
  if (index < 0 || index >= TIMES.length) return false;
  world.timeIndex = index;
  if (keepOverlay(world)) clearFishing(world);
  else resetToAim(world);
  message(world, `${getTime(world).name} light`, getTime(world).clock, 2.0);
  return true;
}

export function selectRod(world, index) {
  if (index < 0 || index >= RODS.length) return false;
  world.rodIndex = index;
  if (keepOverlay(world)) clearFishing(world);
  else resetToAim(world);
  message(world, getRod(world).name, getRod(world).note, 2.3);
  return true;
}

export function selectLure(world, index) {
  if (index < 0 || index >= LURES.length) return false;
  world.lureIndex = index;
  if (keepOverlay(world)) clearFishing(world);
  else resetToAim(world);
  message(world, getLure(world).name, getLure(world).note, 2.3);
  return true;
}

export function advanceTime(world) {
  if (world.mode === MODE.FIGHT) return;
  world.timeIndex = (world.timeIndex + 1) % TIMES.length;
  resetToAim(world);
  const light = getTime(world);
  message(world, `${light.name} light`, `${light.clock} · the water turns`, 2.0);
}

export function cycleRod(world, direction = 1) {
  return selectRod(world, (world.rodIndex + direction + RODS.length) % RODS.length);
}

export function cycleLure(world, direction = 1) {
  return selectLure(world, (world.lureIndex + direction + LURES.length) % LURES.length);
}

export function buyUpgrade(world, id) {
  const upgrade = UPGRADES.find((item) => item.id === id);
  if (!upgrade) return { ok: false, reason: 'No such thing in the shed.' };
  const level = world.upgrades[id];
  if (level >= upgrade.costs.length) return { ok: false, reason: `${upgrade.name} is already at its best.` };
  const cost = upgrade.costs[level];
  if (world.coins < cost) return { ok: false, reason: `You need $${cost - world.coins} more.` };
  world.coins -= cost;
  world.upgrades[id] = level + 1;
  return { ok: true, message: `${upgrade.name} upgraded to ${level + 1}.` };
}

function updateParticles(world, dt) {
  for (let index = world.particles.length - 1; index >= 0; index -= 1) {
    const p = world.particles[index];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(index, 1);
      continue;
    }
    p.vy += 260 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let index = world.ripples.length - 1; index >= 0; index -= 1) {
    const ripple = world.ripples[index];
    ripple.life -= dt;
    if (ripple.life <= 0) {
      world.ripples.splice(index, 1);
      continue;
    }
    ripple.r += (36 + ripple.power * 42) * dt;
  }
}

function updateBite(world, dt) {
  const float = world.float;
  if (float.phase === 'flight') {
    world.cast.flight += dt / 0.62;
    const t = clamp(world.cast.flight, 0, 1);
    float.x = world.cast.fromX + (world.cast.toX - world.cast.fromX) * t;
    float.y = world.cast.fromY + (float.surfaceY - world.cast.fromY) * t - Math.sin(t * Math.PI) * 96;
    if (t >= 1) {
      float.phase = 'sinking';
      float.sink = 0;
      float.x = world.cast.toX;
      float.y = float.surfaceY;
      float.visible = true;
      spawnSplash(world, float.x, float.surfaceY, 10, 0.7, '#d7ece7');
    }
    return;
  }

  if (float.phase === 'sinking') {
    float.sink += dt * 1.8;
    float.y = float.surfaceY + (float.depthY - float.surfaceY) * Math.min(1, float.sink);
    if (float.sink >= 1) {
      float.phase = 'waiting';
      world.bite.phase = 'wait';
      world.bite.timer = (getTime(world).id === 'night' ? 1.0 : 1.8) + world.random() * 2.1 - world.upgrades.lamp * 0.12;
      world.hint = 'A tap is not a bite. Wait for the float to go under.';
    }
    return;
  }

  if (world.mode === MODE.WAIT) {
    if (world.bite.phase === 'nibble') {
      float.y = float.depthY + Math.sin(world.clock * 15) * 3;
      if (world.bite.timer > 0) {
        world.bite.timer -= dt;
        if (world.bite.timer <= 0) {
          world.bite.phase = 'wait';
          world.bite.timer = 0.55 + world.random() * 0.7;
        }
      }
      return;
    }
    world.bite.timer -= dt;
    if (world.bite.timer <= 0) {
      if (world.bite.nibbles < 2) {
        world.bite.nibbles += 1;
        world.bite.phase = 'nibble';
        world.bite.timer = 0.42 + world.random() * 0.24;
        spawnRipple(world, float.x, float.surfaceY, 0.35);
        float.y = float.depthY + 4;
        world.hint = 'Tap… tap… not yet.';
      } else {
        world.bite.phase = 'real';
        world.mode = MODE.BITE;
        world.bite.timer = 1.0 + world.upgrades.lens * 0.1;
        float.y = float.depthY + 22;
        spawnSplash(world, float.x, float.surfaceY, 18, 1.05, '#e4f4ec');
        message(world, 'BITE', 'Strike now — click or press Space.', 1.1, 'alert');
        world.hint = 'STRIKE!';
      }
    }
    return;
  }

  if (world.mode === MODE.BITE) {
    float.y = float.depthY + 38 + Math.sin(world.clock * 24) * 5;
    if (world.bite.timer > 0) {
      world.bite.timer -= dt;
      if (world.bite.timer <= 0) {
        world.stats.lost += 1;
        world.mode = MODE.LOST;
        world.result = { kind: 'missed', timer: 2.2 };
        message(world, 'It let go', 'The bite was there. The strike was late.', 2.6, 'warn');
      }
    }
  }
}

function updateFight(world, dt, held) {
  const fish = world.fish;
  const fight = world.fight;
  const rod = getRod(world);
  if (!fish || !fight) return;
  fight.elapsed += dt;
  fight.flash = Math.max(0, fight.flash - dt);
  fight.stamina = clamp(1 - fight.progress * 0.88, 0, 1);

  if (fight.surge <= 0) {
    fight.nextSurge -= dt;
    if (fight.nextSurge <= 0) {
      fight.surge = 0.9 + world.random() * 1.1;
      fight.nextSurge = 2.8 + world.random() * 2.4;
      fish.y = 430;
      spawnSplash(world, fish.x, world.float.surfaceY + 12, 14, 0.9, '#dbeee9');
      message(world, 'SURGE', 'Ease off — let the line run.', 1.2, 'warn');
      world.hint = 'SURGE · RELEASE';
    }
  } else {
    fight.surge -= dt;
    if (fight.surge <= 0) {
      world.hint = 'Hold to reel · release on the run';
      message(world, 'It turns', 'Reel while the line is green.', 1.3, 'good');
    }
  }

  const inSafe = fight.tension >= SAFE_LOW && fight.tension <= SAFE_HIGH;
  if (held) {
    const runLoad = fight.surge > 0 ? 2.15 : 1.0;
    const lineEase = 1 - world.upgrades.line * 0.09;
    fight.tension += dt * (0.19 + fish.power * 0.105) * runLoad * lineEase / Math.max(0.6, rod.strength);
    fight.progress += dt * 0.10 * rod.reel * (inSafe ? 1 : 0.28) * (fight.surge > 0 ? 0.42 : 1);
    if (!inSafe && fight.tension > SAFE_HIGH) fight.flash = 0.3;
  } else {
    fight.tension -= dt * (0.19 + rod.strength * 0.035);
    fight.progress -= dt * (fight.surge > 0 ? 0.038 : 0.012);
  }

  if (fight.surge > 0 && !held) fight.tension -= dt * 0.025;
  fight.tension = clamp(fight.tension, 0, 1.08);
  fight.progress = clamp(fight.progress, 0, 1);

  if (held && !fight.held) {
    if (world.clock - fight.lastTap < 0.15) fight.mashCount += 1;
    else fight.mashCount = 0;
    fight.lastTap = world.clock;
    if (fight.mashCount >= 3) {
      fight.tension = clamp(fight.tension + 0.11, 0, 1.05);
      fight.mashCount = 0;
      fight.flash = 0.65;
      message(world, 'Don’t mash', 'Short taps shock the rod. One smooth hold.', 1.8, 'bad');
    }
  }
  fight.held = held;

  if (fight.tension >= 1.0) {
    snapLine(world);
    return;
  }

  const bob = Math.sin(world.clock * (fight.surge > 0 ? 8 : 4.2));
  fish.x = 790 + bob * (fight.surge > 0 ? 52 : 26) + (fight.progress - 0.5) * 30;
  fish.y = 430 + Math.sin(world.clock * 2.6) * 15 + (fight.surge > 0 ? -20 : 0);
  fish.angle = bob * 0.14;
  if (fight.progress >= 1) landFish(world);
}

export function update(world, dt, held = false) {
  world.clock += dt;
  if (world.message) {
    world.message.life -= dt;
    if (world.message.life <= 0) world.message = null;
  }
  updateParticles(world, dt);

  if (world.mode === MODE.AIM && world.cast.charging) {
    world.cast.power = clamp(world.cast.power + dt * 0.82, 0.12, 1);
  }

  if (world.mode === MODE.WAIT || world.mode === MODE.BITE) updateBite(world, dt);
  if (world.mode === MODE.FIGHT) updateFight(world, dt, held);

  if (world.mode === MODE.LANDED || world.mode === MODE.LOST) {
    if (world.result) {
      world.result.timer -= dt;
      if (world.result.timer <= 0) dismissResult(world);
    }
  }
}
