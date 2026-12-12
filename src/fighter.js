import * as THREE from 'three';
import { V, Vox, Part, MAT } from './voxel.js';
import { sfx } from './audio.js';

export const SIL = 0x0b0807; // l'ombre chinoise
const SIL2 = 0x130d0a; // redingote légèrement plus claire que le pantalon
const STEEL = 0xd8cfbd;
const BRASS = 0x6a5530;

export const BAND_NAMES = ['bas', 'milieu', 'haut'];

// Endurance : la défense l'use, l'attaque la rend.
export const STAMINA = { max: 100, parry: 25, block: 18, attack: 12, parryOk: 10, perfect: 25, retreat: 40, rearm: 0.6 };
// Une seule parade en réserve : on la retrouve en attaquant ou en rompant (reculant) de `rearm` mètres.

// Timings (secondes)
export const T = {
  sword: { wind: 0.22, fastWind: 0.05, act: 0.11, rec: 0.27, parry: 0.42, parryWin: 0.26, perfect: 0.1, stagger: 0.7, recoil: 0.28, riposte: 0.75 },
  pistol: { aim: 0.5, reload: 1.9, dodge: 0.46, dodgeCd: 1.0, recoil: 0.25 },
};

const lerp = (a, b, k) => a + (b - a) * k;
const interp3 = (arr, s) => (s <= 1 ? lerp(arr[0], arr[1], s) : lerp(arr[1], arr[2], s - 1));

/** IK deux segments dans le plan du profil. Angles « absolus » : direction = (sin a, -cos a). */
function ik2(dx, dy, L1, L2, bendSign) {
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.001);
  const base = Math.atan2(dx, -dy);
  const a = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const b = Math.acos(THREE.MathUtils.clamp((L2 * L2 + d * d - L1 * L1) / (2 * L2 * d), -1, 1));
  return [base + bendSign * a, base - bendSign * b];
}

// ---------------------------------------------------------------- chapeaux (en demi-voxels)
const H = V / 2;
const inEllipse = (i, k, cx, cz, rx, rz) => ((i + 0.5 - cx) / rx) ** 2 + ((k + 0.5 - cz) / rz) ** 2 <= 1;
function disc(v, cx, cz, rx, rz, y, c, filter) {
  for (let i = Math.floor(cx - rx - 1); i <= Math.ceil(cx + rx + 1); i++)
    for (let k = Math.floor(cz - rz - 1); k <= Math.ceil(cz + rz + 1); k++)
      if (inEllipse(i, k, cx, cz, rx, rz) && (!filter || filter(i, k))) v.set(i, y, k, c);
}

function makeHat(kind, accent, goggles = false) {
  const v = new Vox();
  const cx = 1.5, cz = 0;
  if (kind === 'top' || kind === 'stovepipe') {
    const tall = kind === 'top' ? 11 : 15;
    // bord elliptique, relevé sur les côtés
    disc(v, cx, cz, 6.6, 5.4, 0, SIL);
    disc(v, cx, cz, 6.6, 5.4, 1, SIL, (i, k) => ((k + 0.5 - cz) / 5.4) ** 2 > 0.5 && !inEllipse(i, k, cx, cz, 4.2, 3.8));
    // cylindre, légèrement évasé au sommet
    for (let y = 1; y <= tall; y++) {
      const r = y >= tall - 1 ? 4.6 : 4.2;
      disc(v, cx, cz, r, r * 0.9, y, y <= 2 ? accent : SIL);
    }
  } else if (kind === 'bowler') {
    disc(v, cx, cz, 5.8, 4.9, 0, SIL);
    disc(v, cx, cz, 5.8, 4.9, 1, SIL, (i, k) => !inEllipse(i, k, cx, cz, 4.8, 4.0));
    for (let y = 1; y <= 7; y++) {
      const r = 4.3 * Math.sqrt(Math.max(0, 1 - ((y - 1) / 7.2) ** 2));
      disc(v, cx, cz, r, r * 0.92, y, y === 1 ? accent : SIL);
    }
  } else if (kind === 'cap') {
    // casquette de docker : plate, visière vers l'avant
    for (let y = 0; y <= 2; y++) disc(v, cx + (y === 2 ? 0.6 : 0), cz, y === 2 ? 5 : 4.4, y === 2 ? 4.6 : 4.1, y, SIL);
    v.box(5, 0, -3, 3, 1, 6, SIL);
  } else if (kind === 'toque') {
    // toque de chef : seule tache claire dans un monde d'ombres
    const W = 0xeee6d2;
    for (let y = 0; y <= 3; y++) disc(v, cx, cz, 4.3, 4, y, W);
    for (let y = 4; y <= 13; y++) {
      const r = 4.3 + 1.6 * Math.sin(((y - 4) / 9) * Math.PI);
      disc(v, cx, cz, r, r * 0.92, y, W);
    }
    for (const dx of [-2, 0.5, 3]) disc(v, cx + dx, cz, 2.2, 3.5, 14, W); // plis bouffants
  } else if (kind === 'clerical') {
    // chapeau d'ecclésiastique : large bord plat, calotte basse
    disc(v, cx, cz, 8.5, 7.5, 0, SIL);
    for (let y = 1; y <= 4; y++) {
      const r = y === 4 ? 3.4 : 4.2;
      disc(v, cx, cz, r, r * 0.92, y, SIL);
    }
  } else if (kind === 'bicorne') {
    // porté « en colonne » : un croissant bien lisible de profil
    for (let i = -9; i <= 10; i++) {
      const t = (i + 0.5 - cx) / 9.5;
      if (Math.abs(t) > 1) continue;
      const top = Math.round(2 + 7 * (1 - t * t));
      const half = Math.abs(t) > 0.8 ? 1 : 2;
      for (let y = 0; y <= top; y++) for (let k = -half; k < half; k++) v.set(i, y, k, SIL);
    }
    disc(v, cx, cz, 4.4, 4.2, 0, SIL);
    v.box(1, 5, 2, 2, 2, 1, accent).box(1, 5, -3, 2, 2, 1, accent); // cocardes
  }
  if (goggles) {
    // lunettes d'aéronaute sur le ruban
    v.box(3, 3, -4, 3, 3, 1, 0x9a7c40).box(3, 3, 3, 3, 3, 1, 0x9a7c40);
    v.box(-2, 3, -4, 5, 1, 1, 0x3a2a18).box(-2, 3, 3, 5, 1, 1, 0x3a2a18);
  }
  return v;
}

