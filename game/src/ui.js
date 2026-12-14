// The interface: a compact HUD over the water, a paper field journal, a chart of the three grounds
// and the tackle bench. Every rectangle used for a hit test is declared here beside the drawing
// code, so clicking what you see always does what it looks like.

import {
  DAY_GOAL, FISH, FONT, LURES, MODE, RODS, SPOTS, TIMES, UI, UPGRADES,
} from './config.js';
import { dayEarnings, dayWeight, getLure, getRod, getSpot, getTime } from './world.js';
import { drawFishIcon } from './fish.js';
import { rgba, roundRect } from './scene.js';

const HUD = {
  journal: { x: 1014, y: 80, w: 112, h: 26 },
  map: { x: 1138, y: 80, w: 94, h: 26 },
};

const JOURNAL = { x: 64, y: 52, w: 1152, h: 616 };
const SHOP = { x: 150, y: 78, w: 980, h: 570 };
const CHART = { x: 44, y: 62, w: 790, h: 596 };
const TACKLE = { x: 856, y: 62, w: 380, h: 596 };
const SUMMARY = { x: 190, y: 82, w: 900, h: 556 };

const TIME_ROW = { x: 872, y: 176, w: 348, h: 32, gap: 3 };
const ROD_ROW = { x: 872, y: 392, w: 348, h: 28, gap: 2 };
const LURE_ROW = { x: 872, y: 522, w: 348, h: 26, gap: 2 };

