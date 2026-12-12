// Adversaires contrôlés par l'ordinateur. Chaque lettre règle leur tempérament.
export const BULLET_SPEED = 26;

const idle = () => ({ move: 0, up: false, down: false, attack: false, parry: false });

export class AIController {
  /**
   * @param {object} p  reaction (s), parry, block, aggr, disarm, dodge, crouch, think
   */
  constructor(p) {
    this.p = { reaction: 0.25, parry: 0.2, block: 0.3, aggr: 0.4, disarm: 0.1, dodge: 0.3, crouch: 0.2, think: 0.45, retreat: 0.2, ...p };
    this.timer = 0;
    this.plan = 'approach';
    this.wantStance = 1;
    this.queue = []; // actions différées {t, fn}
    this.reacted = null;
    this.stanceStep = 0;
    this.gloat = 0;
  }

  later(t, fn) {
    this.queue.push({ t, fn });
  }

  poll(me, op, dt, game) {
    const out = idle();
    for (const q of this.queue) q.t -= dt;
    const due = this.queue.filter((q) => q.t <= 0);
    this.queue = this.queue.filter((q) => q.t > 0);
    for (const q of due) q.fn(out);
    if (me.dead) return out;
    return me.weapon === 'sword' ? this.sword(me, op, dt, game, out) : this.pistol(me, op, dt, game, out);
  }

  steerStance(me, out, dt) {
    this.stanceStep -= dt;
    if (this.stanceStep > 0) return;
    if (this.wantStance > me.stance) out.up = true;
    else if (this.wantStance < me.stance) out.down = true;
    if (out.up || out.down) this.stanceStep = 0.11;
  }

  sword(me, op, dt, game, out) {
    const p = this.p;
    const dist = Math.abs(op.x - me.x);
    const toward = Math.sign(op.x - me.x) || 1;
    const reach = me.armed ? 1.45 : 0.85;

    if (op.dead) {
      // acharnement occasionnel, puis on se rhabille
      this.gloat += dt;
      if (this.gloat < 1.6 && p.aggr > 0.45) {
        if (dist > 1.1) out.move = toward;
        else if (Math.random() < dt * 3) out.attack = true;
      }
      return out;
    }
    this.gloat = 0;

    if (!me.armed) {
      const pk = game.pickupFor(me);
      if (pk) out.move = Math.sign(pk.x - me.x);
      else out.move = -toward;
      if (dist < 0.9 && me.canAct() && Math.random() < dt * 2) out.attack = true;
      return out;
    }

    // réaction à une attaque adverse
    if (op.state === 'attack' && this.reacted !== op) {
      this.reacted = op;
      if (dist < reach + 0.5) {
        const r = Math.random();
        const delay = p.reaction * (0.5 + Math.random() * 0.7);
        if (r < p.parry && me.parryReady && me.stamina >= 25) this.later(delay, (o) => (o.parry = true));
        else if (r < p.parry + p.block) {
          this.wantStance = op.stance;
          this.stanceStep = Math.max(0, delay - 0.05);
        }
      }
    }
    if (op.state !== 'attack') this.reacted = null;

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = p.think * (0.6 + Math.random() * 0.8);
      const r = Math.random();
      if (!me.parryReady && r < 0.45) this.plan = 'retreat'; // rompre pour retrouver sa parade
      else if (me.stamina < 40 && dist < reach + 0.6) this.plan = 'strike'; // reprendre son souffle en attaquant
      else if (dist > reach + 0.4) this.plan = r < 0.8 ? 'approach' : 'hold';
      else if (dist < 0.9) this.plan = r < 0.6 ? 'retreat' : 'strike';
      else this.plan = r < p.aggr ? 'strike' : r < p.aggr + p.retreat ? 'retreat' : 'feint';
      if (this.plan === 'strike') {
        // viser une ligne ouverte
        if (op.armed && op.stance === me.stance) {
          const opts = [0, 1, 2].filter((s) => s !== op.stance);
          this.wantStance = opts[(Math.random() * opts.length) | 0];
        }
      } else if (this.plan === 'feint') {
        this.wantStance = (Math.random() * 3) | 0;
      } else if (Math.random() < 0.5) {
        // tenter le désarmement : se placer sur la lame adverse au contact
        this.wantStance = dist < 1.2 && Math.random() < p.disarm ? op.stance : this.wantStance;
      }
    }

    this.steerStance(me, out, dt);
    if (!me.canAct()) return out;

    switch (this.plan) {
      case 'approach':
        out.move = toward;
        break;
      case 'retreat':
        out.move = -toward;
        break;
      case 'feint':
        out.move = Math.random() < 0.5 ? toward : 0;
        break;
      case 'strike':
        if (dist > reach - 0.05) out.move = toward;
        else if (me.stance === this.wantStance && (!op.armed || op.stance !== me.stance || Math.random() < 0.15)) {
          out.attack = true;
          this.plan = Math.random() < 0.5 ? 'retreat' : 'hold';
          this.timer = 0.4 + Math.random() * 0.3;
        }
        break;
    }
    if (me.riposte > 0 && dist < reach + 0.3 && Math.random() < 0.5 + p.aggr * 0.5) out.attack = true;
    // punir un adversaire en déséquilibre
    if (op.state === 'stagger' && dist < reach + 0.2 && Math.random() < p.aggr * 0.5) out.attack = true;
    return out;
  }

  /** duel au temps : l'IA compte avec une erreur gaussienne */
  pistol(me, op, dt, game, out) {
    const pd = game.pd;
    if (!pd || pd.phase !== 'count') {
      this.pressAt = null;
      return out;
    }
    if (this.pressAt == null) {
      const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
      this.pressAt = pd.target * (1 + (this.p.bias ?? 0)) + g * (this.p.timing ?? 0.5);
      const r = Math.random();
      this.wantStance = r < 0.45 ? 1 : r < 0.8 ? 2 : 0;
    }
    this.steerStance(me, out, dt);
    if (pd.t >= this.pressAt && me.state === 'idle') out.attack = true;
    return out;
  }
}
