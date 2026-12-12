import * as THREE from 'three';
import { buildWorld } from './scene.js';
import { Gore, bloodColor } from './gore.js';
import { Fighter, T, STAMINA } from './fighter.js';
import { sfx } from './audio.js';
import { BULLET_SPEED } from './ai.js';
import { V } from './voxel.js';

const BAND_Y = [0.55, 1.3, 1.8];
const SWORD_REACH = 1.45;
const FIST_REACH = 0.85;

export class Game {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    const world = buildWorld(this.renderer);
    this.scene = world.scene;
    this.camera = world.camera;
    this.world = world;
    this.fighters = [];
    this.gore = new Gore(this.scene);
    this.time = 0;
    this.timeScale = 1;
    this.slowmo = 0;
    this.hitstop = 0;
    this.shakeAmt = 0;
    this.fighters = [];
    this.controllers = [];
    this.pickups = [];
    this.bullets = [];
    this.flashes = [];
    this.mode = 'idle';
    this.camX = 0;
    this.camZ = 9;
    this.focus = null;
    this.events = {}; // callbacks UI
    addEventListener('resize', () => this.resize());
    this.resize();
    this.frameWitnesses();

    const bulletGeo = new THREE.BoxGeometry(0.22, 0.025, 0.025);
    this.bulletMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
    this.bulletGeo = bulletGeo;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flashProto = fl;
    const sc = document.createElement('canvas');
    sc.width = sc.height = 64;
    const sg = sc.getContext('2d');
    const gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = gr;
    sg.fillRect(0, 0, 64, 64);
    const soft = new THREE.CanvasTexture(sc);
    this.smokeMat = new THREE.SpriteMaterial({ map: soft, color: 0xcfc0a8, transparent: true, opacity: 0.6, depthWrite: false });
    this.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.glint.scale.set(0.3, 0.3, 1);
    this.glint.visible = false;
    this.scene.add(this.glint);
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.frameWitnesses();
  }

  /** témoins au bord du cadre attendu en début de manche (ou du plan d'ensemble au menu) */
  frameWitnesses() {
    if (!this.world) return;
    let camZ = 9;
    if (this.cfg && this.fighters.length) {
      const dist = Math.abs(this.fighters[0].x - this.fighters[1].x);
      camZ = THREE.MathUtils.clamp(dist * 1.05 + 6, 8.2, 16);
    }
    this.world.placeWitnesses(0, camZ);
  }

  on(name, fn) {
    (this.events[name] ||= []).push(fn);
  }
  emit(name, ...a) {
    for (const fn of this.events[name] || []) fn(...a);
  }

  /**
   * cfg : { weapon, p1:{name,accent}, p2:{name,accent}, controllers:[c1,c2], rounds }
   */
  startDuel(cfg) {
    this.cfg = cfg;
    this.gore.clearAll();
    for (const f of this.fighters) f.root?.parent?.remove(f.root);
    this.fighters = [
      new Fighter(this, { ...cfg.p1, weapon: cfg.weapon, side: 0 }),
      new Fighter(this, { ...cfg.p2, weapon: cfg.weapon, side: 1 }),
    ];
    this.controllers = cfg.controllers;
    this.score = [0, 0];
    this.round = 0;
    this.startRound();
  }

  startRound() {
    this.round++;
    this.gore.reset(); // les morceaux de la manche précédente disparaissent, le sang reste
    for (const p of this.pickups) p.obj.parent?.remove(p.obj);
    for (const b of this.bullets) b.mesh.parent?.remove(b.mesh);
    this.pickups = [];
    this.bullets = [];
    const d = this.cfg.weapon === 'sword' ? 2.3 : 4.2;
    this.fighters[0].reset(-d, 1);
    this.fighters[1].reset(d, -1);
    this.frameWitnesses();
    this.mode = 'intro';
    this.modeT = 0;
    this.focus = null;
    this.slowmo = 0;
    this.winner = null;
    this.pd = null;
    if (this.cfg.weapon === 'pistol') {
      // les témoins fixent un temps ; chacun compte à l'aveugle
      this.pd = { phase: 'wait', t: 0, target: 3 + Math.floor(Math.random() * 6), presses: [null, null], beat: 0, seq: [] };
    }
    this.emit('round', this.round, this.score);
    sfx.bell();
  }

  get arena() {
    return this.cfg.weapon === 'sword' ? 6.5 : 8.5;
  }

  shake(a) {
    this.shakeAmt = Math.max(this.shakeAmt, a);
  }

  pickupFor(f) {
    let best = null;
    for (const p of this.pickups) if (p.landed && (!best || Math.abs(p.x - f.x) < Math.abs(best.x - f.x))) best = p;
    return best;
  }

  // ------------------------------------------------------------ boucle
  update(rdt) {
    rdt = Math.min(rdt, 1 / 20);
    this.time += rdt;
    if (this.hitstop > 0) {
      this.hitstop -= rdt;
      this.world.update(rdt * 0.2, this.time);
      this.updateCamera(rdt);
      return;
    }
    if (this.slowmo > 0) this.slowmo = Math.max(0, this.slowmo - rdt);
    this.timeScale = this.slowmo > 0 ? 0.22 + 0.78 * (1 - this.slowmo / 1.4) ** 2 : 1;
    const dt = rdt * this.timeScale;

    this.world.update(dt, this.time);

    if (this.mode !== 'idle' && this.fighters.length) {
      this.modeT += rdt;
      const [a, b] = this.fighters;
      const active = this.mode === 'fight' || this.mode === 'end';
      const ia = active ? this.controllers[0].poll(a, b, dt, this) : {};
      const ib = active ? this.controllers[1].poll(b, a, dt, this) : {};
      if (this.mode === 'intro') {
        if (this.modeT > 1.6) {
          this.mode = 'fight';
          if (this.pd) {
            this.pd.phase = 'announce';
            this.pd.t = 0;
            this.emit('announce', this.pd.target);
          } else this.emit('fight');
        }
      }
      if (this.pd) this.updatePistolDuel(dt);
      a.update(dt, norm(ia), b);
      b.update(dt, norm(ib), a);
      this.separate(a, b);
      if (this.cfg.weapon === 'sword') {
        this.checkDisarm(a, b);
        this.checkDisarm(b, a);
        this.resolveSword(a, b);
        this.resolveSword(b, a);
      }
      this.updatePickups(dt);
      this.updateGlint();
      this.updateBullets(dt);

      if (this.mode === 'end') {
        if (this.modeT > (this.lastFatal ? 3.6 : 4.4)) this.finishRound();
      }
    }

    this.gore.update(dt);
    this.updateFlashes(dt);
    this.updateCamera(rdt);
  }

  separate(a, b) {
    const lim = this.arena;
    for (const f of [a, b]) f.x = THREE.MathUtils.clamp(f.x, -lim, lim);
    if (a.dead || b.dead) return;
    const bladeLock = this.cfg.weapon === 'sword' && a.armed && b.armed && a.stance === b.stance;
    const min = bladeLock ? 1.25 : 0.72;
    const dx = b.x - a.x;
    const dist = Math.abs(dx);
    if (dist < min) {
      const push = (min - dist) / 2;
      const s = Math.sign(dx) || 1;
      a.x -= s * push;
      b.x += s * push;
      if (bladeLock && (Math.abs(a.vx) > 1 || Math.abs(b.vx) > 1) && Math.random() < 0.08) {
        sfx.clang(0.25);
        this.sparksBetween(a, b, 4);
      }
    }
  }

  sparksBetween(a, b, n = 20) {
    const p = new THREE.Vector3();
    a.bladeTip(p);
    const q = new THREE.Vector3();
    b.bladeTip(q);
    p.lerp(q, 0.5);
    this.gore.sparkBurst(p, n);
  }

  /** Nidhogg : mettre sa lame sur celle de l'autre au contact la fait sauter. */
  checkDisarm(a, b) {
    if (!a.stanceChanged || a.dead || b.dead || !a.armed || !b.armed) return;
    if (a.stance !== b.stance) return;
    const dist = Math.abs(a.x - b.x);
    if (dist > 1.3) return;
    if (b.state === 'attack' && b.phase() !== 'wind') return;
    this.disarm(b, a.facing);
    sfx.clang(1.2);
    this.emit('callout', 'Désarmé !');
  }

  disarm(f, dirX) {
    const w = f.disarm(dirX);
    if (!w) return;
    this.sparksBetween(f, f, 30);
    this.scene.attach(w.pivot);
    this.pickups.push({
      obj: w.pivot,
      part: w,
      v: new THREE.Vector3(dirX * (1.5 + Math.random()), 6 + Math.random() * 2, (Math.random() - 0.5) * 0.6),
      w: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 8),
      landed: false,
      x: w.pivot.position.x,
    });
    this.shake(0.15);
    this.hitstop = 0.06;
    this.emit('disarmed', f);
  }

  updatePickups(dt) {
    for (const p of this.pickups) {
      if (!p.landed) {
        p.v.y -= 13 * dt;
        p.obj.position.addScaledVector(p.v, dt);
        p.obj.rotation.z += p.w * dt;
        const lim = this.arena - 0.3;
        if (Math.abs(p.obj.position.x) > lim) {
          p.obj.position.x = Math.sign(p.obj.position.x) * lim;
          p.v.x *= -0.4;
        }
        if (p.obj.position.y < 0.75 && p.v.y < 0) {
          // plantée dans la boue
          p.landed = true;
          p.obj.rotation.set(0, 0, (Math.random() - 0.5) * 0.5);
          p.obj.position.y = 0.8;
          p.obj.position.z = 0.15;
          sfx.thud();
          this.gore.sparkBurst(new THREE.Vector3(p.obj.position.x, 0.05, 0), 6);
        }
        p.x = p.obj.position.x;
      }
    }
    // ramassage
    for (const f of this.fighters) {
      if (f.armed || f.dead || f.weapon !== 'sword') continue;
      const p = this.pickups.find((p) => p.landed && Math.abs(p.x - f.x) < 0.45);
      if (!p) continue;
      this.pickups.splice(this.pickups.indexOf(p), 1);
      f.parts.handF.pivot.add(p.obj);
      p.obj.position.set(0, -V, 0);
      p.obj.rotation.set(0, 0, 0);
      f.parts.weapon = p.part;
      f.armed = true;
      sfx.swish();
    }
  }

  resolveSword(a, b) {
    if (a.dead || a.state !== 'attack' || a.hitDone || a.phase() !== 'active') return;
    const dist = Math.abs(a.x - b.x);
    const reach = a.armed ? SWORD_REACH : FIST_REACH;
    if (dist > reach || b.state === 'maimed') return;
    a.hitDone = true;
    const dirX = a.facing;

    if (b.dead) {
      if (b.overkill(a.stance, dirX)) {
        this.shake(0.12);
        this.hitstop = 0.05;
      }
      return;
    }
    const k = T.sword;
    // parade
    if (b.state === 'parry' && b.t < k.parryWin && b.armed) {
      const perfect = b.t < k.perfect && a.stance === b.stance;
      sfx.clang(1.3);
      this.sparksBetween(a, b, 30);
      this.shake(0.12);
      this.hitstop = 0.08;
      if (perfect && a.armed) {
        this.disarm(a, b.facing);
        this.emit('callout', 'Parade parfaite !');
      } else this.emit('callout', 'Parade — ripostez !');
      a.stagger(-dirX, 2.2);
      b.setState('idle');
      b.addStamina(perfect ? STAMINA.perfect : STAMINA.parryOk);
      b.riposte = k.riposte;
      this.emit('parried', b, a);
      return;
    }
    // choc des lames
    if (b.state === 'attack' && b.phase() === 'active' && a.stance === b.stance && a.armed && b.armed) {
      sfx.clang(1);
      this.sparksBetween(a, b, 20);
      a.setState('recoil');
      b.setState('recoil');
      a.knock = -dirX * 3;
      b.knock = dirX * 3;
      return;
    }
    // garde à la même hauteur
    if (b.armed && a.armed && b.stance === a.stance && b.state !== 'stagger' && !(b.state === 'attack' && b.phase() === 'rec')) {
      if (b.stamina >= STAMINA.block) {
        b.addStamina(-STAMINA.block);
        sfx.clang(0.8);
        this.sparksBetween(a, b, 14);
        a.setState('recoil');
        a.knock = -dirX * 2.5;
        b.knock = dirX * 1.2;
        this.emit('blocked', a, b);
        return;
      }
      // à bout de souffle, le poignet cède
      sfx.clang(0.5);
      this.sparksBetween(a, b, 8);
      this.emit('guardbreak', b);
    }
    if (!a.armed) {
      // coup de poing : ça sonne, ça ne tue pas
      sfx.thud();
      b.stagger(dirX, 4);
      this.shake(0.1);
      this.hitstop = 0.05;
      const p = new THREE.Vector3(b.x, 1.6, 0);
      this.gore.bloodBurst(p, new THREE.Vector3(dirX, 0.3, 0), 8, 2, 0.5);
      return;
    }
    this.strike(b, a, a.stance, dirX, 'sword');
  }

  /**
   * Une touche. Tant que ce n'est pas le coup qui décide du duel, on ampute ;
   * le dernier est mortel.
   */
  strike(victim, killer, band, dirX, cause) {
    const decisive = this.mode === 'fight' && this.score[killer.side] + 1 >= this.cfg.rounds;
    let limb = band === 0 ? 'leg' : 'arm';
    if (victim.injuries.includes(limb)) limb = limb === 'arm' ? 'leg' : 'arm';
    const fatal = decisive || this.mode !== 'fight' || victim.injuries.includes(limb);
    if (fatal) victim.die(cause === 'pistol' ? Math.max(1, band) : band, dirX, cause);
    else victim.maim(limb, dirX);
    this.lastFatal = fatal;
    this.shake(fatal ? 0.35 : 0.25);
    this.hitstop = 0.12;
    this.slowmo = 1.4;
    this.focus = victim;
    this.world.startle();
    sfx.gasp();
    this.emit('hit', killer, victim, { fatal, band, cause, limb });
    if (this.mode === 'fight') {
      this.mode = 'end';
      this.modeT = 0;
      this.winner = killer;
      this.score[killer.side]++;
      this.emit('score', this.score);
    }
  }

  finishRound() {
    const need = this.cfg.rounds;
    const s = this.score;
    if (s[0] >= need || s[1] >= need) {
      this.mode = 'over';
      this.emit('over', s[0] >= need ? 0 : 1, s);
    } else this.startRound();
  }

  // ------------------------------------------------------------ pistolets : duel au temps
  updatePistolDuel(dt) {
    const pd = this.pd;
    pd.t += dt;
    if (pd.phase === 'announce' && pd.t > 2.6) {
      pd.phase = 'count';
      pd.t = 0;
      pd.beat = 0.3;
      sfx.signal();
      this.emit('count');
    } else if (pd.phase === 'count') {
      // un cœur qui bat de travers, pour brouiller le compte
      pd.beat -= dt;
      if (pd.beat <= 0) {
        sfx.heart();
        pd.beat = 0.45 + Math.random() * 0.75;
      }
      const done = pd.presses.every((p) => p !== null);
      if (done || pd.t > pd.target + 3) this.revealPistol();
    } else if (pd.phase === 'reveal') {
      for (const s of pd.seq) {
        if (!s.done && pd.t >= s.at) {
          s.done = true;
          this.fire(s.f, s.hit);
        }
      }
      if (pd.void && pd.t > 2.5) {
        this.round--;
        this.startRound();
      }
    }
  }

  pistolTrigger(f) {
    const pd = this.pd;
    if (!pd || pd.phase !== 'count' || pd.presses[f.side] !== null) return;
    pd.presses[f.side] = pd.t;
    f.aimBand = f.stance;
    f.setState('aim');
    sfx.click();
  }

  revealPistol() {
    const pd = this.pd;
    pd.phase = 'reveal';
    pd.t = 0;
    const err = pd.presses.map((p) => (p === null ? Infinity : Math.abs(p - pd.target)));
    const [a, b] = this.fighters;
    if (err[0] === Infinity && err[1] === Infinity) {
      pd.void = true;
      this.emit('pistolResult', pd, null);
      return;
    }
    let w = err[0] < err[1] ? 0 : err[1] < err[0] ? 1 : Math.random() < 0.5 ? 0 : 1;
    const winner = this.fighters[w], loser = this.fighters[1 - w];
    // celui qui n'a pas tiré lève l'arme au dernier moment… trop tard
    if (pd.presses[1 - w] !== null) pd.seq.push({ at: 1.1, f: loser, hit: false });
    pd.seq.push({ at: 2.1, f: winner, hit: true });
    this.emit('pistolResult', pd, winner);
  }

  fire(f, hit) {
    const m = new THREE.Vector3();
    f.muzzle(m);
    f.setState('recoil');
    sfx.gunshot();
    this.shake(0.2);
    const flash = this.flashProto.clone();
    flash.position.copy(m);
    this.scene.add(flash);
    this.flashes.push({ obj: flash, t: 0, max: 0.08, kind: 'flash' });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Sprite(this.smokeMat.clone());
      s.position.copy(m);
      s.scale.set(0.2, 0.2, 1);
      this.scene.add(s);
      this.flashes.push({ obj: s, t: 0, max: 1.5 + Math.random(), kind: 'smoke', v: new THREE.Vector3(f.facing * (0.4 + Math.random() * 1.2), 0.2 + Math.random() * 0.4, (Math.random() - 0.5) * 0.3) });
    }
    const mesh = new THREE.Mesh(this.bulletGeo, this.bulletMat);
    mesh.position.copy(m);
    this.scene.add(mesh);
    const ty = hit ? BAND_Y[f.aimBand] : Math.random() < 0.5 ? 2.7 : -0.1;
    this.bullets.push({ mesh, owner: f, dir: f.facing, band: f.aimBand, hit, ty, y0: m.y, x0: m.x, prevX: m.x, done: false });
  }

  updateBullets(dt) {
    for (const b of this.bullets) {
      if (b.done) continue;
      const mx = b.mesh.position.x + b.dir * BULLET_SPEED * dt;
      const travelled = Math.abs(mx - b.x0);
      b.mesh.position.x = mx;
      b.mesh.position.y = THREE.MathUtils.lerp(b.y0, b.ty, Math.min(1, travelled / (b.hit ? 1.5 : 6)));
      if (Math.random() < 0.6) this.gore.sparks.spawn(mx, b.mesh.position.y, 0, 0, 0, 0, 0xffe0a0, 0.6, 0.12);
      if (b.mesh.position.y <= 0) {
        // la balle se fiche dans la boue
        this.gore.sparkBurst(new THREE.Vector3(mx, 0.02, 0), 8);
        b.done = true;
        b.mesh.parent?.remove(b.mesh);
        continue;
      }
      const target = this.fighters.find((f) => f !== b.owner);
      const crossed = (b.prevX - target.x) * (mx - target.x) <= 0;
      b.prevX = mx;
      if (crossed && !b.passed) {
        b.passed = true;
        if (b.hit && !target.dead) {
          b.done = true;
          b.mesh.parent?.remove(b.mesh);
          this.strike(target, b.owner, b.band, b.dir, 'pistol');
        } else sfx.whiz();
      }
      if (Math.abs(mx) > 30) {
        b.done = true;
        b.mesh.parent?.remove(b.mesh);
      }
    }
    this.bullets = this.bullets.filter((b) => !b.done);
  }

  /** l'éclat sur la lame trahit l'attaque qui se prépare */
  updateGlint() {
    for (const g of this.fighters) if (g.state !== 'attack') g.announced = false;
    const f = this.fighters.find((f) => !f.dead && f.state === 'attack' && f.armed && f.phase() === 'wind' && !f.fast);
    if (!f) {
      this.glint.visible = false;
      return;
    }
    if (!f.announced) {
      f.announced = true;
      this.emit('incoming', f);
    }
    f.bladeTip(this.glint.position);
    this.glint.position.z += 0.1;
    this.glint.visible = true;
    const s = 0.35 + Math.abs(Math.sin(this.time * 40)) * 0.35;
    this.glint.scale.set(s, s, 1);
  }

  updateFlashes(dt) {
    for (const f of this.flashes) {
      f.t += dt;
      const k = f.t / f.max;
      if (f.kind === 'flash') f.obj.scale.setScalar(1 + k * 2);
      else {
        f.obj.position.addScaledVector(f.v, dt);
        f.v.multiplyScalar(Math.exp(-1.5 * dt));
        const s = 0.2 + k * 1.1;
        f.obj.scale.set(s, s, 1);
        f.obj.material.opacity = 0.55 * (1 - k);
      }
      if (k >= 1) f.obj.parent?.remove(f.obj);
    }
    this.flashes = this.flashes.filter((f) => f.t < f.max);
  }

  // ------------------------------------------------------------ caméra
  updateCamera(dt) {
    let tx = 0, tz = 9, ty = 1.35;
    if (this.fighters.length && this.mode !== 'idle') {
      const [a, b] = this.fighters;
      const dist = Math.abs(a.x - b.x);
      tx = (a.x + b.x) / 2;
      tz = THREE.MathUtils.clamp(dist * 1.05 + 6, 8.2, 16);
      ty = 1.25 + (tz - 8.2) * 0.06;
      if (this.focus && this.slowmo > 0.2) {
        tx = THREE.MathUtils.lerp(tx, this.focus.x, 0.6);
        tz = Math.min(tz, 6.4);
        ty = 1.15;
      }
    } else {
      tx = Math.sin(this.time * 0.05) * 2;
    }
    const k = 1 - Math.exp(-3 * dt);
    this.camX += (tx - this.camX) * k;
    this.camZ += (tz - this.camZ) * k;
    this.camY = this.camY ?? ty;
    this.camY += (ty - this.camY) * k;
    this.shakeAmt *= Math.exp(-6 * dt);
    const sh = this.shakeAmt;
    this.camera.position.set(this.camX + (Math.random() - 0.5) * sh, this.camY + 0.25 + (Math.random() - 0.5) * sh, this.camZ);
    this.camera.lookAt(this.camX, this.camY - 0.05, 0);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

function norm(i) {
  return { move: i.move || 0, up: !!i.up, down: !!i.down, attack: !!i.attack, parry: !!i.parry };
}

export { bloodColor };
