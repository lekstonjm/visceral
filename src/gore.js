import * as THREE from 'three';
import { V } from './voxel.js';

const GRAVITY = -13;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();
const _box = new THREE.Box3();

/** Pool de particules voxel instanciées, physique maison très simple. */
class Pool {
  constructor(scene, cap, size, material, { stick = false, bounce = 0.3, life = Infinity, fade = false } = {}) {
    this.cap = cap;
    this.stick = stick;
    this.bounce = bounce;
    this.defLife = life;
    this.fade = fade;
    const geo = new THREE.BoxGeometry(size, size, size);
    this.mesh = new THREE.InstancedMesh(geo, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = cap;
    this.size = size;
    this.p = new Float32Array(cap * 3);
    this.v = new Float32Array(cap * 3);
    this.r = new Float32Array(cap * 3);
    this.w = new Float32Array(cap * 3);
    this.sc = new Float32Array(cap * 3);
    this.life = new Float32Array(cap);
    this.maxLife = new Float32Array(cap);
    this.state = new Uint8Array(cap); // 0 libre, 1 vivant, 2 posé
    this.next = 0;
    _m.makeScale(0, 0, 0);
    for (let i = 0; i < cap; i++) {
      this.mesh.setMatrixAt(i, _m);
      this.mesh.setColorAt(i, _c.setRGB(1, 1, 1));
    }
    scene.add(this.mesh);
  }
  spawn(x, y, z, vx, vy, vz, color, scale = 1, life = this.defLife) {
    const i = this.next;
    this.next = (this.next + 1) % this.cap;
    const i3 = i * 3;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z;
    this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.r[i3] = Math.random() * 6; this.r[i3 + 1] = Math.random() * 6; this.r[i3 + 2] = Math.random() * 6;
    this.w[i3] = (Math.random() - 0.5) * 20; this.w[i3 + 1] = (Math.random() - 0.5) * 20; this.w[i3 + 2] = (Math.random() - 0.5) * 20;
    this.sc[i3] = this.sc[i3 + 1] = this.sc[i3 + 2] = scale;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.state[i] = 1;
    this.mesh.setColorAt(i, _c.setHex(color));
    this.mesh.instanceColor.needsUpdate = true;
    return i;
  }
  clear() {
    _m.makeScale(0, 0, 0);
    for (let i = 0; i < this.cap; i++) {
      this.state[i] = 0;
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, floorAt) {
    let dirty = false;
    for (let i = 0; i < this.cap; i++) {
      if (this.state[i] !== 1) continue;
      dirty = true;
      const i3 = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.state[i] = 0;
        _m.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _m);
        continue;
      }
      this.v[i3 + 1] += GRAVITY * dt;
      const drag = 1 - 0.4 * dt;
      this.v[i3] *= drag; this.v[i3 + 2] *= drag;
      this.p[i3] += this.v[i3] * dt;
      this.p[i3 + 1] += this.v[i3 + 1] * dt;
      this.p[i3 + 2] += this.v[i3 + 2] * dt;
      this.r[i3] += this.w[i3] * dt; this.r[i3 + 1] += this.w[i3 + 1] * dt; this.r[i3 + 2] += this.w[i3 + 2] * dt;
      const half = this.size * 0.5 * this.sc[i3 + 1];
      const floor = floorAt ? floorAt(this.p[i3], this.p[i3 + 2]) : 0;
      if (this.p[i3 + 1] - half < floor) {
        if (this.stick) {
          // le sang s'écrase en flaque
          this.state[i] = 2;
          const s = this.sc[i3] * (1.4 + Math.random() * 1.4);
          this.sc[i3] = s; this.sc[i3 + 1] = 0.12; this.sc[i3 + 2] = s * (0.8 + Math.random() * 0.8);
          this.p[i3 + 1] = floor + 0.004 + Math.random() * 0.004;
          this.r[i3] = 0; this.r[i3 + 2] = 0;
        } else {
          this.p[i3 + 1] = floor + half;
          this.v[i3 + 1] = -this.v[i3 + 1] * this.bounce;
          this.v[i3] *= 0.6; this.v[i3 + 2] *= 0.6;
          this.w[i3] *= 0.5; this.w[i3 + 1] *= 0.5; this.w[i3 + 2] *= 0.5;
          if (Math.abs(this.v[i3 + 1]) < 0.4 && Math.abs(this.v[i3]) < 0.3) {
            this.state[i] = 2;
            // posé à plat : on arrondit la rotation au quart de tour
            this.r[i3] = Math.round(this.r[i3] / (Math.PI / 2)) * (Math.PI / 2);
            this.r[i3 + 2] = Math.round(this.r[i3 + 2] / (Math.PI / 2)) * (Math.PI / 2);
          }
        }
      }
      let s0 = this.sc[i3], s1 = this.sc[i3 + 1], s2 = this.sc[i3 + 2];
      if (this.fade) {
        const k = this.life[i] / this.maxLife[i];
        s0 *= k; s1 *= k; s2 *= k;
      }
      _e.set(this.r[i3], this.r[i3 + 1], this.r[i3 + 2]);
      _q.setFromEuler(_e);
      _m.compose(_p.set(this.p[i3], this.p[i3 + 1], this.p[i3 + 2]), _q, _s.set(s0, s1, s2));
      this.mesh.setMatrixAt(i, _m);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const BLOOD = [0x8a0505, 0xa30808, 0x6e0303, 0xb81212, 0x520202];
export const bloodColor = () => BLOOD[(Math.random() * BLOOD.length) | 0];

export class Gore {
  constructor(scene) {
    this.scene = scene;
    this.debris = new Pool(scene, 3000, V, new THREE.MeshLambertMaterial({ vertexColors: false }), { bounce: 0.35 });
    this.blood = new Pool(scene, 6000, V * 0.55, new THREE.MeshBasicMaterial(), { stick: true });
    this.sparks = new Pool(scene, 400, 0.022, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), { life: 0.4, fade: true, bounce: 0.5 });
    this.emitters = [];
    this.chunks = [];
    this.time = 0;
  }

  reset() {
    for (const c of this.chunks) c.obj.parent?.remove(c.obj);
    this.chunks = [];
    this.emitters = [];
  }

  clearAll() {
    this.reset();
    this.debris.clear();
    this.blood.clear();
    this.sparks.clear();
  }

  bloodBurst(pos, dir, count, speed = 4, spread = 0.6) {
    for (let i = 0; i < count; i++) {
      const s = speed * (0.3 + Math.random() * 0.9);
      this.blood.spawn(
        pos.x + (Math.random() - 0.5) * 0.08,
        pos.y + (Math.random() - 0.5) * 0.08,
        pos.z + (Math.random() - 0.5) * 0.08,
        (dir.x + (Math.random() - 0.5) * spread * 2) * s,
        (dir.y + (Math.random() - 0.5) * spread * 2) * s,
        (dir.z + (Math.random() - 0.5) * spread * 2) * s,
        bloodColor(),
        0.5 + Math.random() * 1.1,
      );
    }
  }

  sparkBurst(pos, count = 24, dirX = 0) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5;
      this.sparks.spawn(pos.x, pos.y, pos.z, Math.cos(a) * s + dirX * 2, Math.sin(a) * s + 1.5, (Math.random() - 0.5) * 3,
        Math.random() < 0.5 ? 0xffe8a0 : 0xffa040, 0.6 + Math.random(), 0.2 + Math.random() * 0.35);
    }
  }

