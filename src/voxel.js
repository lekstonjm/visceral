import * as THREE from 'three';

/** Taille d'un voxel en mètres. Un gentleman fait ~26 voxels de haut (hors chapeau). */
export const V = 0.07;

/** Petit éditeur de voxels : on empile des boîtes, on récupère une liste. */
export class Vox {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, c) {
    this.map.set(`${x},${y},${z}`, { x, y, z, c });
    return this;
  }
  box(x, y, z, w, h, d, c) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, c);
    return this;
  }
  clear(x, y, z, w = 1, h = 1, d = 1) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.map.delete(`${x + i},${y + j},${z + k}`);
    return this;
  }
  get list() {
    return [...this.map.values()];
  }
}

const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 1, 0], c: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], c: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
];
// remet chaque face dans l'ordre anti-horaire vu de l'extérieur
for (const f of FACES) {
  const [a, b, c] = f.c;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (cr[0] * f.n[0] + cr[1] * f.n[1] + cr[2] * f.n[2] < 0) f.c.reverse();
}

const tmpColor = new THREE.Color();

/** Construit une géométrie fusionnée, faces internes supprimées, couleurs par sommet. */
export function buildGeometry(list, size = V) {
  const occ = new Set(list.map((p) => `${p.x},${p.y},${p.z}`));
  const pos = [];
  const nor = [];
  const col = [];
  const idx = [];
  let vi = 0;
  for (const p of list) {
    // légère variation de teinte par voxel : texture « tissu »
    tmpColor.setHex(p.c);
    const jitter = 1 + (hash3(p.x, p.y, p.z) - 0.5) * 0.18;
    const r = tmpColor.r * jitter, g = tmpColor.g * jitter, b = tmpColor.b * jitter;
    for (const f of FACES) {
      if (occ.has(`${p.x + f.n[0]},${p.y + f.n[1]},${p.z + f.n[2]}`)) continue;
      for (const c of f.c) {
        pos.push((p.x + c[0]) * size, (p.y + c[1]) * size, (p.z + c[2]) * size);
        nor.push(f.n[0], f.n[1], f.n[2]);
        col.push(r, g, b);
      }
      idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
      vi += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export const MAT = {
  body: new THREE.MeshLambertMaterial({ vertexColors: true }),
  steel: new THREE.MeshBasicMaterial({ vertexColors: true }),
  // silhouettes d'arrière-plan : voilées par la brume
  far: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a2c18 }),
  farther: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xb06838 }),
};

/**
 * Une partie de corps : un pivot (articulation) + un maillage voxel qu'on peut
 * amputer voxel par voxel (pour les faire exploser en débris).
 */
export class Part {
  constructor(name, list, { size = V, material = MAT.body } = {}) {
    this.name = name;
    this.size = size;
    this.voxels = list;
    this.material = material;
    this.pivot = new THREE.Group();
    this.pivot.name = name;
    this.mesh = new THREE.Mesh(buildGeometry(list, size), material);
    this.pivot.add(this.mesh);
    this.extra = []; // maillages additionnels (lame…)
  }
  rebuild() {
    this.mesh.geometry.dispose();
    this.mesh.geometry = buildGeometry(this.voxels, this.size);
    this.mesh.visible = this.voxels.length > 0;
    for (const e of this.extra) e.visible = this.mesh.visible;
  }
  /** centre monde d'un voxel */
  worldCenter(p, out) {
    out.set((p.x + 0.5) * this.size, (p.y + 0.5) * this.size, (p.z + 0.5) * this.size);
    return out.applyMatrix4(this.mesh.matrixWorld);
  }
}

/** Modèle statique (décor) : liste -> mesh */
export function staticMesh(vox, size = V, material = MAT.body) {
  return new THREE.Mesh(buildGeometry(vox.list, size), material);
}