function makeHead(look) {
  const v = new Vox();
  v.box(-2, 0, -4, 7, 8, 8, SIL); // crâne
  v.clear(4, 0, -4, 1, 1, 8).clear(-2, 0, -4, 1, 2, 8); // mâchoire
  v.box(-3, 2, -3, 1, 6, 6, SIL); // nuque, cheveux
  v.box(5, 3, -1, 1, 3, 2, SIL).set(6, 3, -1, SIL).set(6, 3, 0, SIL); // nez
  v.box(5, 0, -1, 1, 1, 2, SIL); // menton
  if (look.mustache === 'thin') v.box(5, 2, -2, 1, 1, 4, SIL);
  if (look.mustache === 'handlebar') {
    v.box(5, 2, -3, 2, 1, 6, SIL);
    v.set(7, 3, -3, SIL).set(7, 3, 2, SIL).set(7, 4, -3, SIL).set(7, 4, 2, SIL);
  }
  if (look.chops) v.box(0, 0, -5, 4, 5, 1, SIL).box(0, 0, 4, 4, 5, 1, SIL);
  if (look.beard) v.box(0, -3, -3, 6, 4, 6, SIL).box(5, -2, -2, 1, 3, 4, SIL);
  if (look.goatee) v.box(5, -3, -1, 1, 3, 2, SIL).set(6, -3, 0, SIL);
  if (look.hair === 'long') v.box(-5, -3, -4, 3, 10, 8, SIL).box(-4, -5, -3, 2, 2, 6, SIL);
  return v;
}

const GOLD = 0x8a6a28;

/** Articulation arrondie (coude, genou, hanche) : un petit cylindre de demi-voxels
 * centré sur le pivot, qui comble l'angle quand le membre se plie. */
function addJoint(part, color, r = 2.3, cx = 0) {
  const v = new Vox();
  const n = Math.ceil(r) + 1;
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++)
      if ((i + 0.5 - cx) ** 2 + (j + 0.5) ** 2 <= r * r) for (let k = -2; k < 2; k++) v.set(i, j, k, color);
  const mesh = new THREE.Mesh(new Part('joint', v.list, { size: H }).mesh.geometry, MAT.body);
  part.pivot.add(mesh);
  part.extra.push(mesh);
  return mesh;
}

