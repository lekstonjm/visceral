// Clavier (codes physiques : ZQSD sur AZERTY = WASD sur QWERTY), tactile, manettes.
const down = new Set();
const pressed = new Set();

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  down.add(e.code);
  pressed.add(e.code);
});
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => down.clear());

export function virtualPress(code, isDown) {
  if (isDown) {
    if (!down.has(code)) pressed.add(code);
    down.add(code);
  } else down.delete(code);
}

export const SCHEMES = {
  solo: {
    left: ['KeyA', 'ArrowLeft', 'TouchLeft'],
    right: ['KeyD', 'ArrowRight', 'TouchRight'],
    up: ['KeyW', 'ArrowUp', 'TouchUp'],
    down: ['KeyS', 'ArrowDown', 'TouchDown'],
    attack: ['KeyJ', 'Space', 'KeyF', 'TouchAttack'],
    parry: ['KeyK', 'ShiftLeft', 'ShiftRight', 'KeyG', 'TouchParry'],
    pad: 0,
  },
  p1: {
    left: ['KeyA', 'TouchLeft'],
    right: ['KeyD', 'TouchRight'],
    up: ['KeyW', 'TouchUp'],
    down: ['KeyS', 'TouchDown'],
    attack: ['KeyF', 'TouchAttack'],
    parry: ['KeyG', 'TouchParry'],
    pad: 0,
  },
  p2: {
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    attack: ['KeyK', 'Numpad1', 'Period'],
    parry: ['KeyL', 'Numpad2', 'Slash'],
    pad: 1,
  },
};

const padPrev = [{}, {}];

function padState(i) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && pads[i];
  if (!p) return null;
  const b = (n) => !!(p.buttons[n] && p.buttons[n].pressed);
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
  return {
    left: b(14) || ax < -0.5,
    right: b(15) || ax > 0.5,
    up: b(12) || ay < -0.6,
    down: b(13) || ay > 0.6,
    attack: b(0) || b(5) || b(7),
    parry: b(1) || b(2) || b(4) || b(6),
  };
}

export class HumanController {
  constructor(scheme) {
    this.s = SCHEMES[scheme];
  }
  poll() {
    const s = this.s;
    const any = (list) => list.some((c) => down.has(c));
    const hit = (list) => list.some((c) => pressed.has(c));
    const out = {
      move: (any(s.right) ? 1 : 0) - (any(s.left) ? 1 : 0),
      up: hit(s.up),
      down: hit(s.down),
      attack: hit(s.attack),
      parry: hit(s.parry),
    };
    const ps = padState(s.pad);
    if (ps) {
      const prev = padPrev[s.pad];
      if (ps.left) out.move = -1;
      if (ps.right) out.move = 1;
      for (const k of ['up', 'down', 'attack', 'parry']) if (ps[k] && !prev[k]) out[k] = true;
      padPrev[s.pad] = ps;
    }
    return out;
  }
}

export function endFrame() {
  pressed.clear();
}

export function anyPressed(codes) {
  return codes.some((c) => pressed.has(c));
}