function text(ctx, value, x, y, size, color, font = FONT.sans, align = 'left', spacing = 0, weight = '') {
  ctx.save();
  ctx.font = `${weight ? `${weight} ` : ''}${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(value, x, y);
  ctx.restore();
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

function panel(ctx, x, y, w, h, options = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 6, 8, 0.38)';
  ctx.shadowBlur = options.shadow ?? 26;
  ctx.shadowOffsetY = 8;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, options.top ?? 'rgba(9, 23, 28, 0.86)');
  g.addColorStop(1, options.bottom ?? 'rgba(3, 13, 17, 0.90)');
  roundRect(ctx, x, y, w, h, options.radius ?? 6);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = options.border ?? 'rgba(206, 170, 111, 0.24)';
  ctx.lineWidth = options.lineWidth ?? 1;
  ctx.stroke();
  if (options.rule) {
    ctx.strokeStyle = options.rule;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + options.ruleY);
    ctx.lineTo(x + w - 14, y + options.ruleY);
    ctx.stroke();
  }
  ctx.restore();
}

function paper(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 4, 6, 0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const g = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
  g.addColorStop(0, '#f4ead4');
  g.addColorStop(0.55, UI.paper);
  g.addColorStop(1, '#e4cfa8');
  roundRect(ctx, x, y, w, h, 5);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(92, 65, 38, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122, 84, 44, 0.16)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
  ctx.restore();
}

function paperTexture(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(112, 78, 44, 0.035)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 46; index += 1) {
    const yy = y + 16 + index * 13;
    ctx.beginPath();
    ctx.moveTo(x + 18, yy);
    ctx.lineTo(x + w - 18, yy + 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function chip(ctx, label, x, y, w, h, active = false) {
  roundRect(ctx, x, y, w, h, 13);
  ctx.fillStyle = active ? 'rgba(197, 154, 88, 0.26)' : 'rgba(5, 15, 18, 0.42)';
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(229, 188, 113, 0.75)' : 'rgba(218, 194, 156, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 3.5, 9, active ? '#f6e5bf' : 'rgba(238, 226, 201, 0.72)', FONT.sans, 'center', 1.2);
}

function rule(ctx, x1, y1, x2, y2, color = 'rgba(92, 65, 38, 0.28)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function hookMark(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.3, size * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.4);
  ctx.lineTo(x, y + size * 0.12);
  ctx.arc(x - size * 0.16, y + size * 0.12, size * 0.16, 0, Math.PI * 0.92, true);
  ctx.stroke();
  ctx.restore();
}

function fishCount(world) {
  return world.dayCatches.length;
}

export function drawHud(ctx, world) {
  const time = getTime(world);
  const spot = getSpot(world);
  const rod = getRod(world);
  const lure = getLure(world);

  const top = ctx.createLinearGradient(0, 0, 0, 106);
  top.addColorStop(0, 'rgba(2, 10, 14, 0.58)');
  top.addColorStop(0.66, 'rgba(2, 10, 14, 0.18)');
  top.addColorStop(1, 'rgba(2, 10, 14, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, 1280, 110);

  hookMark(ctx, 44, 42, 27, UI.gold);
  text(ctx, 'TIDEWATER', 66, 44, 25, '#f5ead2', FONT.serif, 'left', 2.6);
  text(ctx, 'A FISHING DAY', 68, 59, 8.5, 'rgba(231, 212, 178, 0.66)', FONT.sans, 'left', 2.4);

  ctx.fillStyle = 'rgba(3, 12, 16, 0.38)';
  roundRect(ctx, 558, 10, 164, 72, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 188, 120, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'CATCH', 640, 27, 9, 'rgba(240, 218, 179, 0.78)', FONT.sans, 'center', 3);
  text(ctx, String(fishCount(world)).padStart(2, '0'), 640, 68, 44, '#fff2d8', FONT.sans, 'center', 1.5, '700');
  text(ctx, `/ ${String(DAY_GOAL).padStart(2, '0')}`, 695, 63, 12, 'rgba(238, 216, 176, 0.66)', FONT.sans, 'left', 0.5, '600');

  const pipY = 88;
  for (let index = 0; index < TIMES.length; index += 1) {
    const x = 590 + index * 25;
    ctx.beginPath();
    ctx.arc(x, pipY, index === world.timeIndex ? 3.8 : 2.2, 0, Math.PI * 2);
    ctx.fillStyle = index === world.timeIndex ? UI.gold : 'rgba(229, 210, 176, 0.28)';
    ctx.fill();
    if (index === world.timeIndex) {
      ctx.strokeStyle = 'rgba(245, 218, 163, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, pipY, 6.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  text(ctx, `DAY ${world.day} · ${time.short}`, 1248, 22, 9.5, 'rgba(236, 219, 188, 0.7)', FONT.sans, 'right', 1.8);
  text(ctx, money(world.coins), 1248, 53, 29, '#f4dfb1', FONT.serif, 'right', 0.6);
  text(ctx, "IN THE BAG", 1248, 68, 7.5, 'rgba(232, 211, 173, 0.48)', FONT.sans, 'right', 1.9);

  chip(ctx, 'JOURNAL  TAB', HUD.journal.x, HUD.journal.y, HUD.journal.w, HUD.journal.h);
  chip(ctx, 'MAP  M', HUD.map.x, HUD.map.y, HUD.map.w, HUD.map.h);

  panel(ctx, 28, 642, 310, 56, { radius: 4, top: 'rgba(7, 20, 24, 0.72)', bottom: 'rgba(3, 11, 14, 0.82)' });
  text(ctx, spot.name, 44, 666, 19, '#f3e6cb', FONT.serif, 'left', 0.4);
  text(ctx, `${spot.tag} · ${spot.depth}`, 44, 684, 8.5, 'rgba(228, 209, 175, 0.58)', FONT.sans, 'left', 1.35);
  text(ctx, `${world.timeIndex + 1}/5 LIGHT`, 320, 666, 8, 'rgba(228, 209, 175, 0.52)', FONT.sans, 'right', 1.2);
  text(ctx, time.name, 320, 684, 9.5, rgba(time.glint, 0.76), FONT.sans, 'right', 0.8);

  panel(ctx, 942, 642, 310, 56, { radius: 4, top: 'rgba(7, 20, 24, 0.72)', bottom: 'rgba(3, 11, 14, 0.82)' });
  text(ctx, 'ROD', 958, 662, 7.5, 'rgba(230, 211, 177, 0.46)', FONT.sans, 'left', 1.8);
  text(ctx, rod.short, 958, 681, 14, '#f1e2c6', FONT.serif, 'left', 0.6);
  text(ctx, 'LURE', 1118, 662, 7.5, 'rgba(230, 211, 177, 0.46)', FONT.sans, 'left', 1.8);
  text(ctx, lure.short, 1118, 681, 14, '#f1e2c6', FONT.serif, 'left', 0.6);
  ctx.fillStyle = lure.color;
  ctx.beginPath();
  ctx.arc(1236, 676, 4.2, 0, Math.PI * 2);
  ctx.fill();

  if (world.mode === MODE.AIM && world.cast.charging) {
    drawCastPower(ctx, world);
  } else if (world.mode !== MODE.FIGHT) {
    text(ctx, world.hint, 640, 708, 9, 'rgba(237, 224, 198, 0.62)', FONT.sans, 'center', 0.9);
  }

  if (world.mode === MODE.FIGHT && world.shot !== 'cover') drawTension(ctx, world);
  drawMessage(ctx, world);
  drawCoverTag(ctx, world);
}

function drawCastPower(ctx, world) {
  const power = world.cast.power;
  const x = 424;
  const y = 646;
  text(ctx, 'CAST', x, y - 7, 8, 'rgba(238, 222, 194, 0.64)', FONT.sans, 'left', 1.8);
  ctx.fillStyle = 'rgba(1, 8, 10, 0.55)';
  roundRect(ctx, x, y, 432, 11, 5);
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + 432, y);
  g.addColorStop(0, '#6fb99c');
  g.addColorStop(0.7, UI.gold);
  g.addColorStop(1, '#d86543');
  roundRect(ctx, x + 3, y + 3, Math.max(4, 426 * power - 3), 5, 2.5);
  ctx.fillStyle = g;
  ctx.fill();
  text(ctx, `${Math.round(power * 100)}%`, x + 440, y + 9, 9, '#efdfbe', FONT.sans, 'left', 0.8);
}

function drawTension(ctx, world) {
  const fight = world.fight;
  if (!fight) return;
  const x = 350;
  const y = 530;
  const w = 580;
  const h = 88;
  panel(ctx, x, y, w, h, {
    radius: 5,
    top: 'rgba(8, 20, 24, 0.91)',
    bottom: 'rgba(2, 9, 12, 0.94)',
    border: fight.tension > 0.88 ? 'rgba(226, 90, 64, 0.8)' : 'rgba(206, 170, 111, 0.28)',
  });
  if (fight.flash > 0) {
    ctx.fillStyle = `rgba(217, 69, 50, ${fight.flash * 0.18})`;
    roundRect(ctx, x, y, w, h, 5);
    ctx.fill();
  }

  text(ctx, 'LINE TENSION', x + 20, y + 22, 8.5, 'rgba(236, 220, 189, 0.66)', FONT.sans, 'left', 2);
  text(ctx, fight.surge > 0 ? 'SURGE — EASE OFF' : 'HOLD TO REEL', x + w - 20, y + 22, 9, fight.surge > 0 ? '#ffb077' : 'rgba(236, 220, 189, 0.66)', FONT.sans, 'right', 1.4);
  text(ctx, `${Math.round(fight.tension * 100)}`, x + 20, y + 54, 24, fight.tension > 0.86 ? '#ff8e6d' : '#f4e4c2', FONT.serif, 'left', 0);
  text(ctx, '%', x + 58, y + 54, 9, 'rgba(236, 220, 189, 0.46)', FONT.sans, 'left', 0);

  const barX = x + 92;
  const barY = y + 40;
  const barW = 344;
  const barH = 15;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  roundRect(ctx, barX, barY, barW, barH, 7);
  ctx.fill();
  const zones = [
    [0, 0.24, 'rgba(191, 92, 59, 0.52)'],
    [0.24, 0.78, 'rgba(91, 181, 133, 0.6)'],
    [0.78, 1, 'rgba(191, 92, 59, 0.52)'],
  ];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    roundRect(ctx, barX + barW * from + 1, barY + 1, barW * (to - from) - 2, barH - 2, 4);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(247, 233, 203, 0.22)';
  ctx.lineWidth = 1;
  for (let index = 0; index <= 10; index += 1) {
    const xx = barX + (barW / 10) * index;
    ctx.beginPath();
    ctx.moveTo(xx, barY + 1);
    ctx.lineTo(xx, barY + barH - 1);
    ctx.stroke();
  }
  const marker = barX + barW * Math.min(1, fight.tension);
  ctx.fillStyle = '#f9e7c0';
  ctx.beginPath();
  ctx.moveTo(marker, barY - 5);
  ctx.lineTo(marker - 5, barY - 12);
  ctx.lineTo(marker + 5, barY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(marker - 1, barY - 3, 2, barH + 6);

  const progress = Math.round(fight.progress * 100);
  text(ctx, 'REEL', x + 20, y + 75, 8, 'rgba(236, 220, 189, 0.55)', FONT.sans, 'left', 1.8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  roundRect(ctx, x + 58, y + 68, 330, 6, 3);
  ctx.fill();
  const pg = ctx.createLinearGradient(x + 58, 0, x + 388, 0);
  pg.addColorStop(0, '#7bb9ad');
  pg.addColorStop(1, '#e2b35f');
  roundRect(ctx, x + 58, y + 68, Math.max(4, 330 * fight.progress), 6, 3);
  ctx.fillStyle = pg;
  ctx.fill();
  text(ctx, `${progress}%`, x + 400, y + 75, 9, '#e9d3a8', FONT.sans, 'left', 0.5);
  text(ctx, fight.surge > 0 ? 'DO NOT HOLD THROUGH THE RUN' : 'RELEASE WHEN THE FISH RUNS', x + w - 20, y + 75, 7.5, fight.surge > 0 ? 'rgba(255, 165, 111, 0.82)' : 'rgba(236, 220, 189, 0.45)', FONT.sans, 'right', 1.1);

  if (fight.flash > 0.35) {
    text(ctx, 'DON’T MASH', x + w / 2, y + 22, 10, '#ffae86', FONT.sans, 'center', 2);
  }
}

function drawMessage(ctx, world) {
  if (!world.message) return;
  const message = world.message;
  const alpha = Math.min(1, message.life * 2.2);
  if (alpha <= 0) return;
  const color = message.tone === 'bad' ? '#ff9c77' : message.tone === 'warn' ? '#ffc477' : message.tone === 'good' ? '#b7e4c8' : '#f5e6c8';
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `21px ${FONT.serif}`;
  const width = Math.max(280, ctx.measureText(message.title).width + 80);
  ctx.fillStyle = 'rgba(3, 12, 15, 0.58)';
  roundRect(ctx, 640 - width / 2, 100, width, message.sub ? 52 : 36, 4);
  ctx.fill();
  text(ctx, message.title, 640, 124, 21, color, FONT.serif, 'center', 0.8);
  if (message.sub) text(ctx, message.sub, 640, 142, 10, 'rgba(240, 226, 198, 0.78)', FONT.sans, 'center', 0.4);
  ctx.restore();
}

function drawCoverTag(ctx, world) {
  if (world.shot !== 'cover' || !world.fish) return;
  const fish = world.fish;
  const x = fish.x - 104;
  const y = fish.y + 68;
  panel(ctx, x, y, 240, 50, { radius: 4, top: 'rgba(4, 14, 18, 0.74)', bottom: 'rgba(2, 10, 13, 0.84)', shadow: 12 });
  text(ctx, fish.species.name.toUpperCase(), x + 14, y + 22, 10, '#ffdf9f', FONT.sans, 'left', 1.6, '600');
  text(ctx, `${fish.weight.toFixed(1)} LB · ${fish.length} CM · HOOKED`, x + 14, y + 38, 8.6, 'rgba(242, 228, 199, 0.76)', FONT.sans, 'left', 0.7);
  hookMark(ctx, x + 218, y + 25, 18, UI.gold);
}

export function drawTitle(ctx, world) {
  const veil = ctx.createLinearGradient(0, 0, 0, 720);
  veil.addColorStop(0, 'rgba(2, 9, 13, 0.34)');
  veil.addColorStop(0.6, 'rgba(2, 9, 13, 0.46)');
  veil.addColorStop(1, 'rgba(2, 9, 13, 0.68)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, 1280, 720);

  panel(ctx, 352, 190, 576, 350, { radius: 7, top: 'rgba(6, 18, 22, 0.80)', bottom: 'rgba(2, 9, 12, 0.92)', shadow: 40 });
  hookMark(ctx, 640, 244, 48, UI.gold);
  text(ctx, 'TIDEWATER', 640, 334, 62, '#f7ecd4', FONT.serif, 'center', 5.5);
  text(ctx, 'A FISHING DAY', 640, 360, 11, 'rgba(231, 210, 174, 0.68)', FONT.sans, 'center', 4.2);
  rule(ctx, 500, 386, 780, 386, 'rgba(219, 188, 135, 0.3)');
  text(ctx, 'CLICK OR PRESS SPACE TO CAST', 640, 428, 11, '#e6c581', FONT.sans, 'center', 2.4);
  text(ctx, 'HOLD TO CHARGE · RELEASE TO CAST · HOLD TO REEL', 640, 456, 8.5, 'rgba(235, 221, 195, 0.56)', FONT.sans, 'center', 1.3);
  text(ctx, 'TAB JOURNAL  ·  M MAP  ·  B SHOP  ·  T LIGHT', 640, 488, 8.5, 'rgba(235, 221, 195, 0.44)', FONT.sans, 'center', 1.2);
}

export function drawCastResult(ctx, world) {
  if (world.mode !== MODE.LANDED && world.mode !== MODE.LOST) return;
  const landed = world.mode === MODE.LANDED && world.result?.catch;
  if (landed) {
    const record = world.result.catch;
    panel(ctx, 402, 244, 476, 208, { radius: 6, top: 'rgba(7, 20, 24, 0.93)', bottom: 'rgba(2, 10, 13, 0.95)', border: 'rgba(218, 180, 111, 0.44)', shadow: 34 });
    drawFishIcon(ctx, record.species, 482, 310, 116, { weight: record.weight });
    text(ctx, 'KEPT', 476, 274, 8, 'rgba(230, 208, 169, 0.54)', FONT.sans, 'left', 2.2);
    text(ctx, record.name, 580, 298, 27, '#f5e7cc', FONT.serif, 'left', 0.5);
    text(ctx, `${record.weight.toFixed(1)} LB   ·   ${record.length} CM`, 580, 320, 10, 'rgba(238, 224, 195, 0.66)', FONT.sans, 'left', 1.1);
    rule(ctx, 580, 336, 850, 336, 'rgba(205, 172, 113, 0.24)');
    text(ctx, money(record.value), 850, 372, 27, '#f2cd83', FONT.serif, 'right', 0.4);
    text(ctx, `${dayEarnings(world)} TODAY`, 850, 390, 8, 'rgba(235, 219, 188, 0.52)', FONT.sans, 'right', 1.2);
    text(ctx, 'CLICK TO KEEP FISHING', 640, 434, 8.5, 'rgba(236, 219, 187, 0.62)', FONT.sans, 'center', 1.4);
  } else {
    panel(ctx, 420, 262, 440, 160, { radius: 6, top: 'rgba(9, 20, 23, 0.93)', bottom: 'rgba(3, 10, 13, 0.95)', border: 'rgba(208, 112, 84, 0.38)', shadow: 30 });
    text(ctx, world.result?.kind === 'snapped' ? 'LINE SNAPPED' : 'FISH LOST', 640, 310, 24, '#ffb08a', FONT.serif, 'center', 1.4);
    text(ctx, world.result?.kind === 'spooked' ? 'You struck a false tap.' : world.result?.kind === 'missed' ? 'The bite was there. The strike was late.' : 'Ease off when the fish runs.', 640, 338, 10, 'rgba(239, 223, 194, 0.68)', FONT.sans, 'center', 0.3);
    text(ctx, 'CLICK TO RESET THE LINE', 640, 390, 8.5, 'rgba(236, 219, 187, 0.6)', FONT.sans, 'center', 1.4);
  }
}

export function drawJournal(ctx, world) {
  ctx.fillStyle = 'rgba(2, 8, 11, 0.58)';
  ctx.fillRect(0, 0, 1280, 720);
  paper(ctx, JOURNAL.x, JOURNAL.y, JOURNAL.w, JOURNAL.h);
  paperTexture(ctx, JOURNAL.x, JOURNAL.y, JOURNAL.w, JOURNAL.h);
  const time = getTime(world);

  text(ctx, 'TIDEWATER', 96, 92, 9, 'rgba(80, 63, 43, 0.66)', FONT.sans, 'left', 2.6);
  text(ctx, 'Field Journal', 96, 128, 34, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, `DAY ${world.day}  ·  ${time.name.toUpperCase()}  ·  ${time.clock}`, 96, 150, 9, 'rgba(70, 83, 69, 0.7)', FONT.sans, 'left', 1.5);
  text(ctx, 'TAB / ESC TO CLOSE', 1192, 94, 8.5, 'rgba(80, 63, 43, 0.54)', FONT.sans, 'right', 1.2);
  rule(ctx, 96, 164, 1192, 164, 'rgba(92, 65, 38, 0.28)');
  rule(ctx, 722, 176, 722, 636, 'rgba(92, 65, 38, 0.18)');

  text(ctx, "TODAY'S CREEL", 96, 198, 10, UI.rust, FONT.sans, 'left', 2.4);
  text(ctx, 'LENGTH · WEIGHT · LIGHT', 96, 216, 8, 'rgba(79, 100, 95, 0.6)', FONT.sans, 'left', 0.9);
  text(ctx, 'VALUE', 694, 216, 8, 'rgba(79, 100, 95, 0.6)', FONT.sans, 'right', 0.9);

  const catches = world.dayCatches;
  if (catches.length === 0) {
    text(ctx, 'No fish yet. The water is patient.', 96, 268, 15, 'rgba(79, 100, 95, 0.7)', FONT.serif, 'left', 0.2);
  } else {
    for (let index = 0; index < catches.length; index += 1) {
      const record = catches[index];
      const y = 246 + index * 38;
      if (index % 2 === 1) {
        ctx.fillStyle = 'rgba(175, 145, 96, 0.075)';
        ctx.fillRect(92, y - 22, 610, 34);
      }
      drawFishIcon(ctx, record.species, 118, y - 5, 38, { weight: record.weight });
      text(ctx, record.name, 148, y, 14, UI.ink, FONT.serif, 'left', 0.2);
      text(ctx, `${record.length} CM  ·  ${record.weight.toFixed(1)} LB  ·  ${record.time}  ·  ${record.spot}`, 148, y + 13, 7.8, 'rgba(79, 100, 95, 0.72)', FONT.sans, 'left', 0.5);
      text(ctx, money(record.value), 694, y + 4, 17, UI.rust, FONT.serif, 'right', 0.2);
    }
  }
  rule(ctx, 96, 592, 694, 592, 'rgba(92, 65, 38, 0.24)');
  text(ctx, `${catches.length} KEPT  ·  ${dayWeight(world).toFixed(1)} LB`, 96, 618, 12, UI.inkSoft, FONT.sans, 'left', 0.7);
  text(ctx, money(dayEarnings(world)), 694, 624, 28, UI.rust, FONT.serif, 'right', 0.2);

  text(ctx, 'DAY LEDGER', 752, 198, 10, UI.rust, FONT.sans, 'left', 2.4);
  text(ctx, "TODAY'S TAKE", 752, 220, 9, 'rgba(79, 100, 95, 0.66)', FONT.sans, 'left', 1.3);
  text(ctx, money(dayEarnings(world)), 752, 264, 46, UI.rust, FONT.serif, 'left', 0.2);
  text(ctx, `${catches.length} FISH  ·  ${dayWeight(world).toFixed(1)} LB`, 752, 286, 10, UI.inkSoft, FONT.sans, 'left', 0.5);
  const best = catches.reduce((winner, record) => (!winner || record.value > winner.value ? record : winner), null);
  if (best) text(ctx, `BEST  ${best.name} · ${best.weight.toFixed(1)} LB`, 752, 306, 9, UI.inkSoft, FONT.sans, 'left', 0.5);
  rule(ctx, 752, 324, 1160, 324, 'rgba(92, 65, 38, 0.22)');

  text(ctx, 'TACKLE SHED', 752, 350, 10, UI.rust, FONT.sans, 'left', 2.4);
  text(ctx, `BAG ${money(world.coins)}`, 1160, 350, 9, UI.inkSoft, FONT.sans, 'right', 0.5);
  for (let index = 0; index < UPGRADES.length; index += 1) {
    const upgrade = UPGRADES[index];
    const level = world.upgrades[upgrade.id];
    const y = 376 + index * 54;
    const maxed = level >= upgrade.costs.length;
    const cost = maxed ? null : upgrade.costs[level];
    ctx.fillStyle = index % 2 === 0 ? 'rgba(171, 139, 91, 0.075)' : 'rgba(255, 255, 255, 0)';
    ctx.fillRect(748, y - 23, 414, 46);
    text(ctx, upgrade.name, 760, y - 2, 14, UI.ink, FONT.serif, 'left', 0.2);
    text(ctx, upgrade.note, 760, y + 13, 7.8, 'rgba(79, 100, 95, 0.7)', FONT.sans, 'left', 0.3);
    for (let pip = 0; pip < 3; pip += 1) {
      ctx.beginPath();
      ctx.arc(1038 + pip * 13, y + 2, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = pip < level ? UI.brass : 'rgba(87, 68, 43, 0.18)';
      ctx.fill();
    }
    if (maxed) text(ctx, 'MAX', 1148, y + 5, 10, UI.green, FONT.sans, 'right', 1.2);
    else if (world.coins >= cost) text(ctx, money(cost), 1148, y + 5, 15, UI.rust, FONT.serif, 'right', 0.1);
    else text(ctx, money(cost), 1148, y + 5, 15, 'rgba(79, 100, 95, 0.46)', FONT.serif, 'right', 0.1);
  }
  text(ctx, 'CLICK AN UPGRADE TO BUY', 752, 610, 8, 'rgba(79, 100, 95, 0.56)', FONT.sans, 'left', 1.1);
  text(ctx, 'A day is ten fish.', 1160, 610, 8, 'rgba(79, 100, 95, 0.56)', FONT.sans, 'right', 0.7);
}

export function drawSpots(ctx, world) {
  ctx.fillStyle = 'rgba(2, 8, 11, 0.60)';
  ctx.fillRect(0, 0, 1280, 720);
  paper(ctx, CHART.x, CHART.y, CHART.w, CHART.h);
  paperTexture(ctx, CHART.x, CHART.y, CHART.w, CHART.h);
  paper(ctx, TACKLE.x, TACKLE.y, TACKLE.w, TACKLE.h);
  paperTexture(ctx, TACKLE.x, TACKLE.y, TACKLE.w, TACKLE.h);

  drawChart(ctx, world);
  drawTackle(ctx, world);
  text(ctx, 'M / ESC TO CLOSE', 1232, 96, 8.5, 'rgba(80, 63, 43, 0.54)', FONT.sans, 'right', 1.1);
}

function drawChart(ctx, world) {
  text(ctx, 'THE THREE GROUNDS', 76, 104, 10, UI.rust, FONT.sans, 'left', 2.4);
  text(ctx, 'Choose water, then choose light.', 76, 124, 15, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, 'A chart of the inlet, the reef and the marsh.', 76, 141, 8, 'rgba(79, 100, 95, 0.65)', FONT.sans, 'left', 0.5);

  const mapX = 76;
  const mapY = 150;
  const mapW = 726;
  const mapH = 250;
  ctx.save();
  roundRect(ctx, mapX, mapY, mapW, mapH, 3);
  ctx.clip();
  const sea = ctx.createLinearGradient(mapX, mapY, mapX, mapY + mapH);
  sea.addColorStop(0, 'rgba(148, 185, 178, 0.52)');
  sea.addColorStop(0.52, 'rgba(104, 151, 153, 0.42)');
  sea.addColorStop(1, 'rgba(75, 120, 128, 0.56)');
  ctx.fillStyle = sea;
  ctx.fillRect(mapX, mapY, mapW, mapH);

  ctx.strokeStyle = 'rgba(64, 93, 88, 0.12)';
  ctx.lineWidth = 0.8;
  for (let x = mapX; x <= mapX + mapW; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, mapY);
    ctx.lineTo(x, mapY + mapH);
    ctx.stroke();
  }
  for (let y = mapY; y <= mapY + mapH; y += 40) {
    ctx.beginPath();
    ctx.moveTo(mapX, y);
    ctx.lineTo(mapX + mapW, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(218, 203, 165, 0.74)';
  ctx.beginPath();
  ctx.moveTo(mapX, mapY + 26);
  ctx.bezierCurveTo(mapX + 72, mapY + 14, mapX + 102, mapY + 82, mapX + 62, mapY + 148);
  ctx.bezierCurveTo(mapX + 38, mapY + 192, mapX + 78, mapY + 218, mapX + 58, mapY + 250);
  ctx.lineTo(mapX, mapY + 250);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(199, 190, 151, 0.55)';
  ctx.beginPath();
  ctx.ellipse(mapX + 590, mapY + 58, 86, 40, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(mapX + 700, mapY + 194, 58, 33, 0.25, 0, Math.PI * 2);
  ctx.fill();

  const loops = [
    [120, 222, 92, 48],
    [260, 214, 130, 65],
    [420, 182, 165, 70],
    [540, 236, 125, 68],
    [665, 154, 70, 52],
  ];
  ctx.strokeStyle = 'rgba(59, 96, 91, 0.25)';
  ctx.lineWidth = 0.9;
  for (const [cx, cy, rx, ry] of loops) {
    ctx.beginPath();
    ctx.ellipse(mapX + cx, mapY + cy, rx, ry, 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(mapX + cx, mapY + cy, rx * 0.62, ry * 0.64, 0.08, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(78, 92, 74, 0.46)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  const points = SPOTS.map((spot) => [mapX + 34 + (spot.map.x / 600) * 630, mapY + 28 + (spot.map.y / 450) * 182]);
  ctx.moveTo(points[0][0], points[0][1]);
  ctx.quadraticCurveTo((points[0][0] + points[1][0]) / 2 + 18, (points[0][1] + points[1][1]) / 2 - 28, points[1][0], points[1][1]);
  ctx.quadraticCurveTo((points[1][0] + points[2][0]) / 2 + 26, (points[1][1] + points[2][1]) / 2 + 22, points[2][0], points[2][1]);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let index = 0; index < SPOTS.length; index += 1) {
    const spot = SPOTS[index];
    const [x, y] = points[index];
    const selected = index === world.spotIndex;
    ctx.fillStyle = selected ? 'rgba(169, 80, 53, 0.24)' : 'rgba(50, 83, 80, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, selected ? 14 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = selected ? UI.rust : 'rgba(55, 82, 77, 0.65)';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.beginPath();
    ctx.arc(x, y, selected ? 14 : 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = selected ? UI.rust : '#46615a';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(index + 1).padStart(2, '0'), x, y - 19, 8, selected ? UI.rust : 'rgba(61, 85, 78, 0.7)', FONT.sans, 'center', 1);
    text(ctx, spot.name, x + 18, y + 4, 10, selected ? UI.ink : 'rgba(57, 78, 70, 0.8)', FONT.serif, 'left', 0.2);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(92, 65, 38, 0.28)';
  ctx.lineWidth = 1;
  roundRect(ctx, mapX, mapY, mapW, mapH, 3);
  ctx.stroke();

  for (let index = 0; index < SPOTS.length; index += 1) {
    const spot = SPOTS[index];
    const x = 76 + index * 236;
    const y = 424;
    const w = 218;
    const h = 164;
    const selected = index === world.spotIndex;
    ctx.save();
    ctx.shadowColor = selected ? 'rgba(126, 86, 41, 0.20)' : 'rgba(0, 0, 0, 0.08)';
    ctx.shadowBlur = 10;
    roundRect(ctx, x, y, w, h, 3);
    ctx.fillStyle = selected ? 'rgba(250, 238, 208, 0.92)' : 'rgba(240, 228, 202, 0.72)';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = selected ? 'rgba(169, 80, 53, 0.72)' : 'rgba(92, 65, 38, 0.24)';
    ctx.lineWidth = selected ? 1.8 : 1;
    roundRect(ctx, x, y, w, h, 3);
    ctx.stroke();

    text(ctx, `0${index + 1}`, x + 14, y + 24, 9, selected ? UI.rust : 'rgba(79, 100, 95, 0.6)', FONT.sans, 'left', 1.6);
    text(ctx, spot.name, x + 14, y + 50, 21, UI.ink, FONT.serif, 'left', 0.1);
    text(ctx, `${spot.tag}  ·  ${spot.depth}`, x + 14, y + 68, 7.8, 'rgba(79, 100, 95, 0.7)', FONT.sans, 'left', 0.7);
    rule(ctx, x + 14, y + 78, x + w - 14, y + 78, 'rgba(92, 65, 38, 0.18)');
    text(ctx, spot.blurb, x + 14, y + 98, 9.5, UI.inkSoft, FONT.serif, 'left', 0.1);
    const names = spot.fish.slice(0, 3).map((id) => FISH.find((fish) => fish.id === id)?.name ?? id);
    for (let row = 0; row < names.length; row += 1) {
      ctx.beginPath();
      ctx.arc(x + 18, y + 118 + row * 14, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = selected ? UI.rust : 'rgba(79, 100, 95, 0.5)';
      ctx.fill();
      text(ctx, names[row], x + 27, y + 121 + row * 14, 8.2, 'rgba(79, 100, 95, 0.76)', FONT.sans, 'left', 0.3);
    }
    if (selected) text(ctx, 'CURRENT GROUND', x + w - 14, y + 24, 7.2, UI.rust, FONT.sans, 'right', 1.4);
  }
}

function drawTackle(ctx, world) {
  const time = getTime(world);
  text(ctx, 'LIGHT & TACKLE', 880, 104, 10, UI.rust, FONT.sans, 'left', 2.2);
  text(ctx, 'Change the hour.', 880, 126, 18, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, 'Each light brings different fish.', 880, 142, 8, 'rgba(79, 100, 95, 0.65)', FONT.sans, 'left', 0.4);
  text(ctx, 'LIGHT', 880, 166, 8.5, UI.inkSoft, FONT.sans, 'left', 1.8);
  for (let index = 0; index < TIMES.length; index += 1) {
    const light = TIMES[index];
    const x = TIME_ROW.x;
    const y = TIME_ROW.y + index * (TIME_ROW.h + TIME_ROW.gap);
    const active = index === world.timeIndex;
    roundRect(ctx, x, y, TIME_ROW.w, TIME_ROW.h, 3);
    ctx.fillStyle = active ? 'rgba(169, 80, 53, 0.14)' : 'rgba(255, 255, 255, 0.10)';
    ctx.fill();
    if (active) {
      ctx.strokeStyle = 'rgba(169, 80, 53, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    for (let swatch = 0; swatch < 3; swatch += 1) {
      ctx.fillStyle = light.sky[swatch + 1];
      ctx.fillRect(x + 8 + swatch * 9, y + 9, 8, 16);
    }
    text(ctx, light.name, x + 44, y + 21, 11, active ? UI.rust : UI.ink, FONT.serif, 'left', 0.2);
    text(ctx, light.clock, x + TIME_ROW.w - 12, y + 21, 9, 'rgba(79, 100, 95, 0.7)', FONT.sans, 'right', 0.4);
  }

  const rodY = 376;
  text(ctx, 'ROD', 880, rodY, 8.5, UI.inkSoft, FONT.sans, 'left', 1.8);
  text(ctx, getRod(world).name, 1216, rodY, 8.5, UI.rust, FONT.sans, 'right', 0.4);
  for (let index = 0; index < RODS.length; index += 1) {
    const rod = RODS[index];
    const y = ROD_ROW.y + index * (ROD_ROW.h + ROD_ROW.gap);
    const active = index === world.rodIndex;
    roundRect(ctx, ROD_ROW.x, y, ROD_ROW.w, ROD_ROW.h, 3);
    ctx.fillStyle = active ? 'rgba(169, 80, 53, 0.13)' : 'rgba(255, 255, 255, 0)';
    ctx.fill();
    if (active) {
      ctx.strokeStyle = 'rgba(169, 80, 53, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    text(ctx, rod.short, ROD_ROW.x + 8, y + 19, 10.5, active ? UI.rust : UI.ink, FONT.serif, 'left', 0.8);
    text(ctx, `${rod.tag}  ·  CAST ${Math.round(rod.cast * 100)}  ·  REEL ${Math.round(rod.reel * 100)}`, ROD_ROW.x + 104, y + 19, 7.8, 'rgba(79, 100, 95, 0.7)', FONT.sans, 'left', 0.3);
    if (active) text(ctx, 'IN HAND', ROD_ROW.x + ROD_ROW.w - 8, y + 19, 7.2, UI.rust, FONT.sans, 'right', 1);
  }

  const lureY = 506;
  text(ctx, 'LURE', 880, lureY, 8.5, UI.inkSoft, FONT.sans, 'left', 1.8);
  text(ctx, `${getLure(world).name} · SINK ${getLure(world).sink.toFixed(2)}`, 1216, lureY, 8.5, UI.rust, FONT.sans, 'right', 0.4);
  for (let index = 0; index < LURES.length; index += 1) {
    const lure = LURES[index];
    const y = LURE_ROW.y + index * (LURE_ROW.h + LURE_ROW.gap);
    const active = index === world.lureIndex;
    roundRect(ctx, LURE_ROW.x, y, LURE_ROW.w, LURE_ROW.h, 3);
    ctx.fillStyle = active ? 'rgba(169, 80, 53, 0.13)' : 'rgba(255, 255, 255, 0)';
    ctx.fill();
    if (active) {
      ctx.strokeStyle = 'rgba(169, 80, 53, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.arc(LURE_ROW.x + 14, y + 14, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(36, 38, 28, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    text(ctx, lure.short, LURE_ROW.x + 28, y + 18, 10.5, active ? UI.rust : UI.ink, FONT.serif, 'left', 0.8);
    text(ctx, `${lure.tag}  ·  DEPTH ${Math.round(lure.depth * 100)}  ·  ${lure.prefers.map((id) => FISH.find((fish) => fish.id === id)?.name?.split(' ')[0] ?? id).slice(0, 2).join(' / ')}`, LURE_ROW.x + 94, y + 18, 7.2, 'rgba(79, 100, 95, 0.66)', FONT.sans, 'left', 0.1);
    if (active) text(ctx, 'TIED ON', LURE_ROW.x + LURE_ROW.w - 8, y + 18, 7.2, UI.rust, FONT.sans, 'right', 1);
  }

  const active = getTime(world);
  text(ctx, `${active.clock} · ${active.name}`, 1216, 646, 8.5, 'rgba(79, 100, 95, 0.68)', FONT.sans, 'right', 0.6);
}

export function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(2, 8, 11, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  paper(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h);
  paperTexture(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h);
  text(ctx, 'THE TACKLE SHED', 184, 118, 10, UI.rust, FONT.sans, 'left', 2.6);
  text(ctx, 'Spend the day’s take.', 184, 160, 38, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, 'Small improvements that change the fight, not the fish.', 184, 184, 10, UI.inkSoft, FONT.sans, 'left', 0.4);
  text(ctx, `BAG ${money(world.coins)}`, 1096, 136, 12, UI.rust, FONT.sans, 'right', 0.8);
  text(ctx, 'B / ESC TO CLOSE', 1096, 156, 8, 'rgba(79, 100, 95, 0.6)', FONT.sans, 'right', 1);

  rule(ctx, 184, 202, 1096, 202, 'rgba(92, 65, 38, 0.25)');
  for (let index = 0; index < UPGRADES.length; index += 1) {
    const upgrade = UPGRADES[index];
    const level = world.upgrades[upgrade.id];
    const y = 236 + index * 92;
    const maxed = level >= upgrade.costs.length;
    const cost = maxed ? null : upgrade.costs[level];
    ctx.fillStyle = index % 2 === 0 ? 'rgba(170, 137, 89, 0.09)' : 'rgba(255, 255, 255, 0)';
    roundRect(ctx, 184, y - 30, 912, 76, 3);
    ctx.fill();
    text(ctx, upgrade.name, 208, y - 2, 22, UI.ink, FONT.serif, 'left', 0.2);
    text(ctx, upgrade.note, 208, y + 18, 9.5, UI.inkSoft, FONT.sans, 'left', 0.4);
    for (let pip = 0; pip < 3; pip += 1) {
      ctx.beginPath();
      ctx.arc(660 + pip * 18, y + 8, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = pip < level ? UI.brass : 'rgba(87, 68, 43, 0.17)';
      ctx.fill();
    }
    if (maxed) text(ctx, 'MAXED', 1068, y + 12, 15, UI.green, FONT.sans, 'right', 1.2);
    else {
      text(ctx, money(cost), 1068, y + 10, 22, world.coins >= cost ? UI.rust : 'rgba(79, 100, 95, 0.45)', FONT.serif, 'right', 0.2);
      text(ctx, 'UPGRADE', 1068, y + 26, 7.5, world.coins >= cost ? UI.rust : 'rgba(79, 100, 95, 0.4)', FONT.sans, 'right', 1.2);
    }
  }
  text(ctx, 'TIDE IS PATIENT. THE SHED IS OPEN UNTIL THE DAY ENDS.', 184, 606, 8, 'rgba(79, 100, 95, 0.56)', FONT.sans, 'left', 1.2);
}

export function drawSummary(ctx, world) {
  ctx.fillStyle = 'rgba(2, 8, 11, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  paper(ctx, SUMMARY.x, SUMMARY.y, SUMMARY.w, SUMMARY.h);
  paperTexture(ctx, SUMMARY.x, SUMMARY.y, SUMMARY.w, SUMMARY.h);
  text(ctx, `DAY ${world.day} COMPLETE`, 230, 130, 36, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, 'The tide turns; the creel is full.', 230, 154, 11, UI.inkSoft, FONT.sans, 'left', 0.4);
  text(ctx, money(dayEarnings(world)), 1040, 150, 52, UI.rust, FONT.serif, 'right', 0.2);
  text(ctx, "DAY'S TAKE", 1040, 168, 8, 'rgba(79, 100, 95, 0.65)', FONT.sans, 'right', 1.6);
  rule(ctx, 230, 190, 1040, 190, 'rgba(92, 65, 38, 0.24)');

  const stats = [
    ['FISH KEPT', String(world.dayCatches.length)],
    ['TOTAL WEIGHT', `${dayWeight(world).toFixed(1)} LB`],
    ['CASTS', String(world.stats.casts)],
    ['LOST', String(world.stats.lost)],
  ];
  for (let index = 0; index < stats.length; index += 1) {
    const x = 230 + index * 204;
    text(ctx, stats[index][1], x, 244, 30, UI.ink, FONT.serif, 'left', 0.2);
    text(ctx, stats[index][0], x, 262, 8, 'rgba(79, 100, 95, 0.65)', FONT.sans, 'left', 1.3);
  }

  text(ctx, 'THE CREEL', 230, 310, 10, UI.rust, FONT.sans, 'left', 2.2);
  for (let index = 0; index < world.dayCatches.length; index += 1) {
    const record = world.dayCatches[index];
    const column = index < 5 ? 0 : 1;
    const row = index % 5;
    const x = 230 + column * 250;
    const y = 342 + row * 38;
    drawFishIcon(ctx, record.species, x + 15, y - 8, 28, { weight: record.weight });
    text(ctx, record.name, x + 36, y, 12, UI.ink, FONT.serif, 'left', 0.2);
    text(ctx, `${record.weight.toFixed(1)} LB  ·  ${record.time}`, x + 36, y + 12, 7.2, 'rgba(79, 100, 95, 0.65)', FONT.sans, 'left', 0.2);
    text(ctx, money(record.value), x + 214, y + 2, 12, UI.rust, FONT.serif, 'right', 0.2);
  }

  panel(ctx, 720, 310, 320, 228, { radius: 4, top: 'rgba(249, 239, 214, 0.64)', bottom: 'rgba(232, 215, 180, 0.38)', shadow: 0, border: 'rgba(92, 65, 38, 0.2)' });
  text(ctx, 'TOMORROW', 744, 342, 9, UI.rust, FONT.sans, 'left', 2.2);
  text(ctx, 'A new light, a new chance.', 744, 376, 18, UI.ink, FONT.serif, 'left', 0.2);
  text(ctx, 'The tackle shed stays open.', 744, 398, 9, UI.inkSoft, FONT.sans, 'left', 0.4);
  chip(ctx, 'NEXT DAY', 744, 454, 142, 40, true);
  chip(ctx, 'JOURNAL', 898, 454, 118, 40, false);
  text(ctx, 'CLICK A CARD TO CONTINUE', 744, 520, 7.5, 'rgba(79, 100, 95, 0.55)', FONT.sans, 'left', 1.1);
}

export function hitHud(x, y) {
  if (x >= HUD.journal.x && x <= HUD.journal.x + HUD.journal.w && y >= HUD.journal.y && y <= HUD.journal.y + HUD.journal.h) return 'journal';
  if (x >= HUD.map.x && x <= HUD.map.x + HUD.map.w && y >= HUD.map.y && y <= HUD.map.y + HUD.map.h) return 'map';
  return null;
}

export function hitJournal(x, y) {
  if (y >= 72 && y <= 104 && x >= 1120 && x <= 1200) return { action: 'close' };
  for (let index = 0; index < UPGRADES.length; index += 1) {
    const rowY = 376 + index * 54 - 23;
    if (x >= 748 && x <= 1162 && y >= rowY && y <= rowY + 46) return { action: 'upgrade', id: UPGRADES[index].id };
  }
  return null;
}

export function hitShop(x, y) {
  if (y >= 110 && y <= 150 && x >= 1040 && x <= 1120) return { action: 'close' };
  for (let index = 0; index < UPGRADES.length; index += 1) {
    const rowY = 236 + index * 92 - 30;
    if (x >= 184 && x <= 1096 && y >= rowY && y <= rowY + 76) return { action: 'upgrade', id: UPGRADES[index].id };
  }
  return null;
}

export function hitSpots(x, y) {
  if (y >= 72 && y <= 104 && x >= 1110 && x <= 1232) return { action: 'close' };
  for (let index = 0; index < SPOTS.length; index += 1) {
    const cardX = 76 + index * 236;
    if (x >= cardX && x <= cardX + 218 && y >= 424 && y <= 588) return { action: 'spot', index };
  }
  for (let index = 0; index < TIMES.length; index += 1) {
    const rowY = TIME_ROW.y + index * (TIME_ROW.h + TIME_ROW.gap);
    if (x >= TIME_ROW.x && x <= TIME_ROW.x + TIME_ROW.w && y >= rowY && y <= rowY + TIME_ROW.h) return { action: 'time', index };
  }
  for (let index = 0; index < RODS.length; index += 1) {
    const rowY = ROD_ROW.y + index * (ROD_ROW.h + ROD_ROW.gap);
    if (x >= ROD_ROW.x && x <= ROD_ROW.x + ROD_ROW.w && y >= rowY && y <= rowY + ROD_ROW.h) return { action: 'rod', index };
  }
  for (let index = 0; index < LURES.length; index += 1) {
    const rowY = LURE_ROW.y + index * (LURE_ROW.h + LURE_ROW.gap);
    if (x >= LURE_ROW.x && x <= LURE_ROW.x + LURE_ROW.w && y >= rowY && y <= rowY + LURE_ROW.h) return { action: 'lure', index };
  }
  return null;
}

export function hitSummary(x, y) {
  if (x >= 744 && x <= 886 && y >= 454 && y <= 494) return { action: 'next' };
  if (x >= 898 && x <= 1016 && y >= 454 && y <= 494) return { action: 'journal' };
  return null;
}