function buildBody(accent, weapon, look = {}) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  root.add(hips);
  const parts = {};
  const mk = (name, vox, parent, pos, opts) => {
    const p = new Part(name, vox.list, opts);
    p.pivot.position.set(pos[0], pos[1], pos[2]);
    parent.add(p.pivot);
    parts[name] = p;
    return p;
  };
  const build = look.build || 'normal';

  // --- buste
  let v = new Vox();
  v.box(-2, 0, -2, 5, 8, 4, SIL2);
  v.box(-2, 6, -3, 5, 2, 6, SIL2); // épaules
  v.box(-3, -2, -3, 6, 3, 6, SIL2); // pans de la veste sur les hanches
  v.box(-1, 8, -1, 3, 2, 2, SIL); // cou
  v.box(3, 3, -1, 1, 3, 2, SIL2); // poitrine
  v.box(-2, 7, -2, 1, 2, 4, SIL2); // col
  if (build === 'stout') {
    v.box(-3, -1, -3, 7, 7, 6, SIL2);
    v.box(3, -1, -3, 2, 6, 6, SIL2); // bedaine
    v.box(5, 0, -2, 1, 4, 4, SIL2);
    v.set(5, 3, 2, GOLD).set(4, 2, 3, GOLD).set(5, 1, 2, GOLD); // chaîne de montre
  } else if (build === 'broad') {
    v.box(-3, 4, -4, 6, 4, 8, SIL2); // carrure de docker
    v.box(3, 2, -2, 1, 5, 4, SIL2);
  }
  v.box(2, 6, -1, 1, 2, 2, accent); // cravate / plastron
  if (look.epaulettes) {
    v.box(-1, 8, -4, 3, 1, 2, GOLD).box(-1, 8, 2, 3, 1, 2, GOLD);
    v.box(-1, 7, -5, 3, 1, 1, GOLD).box(-1, 7, 4, 3, 1, 1, GOLD);
  }
  if (look.cape) {
    v.box(-4, -2, -4, 1, 11, 8, SIL);
    v.box(-5, -4, -4, 1, 4, 8, SIL);
  }
  if (look.scarf) v.box(-3, 8, -2, 5, 1, 4, accent).box(-4, 4, -1, 1, 5, 2, accent).set(-5, 4, 0, accent);
  if (look.flower) v.set(3, 6, 1, 0xb01818).set(3, 6, 0, 0xb01818);
  if (look.collar) v.box(-1, 8, -2, 4, 1, 4, 0xeee6d2);
  const torso = mk('torso', v, hips, [0, 0, 0]);

  // --- tête (demi-voxels pour le profil)
  const head = mk('head', makeHead(look), torso.pivot, [0, 10 * V, 0], { size: H });
  if (look.monocle) {
    // le monocle et sa chaînette accrochent la lumière
    const m = new Vox();
    m.box(5, 4, 1, 1, 2, 2, STEEL).set(5, 3, 2, STEEL).set(4, 2, 3, STEEL).set(4, 1, 4, STEEL);
    const mesh = new THREE.Mesh(new Part('monocle', m.list, { size: H, material: MAT.steel }).mesh.geometry, MAT.steel);
    head.pivot.add(mesh);
    head.extra.push(mesh);
  }

  // --- couvre-chef
  mk('hat', makeHat(look.hat || 'top', accent, look.goggles), head.pivot, [0, 8 * H, 0], { size: H });

  // --- queue-de-pie (absente sur une veste courte)
  v = new Vox();
  if (look.tails !== false) {
    v.box(-1, -9, -2, 2, 9, 4, SIL2);
    v.clear(-1, -9, -1, 1, 1, 2);
  }
  mk('tails', v, hips, [-2 * V, 0, 0]);

  // --- jambes
  const thick = build === 'stout' || build === 'broad';
  const leg = (side, z) => {
    let t = new Vox();
    t.box(-1, -7, -1, thick ? 3 : 2, 7, 2, SIL);
    const u = mk(`leg${side}_u`, t, hips, [0.5 * V, 0, z]);
    t = new Vox();
    t.box(-1, -7, -1, 2, 7, 2, SIL);
    t.box(-1, -8, -1, 4, 1, 2, SIL); // bottine
    t.set(3, -8, -1, SIL);
    const l = mk(`leg${side}_l`, t, u.pivot, [0, -7 * V, 0]);
    addJoint(l, SIL, 2.4); // genou
    addJoint(u, SIL, thick ? 3 : 2.5, thick ? 1 : 0); // hanche
  };
  leg('F', 1.2 * V);
  leg('B', -1.2 * V);

  // --- bras
  const arm = (side, z) => {
    let t = new Vox();
    t.box(-1, -5, -1, 2, 5, 2, SIL2);
    if (build === 'broad') t.box(-1, -4, -2, 3, 4, 1, SIL2);
    const u = mk(`arm${side}_u`, t, torso.pivot, [0.5 * V, 8 * V, z]);
    t = new Vox();
    t.box(-1, -4, -1, 2, 4, 2, look.tails === false ? SIL : SIL2);
    if (look.tails !== false) t.box(-1, -4, -1, 2, 1, 2, 0xd8cdb4); // manchette
    const l = mk(`arm${side}_l`, t, u.pivot, [0, -5 * V, 0]);
    addJoint(l, look.tails === false ? SIL : SIL2, 2.2); // coude
    addJoint(u, SIL2, 2.4); // épaule
    t = new Vox();
    t.box(-1, -2, -1, 2, 2, 2, SIL);
    return mk(`hand${side}`, t, l.pivot, [0, -4 * V, 0]);
  };
  const handF = arm('F', (build === 'stout' ? 4.5 : 4) * V);
  arm('B', -(build === 'stout' ? 4.5 : 4) * V);

  // --- arme
  makeWeapon(weapon, handF.pivot, parts);

  return { root, hips, parts };
}