  /**
   * Fait éclater une fraction des voxels d'une partie, en priorité ceux proches de `origin`.
   */
  explodePart(part, fraction, origin, dir, power = 5, bloodRatio = 1.5) {
    if (!part.voxels.length) return 0;
    part.mesh.updateWorldMatrix(true, false);
    const withPos = part.voxels.map((p) => ({ p, w: part.worldCenter(p, new THREE.Vector3()) }));
    if (origin) withPos.sort((a, b) => a.w.distanceToSquared(origin) - b.w.distanceToSquared(origin));
    else withPos.sort(() => Math.random() - 0.5);
    const n = Math.max(1, Math.round(withPos.length * fraction));
    const gone = withPos.slice(0, n);
    const keep = new Set(withPos.slice(n).map((o) => o.p));
    part.voxels = part.voxels.filter((p) => keep.has(p));
    part.rebuild();
    const scale = part.size / V;
    for (const { p, w } of gone) {
      const s = power * (0.4 + Math.random());
      this.debris.spawn(w.x, w.y, w.z,
        (dir.x + (Math.random() - 0.5) * 1.2) * s,
        (dir.y + Math.random() * 0.9) * s,
        (dir.z + (Math.random() - 0.5) * 1.2) * s,
        p.c, scale);
      // chaque voxel de chair arraché libère du sang
      const nb = Math.random() < bloodRatio % 1 ? Math.ceil(bloodRatio) : Math.floor(bloodRatio);
      for (let k = 0; k < nb; k++) {
        const bs = power * (0.3 + Math.random() * 0.9);
        this.blood.spawn(w.x, w.y, w.z, (dir.x + (Math.random() - 0.5) * 1.5) * bs, (dir.y + Math.random()) * bs, (dir.z + (Math.random() - 0.5) * 1.5) * bs, bloodColor(), 0.6 + Math.random());
      }
    }
    return n;
  }

