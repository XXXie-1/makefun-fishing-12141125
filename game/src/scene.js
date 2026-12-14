// The painter. Sky, water, weather, land, the angler, the rod and the line are all drawn live from
// the world state and the almanac's palette. Everything is vector: no images, no external fonts,
// no network. The fixed 1280x720 composition is designed to read when it is shrunk to a thumbnail.

import { FIELD, FONT, SPOTS, TIMES } from './config.js';
import { clamp } from './random.js';
import { drawFishSprite, fishGeometry } from './fish.js';

const ANCHORS = [
  { x: 252, y: 620 },
  { x: 302, y: 610 },
  { x: 252, y: 620 },
];

const CLOUDS = [
  { x: 178, y: 116, w: 160, h: 26, a: 0.65 },
  { x: 350, y: 82, w: 120, h: 18, a: 0.55 },
  { x: 618, y: 142, w: 210, h: 30, a: 0.62 },
  { x: 840, y: 84, w: 150, h: 24, a: 0.48 },
  { x: 1090, y: 132, w: 190, h: 26, a: 0.58 },
  { x: 1198, y: 72, w: 110, h: 16, a: 0.4 },
  { x: 470, y: 196, w: 250, h: 24, a: 0.4 },
];

const STARS = Array.from({ length: 84 }, (_, index) => ({
  x: (index * 157.7 + 41) % 1280,
  y: (index * 67.3 + 17) % 222,
  r: 0.5 + (index % 4) * 0.35,
  a: 0.25 + (index % 7) * 0.09,
  p: index * 0.63,
}));

const GLINTS = Array.from({ length: 54 }, (_, index) => ({
  x: ((index * 83.4) % 300) - 150,
  y: 270 + ((index * 47.9) % 430),
  w: 5 + (index % 9) * 7,
  a: 0.04 + (index % 6) * 0.018,
  p: index * 0.47,
}));

const REEDS = Array.from({ length: 34 }, (_, index) => ({
  x: 8 + ((index * 41) % 136),
  h: 54 + ((index * 53) % 92),
  lean: -0.10 + ((index * 17) % 30) / 100,
  p: index * 0.73,
}));

const FIREFLIES = Array.from({ length: 22 }, (_, index) => ({
  x: 60 + ((index * 137) % 1160),
  y: 360 + ((index * 67) % 330),
  p: index * 0.81,
  r: 0.8 + (index % 3) * 0.45,
}));

function rgba(hex, alpha) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const number = Number.parseInt(full, 16);
  const r = (number >> 16) & 255;
  const g = (number >> 8) & 255;
  const b = number & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function anchorFor(world) {
  return ANCHORS[world.spotIndex] ?? ANCHORS[0];
}

export function getRig(world) {
  const anchor = anchorFor(world);
  const hand = { x: anchor.x + 29, y: anchor.y - 108 };
  let tip;
  let bend = 0;
  if (world.mode === 'fight') {
    const tension = world.fight?.tension ?? 0.5;
    bend = 0.35 + tension * 0.55;
    tip = { x: anchor.x + 190 - tension * 18, y: anchor.y - 246 + tension * 20 };
  } else if (world.mode === 'aim') {
    bend = 0.08 + (world.cast?.power ?? 0) * 0.16;
    tip = { x: anchor.x + 222, y: anchor.y - 270 + (1 - (world.cast?.power ?? 0)) * 52 };
  } else if (world.mode === 'wait' || world.mode === 'bite') {
    bend = 0.16;
    tip = { x: anchor.x + 198, y: anchor.y - 234 };
  } else if (world.mode === 'landed' || world.mode === 'lost') {
    bend = 0.18;
    tip = { x: anchor.x + 184, y: anchor.y - 224 };
  } else {
    bend = 0.1;
    tip = { x: anchor.x + 205, y: anchor.y - 250 };
  }
  return { hand, tip, anchor, bend };
}

function controlFor(rig) {
  return {
    x: (rig.hand.x + rig.tip.x) / 2 + 10,
    y: (rig.hand.y + rig.tip.y) / 2 + rig.bend * 42,
  };
}

function pointOnQuad(a, b, c, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    y: u * u * a.y + 2 * u * t * b.y + t * t * c.y,
  };
}