export function makeWeapon(type, handPivot, parts) {
  const h = V / 2;
  const v = new Vox();
  const blade = new Vox();
  if (type === 'sword') {
    v.box(-1, 1, -1, 2, 3, 2, SIL); // pommeau / fusée
    v.box(-3, -2, -3, 6, 1, 6, BRASS); // coquille
    v.box(-4, -1, -1, 8, 1, 2, SIL); // quillons
    blade.box(0, -34, 0, 1, 32, 1, STEEL);
    blade.box(-1, -6, 0, 3, 4, 1, STEEL); // talon de lame
  } else {
    v.box(-5, -2, -1, 5, 2, 2, SIL); // crosse
    v.box(-6, -1, -1, 1, 3, 2, SIL);
    v.box(-1, -3, -1, 2, 2, 2, BRASS); // pontet
    blade.box(-1, -12, -1, 2, 10, 2, STEEL); // canon
    blade.box(0, -12, -1, 1, 1, 2, STEEL);
  }
  const p = new Part('weapon', v.list, { size: h });
  const bm = new THREE.Mesh(new Part('blade', blade.list, { size: h, material: MAT.steel }).mesh.geometry, MAT.steel);
  p.pivot.add(bm);
  p.blade = bm;
  p.pivot.position.set(0, -1 * V, 0);
  handPivot.add(p.pivot);
  parts.weapon = p;
  return p;
}

export class Fighter {
  constructor(game, { name, accent, weapon, side, look }) {
    this.game = game;
    this.look = look || {};
    this.name = name;
    this.accent = accent;
    this.weapon = weapon;
    this.side = side;
    this.root = null;
    this.injuries = []; // membres perdus, conservés d'une manche à l'autre
  }

  reset(x, facing) {
    if (this.root) this.root.parent?.remove(this.root);
    const { root, hips, parts } = buildBody(this.accent, this.weapon, this.look);
    this.root = root;
    this.hips = hips;
    this.parts = parts;
    this.game.scene.add(root);
    this.x = x;
    this.z = 0;
    this.vx = 0;
    this.facing = facing;
    this.stance = 1;
    this.st = 1; // stance lissée
    this.state = 'idle';
    this.t = 0;
    this.armed = true;
    this.loaded = true;
    this.reload = 0;
    this.dodgeCd = 0;
    this.invuln = false;
    this.wounded = false;
    this.dead = false;
    this.hitDone = false;
    this.stanceChanged = false;
    this.walkPhase = 0;
    this.stepAcc = 0;
    this.stamina = STAMINA.max;
    this.parryReady = true;
    this.backDist = 0;
    this.riposte = 0;
    this.fast = false;
    this.knock = 0;
    this.aimBand = 1;
    this.deathT = 0;
    this.fallAng = 0;
    this.fallVel = 0;
    this.p = null; // pose courante
    this.applyInjuries();
    this.applyPose(1);
  }

  applyInjuries() {
    const P = this.parts;
    const g = this.game.gore;
    for (const inj of this.injuries) {
      if (inj === 'arm') {
        P.armB_u.pivot.removeFromParent();
        g.emitter(P.torso.pivot, new THREE.Vector3(0.5 * V, 8 * V, -4 * V), new THREE.Vector3(0.2, -0.2, -1), 14, 999, 1.2);
      } else if (inj === 'leg') {
        P.legF_l.pivot.removeFromParent();
        g.emitter(P.legF_u.pivot, new THREE.Vector3(0, -7 * V, 0), new THREE.Vector3(0.3, -1, 0), 14, 999, 1);
      }
    }
  }

  get T() {
    return T[this.weapon];
  }

  setState(s) {
    this.state = s;
    this.t = 0;
    this.hitDone = false;
  }

  /** phase d'attaque à l'épée */
  phase() {
    if (this.state !== 'attack') return null;
    const k = this.T;
    const w = this.windT;
    if (this.t < w) return 'wind';
    if (this.t < w + k.act) return 'active';
    return 'rec';
  }

  get windT() {
    return this.fast ? this.T.fastWind : this.T.wind;
  }

  addStamina(n) {
    this.stamina = Math.max(0, Math.min(STAMINA.max, this.stamina + n));
  }

  canAct() {
    return this.state === 'idle' && !this.dead;
  }