  /** Détache une articulation (et ses enfants) : elle devient un morceau libre. */
  detach(obj, vel, spin, bleed = null) {
    this.scene.attach(obj);
    const chunk = { obj, v: vel.clone(), w: spin.clone(), rest: false, bleed, t: 0 };
    this.chunks.push(chunk);
    return chunk;
  }

  /** Jet de sang qui suit un objet (moignon). */
  emitter(obj, localPos, localDir, rate = 160, dur = 2.5, speed = 3.5) {
    this.emitters.push({ obj, lp: localPos.clone(), ld: localDir.clone().normalize(), rate, dur, t: 0, speed, acc: 0 });
  }

  update(dt) {
    this.time += dt;
    const wp = new THREE.Vector3();
    const wd = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    for (const e of this.emitters) {
      e.t += dt;
      if (e.t > e.dur) continue;
      // pulsations cardiaques qui faiblissent
      // battement : systole brève et violente, puis presque rien
      const ph = (e.t * 1.6) % 1;
      const beat = ph < 0.18 ? Math.sin((ph / 0.18) * Math.PI) : 0;
      const fall = Math.max(0, 1 - e.t / e.dur);
      e.acc += e.rate * dt * (0.06 + beat * 2.2) * fall;
      if (e.acc < 1) continue;
      e.obj.updateWorldMatrix(true, false);
      wp.copy(e.lp).applyMatrix4(e.obj.matrixWorld);
      e.obj.getWorldQuaternion(wq);
      wd.copy(e.ld).applyQuaternion(wq);
      const n = Math.floor(e.acc);
      e.acc -= n;
      this.bloodBurst(wp, wd, n, e.speed * (0.25 + beat) * fall + 0.4, 0.16);
    }
    this.emitters = this.emitters.filter((e) => e.t <= e.dur);

    for (const c of this.chunks) {
      c.t += dt;
      if (c.bleed && c.t < c.bleed.dur) {
        if (Math.random() < dt * c.bleed.rate) {
          c.obj.updateWorldMatrix(true, false);
          wp.copy(c.bleed.lp).applyMatrix4(c.obj.matrixWorld);
          this.blood.spawn(wp.x, wp.y, wp.z, c.v.x * 0.3 + (Math.random() - 0.5), c.v.y * 0.3, (Math.random() - 0.5), bloodColor(), 0.6 + Math.random() * 0.6);
        }
      }
      if (c.rest) continue;
      c.v.y += GRAVITY * dt;
      c.obj.position.addScaledVector(c.v, dt);
      c.obj.rotation.x += c.w.x * dt;
      c.obj.rotation.y += c.w.y * dt;
      c.obj.rotation.z += c.w.z * dt;
      c.obj.updateMatrixWorld(true);
      _box.setFromObject(c.obj);
      if (_box.min.y < 0) {
        c.obj.position.y -= _box.min.y;
        if (c.v.y < -1.5) {
          // impact : un peu de sang à chaque rebond
          _p.set(c.obj.position.x, 0.05, c.obj.position.z);
          this.bloodBurst(_p, new THREE.Vector3(0, 0.6, 0), 6, 1.5, 0.8);
        }
        c.v.y = Math.abs(c.v.y) * 0.28;
        c.v.x *= 0.55;
        c.v.z *= 0.55;
        c.w.multiplyScalar(0.55);
        if (c.v.lengthSq() < 0.05 && c.w.lengthSq() < 0.2) c.rest = true;
      }
    }

    this.debris.update(dt);
    this.blood.update(dt);
    this.sparks.update(dt);
  }
}
