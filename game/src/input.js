// Mouse and keyboard, kept as plain state for the simulation. Pointer coordinates are converted
// to the fixed 1280x720 playfield here, so no other module needs to know about the window scale.
// Presses and keys are queues: a click between two frames is never lost, and a held button is
// still readable as `down` while a fight is running.

const GAME_KEYS = new Set([
  'Space', 'Enter', 'Tab', 'Escape',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyM', 'KeyB', 'KeyR', 'KeyL', 'KeyT',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
]);

export function createInput(canvas, toField) {
  const state = {
    x: 640,
    y: 360,
    down: false,
    pressed: [],
    released: [],
    keys: [],
    inside: false,
  };

  function point(event) {
    const mapped = toField(event.clientX, event.clientY);
    state.x = mapped.x;
    state.y = mapped.y;
    state.inside = mapped.x >= 0 && mapped.x <= 1280 && mapped.y >= 0 && mapped.y <= 720;
    return { x: state.x, y: state.y };
  }

  canvas.addEventListener('pointermove', (event) => {
    point(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const at = point(event);
    state.down = true;
    state.pressed.push(at);
    canvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  window.addEventListener('pointerup', (event) => {
    if (event.button !== 0) return;
    const at = point(event);
    state.down = false;
    state.released.push(at);
    event.preventDefault();
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    if (!event.repeat) state.keys.push(event.code);
    if (event.code === 'Space' || event.code === 'Enter') state.down = true;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') state.down = false;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
  });

  window.addEventListener('blur', () => {
    state.down = false;
    state.pressed.length = 0;
    state.released.length = 0;
  });

  return {
    state,
    get x() {
      return state.x;
    },
    get y() {
      return state.y;
    },
    get down() {
      return state.down;
    },
    takePressed() {
      return state.pressed.shift() ?? null;
    },
    takeReleased() {
      return state.released.shift() ?? null;
    },
    takeKey() {
      return state.keys.shift() ?? null;
    },
    clearQueues() {
      state.pressed.length = 0;
      state.released.length = 0;
      state.keys.length = 0;
    },
  };
}