  update(dt, inp, opp) {
    this.stanceChanged = false;
    if (this.dead) {
      this.updateDeath(dt);
      this.applyPose(dt);
      return;
    }
    this.t += dt;
    if (this.state === 'maimed') {
      this.x += this.knock * dt;
      this.knock *= Math.exp(-8 * dt);
      this.applyPose(dt);
      return;
    }
    if (!opp.dead) this.facing = Math.sign(opp.x - this.x) || this.facing;

    // hauteur de garde
    const prev = this.stance;
    if (this.state !== 'attack' && this.state !== 'stagger' && this.state !== 'aim') {
      if (inp.up) this.stance = Math.min(2, this.stance + 1);
      if (inp.down) this.stance = Math.max(0, this.stance - 1);
    }
    if (this.wounded) this.stance = 0;
    if (prev !== this.stance) {
      this.stanceChanged = true;
      if (this.weapon === 'sword' && this.armed) sfx.swish();
    }

    if (this.weapon === 'sword') this.updateSword(dt, inp);
    else this.updatePistol(dt, inp);

    // recul / projection
    this.x += this.knock * dt;
    this.knock *= Math.exp(-8 * dt);

    this.applyPose(dt);
  }

  move(dt, dir, speed) {
    const back = dir !== 0 && Math.sign(dir) !== this.facing;
    const target = dir * speed * (back ? 0.8 : 1);
    this.vx = lerp(this.vx, target, 1 - Math.exp(-14 * dt));
    this.x += this.vx * dt;
    // rompre : reculer rend le souffle et, après quelques pas, la parade
    if (this.weapon === 'sword' && this.vx * this.facing < -0.3) {
      const d = Math.abs(this.vx) * dt;
      this.addStamina(STAMINA.retreat * d);
      if (!this.parryReady) {
        this.backDist += d;
        if (this.backDist >= STAMINA.rearm) {
          this.parryReady = true;
          this.game.emit('rearmed', this);
        }
      }
    }
    if (Math.abs(this.vx) > 0.2) {
      this.walkPhase += dt * Math.abs(this.vx) * 6.5 * (back ? -1 : 1) * Math.sign(this.vx) * this.facing;
      this.stepAcc += dt * Math.abs(this.vx);
      if (this.stepAcc > 0.55) {
        this.stepAcc = 0;
        sfx.step();
      }
    }
  }

  updateSword(dt, inp) {
    const k = this.T;
    if (this.riposte > 0) this.riposte -= dt;
    switch (this.state) {
      case 'idle':
        this.move(dt, inp.move, this.injuries.includes('leg') ? 1.4 : 2.5);
        if (inp.attack) {
          // une riposte part sans armer le bras
          const fast = this.riposte > 0;
          this.setState('attack');
          this.fast = fast;
          this.riposte = 0;
          this.addStamina(STAMINA.attack);
          this.parryReady = true;
          sfx.swish();
        } else if (inp.parry && this.armed) {
          if (!this.parryReady) this.game.emit('noparry', this);
          else if (this.stamina >= STAMINA.parry) {
            this.addStamina(-STAMINA.parry);
            this.parryReady = false;
            this.backDist = 0;
            this.setState('parry');
            sfx.swish();
          } else this.game.emit('exhausted', this);
        }
        break;
      case 'attack': {
        const ph = this.phase();
        this.move(dt, 0, 0);
        if (ph === 'active') this.x += this.facing * 2.2 * dt;
        if (this.t > this.windT + k.act + k.rec) this.setState('idle');
        break;
      }
      case 'parry':
        this.move(dt, 0, 0);
        if (this.t > k.parry) this.setState('idle');
        break;
      case 'stagger':
        this.move(dt, 0, 0);
        if (this.t > k.stagger) this.setState('idle');
        break;
      case 'recoil':
        this.move(dt, 0, 0);
        if (this.t > k.recoil) this.setState('idle');
        break;
    }
  }

  /** Duel « au temps » : on ne bouge pas, on choisit sa cible et on tire quand on croit le temps écoulé. */
  updatePistol(dt, inp) {
    this.move(dt, 0, 0);
    if (this.state === 'idle' && inp.attack) this.game.pistolTrigger(this);
    if (this.state === 'recoil' && this.t > 0.4) this.setState('aim');
  }

