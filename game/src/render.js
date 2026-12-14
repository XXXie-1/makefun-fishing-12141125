// The one renderer: a fixed 1280x720 stage scaled to the window with letterboxing, then the scene
// and whichever layer the game is on. Pointer coordinates are mapped back through the same fit.

import { FIELD, MODE } from './config.js';
import { drawScene } from './scene.js';
import {
  drawCastResult, drawHud, drawJournal, drawShop, drawSpots, drawSummary, drawTitle,
} from './ui.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(window.innerWidth * dpr));
    const height = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    view.dpr = dpr;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function draw(world) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#051014';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawScene(ctx, world);

    if (world.mode === MODE.TITLE) {
      drawTitle(ctx, world);
      return;
    }

    drawHud(ctx, world);
    if (world.mode === MODE.JOURNAL) drawJournal(ctx, world);
    else if (world.mode === MODE.SPOTS) drawSpots(ctx, world);
    else if (world.mode === MODE.SHOP) drawShop(ctx, world);
    else if (world.mode === MODE.SUMMARY) drawSummary(ctx, world);
    else if (world.mode === MODE.LANDED || world.mode === MODE.LOST) drawCastResult(ctx, world);
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const x = (clientX - rect.left - (rect.width - FIELD.width * scale) / 2) / scale;
    const y = (clientY - rect.top - (rect.height - FIELD.height * scale) / 2) / scale;
    return { x, y };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toField, view };
}