function drawSky(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.horizon + 60);
  g.addColorStop(0, time.sky[0]);
  g.addColorStop(0.46, time.sky[1]);
  g.addColorStop(0.78, time.sky[2]);
  g.addColorStop(1, time.sky[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.horizon + 60);

  if (time.stars) {
    for (const star of STARS) {
      const twinkle = 0.72 + Math.sin(world.clock * 1.3 + star.p) * 0.28;
      ctx.fillStyle = `rgba(235, 244, 226, ${star.a * twinkle})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const sun = time.sun;
  const halo = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.35, sun.x, sun.y, sun.r * 7.0);
  halo.addColorStop(0, rgba(sun.glow, 0.52));
  halo.addColorStop(0.22, rgba(sun.glow, 0.19));
  halo.addColorStop(0.62, rgba(sun.glow, 0.055));
  halo.addColorStop(1, rgba(sun.glow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - sun.r * 7, sun.y - sun.r * 7, sun.r * 14, sun.r * 14);

  ctx.fillStyle = sun.color;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  ctx.fill();

  if (sun.moon) {
    ctx.fillStyle = 'rgba(142, 160, 172, 0.26)';
    ctx.beginPath();
    ctx.arc(sun.x - sun.r * 0.28, sun.y - sun.r * 0.12, sun.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(92, 110, 124, 0.28)';
    for (const crater of [[0.22, 0.18, 0.18], [-0.45, 0.25, 0.12], [-0.08, -0.38, 0.10], [0.42, -0.22, 0.09]]) {
      ctx.beginPath();
      ctx.arc(sun.x + sun.r * crater[0], sun.y + sun.r * crater[1], sun.r * crater[2], 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = rgba('#ffffff', 0.42);
    ctx.beginPath();
    ctx.arc(sun.x - sun.r * 0.18, sun.y - sun.r * 0.2, sun.r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const cloud of CLOUDS) {
    const alpha = cloud.a * time.cloudAlpha * 1.8;
    const drift = Math.sin(world.clock * 0.015 + cloud.x * 0.01) * 10;
    softCloud(ctx, cloud.x + drift, cloud.y, cloud.w, cloud.h, time.cloud, alpha);
  }

  const haze = ctx.createLinearGradient(0, FIELD.horizon - 34, 0, FIELD.horizon + 26);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(0.65, time.haze);
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, FIELD.horizon - 40, FIELD.width, 80);

  drawBirds(ctx, world, time);
}

function softCloud(ctx, x, y, w, h, color, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  for (const [ox, oy, scale, lift] of [[0, 0, 1, 0], [-w * 0.28, h * 0.18, 0.58, 0.1], [w * 0.25, h * 0.22, 0.5, 0.05]]) {
    const rx = w * scale * 0.5;
    const ry = h * scale;
    const g = ctx.createRadialGradient(ox, oy - lift * ry, 2, ox, oy, rx);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.46, rgba(color, alpha * 0.65));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, world, time) {
  const tint = time.id === 'night' ? 'rgba(186, 209, 216, 0.45)' : 'rgba(21, 38, 42, 0.55)';
  ctx.strokeStyle = tint;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  for (let index = 0; index < 4; index += 1) {
    const x = 700 + index * 58 + Math.sin(world.clock * 0.1 + index) * 12;
    const y = 112 + index * 15 + Math.sin(world.clock * 0.7 + index * 2) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.quadraticCurveTo(x - 2, y - 5, x, y);
    ctx.quadraticCurveTo(x + 2, y - 5, x + 6, y);
    ctx.stroke();
  }
}

function drawHills(ctx, world, time) {
  const horizon = FIELD.horizon;

  ctx.fillStyle = time.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.lineTo(0, 224);
  ctx.bezierCurveTo(86, 206, 148, 226, 222, 236);
  ctx.bezierCurveTo(308, 247, 356, 218, 430, 238);
  ctx.bezierCurveTo(548, 268, 640, 240, 760, 246);
  ctx.bezierCurveTo(900, 252, 1030, 226, 1110, 238);
  ctx.bezierCurveTo(1180, 247, 1230, 235, 1280, 242);
  ctx.lineTo(1280, horizon);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = time.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.lineTo(0, 242);
  ctx.bezierCurveTo(92, 228, 158, 246, 226, 252);
  ctx.bezierCurveTo(290, 258, 338, 246, 408, 252);
  ctx.bezierCurveTo(540, 264, 610, 252, 720, 258);
  ctx.bezierCurveTo(820, 264, 900, 250, 976, 255);
  ctx.bezierCurveTo(1080, 262, 1176, 250, 1280, 257);
  ctx.lineTo(1280, horizon);
  ctx.closePath();
  ctx.fill();

  if (world.spotIndex === 0) drawLighthouse(ctx, world, time);
  if (world.spotIndex === 1) drawSailboat(ctx, world, time);
  if (world.spotIndex === 2) drawMarshTrees(ctx, world, time);
}

function drawLighthouse(ctx, world, time) {
  const x = 138;
  const base = 210;
  ctx.fillStyle = time.hillNear;
  ctx.beginPath();
  ctx.moveTo(94, 239);
  ctx.quadraticCurveTo(132, 218, 182, 236);
  ctx.lineTo(182, 252);
  ctx.lineTo(94, 252);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d5c7aa';
  ctx.beginPath();
  ctx.moveTo(x - 9, base);
  ctx.lineTo(x - 5, 164);
  ctx.lineTo(x + 5, 164);
  ctx.lineTo(x + 9, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9c5844';
  ctx.fillRect(x - 7, 181, 14, 9);
  ctx.fillRect(x - 6, 202, 12, 8);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x - 7, 158, 14, 7);
  ctx.fillStyle = time.sun.glow;
  ctx.globalAlpha = time.id === 'night' ? 0.9 : 0.4;
  ctx.fillRect(x - 4, 151, 8, 8);
  ctx.globalAlpha = 1;

  if (time.id !== 'noon') {
    const beam = ctx.createLinearGradient(x, 154, x + 260, 184);
    beam.addColorStop(0, rgba(time.sun.glow, 0.32));
    beam.addColorStop(1, rgba(time.sun.glow, 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + 4, 151);
    ctx.lineTo(x + 300, 98);
    ctx.lineTo(x + 300, 208);
    ctx.lineTo(x + 4, 161);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(8, 17, 20, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 9, base);
  ctx.lineTo(x - 8, 252);
  ctx.stroke();
}

function drawSailboat(ctx, world, time) {
  const x = 1080;
  const y = 230;
  ctx.fillStyle = 'rgba(14, 30, 37, 0.8)';
  ctx.beginPath();
  ctx.moveTo(x - 22, y);
  ctx.quadraticCurveTo(x, y + 9, x + 24, y);
  ctx.lineTo(x + 17, y + 6);
  ctx.quadraticCurveTo(x, y + 13, x - 16, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(231, 224, 198, 0.8)';
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 4);
  ctx.lineTo(x - 2, y - 50);
  ctx.lineTo(x + 22, y - 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(229, 204, 169, 0.6)';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 5);
  ctx.lineTo(x - 4, y - 39);
  ctx.lineTo(x - 22, y - 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 37, 42, 0.55)';
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 1);
  ctx.lineTo(x - 2, y - 52);
  ctx.stroke();
}

function drawMarshTrees(ctx, world, time) {
  ctx.strokeStyle = time.hillNear;
  ctx.fillStyle = time.hillNear;
  for (const [x, h, lean] of [[34, 86, 0.12], [78, 64, -0.18], [112, 96, 0.04], [1238, 74, -0.12]]) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 256);
    ctx.quadraticCurveTo(x + lean * 30, 256 - h * 0.55, x + lean * 50, 256 - h);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let branch = 1; branch <= 3; branch += 1) {
      const yy = 256 - h * (0.35 + branch * 0.16);
      ctx.beginPath();
      ctx.moveTo(x + lean * yy * 0.08, yy);
      ctx.lineTo(x + (branch % 2 ? -1 : 1) * (18 + branch * 7), yy - 12);
      ctx.stroke();
    }
    ctx.fillStyle = time.hillFar;
    ctx.beginPath();
    ctx.ellipse(x + lean * 52, 256 - h - 3, 23, 8, lean, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, world, time) {
  const top = FIELD.horizon;
  const g = ctx.createLinearGradient(0, top, 0, FIELD.height);
  g.addColorStop(0, time.water[0]);
  g.addColorStop(0.34, time.water[1]);
  g.addColorStop(1, time.water[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, FIELD.width, FIELD.height - top);

  const surface = ctx.createLinearGradient(0, top, 0, top + 100);
  surface.addColorStop(0, rgba(time.waterLight, 0.22));
  surface.addColorStop(1, rgba(time.waterLight, 0));
  ctx.fillStyle = surface;
  ctx.fillRect(0, top, FIELD.width, 100);

  ctx.strokeStyle = rgba(time.waterLight, 0.55);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, top + 0.5);
  ctx.lineTo(FIELD.width, top + 0.5);
  ctx.stroke();

  for (let band = 0; band < 15; band += 1) {
    const y = top + 13 + band * band * 2.18 + 4;
    const amp = 1.0 + band * 0.36;
    const phase = world.clock * (0.34 + band * 0.015) + band * 0.58;
    ctx.beginPath();
    for (let x = -20; x <= FIELD.width + 20; x += 18) {
      const yy = y + Math.sin(x * 0.011 + phase) * amp + Math.sin(x * 0.024 - phase * 1.7) * amp * 0.32;
      if (x === -20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.strokeStyle = rgba(time.waterLight, 0.085 + band * 0.008);
    ctx.lineWidth = 0.8 + (band % 3) * 0.25;
    ctx.stroke();
  }

  const sun = time.sun;
  const column = ctx.createLinearGradient(sun.x - 170, top, sun.x + 170, top);
  column.addColorStop(0, rgba(time.glint, 0));
  column.addColorStop(0.32, rgba(time.glint, 0.10));
  column.addColorStop(0.5, rgba(time.glint, 0.19));
  column.addColorStop(0.68, rgba(time.glint, 0.10));
  column.addColorStop(1, rgba(time.glint, 0));
  ctx.fillStyle = column;
  ctx.fillRect(sun.x - 170, top + 2, 340, 460);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let index = 0; index < 34; index += 1) {
    const y = top + 10 + index * 17;
    const width = 6 + index * 5.2;
    const alpha = 0.12 + (1 - index / 34) * 0.14;
    ctx.fillStyle = rgba(time.glint, alpha);
    ctx.beginPath();
    ctx.ellipse(sun.x + Math.sin(index * 0.86 + world.clock * 0.42) * 14, y, width, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const glint of GLINTS) {
    const pulse = 0.55 + Math.sin(world.clock * 1.8 + glint.p) * 0.45;
    ctx.fillStyle = rgba(time.glint, glint.a * pulse);
    ctx.beginPath();
    ctx.ellipse(sun.x + glint.x, glint.y, glint.w, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  for (let band = 0; band < 6; band += 1) {
    const y = 484 + band * 42;
    const alpha = 0.06 + band * 0.016;
    ctx.fillStyle = rgba(time.water[2], alpha);
    ctx.beginPath();
    ctx.moveTo(-20, y);
    for (let x = -20; x <= FIELD.width + 30; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.008 + world.clock * 0.32 + band) * (3 + band * 1.2));
    }
    ctx.lineTo(FIELD.width + 30, FIELD.height);
    ctx.lineTo(-20, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  for (let index = 0; index < 15; index += 1) {
    const x = 30 + index * 88 + Math.sin(index * 2.1) * 28;
    const y = 610 + (index % 4) * 22;
    ctx.strokeStyle = rgba(time.waterLight, 0.11);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x, y, 18 + (index % 3) * 11, 0.1, Math.PI * 0.92);
    ctx.stroke();
  }
}

function drawDock(ctx, world, time) {
  ctx.save();
  const deck = ctx.createLinearGradient(0, 600, 0, 720);
  deck.addColorStop(0, '#3c3128');
  deck.addColorStop(0.45, '#241e1a');
  deck.addColorStop(1, '#0e1415');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 598);
  ctx.lineTo(386, 626);
  ctx.lineTo(332, 720);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(196, 156, 103, 0.18)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 8; index += 1) {
    ctx.beginPath();
    ctx.moveTo(4, 611 + index * 14);
    ctx.lineTo(370 + index * 2, 637 + index * 11);
    ctx.stroke();
  }

  for (const [x, top, width] of [[28, 586, 15], [132, 594, 13], [248, 606, 14], [356, 618, 12]]) {
    ctx.fillStyle = '#17191a';
    ctx.fillRect(x, top, width, 720 - top);
    ctx.fillStyle = 'rgba(207, 164, 106, 0.17)';
    ctx.fillRect(x + width - 3, top, 3, 720 - top);
    ctx.strokeStyle = 'rgba(7, 12, 14, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x - 6, top + 84);
    ctx.lineTo(x + width + 8, top + 94);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(213, 179, 125, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(18, 610);
  ctx.bezierCurveTo(82, 634, 140, 620, 190, 644);
  ctx.bezierCurveTo(230, 662, 270, 650, 300, 670);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 207, 148, 0.1)';
  ctx.beginPath();
  ctx.moveTo(0, 598);
  ctx.lineTo(384, 626);
  ctx.lineTo(380, 632);
  ctx.lineTo(0, 604);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGlassBoat(ctx, world, time) {
  ctx.save();
  const hull = ctx.createLinearGradient(0, 602, 0, 678);
  hull.addColorStop(0, '#223b40');
  hull.addColorStop(0.55, '#14282e');
  hull.addColorStop(1, '#081316');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(76, 612);
  ctx.quadraticCurveTo(96, 650, 150, 660);
  ctx.lineTo(388, 660);
  ctx.quadraticCurveTo(432, 646, 448, 608);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2b2520';
  ctx.beginPath();
  ctx.moveTo(72, 606);
  ctx.lineTo(452, 602);
  ctx.lineTo(446, 616);
  ctx.lineTo(80, 620);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(208, 173, 118, 0.22)';
  ctx.fillRect(90, 602, 350, 3);

  ctx.strokeStyle = 'rgba(214, 205, 176, 0.2)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(112 + index * 64, 618);
    ctx.lineTo(114 + index * 64, 658);
    ctx.stroke();
  }

  ctx.fillStyle = '#0a1012';
  ctx.fillRect(392, 590, 12, 26);
  ctx.fillRect(410, 596, 20, 15);
  ctx.strokeStyle = 'rgba(208, 173, 118, 0.25)';
  ctx.beginPath();
  ctx.moveTo(82, 620);
  ctx.quadraticCurveTo(260, 644, 446, 616);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(208, 173, 118, 0.2)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(98, 626);
  ctx.quadraticCurveTo(250, 650, 430, 624);
  ctx.stroke();
  ctx.restore();
}

function drawLantern(ctx, world, time) {
  const lit = time.id === 'golden' || time.id === 'dawn' || time.id === 'night';
  const onBoat = world.spotIndex === 1;
  const baseX = onBoat ? 112 : 126;
  const baseY = onBoat ? 606 : 594;
  const lampX = baseX + 42;
  const lampY = baseY - 44;

  ctx.save();
  if (lit) {
    const glow = ctx.createRadialGradient(lampX, lampY, 3, lampX, lampY, 112);
    glow.addColorStop(0, 'rgba(255, 205, 132, 0.52)');
    glow.addColorStop(0.18, 'rgba(255, 178, 92, 0.25)');
    glow.addColorStop(0.55, 'rgba(255, 156, 72, 0.08)');
    glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 112, lampY - 112, 224, 224);
  }

  ctx.strokeStyle = '#141817';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY + 4);
  ctx.lineTo(baseX, baseY - 66);
  ctx.quadraticCurveTo(baseX + 20, baseY - 86, lampX, baseY - 76);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(218, 175, 111, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(baseX + 1, baseY - 62);
  ctx.quadraticCurveTo(baseX + 20, baseY - 82, lampX, baseY - 73);
  ctx.stroke();

  ctx.strokeStyle = '#1b1c18';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lampX, baseY - 76);
  ctx.lineTo(lampX, lampY - 13);
  ctx.stroke();

  ctx.fillStyle = '#2a2118';
  ctx.beginPath();
  ctx.moveTo(lampX - 11, lampY - 13);
  ctx.lineTo(lampX + 11, lampY - 13);
  ctx.lineTo(lampX + 8, lampY - 7);
  ctx.lineTo(lampX - 8, lampY - 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit ? '#ffd58f' : 'rgba(217, 197, 155, 0.38)';
  ctx.beginPath();
  ctx.moveTo(lampX - 8, lampY - 7);
  ctx.lineTo(lampX + 8, lampY - 7);
  ctx.lineTo(lampX + 6, lampY + 9);
  ctx.lineTo(lampX - 6, lampY + 9);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    ctx.fillStyle = 'rgba(255, 248, 213, 0.9)';
    ctx.beginPath();
    ctx.ellipse(lampX - 1, lampY + 1, 2.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2b2117';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(lampX - 8, lampY + 9, 16, 3);
  ctx.beginPath();
  ctx.moveTo(lampX, lampY + 12);
  ctx.lineTo(lampX, lampY + 18);
  ctx.stroke();
  ctx.restore();
}

function drawAngler(ctx, world, time) {
  const anchor = anchorFor(world);
  const rig = getRig(world);
  const fighting = world.mode === 'fight';
  const tension = world.fight?.tension ?? 0;
  const lean = fighting ? -0.04 - tension * 0.05 : world.mode === 'aim' ? -0.02 : 0;
  const crouch = fighting ? 1 - tension * 0.03 : 1;

  ctx.save();
  ctx.translate(anchor.x, anchor.y);
  ctx.rotate(lean);
  ctx.scale(1, crouch);

  ctx.fillStyle = 'rgba(1, 7, 10, 0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 7, 54, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#091216';
  ctx.beginPath();
  ctx.moveTo(-22, -42);
  ctx.lineTo(-31, 2);
  ctx.lineTo(-15, 4);
  ctx.lineTo(-4, -38);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(7, -40);
  ctx.lineTo(23, 2);
  ctx.lineTo(7, 5);
  ctx.lineTo(-2, -36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#111f22';
  ctx.beginPath();
  ctx.moveTo(-26, -38);
  ctx.quadraticCurveTo(-29, -84, -17, -110);
  ctx.quadraticCurveTo(-8, -121, 4, -119);
  ctx.quadraticCurveTo(23, -115, 25, -92);
  ctx.lineTo(27, -42);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5d4a35';
  ctx.beginPath();
  ctx.moveTo(-12, -118);
  ctx.quadraticCurveTo(4, -126, 19, -112);
  ctx.lineTo(15, -100);
  ctx.quadraticCurveTo(2, -107, -10, -103);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 164, 104, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-20, -96);
  ctx.quadraticCurveTo(3, -105, 22, -88);
  ctx.stroke();

  ctx.fillStyle = '#c2a57d';
  ctx.beginPath();
  ctx.arc(2, -137, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#142024';
  ctx.beginPath();
  ctx.arc(0, -141, 15, Math.PI * 0.94, Math.PI * 2.08);
  ctx.fill();
  ctx.fillRect(-16, -141, 32, 5);
  ctx.fillStyle = '#273532';
  ctx.beginPath();
  ctx.ellipse(2, -151, 18, 5, 0.05, 0, Math.PI * 2);
  ctx.fill();

  const hand = { x: rig.hand.x - anchor.x, y: rig.hand.y - anchor.y };
  ctx.strokeStyle = '#101c1f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -97);
  ctx.quadraticCurveTo(hand.x - 26, hand.y + 6, hand.x, hand.y);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-8, -97);
  ctx.quadraticCurveTo(hand.x - 50, hand.y + 20, hand.x - 7, hand.y - 2);
  ctx.stroke();

  ctx.strokeStyle = rgba(time.rim, 0.78);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(23, -101);
  ctx.quadraticCurveTo(28, -70, 26, -44);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12, -138, 15, -1.1, 0.9);
  ctx.stroke();

  ctx.fillStyle = '#c49a58';
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRod(ctx, world, time) {
  const rig = getRig(world);
  const control = controlFor(rig);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 7, 10, 0.38)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(rig.hand.x + 2, rig.hand.y + 3);
  ctx.quadraticCurveTo(control.x + 3, control.y + 3, rig.tip.x + 2, rig.tip.y + 3);
  ctx.stroke();
  ctx.strokeStyle = '#281c13';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(rig.hand.x, rig.hand.y);
  ctx.quadraticCurveTo(control.x, control.y, rig.tip.x, rig.tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#78512f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rig.hand.x, rig.hand.y);
  ctx.quadraticCurveTo(control.x, control.y, rig.tip.x, rig.tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 215, 150, 0.34)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(rig.hand.x + 1, rig.hand.y - 1);
  ctx.quadraticCurveTo(control.x + 1, control.y - 1, rig.tip.x, rig.tip.y - 0.5);
  ctx.stroke();

  for (const t of [0.24, 0.48, 0.72, 0.92]) {
    const point = pointOnQuad(rig.hand, control, rig.tip, t);
    ctx.strokeStyle = 'rgba(217, 185, 128, 0.65)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#171d1d';
  ctx.beginPath();
  ctx.arc(rig.hand.x - 5, rig.hand.y + 8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 176, 113, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(rig.hand.x - 5, rig.hand.y + 8, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function fishMouth(fish, x, y, angle) {
  const geometry = fishGeometry(fish);
  return {
    x: x + Math.cos(angle) * geometry.length * 0.46,
    y: y + Math.sin(angle) * geometry.length * 0.46 + geometry.mouthY,
  };
}

function drawLine(ctx, world, time) {
  const rig = getRig(world);
  const control = controlFor(rig);
  let target = null;
  let sag = 0;
  let strength = 0.9;
  let hooked = false;

  if (world.mode === 'fight' && world.fish) {
    const fish = world.fish;
    target = fishMouth(fish, fish.x, fish.y, fish.angle ?? 0);
    sag = 2;
    strength = 1;
    hooked = true;
  } else if ((world.mode === 'wait' || world.mode === 'bite' || world.mode === 'lost') && world.float.x) {
    target = { x: world.float.x, y: world.float.y - 2 };
    sag = world.mode === 'wait' ? 18 : 4;
    strength = 0.8;
  } else if (world.mode === 'aim') {
    target = { x: clamp(world.aimX, 470, 1120), y: 282 };
    sag = 30;
    strength = 0.28;
  } else if (world.mode === 'landed') {
    target = { x: rig.tip.x + 8, y: rig.tip.y + 5 };
    sag = 26;
    strength = 0.25;
  }

  if (!target) {
    ctx.strokeStyle = 'rgba(239, 229, 203, 0.36)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(rig.tip.x, rig.tip.y);
    ctx.quadraticCurveTo(rig.tip.x + 22, rig.tip.y + 42, rig.tip.x - 4, rig.tip.y + 70);
    ctx.stroke();
    return;
  }

  const midX = (rig.tip.x + target.x) / 2;
  const midY = (rig.tip.y + target.y) / 2 + sag;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(244, 235, 211, ${0.10 * strength})`;
  ctx.lineWidth = 8.0;
  ctx.beginPath();
  ctx.moveTo(rig.tip.x, rig.tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  ctx.strokeStyle = `rgba(2, 10, 12, ${0.32 * strength})`;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(rig.tip.x, rig.tip.y);
  ctx.quadraticCurveTo(midX + 1, midY + 2, target.x, target.y);
  ctx.stroke();
  ctx.strokeStyle = `rgba(248, 239, 216, ${0.92 * strength})`;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(rig.tip.x, rig.tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  if (strength > 0.7) {
    ctx.strokeStyle = `rgba(255, 250, 230, ${0.40 * strength})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(rig.tip.x + 1, rig.tip.y);
    ctx.quadraticCurveTo(midX + 1, midY - 1, target.x + 1, target.y);
    ctx.stroke();
  }
  ctx.restore();

  if (hooked) {
    ctx.fillStyle = '#d9bb79';
    ctx.beginPath();
    ctx.arc(target.x, target.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloat(ctx, world, time) {
  const float = world.float;
  if (world.mode === 'landed' || world.mode === 'lost') return;
  if (world.mode === 'fight') return;
  const flying = float.phase === 'flight';
  if (!float.visible && !flying) return;
  const y = float.y;
  const x = float.x;

  if (float.visible) {
    ctx.strokeStyle = rgba(time.waterLight, 0.32);
    ctx.lineWidth = 1;
    for (let ring = 0; ring < 2; ring += 1) {
      const wobble = Math.sin(world.clock * 2.4 + ring) * 3;
      ctx.beginPath();
      ctx.ellipse(x, float.surfaceY + 1, 11 + ring * 9 + wobble, 3 + ring * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const bob = world.bite.phase === 'nibble' ? Math.sin(world.clock * 15) * 2 : Math.sin(world.clock * 2.1) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob);
  if (flying) ctx.rotate(-0.4);
  ctx.fillStyle = 'rgba(3, 10, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 3.4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3e4bc';
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.7, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b94e36';
  ctx.beginPath();
  ctx.ellipse(0, -3.3, 2.7, 3.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 235, 0.5)';
  ctx.beginPath();
  ctx.arc(-0.8, -4.6, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(238, 229, 203, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, -12);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = rgba(p.color, alpha * 0.85);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ripple of world.ripples) {
    const alpha = clamp(ripple.life / ripple.max, 0, 1);
    ctx.strokeStyle = `rgba(226, 242, 235, ${alpha * 0.48})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFish(ctx, world, time) {
  const fish = world.fish;
  if (!fish || (world.mode !== 'fight' && world.mode !== 'landed' && world.mode !== 'landed')) return;
  if (world.mode !== 'fight') return;
  const geometry = fishGeometry(fish);
  const glow = ctx.createRadialGradient(fish.x, fish.y, 8, fish.x, fish.y, geometry.length * 0.75);
  glow.addColorStop(0, rgba(time.waterLight, 0.26));
  glow.addColorStop(1, rgba(time.waterLight, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(fish.x, fish.y, geometry.length * 0.78, geometry.height * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.22;
  drawFishSprite(ctx, fish, fish.x + 8, fish.y + 10, {
    angle: fish.angle,
    opacity: 0.7,
    hooked: true,
    outline: 'rgba(3, 12, 16, 0.4)',
  });
  ctx.restore();

  drawFishSprite(ctx, fish, fish.x, fish.y, {
    angle: fish.angle,
    opacity: 0.98,
    hooked: true,
    outline: world.shot === 'cover' ? 'rgba(243, 246, 220, 0.58)' : 'rgba(8, 20, 22, 0.6)',
  });

  if (world.mode === 'fight') {
    ctx.fillStyle = 'rgba(240, 231, 204, 0.55)';
    ctx.font = `10px ${FONT.sans}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${fish.weight.toFixed(1)} LB`, fish.x, fish.y - geometry.height * 0.78);
  }
}

function drawSplashCrown(ctx, world, time) {
  if (world.shot !== 'cover' && world.shot !== 'fight') return;
  const fish = world.fish;
  if (!fish) return;
  const x = fish.x;
  const y = FIELD.horizon + 22;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(218, 243, 235, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 64, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 252, 243, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let index = 0; index < 7; index += 1) {
    const spread = (index - 3) * 16;
    const lift = 18 + (index % 3) * 13;
    ctx.beginPath();
    ctx.moveTo(x + spread * 0.45, y + 7);
    ctx.quadraticCurveTo(x + spread * 0.8, y - lift * 0.55, x + spread, y - lift);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(239, 253, 246, 0.78)';
  for (let index = 0; index < 22; index += 1) {
    const side = index - 11;
    const px = x + side * 7.2 + Math.sin(index * 2.4) * 8;
    const py = y - 14 - (index % 6) * 11 - Math.abs(side) * 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 1.1 + (index % 3) * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawForeground(ctx, world, time) {
  if (world.spotIndex === 0) {
    for (const reed of REEDS) {
      const sway = Math.sin(world.clock * 0.7 + reed.p) * 5;
      ctx.strokeStyle = time.id === 'night' ? '#081012' : '#111b1b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(reed.x, 720);
      ctx.quadraticCurveTo(reed.x + reed.lean * 60, 720 - reed.h * 0.5, reed.x + reed.lean * 110 + sway, 720 - reed.h);
      ctx.stroke();
      ctx.fillStyle = time.id === 'night' ? '#111a1a' : '#20261e';
      ctx.beginPath();
      ctx.ellipse(reed.x + reed.lean * 110 + sway, 720 - reed.h + 3, 2.2, 7.5, reed.lean, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(2, 8, 10, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(0, 666);
    ctx.quadraticCurveTo(72, 650, 124, 720);
    ctx.closePath();
    ctx.fill();
  } else if (world.spotIndex === 1) {
    ctx.fillStyle = time.id === 'night' ? '#0c171b' : '#253532';
    ctx.beginPath();
    ctx.moveTo(1028, 720);
    ctx.lineTo(1060, 658);
    ctx.lineTo(1100, 632);
    ctx.lineTo(1136, 655);
    ctx.lineTo(1168, 620);
    ctx.lineTo(1210, 648);
    ctx.lineTo(1280, 640);
    ctx.lineTo(1280, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba(time.waterLight, 0.14);
    ctx.beginPath();
    ctx.ellipse(1118, 640, 44, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let index = 0; index < 30; index += 1) {
      const x = 4 + index * 9;
      const h = 34 + (index * 31) % 68;
      const sway = Math.sin(world.clock * 0.6 + index) * 3;
      ctx.strokeStyle = '#0a1315';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, 720);
      ctx.quadraticCurveTo(x + 4, 720 - h * 0.5, x + sway, 720 - h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(4, 10, 13, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(0, 650);
    ctx.quadraticCurveTo(70, 640, 138, 720);
    ctx.closePath();
    ctx.fill();
  }

  for (const firefly of FIREFLIES) {
    if (world.spotIndex !== 2 || time.id !== 'night') break;
    const pulse = 0.45 + Math.sin(world.clock * 2.2 + firefly.p) * 0.4;
    if (pulse <= 0.15) continue;
    ctx.fillStyle = `rgba(196, 239, 184, ${pulse})`;
    ctx.beginPath();
    ctx.arc(firefly.x, firefly.y, firefly.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (time.id === 'dawn' || time.id === 'night') {
    const mist = ctx.createLinearGradient(0, 390, 0, 520);
    mist.addColorStop(0, 'rgba(219, 228, 220, 0)');
    mist.addColorStop(0.5, time.id === 'night' ? 'rgba(148, 173, 188, 0.055)' : 'rgba(244, 220, 195, 0.09)');
    mist.addColorStop(1, 'rgba(219, 228, 220, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 380, 1280, 180);
  }
}

function drawVignette(ctx, time) {
  const vignette = ctx.createRadialGradient(640, 350, 240, 640, 350, 760);
  vignette.addColorStop(0, 'rgba(0, 8, 10, 0)');
  vignette.addColorStop(0.68, 'rgba(0, 8, 10, 0.03)');
  vignette.addColorStop(1, 'rgba(0, 6, 8, 0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 1280, 720);

  const bottom = ctx.createLinearGradient(0, 580, 0, 720);
  bottom.addColorStop(0, 'rgba(0, 6, 8, 0)');
  bottom.addColorStop(1, 'rgba(0, 5, 7, 0.40)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 580, 1280, 140);

  ctx.fillStyle = time.ambient;
  ctx.fillRect(0, 0, 1280, 720);
}

export function drawScene(ctx, world) {
  const time = TIMES[world.timeIndex] ?? TIMES[0];
  drawSky(ctx, world, time);
  drawHills(ctx, world, time);
  drawWater(ctx, world, time);
  if (world.spotIndex === 0) drawDock(ctx, world, time);
  else if (world.spotIndex === 1) drawGlassBoat(ctx, world, time);
  else drawDock(ctx, world, time);
  drawLantern(ctx, world, time);
  drawAngler(ctx, world, time);
  drawFish(ctx, world, time);
  drawFloat(ctx, world, time);
  drawRod(ctx, world, time);
  drawLine(ctx, world, time);
  drawSplashCrown(ctx, world, time);
  drawParticles(ctx, world);
  drawForeground(ctx, world, time);
  drawVignette(ctx, time);
}

export function drawFishPortrait(ctx, fish, x, y, options = {}) {
  drawFishSprite(ctx, fish, x, y, options);
}

export { rgba, roundRect };