  // ---------------------------------------------------------------- pose
  targets() {
    const s = this.st;
    if (this.state === 'maimed') {
      // à genoux, sonné
      return {
        hx: -0.05, hy: 0.62, lean: 0.4, gx: 0.3, gy: 0.75, blade: 0.4, fx: 0.4, bx: -0.35, fl: 0, bl: 0,
        backU: -0.3, backL: 0.3, tails: 0.5, k: 9,
      };
    }
    const tg = {
      hx: 0, hy: 0.97, lean: 0.12, gx: 0.42, gy: 1.15, blade: Math.PI / 2,
      fx: 0.33, bx: -0.33, fl: 0, bl: 0, backU: -1.55, backL: -1.5, tails: 0.15, k: 14,
    };
    const walk = Math.abs(this.vx) > 0.2;
    if (walk) {
      tg.fx += Math.sin(this.walkPhase) * 0.1;
      tg.bx += Math.sin(this.walkPhase + Math.PI) * 0.1;
      tg.fl = Math.max(0, Math.cos(this.walkPhase)) * 0.07;
      tg.bl = Math.max(0, -Math.cos(this.walkPhase)) * 0.07;
      tg.tails = 0.35 + Math.abs(this.vx) * 0.15;
    }

    if (this.weapon === 'sword') {
      tg.hy = interp3([0.84, 0.92, 0.97], s);
      tg.gy = interp3([0.7, 1.15, 1.56], s);
      tg.blade = Math.PI / 2 + interp3([0.2, 0.0, -0.14], s);
      if (!this.armed) {
        tg.gx = 0.32; tg.gy = 1.28; tg.blade = Math.PI / 2 + 0.8;
        tg.backU = 1.0; tg.backL = 1.4;
      }
      const k = this.T;
      if (this.state === 'attack') {
        let L;
        const w = this.windT;
        if (this.t < w) L = -0.45 * (this.t / w);
        else if (this.t < w + k.act) L = 1;
        else L = 1 - (this.t - w - k.act) / k.rec;
        const Lp = Math.max(0, L);
        tg.gx += (this.armed ? 0.45 : 0.35) * L;
        tg.hx = 0.2 * Lp;
        tg.lean += 0.25 * Lp;
        tg.fx += 0.45 * Lp;
        tg.tails = 0.2 + 0.8 * Lp;
        tg.backU = lerp(tg.backU, -1.2, Lp);
        tg.k = 40;
      } else if (this.state === 'parry') {
        tg.gx = 0.3;
        tg.gy += 0.08;
        tg.blade = Math.PI / 2 + 0.95;
        tg.k = 45;
      } else if (this.state === 'stagger') {
        tg.gx = 0.02; tg.gy = 1.45; tg.blade = 2.5; tg.lean = -0.2; tg.hx = -0.12; tg.k = 20;
      } else if (this.state === 'recoil') {
        tg.gx = 0.25; tg.lean = -0.05; tg.k = 25;
      }
    } else {
      // pistolet : de profil, canon levé vers le ciel en attendant le signal
      tg.fx = 0.16; tg.bx = -0.16; tg.lean = 0.02; tg.tails = 0.1; tg.hy = 0.99;
      tg.backU = -0.25; tg.backL = 1.7;
      tg.gx = 0.24; tg.gy = tg.hy + 0.42; tg.blade = Math.PI - 0.15;
      if (this.state === 'aim' || this.state === 'recoil') {
        const sh = tg.hy + 0.56;
        tg.gx = 0.64;
        tg.gy = sh - 0.04;
        tg.blade = Math.PI / 2 + [-0.3, -0.03, 0.12][this.aimBand];
        if (this.state === 'recoil') {
          tg.blade += 0.8 * Math.max(0, 1 - this.t / 0.15);
          tg.gx -= 0.1;
        }
        tg.k = 22;
      } else {
        // la hauteur choisie se lit dans l'inclinaison du buste
        tg.lean = [0.1, 0.02, -0.06][this.stance];
      }
    }
    return tg;
  }

  applyPose(dt) {
    this.st = lerp(this.st, this.stance, 1 - Math.exp(-18 * dt));
    let tg;
    if (this.dead) tg = this.deathTargets();
    else tg = this.targets();
    if (!this.p) this.p = { ...tg };
    const a = 1 - Math.exp(-tg.k * dt);
    for (const key in tg) if (key !== 'k') this.p[key] = lerp(this.p[key], tg[key], a);
    const p = this.p;
    const P = this.parts;

    this.root.position.set(this.x, this.dead ? this.deadLift : 0, this.z);
    this.root.rotation.set(0, this.facing > 0 ? 0 : Math.PI, this.dead ? this.fallAng : 0);
    this.hips.position.set(p.hx, p.hy, 0);
    P.torso.pivot.rotation.z = -p.lean;
    if (P.head.pivot.parent === P.torso.pivot) P.head.pivot.rotation.z = p.lean * 0.7;
    if (P.tails.pivot.parent === this.hips) P.tails.pivot.rotation.z = -p.tails + Math.sin(this.game.time * 7 + this.side) * 0.04;

    // bras armé (IK)
    const tr = -p.lean;
    const sx = 0.5 * V, sy = 8 * V;
    const shx = p.hx + sx * Math.cos(tr) - sy * Math.sin(tr);
    const shy = p.hy + sx * Math.sin(tr) + sy * Math.cos(tr);
    const [A1, A2] = ik2(p.gx - shx, p.gy - shy, 5 * V, 5 * V, -1);
    if (P.armF_u.pivot.parent === P.torso.pivot) {
      P.armF_u.pivot.rotation.z = A1 - tr;
      P.armF_l.pivot.rotation.z = A2 - A1;
      P.handF.pivot.rotation.z = p.blade - A2;
    }
    P.armB_u.pivot.rotation.z = p.backU;
    P.armB_l.pivot.rotation.z = p.backL;

    // jambes (IK), genoux vers l'avant
    const leg = (side, fx, lift) => {
      const u = P[`leg${side}_u`], l = P[`leg${side}_l`];
      if (u.pivot.parent !== this.hips) return;
      const hx = p.hx + 0.5 * V, hy = p.hy;
      const [B1, B2] = ik2(fx - hx, 0.075 + lift - hy, 7 * V, 7 * V, 1);
      u.pivot.rotation.z = B1;
      if (l.pivot.parent === u.pivot) l.pivot.rotation.z = B2 - B1;
    };
    leg('F', p.fx, p.fl);
    leg('B', p.bx, p.bl);
  }

