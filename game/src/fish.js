// Every fish is painted from its species data: a body curve, a tail, the right fins, a pattern,
// an eye and a mouth. There are no sprites and no images; the same function draws a 2 lb bream in
// the journal and a 28 lb tarpon breaking the surface.

const RATIO = {
  trout: 0.30,
  bream: 0.47,
  pike: 0.20,
  trevally: 0.39,
  grouper: 0.45,
  snapper: 0.39,
  eel: 0.125,
  carp: 0.36,
  ray: 0.44,
  tarpon: 0.35,
};

export function fishGeometry(fish) {
  const weight = fish.weight ?? 6;
  const shape = fish.species?.shape ?? fish.shape ?? 'trout';
  const base = 82 + Math.min(86, weight ** 0.72 * 16);
  const length = base * (shape === 'eel' ? 1.30 : shape === 'ray' ? 1.04 : 1);
  const height = length * (RATIO[shape] ?? 0.34);
  return { length, height, mouthX: length * 0.46, mouthY: -height * 0.02 };
}

function bodyPath(ctx, length, height, shape) {
  const hx = length * 0.47;
  const tx = -length * 0.40;
  const top = height * 0.48;
  if (shape === 'ray') {
    ctx.beginPath();
    ctx.moveTo(hx * 0.82, 0);
    ctx.bezierCurveTo(hx * 0.52, -height * 0.18, length * 0.28, -height * 0.66, -length * 0.02, -height * 0.56);
    ctx.bezierCurveTo(-length * 0.20, -height * 0.50, -length * 0.30, -height * 0.24, -length * 0.38, 0);
    ctx.bezierCurveTo(-length * 0.30, height * 0.24, -length * 0.20, height * 0.50, -length * 0.02, height * 0.56);
    ctx.bezierCurveTo(length * 0.28, height * 0.66, hx * 0.52, height * 0.18, hx * 0.82, 0);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(hx, 0);
  ctx.bezierCurveTo(hx * 0.80, -top * 0.62, length * 0.26, -top * 1.06, length * 0.04, -top);
  ctx.bezierCurveTo(tx * 0.55, -top * 0.94, tx * 0.96, -top * 0.72, tx, -top * 0.42);
  ctx.lineTo(tx, top * 0.42);
  ctx.bezierCurveTo(tx * 0.96, top * 0.72, tx * 0.55, top * 0.94, length * 0.04, top);
  ctx.bezierCurveTo(length * 0.26, top * 1.06, hx * 0.80, top * 0.62, hx, 0);
  ctx.closePath();
}

function drawTail(ctx, length, height, shape, fin) {
  if (shape === 'ray') {
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(1.4, height * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-length * 0.38, 0);
    ctx.bezierCurveTo(-length * 0.56, -height * 0.06, -length * 0.70, -height * 0.22, -length * 0.92, -height * 0.32);
    ctx.stroke();
    return;
  }
  if (shape === 'eel') {
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-length * 0.34, -height * 0.18);
    ctx.bezierCurveTo(-length * 0.55, -height * 0.24, -length * 0.78, -height * 0.12, -length * 0.96, 0);
    ctx.bezierCurveTo(-length * 0.78, height * 0.12, -length * 0.55, height * 0.24, -length * 0.34, height * 0.18);
    ctx.quadraticCurveTo(-length * 0.46, 0, -length * 0.34, -height * 0.18);
    ctx.fill();
    return;
  }
  const base = -length * 0.36;
  const tip = -length * 0.68;
  const spread = shape === 'tarpon' ? height * 0.88 : shape === 'pike' ? height * 0.72 : height * 0.62;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(base, 0);
  ctx.quadraticCurveTo(-length * 0.52, -spread * 0.40, tip, -spread);
  ctx.quadraticCurveTo(-length * 0.52, -spread * 0.05, tip * 0.90, 0);
  ctx.quadraticCurveTo(-length * 0.52, spread * 0.05, tip, spread);
  ctx.quadraticCurveTo(-length * 0.52, spread * 0.40, base, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 18, 20, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawFins(ctx, length, height, shape, fin, accent) {
  if (shape === 'ray') return;
  const dorsalX = shape === 'pike' ? -length * 0.22 : shape === 'bream' ? -length * 0.08 : -length * 0.02;
  const dorsalH = shape === 'pike' ? height * 0.72 : shape === 'grouper' ? height * 0.34 : height * 0.44;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(dorsalX - length * 0.13, -height * 0.42);
  ctx.quadraticCurveTo(dorsalX - length * 0.04, -height * 0.42 - dorsalH, dorsalX + length * 0.12, -height * 0.38);
  ctx.quadraticCurveTo(dorsalX + length * 0.01, -height * 0.26, dorsalX - length * 0.13, -height * 0.42);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 18, 20, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-length * 0.24, height * 0.36);
  ctx.quadraticCurveTo(-length * 0.14, height * 0.60, -length * 0.04, height * 0.34);
  ctx.quadraticCurveTo(-length * 0.15, height * 0.26, -length * 0.24, height * 0.36);
  ctx.fill();
}

function drawPattern(ctx, species, length, height) {
  const pattern = species.pattern;
  ctx.save();
  bodyPath(ctx, length, height, species.shape);
  ctx.clip();
  if (pattern === 'spots') {
    ctx.fillStyle = 'rgba(30, 39, 30, 0.45)';
    for (let index = 0; index < 24; index += 1) {
      const x = -length * 0.36 + ((index * 73) % 100) / 100 * length * 0.76;
      const y = -height * 0.30 + ((index * 47) % 100) / 100 * height * 0.58;
      const r = height * (0.022 + (index % 3) * 0.008);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'bars') {
    ctx.strokeStyle = 'rgba(190, 194, 120, 0.42)';
    ctx.lineWidth = Math.max(1.2, height * 0.045);
    for (let index = 0; index < 7; index += 1) {
      const x = -length * 0.30 + index * length * 0.105;
      ctx.beginPath();
      ctx.moveTo(x, -height * 0.48);
      ctx.quadraticCurveTo(x + length * 0.025, 0, x - length * 0.012, height * 0.48);
      ctx.stroke();
    }
  } else if (pattern === 'dots') {
    ctx.fillStyle = 'rgba(244, 214, 152, 0.50)';
    for (let index = 0; index < 36; index += 1) {
      const x = -length * 0.36 + ((index * 61) % 100) / 100 * length * 0.78;
      const y = -height * 0.32 + ((index * 37) % 100) / 100 * height * 0.64;
      ctx.beginPath();
      ctx.arc(x, y, height * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'scales') {
    ctx.strokeStyle = 'rgba(245, 244, 218, 0.20)';
    ctx.lineWidth = 1;
    for (let row = 0; row < 5; row += 1) {
      const y = -height * 0.32 + row * height * 0.16;
      for (let col = 0; col < 9; col += 1) {
        const x = -length * 0.30 + col * length * 0.075 + (row % 2) * length * 0.037;
        ctx.beginPath();
        ctx.arc(x, y, height * 0.075, Math.PI * 0.10, Math.PI * 0.90);
        ctx.stroke();
      }
    }
  } else if (pattern === 'lamps') {
    for (let index = 0; index < 10; index += 1) {
      const x = -length * 0.34 + index * length * 0.075;
      const y = -height * 0.20 + Math.sin(index * 1.7) * height * 0.16;
      ctx.fillStyle = 'rgba(177, 245, 180, 0.65)';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.2, height * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'fins') {
    ctx.fillStyle = 'rgba(92, 192, 225, 0.28)';
    ctx.beginPath();
    ctx.ellipse(length * 0.12, -height * 0.18, length * 0.26, height * 0.22, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEye(ctx, length, height, shape, accent) {
  const x = shape === 'ray' ? length * 0.16 : length * 0.34;
  const y = shape === 'ray' ? -height * 0.16 : -height * 0.13;
  const r = Math.max(2.4, height * 0.075);
  ctx.fillStyle = '#ecf0dc';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101b1c';
  ctx.beginPath();
  ctx.arc(x + r * 0.18, y, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(x + r * 0.36, y - r * 0.28, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.globalAlpha *= 0.45;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.65, 0.2, 1.2);
  ctx.stroke();
  ctx.globalAlpha /= 0.45;
}

function drawGillAndMouth(ctx, length, height, shape, accent) {
  ctx.strokeStyle = 'rgba(25, 36, 34, 0.36)';
  ctx.lineWidth = Math.max(1, height * 0.025);
  ctx.beginPath();
  ctx.arc(length * 0.22, -height * 0.04, height * 0.27, -1.05, 1.05);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.7)';
  ctx.lineWidth = Math.max(1.2, height * 0.035);
  ctx.beginPath();
  if (shape === 'grouper') {
    ctx.moveTo(length * 0.45, height * 0.02);
    ctx.quadraticCurveTo(length * 0.40, height * 0.13, length * 0.30, height * 0.15);
  } else {
    ctx.moveTo(length * 0.46, -height * 0.01);
    ctx.quadraticCurveTo(length * 0.42, height * 0.06, length * 0.37, height * 0.05);
  }
  ctx.stroke();
  if (shape === 'pike') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.8;
    for (let index = 0; index < 4; index += 1) {
      ctx.beginPath();
      ctx.moveTo(length * 0.42 - index * 2, height * 0.02);
      ctx.lineTo(length * 0.40 - index * 2, -height * 0.03);
      ctx.stroke();
    }
  }
}

export function drawFishSprite(ctx, fish, x, y, options = {}) {
  const species = fish.species ?? fish;
  const shape = species.shape ?? 'trout';
  const geometry = fishGeometry(fish);
  const { length, height } = geometry;
  const scale = options.scale ?? 1;
  const angle = options.angle ?? 0;
  const opacity = options.opacity ?? 1;
  const flip = options.flip ?? false;
  const hooked = options.hooked ?? false;
  const outline = options.outline ?? null;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale((flip ? -1 : 1) * scale, scale);
  ctx.globalAlpha *= opacity;

  const fin = species.fin ?? '#536d70';
  const accent = species.accent ?? '#d3ded4';

  if (options.shadow) {
    ctx.save();
    ctx.globalAlpha *= 0.28;
    ctx.fillStyle = '#021019';
    ctx.beginPath();
    ctx.ellipse(0, height * 0.22, length * 0.48, height * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTail(ctx, length, height, shape, fin);
  drawFins(ctx, length, height, shape, fin, accent);

  const gradient = ctx.createLinearGradient(0, -height * 0.55, 0, height * 0.55);
  gradient.addColorStop(0, species.body ?? '#aebfbe');
  gradient.addColorStop(0.58, species.body ?? '#aebfbe');
  gradient.addColorStop(1, species.belly ?? '#eef0dd');
  bodyPath(ctx, length, height, shape);
  ctx.fillStyle = gradient;
  ctx.fill();

  drawPattern(ctx, species, length, height);

  bodyPath(ctx, length, height, shape);
  ctx.strokeStyle = outline ?? 'rgba(7, 18, 20, 0.55)';
  ctx.lineWidth = Math.max(1.1, height * 0.022);
  ctx.stroke();

  const shine = ctx.createLinearGradient(0, -height * 0.48, 0, -height * 0.05);
  shine.addColorStop(0, 'rgba(255, 255, 240, 0.38)');
  shine.addColorStop(1, 'rgba(255, 255, 240, 0)');
  ctx.strokeStyle = shine;
  ctx.lineWidth = Math.max(1.2, height * 0.035);
  ctx.beginPath();
  ctx.moveTo(length * 0.34, -height * 0.30);
  ctx.quadraticCurveTo(-length * 0.02, -height * 0.46, -length * 0.30, -height * 0.24);
  ctx.stroke();

  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(length * 0.16, height * 0.22, length * 0.12, height * 0.08, 0.25, 0, Math.PI * 2);
  ctx.fill();

  drawGillAndMouth(ctx, length, height, shape, accent);
  drawEye(ctx, length, height, shape, accent);

  if (shape === 'ray') {
    ctx.strokeStyle = 'rgba(160, 188, 220, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-length * 0.30, 0);
    ctx.quadraticCurveTo(length * 0.05, height * 0.06, length * 0.32, 0);
    ctx.stroke();
  }

  if (hooked) {
    ctx.strokeStyle = 'rgba(20, 22, 20, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(length * 0.46, 0);
    ctx.lineTo(length * 0.50, height * 0.07);
    ctx.stroke();
    ctx.fillStyle = '#d7b56f';
    ctx.beginPath();
    ctx.arc(length * 0.50, height * 0.07, Math.max(1.4, height * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFishIcon(ctx, species, x, y, size, options = {}) {
  const fake = { species, weight: options.weight ?? 6 };
  const geometry = fishGeometry(fake);
  const scale = size / geometry.length;
  drawFishSprite(ctx, fake, x, y, {
    scale,
    opacity: options.opacity ?? 1,
    angle: options.angle ?? 0,
    flip: options.flip ?? false,
  });
}
