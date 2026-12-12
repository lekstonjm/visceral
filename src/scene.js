import * as THREE from 'three';
import { V, Vox, staticMesh, MAT } from './voxel.js';
import { SIL } from './fighter.js';

// Palette : crépuscule industriel. Seuls le ciel, l'acier et le sang ont de la couleur.
const SKY = ['#5a2010', '#a8461c', '#e8803a', '#ffb45c', '#ffdc96', '#fff2cc'];
export const FOG = new THREE.Color('#f0b070');

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function skyTexture() {
  return canvasTex(512, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    SKY.forEach((c, i) => gr.addColorStop(i / (SKY.length - 1) * 0.62 + (i ? 0.08 : 0), c));
    gr.addColorStop(1, SKY[SKY.length - 1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // nappes de fumée/nuages
    const r = rng(7);
    for (let i = 0; i < 40; i++) {
      const y = h * (0.15 + r() * 0.5);
      g.fillStyle = `rgba(${40 + r() * 40},${10 + r() * 20},8,${0.05 + r() * 0.12})`;
      g.beginPath();
      g.ellipse(r() * w, y, 80 + r() * 260, 6 + r() * 18, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function sunTexture() {
  return canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,240,200,1)');
    gr.addColorStop(0.18, 'rgba(255,220,150,1)');
    gr.addColorStop(0.22, 'rgba(255,180,90,0.6)');
    gr.addColorStop(0.5, 'rgba(255,140,60,0.15)');
    gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
}

/** Une couche de silhouettes de Londres industriel. Retourne la texture + les cheminées. */
function skylineLayer(seed, kind, color) {
  const r = rng(seed);
  const W = 4096, H = 512;
  const chimneys = [];
  const tex = canvasTex(W, H, (g) => {
    g.fillStyle = color;
    const base = H - 40;
    g.fillRect(0, base, W, 40);
    let x = 0;
    if (kind === 'far') {
      while (x < W) {
        const w = 30 + r() * 90;
        const h = 40 + r() * 110;
        g.fillRect(x, base - h, w, h + 1);
        if (r() < 0.25) {
          // flèche d'église
          g.beginPath();
          g.moveTo(x + w / 2 - 8, base - h);
          g.lineTo(x + w / 2, base - h - 60 - r() * 80);
          g.lineTo(x + w / 2 + 8, base - h);
          g.fill();
        }
        if (r() < 0.35) {
          const cw = 6 + r() * 6, ch = 50 + r() * 120;
          const cx = x + r() * w;
          g.fillRect(cx, base - h - ch, cw, ch);
          chimneys.push({ u: (cx + cw / 2) / W, v: (base - h - ch) / H, s: 0.6 });
        }
        x += w + r() * 10;
      }
      // une grande coupole, façon cathédrale
      const dx = W * 0.62, dy = base - 170;
      g.fillRect(dx - 70, dy, 140, 170);
      g.beginPath();
      g.ellipse(dx, dy, 62, 70, 0, Math.PI, 0);
      g.fill();
      g.fillRect(dx - 8, dy - 110, 16, 45);
      g.beginPath();
      g.moveTo(dx - 4, dy - 110);
      g.lineTo(dx, dy - 140);
      g.lineTo(dx + 4, dy - 110);
      g.fill();
      // tours d'un pont basculant au loin
      for (const bx of [W * 0.22, W * 0.3]) {
        g.fillRect(bx - 20, base - 230, 40, 230);
        g.beginPath();
        g.moveTo(bx - 24, base - 230);
        g.lineTo(bx, base - 290);
        g.lineTo(bx + 24, base - 230);
        g.fill();
      }
      g.fillRect(W * 0.22, base - 200, W * 0.08, 10);
      g.fillRect(W * 0.12, base - 60, W * 0.28, 12);
    } else if (kind === 'mid') {
      while (x < W) {
        const t = r();
        if (t < 0.45) {
          // usine à toit en dents de scie
          const w = 160 + r() * 260, h = 60 + r() * 80;
          g.fillRect(x, base - h, w, h + 1);
          const teeth = Math.floor(w / 40);
          for (let i = 0; i < teeth; i++) {
            g.beginPath();
            g.moveTo(x + i * 40, base - h);
            g.lineTo(x + i * 40 + 40, base - h - 28);
            g.lineTo(x + i * 40 + 40, base - h);
            g.fill();
          }
          // fenêtres éclairées
          g.save();
          g.fillStyle = 'rgba(255,170,70,0.55)';
          for (let wy = base - h + 14; wy < base - 12; wy += 22)
            for (let wx = x + 10; wx < x + w - 14; wx += 18) if (r() < 0.35) g.fillRect(wx, wy, 8, 12);
          g.restore();
          x += w + 10 + r() * 60;
        } else if (t < 0.75) {
          // haute cheminée
          const cw = 18 + r() * 14, ch = 200 + r() * 200;
          g.beginPath();
          g.moveTo(x, base);
          g.lineTo(x + 4, base - ch);
          g.lineTo(x + cw - 4, base - ch);
          g.lineTo(x + cw, base);
          g.fill();
          g.fillRect(x - 2, base - ch - 8, cw + 4, 10);
          chimneys.push({ u: (x + cw / 2) / W, v: (base - ch - 8) / H, s: 1 });
          x += cw + 30 + r() * 120;
        } else if (t < 0.88) {
          // gazomètre
          const w = 160 + r() * 80, h = 120 + r() * 60;
          g.fillRect(x + 6, base - h * 0.8, w - 12, h * 0.8);
          g.lineWidth = 5;
          g.strokeStyle = color;
          for (let i = 0; i <= 6; i++) {
            g.beginPath();
            g.moveTo(x + (i * w) / 6, base);
            g.lineTo(x + (i * w) / 6, base - h);
            g.stroke();
          }
          for (const f of [0.33, 0.66, 1]) {
            g.beginPath();
            g.moveTo(x, base - h * f);
            g.lineTo(x + w, base - h * f);
            g.stroke();
          }
          x += w + 40 + r() * 80;
        } else {
          // grue de quai
          g.fillRect(x, base - 170, 14, 170);
          g.save();
          g.translate(x + 7, base - 170);
          g.rotate(-0.5 - r() * 0.4);
          g.fillRect(0, -6, 220, 10);
          g.restore();
          x += 120 + r() * 80;
        }
      }
    } else {
      // terrain vague proche : talus, palissade cassée, arbre mort, réverbère
      g.beginPath();
      g.moveTo(0, H);
      for (let i = 0; i <= 64; i++) {
        const px = (i / 64) * W;
        g.lineTo(px, base - 30 - Math.sin(i * 0.7 + seed) * 18 - r() * 16);
      }
      g.lineTo(W, H);
      g.fill();
      while (x < W) {
        const t = r();
        if (t < 0.5) {
          const n = 4 + Math.floor(r() * 10);
          for (let i = 0; i < n; i++) {
            if (r() < 0.2) continue;
            const ph = 50 + r() * 30;
            g.save();
            g.translate(x + i * 22, base - 30);
            g.rotate((r() - 0.5) * 0.3);
            g.fillRect(-4, -ph, 9, ph + 10);
            g.restore();
          }
          g.fillRect(x, base - 72, n * 22, 6);
          x += n * 22 + 100 + r() * 200;
        } else if (t < 0.7) {
          // arbre mort
          const tree = (tx, ty, len, ang, w) => {
            if (len < 8) return;
            const ex = tx + Math.sin(ang) * len, ey = ty - Math.cos(ang) * len;
            g.lineWidth = w;
            g.strokeStyle = color;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(tx, ty);
            g.lineTo(ex, ey);
            g.stroke();
            tree(ex, ey, len * (0.6 + r() * 0.2), ang - 0.3 - r() * 0.4, w * 0.65);
            tree(ex, ey, len * (0.6 + r() * 0.2), ang + 0.3 + r() * 0.4, w * 0.65);
          };
          tree(x, base - 30, 90 + r() * 40, (r() - 0.5) * 0.2, 14);
          x += 200 + r() * 200;
        } else {
          // réverbère
          g.fillRect(x, base - 200, 7, 180);
          g.fillRect(x - 12, base - 222, 31, 26);
          g.save();
          g.fillStyle = 'rgba(255,190,90,0.8)';
          g.fillRect(x - 7, base - 217, 21, 16);
          g.restore();
          x += 220 + r() * 250;
        }
      }
    }
  });
  return { tex, chimneys };
}

function smokeTexture() {
  return canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
}

// ---------------------------------------------------------------- décor voxel
function makeWitness(kind, accent = 0x3a2a20, mat = MAT.far) {
  const v = new Vox();
  // jambes
  v.box(-1, 0, -2, 2, 14, 2, SIL);
  v.box(-1, 0, 1, 2, 14, 2, SIL);
  v.box(-1, 0, -2, 4, 1, 2, SIL).box(-1, 0, 1, 4, 1, 2, SIL);
  // manteau long
  v.box(-2, 10, -3, 5, 14, 7, SIL);
  v.box(-3, 10, -3, 1, 8, 7, SIL);
  v.box(-2, 22, -4, 5, 2, 9, SIL);
  // bras le long du corps
  v.box(-1, 13, -5, 2, 10, 2, SIL).box(-1, 13, 4, 2, 10, 2, SIL);
  // tête
  v.box(-1, 25, -2, 4, 4, 4, SIL);
  v.set(3, 27, -1, SIL).set(3, 27, 0, SIL);
  v.box(-2, 24, -1, 1, 1, 2, SIL);
  if (kind === 'doctor') {
    // chapeau melon + sacoche
    v.box(-2, 29, -3, 6, 1, 6, SIL);
    v.box(-1, 30, -2, 4, 2, 4, SIL);
    v.box(0, 32, -1, 2, 1, 2, SIL);
    v.box(-1, 8, 5, 4, 4, 2, accent);
    v.box(0, 12, 5, 2, 1, 2, accent);
  } else {
    v.box(-2, 29, -3, 7, 1, 6, SIL);
    v.box(-1, 30, -2, 5, 6, 4, SIL);
    v.box(-1, 30, -2, 5, 1, 4, accent);
    if (kind === 'umbrella') {
      v.box(3, 0, 4, 1, 20, 1, SIL); // parapluie fermé, canne
      v.box(2, 4, 3, 3, 10, 3, SIL);
    }
  }
  return staticMesh(v, V, mat);
}

function makeCarriage() {
  const g = new THREE.Group();
  const v = new Vox();
  // caisse
  v.box(-14, 12, -6, 24, 14, 12, SIL);
  v.box(-14, 26, -7, 26, 2, 14, SIL);
  v.box(-12, 28, -6, 20, 2, 12, SIL);
  v.clear(-6, 16, -6, 6, 7, 1).clear(-6, 16, 5, 6, 7, 1); // fenêtres
  v.box(10, 14, -6, 8, 3, 12, SIL); // siège cocher
  v.box(14, 17, -5, 2, 6, 10, SIL);
  // cocher
  v.box(12, 17, -2, 4, 8, 4, SIL).box(12, 25, -2, 3, 3, 3, SIL).box(11, 28, -3, 5, 1, 5, SIL).box(12, 29, -2, 3, 4, 3, SIL);
  v.box(16, 20, -1, 8, 1, 1, SIL); // rênes / fouet
  v.box(23, 20, -1, 1, 8, 1, SIL);
  // brancards
  v.box(16, 11, -5, 30, 1, 1, SIL).box(16, 11, 4, 30, 1, 1, SIL);
  g.add(staticMesh(v, V, MAT.farther));
  // roues
  const wheel = (r) => {
    const w = new Vox();
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      w.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), 0, SIL);
    }
    for (let s = 0; s < 8; s++) {
      const t = (s / 8) * Math.PI * 2;
      for (let k = 0; k < r; k++) w.set(Math.round(Math.cos(t) * k), Math.round(Math.sin(t) * k), 0, SIL);
    }
    return staticMesh(w, V, MAT.farther);
  };
  for (const [x, r] of [[-9, 8], [8, 6]])
    for (const z of [-7, 6]) {
      const m = wheel(r);
      m.position.set(x * V, (r + 0.5) * V, z * V);
      g.add(m);
    }
  // cheval
  const h = new Vox();
  h.box(30, 14, -3, 16, 8, 6, SIL); // corps
  for (const [lx, lz] of [[31, -3], [31, 2], [43, -3], [43, 2]]) h.box(lx, 0, lz, 2, 14, 1, SIL);
  h.box(44, 20, -2, 4, 9, 4, SIL); // encolure
  h.box(46, 26, -2, 7, 4, 4, SIL); // tête
  h.box(45, 30, -1, 1, 2, 1, SIL).box(45, 30, 0, 1, 2, 1, SIL);
  h.box(28, 12, -1, 2, 8, 2, SIL); // queue
  h.box(41, 22, -1, 4, 6, 2, SIL); // crinière
  const horse = staticMesh(h, V, MAT.farther);
  g.add(horse);
  g.userData.horse = horse;
  return g;
}

function makeGroundDetails(group) {
  const r = rng(42);
  // herbes folles, gravats, briques
  for (let i = 0; i < 140; i++) {
    const v = new Vox();
    const x = Math.round((r() - 0.5) * 360);
    const z = Math.round(-r() * 90 - 14);
    if (r() < 0.65) {
      const n = 2 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) v.box(x + k - 1, 0, z + Math.round((r() - 0.5) * 3), 1, 1 + Math.floor(r() * 5), 1, SIL);
    } else {
      v.box(x, 0, z, 2 + Math.floor(r() * 3), 1 + Math.floor(r() * 2), 2, r() < 0.5 ? 0x3a1810 : 0x2a1c16);
    }
    group.add(staticMesh(v, V, z < -40 ? MAT.farther : z < -20 ? MAT.far : MAT.body));
  }
}

export function buildWorld(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 18, 120);

  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 1200);
  camera.position.set(0, 1.5, 9);

  // ciel
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false, depthWrite: false }));
  sky.position.set(0, 40, -500);
  scene.add(sky);
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ map: sunTexture(), fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sun.position.set(70, 18, -480);
  scene.add(sun);

  // couches de silhouettes : loin -> près
  const smokeTex = smokeTexture();
  const chimneyWorld = [];
  const layers = [
    { seed: 3, kind: 'far', color: '#f0a466', z: -260, w: 700, h: 87.5, y: -6 },
    { seed: 11, kind: 'mid', color: '#c87440', z: -130, w: 380, h: 47.5, y: -4 },
    { seed: 23, kind: 'near', color: '#6a3018', z: -42, w: 150, h: 18.75, y: -2.2 },
  ];
  for (const L of layers) {
    const { tex, chimneys } = skylineLayer(L.seed, L.kind, L.color);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }));
    m.position.set(0, L.y + L.h / 2, L.z);
    scene.add(m);
    for (const c of chimneys) chimneyWorld.push({ x: (c.u - 0.5) * L.w, y: L.y + (1 - c.v) * L.h, z: L.z + 0.5, s: c.s * (L.w / 380) });
  }

  // brume basse entre les plans
  const mist = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,200,130,0)');
    gr.addColorStop(0.7, 'rgba(255,200,130,0.45)');
    gr.addColorStop(1, 'rgba(255,200,130,0.6)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  for (const [z, w, h, o] of [[-200, 600, 40, 0.8], [-90, 300, 18, 0.6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mist, transparent: true, fog: false, depthWrite: false, opacity: o }));
    m.position.set(0, -1 + h / 2 - 4, z);
    scene.add(m);
  }

  // sol
  const groundTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c8884c';
    g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '120,60,30' : '240,190,130'},${0.12 + r() * 0.25})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 6);
    }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(40, 40);
  groundTex.magFilter = THREE.NearestFilter;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -150;
  scene.add(ground);

  const deco = new THREE.Group();
  makeGroundDetails(deco);
  scene.add(deco);

  // témoins, médecin, calèche
  const witnesses = [];
  const wDefs = [
    // edge : position relative au bord de l'image (1 = pile sur le bord)
    { kind: 'top', x: -6.2, z: -6.5, f: 1, edge: 0.8 },
    { kind: 'umbrella', x: -7.4, z: -7.5, f: 1, edge: 0.93 },
    { kind: 'doctor', x: 6.4, z: -7, f: -1, accent: 0x4a2418, edge: 0.82 },
    { kind: 'top', x: 7.6, z: -6.2, f: -1, edge: 0.94 },
  ];
  for (const d of wDefs) {
    const m = makeWitness(d.kind, d.accent);
    m.position.set(d.x, 0, d.z);
    m.rotation.y = d.f > 0 ? 0 : Math.PI;
    m.userData = { base: d.x, phase: Math.random() * 6, f: d.f, recoil: 0, edge: d.edge };
    scene.add(m);
    witnesses.push(m);
  }
  const carriage = makeCarriage();
  carriage.position.set(10, 0, -14);
  carriage.rotation.y = Math.PI * 0.92;
  scene.add(carriage);

  // lumières : contre-jour chaud, face quasi noire
  scene.add(new THREE.HemisphereLight(0xffd0a0, 0x5a2e18, 1.5));
  const back = new THREE.DirectionalLight(0xffc080, 2.8);
  back.position.set(4, 5, -10);
  scene.add(back);
  const fill = new THREE.DirectionalLight(0x6a4030, 0.35);
  fill.position.set(-2, 2, 6);
  scene.add(fill);

  // fumées des cheminées
  const smokeMat = new THREE.SpriteMaterial({ map: smokeTex, color: 0x5a3020, transparent: true, depthWrite: false, fog: false, opacity: 0.4 });
  const smokes = [];
  for (let i = 0; i < 220; i++) {
    const s = new THREE.Sprite(smokeMat.clone());
    s.visible = false;
    scene.add(s);
    smokes.push({ s, life: 0, max: 1, c: null });
  }
  let smokeIdx = 0;

  // poussière en suspension près de la caméra
  const dustN = 300;
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dp[i * 3] = (Math.random() - 0.5) * 20;
    dp[i * 3 + 1] = Math.random() * 5;
    dp[i * 3 + 2] = (Math.random() - 0.5) * 8;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffc080, size: 0.025, transparent: true, opacity: 0.5, fog: false }));
  scene.add(dust);

  let acc = 0;
  function update(dt, time) {
    acc += dt;
    while (acc > 0.05) {
      acc -= 0.05;
      const c = chimneyWorld[(Math.random() * chimneyWorld.length) | 0];
      if (!c) break;
      const o = smokes[smokeIdx];
      smokeIdx = (smokeIdx + 1) % smokes.length;
      o.c = c;
      o.life = 0;
      o.max = 6 + Math.random() * 6;
      o.s.visible = true;
      o.s.position.set(c.x, c.y, c.z);
      o.vx = (0.6 + Math.random() * 0.6) * c.s * 2;
      o.vy = (0.6 + Math.random() * 0.5) * c.s * 2;
    }
    for (const o of smokes) {
      if (!o.s.visible) continue;
      o.life += dt;
      const k = o.life / o.max;
      if (k >= 1) {
        o.s.visible = false;
        continue;
      }
      o.s.position.x += o.vx * dt;
      o.s.position.y += o.vy * dt;
      const sc = (1.5 + k * 9) * o.c.s * 1.6;
      o.s.scale.set(sc, sc, 1);
      o.s.material.opacity = Math.sin(k * Math.PI) * 0.45;
    }
    const a = dust.geometry.attributes.position;
    for (let i = 0; i < dustN; i++) {
      a.array[i * 3] += dt * (0.25 + Math.sin(time + i) * 0.1);
      a.array[i * 3 + 1] += Math.sin(time * 0.7 + i * 1.3) * dt * 0.05;
      if (a.array[i * 3] > 10) a.array[i * 3] = -10;
    }
    a.needsUpdate = true;
    for (const w of witnesses) {
      const u = w.userData;
      u.recoil *= Math.exp(-2 * dt);
      w.position.x = u.base - u.f * u.recoil * 0.6;
      w.scale.y = 1 + Math.sin(time * 1.3 + u.phase) * 0.006;
      w.rotation.z = -u.f * u.recoil * 0.12;
    }
    carriage.userData.horse.rotation.z = Math.sin(time * 0.9) * 0.004;
  }

  function startle() {
    for (const w of witnesses) w.userData.recoil = 1;
  }

  /** Range les témoins sur les bords de l'image pour un cadrage donné (caméra centrée en camX, à camZ). */
  function placeWitnesses(camX, camZ) {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    for (const w of witnesses) {
      const half = (camZ - w.position.z) * t;
      w.userData.base = camX - w.userData.f * half * w.userData.edge;
      w.position.x = w.userData.base;
    }
  }

  return { scene, camera, update, startle, placeWitnesses };
}