  // ---------------------------------------------------------------- mort
  /** fallDir : direction monde de la chute */
  die(band, dirX, cause) {
    if (this.dead) return;
    this.dead = true;
    this.state = 'dead';
    this.invuln = false;
    this.deathT = 0;
    this.fallAng = 0;
    this.fallVel = 0;
    this.deadLift = 0;
    this.fallSign = dirX === -this.facing ? 1 : -1; // + = en arrière
    this.z = 0;
    const g = this.game.gore;
    const P = this.parts;
    const dir = new THREE.Vector3(dirX, 0.15, 0);
    this.root.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    sfx.flesh(1.2);

    if (band === 2) {
      // tête
      const neck = new THREE.Vector3(0.5 * V, 10 * V, 0);
      wp.copy(neck).applyMatrix4(P.torso.mesh.matrixWorld);
      g.bloodBurst(wp, new THREE.Vector3(dirX * 0.6, 0.8, 0), 90, 5, 0.5);
      if (cause === 'sword') {
        const hatChunk = g.detach(P.hat.pivot, new THREE.Vector3(dirX * 1.2 + Math.random() - 0.5, 6.5, (Math.random() - 0.5) * 2), new THREE.Vector3(Math.random() * 4, Math.random() * 4, (Math.random() - 0.5) * 18));
        hatChunk.isHat = true;
        g.detach(P.head.pivot, new THREE.Vector3(dirX * 2.6, 4.2, (Math.random() - 0.5) * 1.5), new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, -dirX * (10 + Math.random() * 8)),
          { lp: new THREE.Vector3(0.5 * V, 0, 0), rate: 45, dur: 4 });
      } else {
        g.detach(P.hat.pivot, new THREE.Vector3(dirX * 2.5, 7.5, (Math.random() - 0.5) * 2), new THREE.Vector3(Math.random() * 6, Math.random() * 6, -dirX * 22));
        g.explodePart(P.head, 1, null, new THREE.Vector3(dirX, 0.3, 0), 7, 3);
      }
      g.emitter(P.torso.pivot, neck, new THREE.Vector3(0.15, 1, 0), 520, 6, 6.5);
    } else if (band === 1) {
      const y = cause === 'sword' ? 4 * V : 5 * V;
      const hit = new THREE.Vector3((cause === 'sword' ? 3 : -2) * V, y, 0).applyMatrix4(P.torso.mesh.matrixWorld);
      g.explodePart(P.torso, cause === 'sword' ? 0.3 : 0.22, hit, dir, cause === 'sword' ? 4.5 : 7, 2.5);
      g.bloodBurst(hit, dir, 120, 6, 0.45);
      g.emitter(P.torso.pivot, new THREE.Vector3(2 * V, y, 0), new THREE.Vector3(1, 0.5, 0), 420, 5.5, 5.5);
      if (cause === 'pistol') g.emitter(P.torso.pivot, new THREE.Vector3(-2 * V, y, 0), new THREE.Vector3(-1, 0.4, 0), 380, 5.5, 5.5);
      // le bras de devant pend
      if (Math.random() < 0.5 && cause === 'sword') {
        g.detach(P.armB_u.pivot, new THREE.Vector3(dirX * 2, 3, 1.5), new THREE.Vector3(3, 2, 12), { lp: new THREE.Vector3(), rate: 30, dur: 3 });
        g.emitter(P.torso.pivot, new THREE.Vector3(0.5 * V, 8 * V, -4 * V), new THREE.Vector3(0, 0.3, -1), 120, 2.5, 3);
      }
    } else {
      // jambe tranchée
      const knee = new THREE.Vector3(0, -7 * V, 0);
      wp.copy(knee).applyMatrix4(P.legF_u.mesh.matrixWorld);
      g.bloodBurst(wp, dir, 70, 4, 0.6);
      g.detach(P.legF_l.pivot, new THREE.Vector3(dirX * 2.4, 3, 0.4), new THREE.Vector3(0, 0, -dirX * 14), { lp: new THREE.Vector3(0, 0, 0), rate: 50, dur: 3 });
      g.emitter(P.legF_u.pivot, knee, new THREE.Vector3(0.3, -1, 0), 220, 3.5, 3.5);
      g.explodePart(P.legF_u, 0.2, wp, dir, 3, 2);
    }
  }

  deathTargets() {
    const p = this.p;
    return {
      hx: 0, hy: this.deathT < 0.3 ? 0.62 : 0.5, lean: this.fallSign > 0 ? -0.3 : 0.5,
      gx: 0.2, gy: 0.9, blade: 0.2, fx: 0.35, bx: -0.2, fl: 0, bl: 0,
      backU: -0.6, backL: 0.4, tails: 0.6, k: 8,
    };
  }

  updateDeath(dt) {
    this.deathT += dt;
    if (this.deathT > 0.28 && this.fallAng * this.fallSign < 1.45) {
      this.fallVel += 9 * dt;
      this.fallAng += this.fallSign * this.fallVel * dt;
      this.deadLift = Math.min(0.13, Math.abs(this.fallAng) * 0.09);
      if (Math.abs(this.fallAng) >= 1.45) {
        this.fallAng = this.fallSign * 1.45;
        sfx.thud();
        this.game.shake(0.12);
        const wp = new THREE.Vector3();
        this.parts.torso.pivot.getWorldPosition(wp);
        wp.y = 0.1;
        this.game.gore.bloodBurst(wp, new THREE.Vector3(0, 0.6, 0), 30, 2, 0.9);
      }
    }
  }

  /** perd un membre, mais pas la vie */
  maim(limb, dirX) {
    this.injuries.push(limb);
    this.setState('maimed');
    this.knock = dirX * 1.5;
    const g = this.game.gore;
    const P = this.parts;
    const dir = new THREE.Vector3(dirX, 0.3, 0);
    const wp = new THREE.Vector3();
    this.root.updateMatrixWorld(true);
    sfx.flesh(1.2);
    sfx.crunch();
    if (limb === 'arm') {
      const sh = new THREE.Vector3(0.5 * V, 8 * V, -4 * V);
      wp.copy(sh).applyMatrix4(P.torso.mesh.matrixWorld);
      g.bloodBurst(wp, dir, 110, 5, 0.5);
      g.explodePart(P.armB_u, 0.25, wp, dir, 4, 2);
      g.detach(P.armB_u.pivot, new THREE.Vector3(dirX * 2.8, 4, -0.6), new THREE.Vector3(2, 3, -dirX * 15), { lp: new THREE.Vector3(0, 0, 0), rate: 45, dur: 5 });
      g.emitter(P.torso.pivot, sh, new THREE.Vector3(-0.2, 0.8, -0.6), 380, 5, 5.5);
    } else {
      const knee = new THREE.Vector3(0, -7 * V, 0);
      wp.copy(knee).applyMatrix4(P.legF_u.mesh.matrixWorld);
      g.bloodBurst(wp, dir, 100, 4.5, 0.6);
      g.detach(P.legF_l.pivot, new THREE.Vector3(dirX * 2.6, 3.5, 0.5), new THREE.Vector3(0, 0, -dirX * 14), { lp: new THREE.Vector3(0, 0, 0), rate: 45, dur: 5 });
      g.emitter(P.legF_u.pivot, knee, new THREE.Vector3(0.8, -0.4, 0), 380, 5, 5);
    }
  }

  /** acharnement sur le cadavre */
  overkill(band, dirX) {
    const P = this.parts;
    const order = band === 2 ? ['head', 'torso', 'armB_u', 'armF_u'] : band === 1 ? ['torso', 'armF_u', 'armF_l', 'tails'] : ['legB_u', 'legB_l', 'legF_u', 'tails', 'torso'];
    const g = this.game.gore;
    for (const name of order) {
      const part = P[name];
      if (part && part.voxels.length > 3 && part.pivot.parent) {
        g.explodePart(part, 0.45, null, new THREE.Vector3(dirX, 0.6, 0), 4, 2.5);
        sfx.crunch();
        sfx.flesh(0.6);
        return true;
      }
    }
    return false;
  }

  /** coup reçu à l'épée sans être tué (poing) */
  stagger(dirX, power = 3) {
    this.setState('stagger');
    this.knock = dirX * power;
  }

  /** l'arme lui est arrachée */
  disarm(dirX) {
    if (!this.armed) return null;
    this.armed = false;
    const w = this.parts.weapon;
    return w;
  }

  /** points monde utiles */
  bladeTip(out) {
    const w = this.parts.weapon;
    out.set(0, -34 * (V / 2), 0);
    w.pivot.updateWorldMatrix(true, false);
    return out.applyMatrix4(w.pivot.matrixWorld);
  }
  muzzle(out) {
    const w = this.parts.weapon;
    out.set(0, -12 * (V / 2), 0);
    w.pivot.updateWorldMatrix(true, false);
    return out.applyMatrix4(w.pivot.matrixWorld);
  }
}
