import * as THREE from 'three';

// Shared, long-lived GPU resources. Anything created here is tagged
// `userData.shared = true` so disposeObject() never frees it.
const geoCache = new Map();
const matCache = new Map();

export function getSharedGeometry(key, factory) {
  let g = geoCache.get(key);
  if (!g) {
    g = factory();
    g.userData.shared = true;
    geoCache.set(key, g);
  }
  return g;
}

export function getSharedBasicMaterial(color, opts = {}) {
  const key = `${color}|${opts.transparent ? 1 : 0}|${opts.opacity ?? 1}|${opts.side ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, ...opts });
    m.userData.shared = true;
    matCache.set(key, m);
  }
  return m;
}

const TEX_KEYS = ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];

function disposeMaterial(mat) {
  if (!mat || mat.userData?.shared) return;
  for (const k of TEX_KEYS) {
    const t = mat[k];
    if (t && !t.userData?.shared) t.dispose();
  }
  mat.dispose();
}

/** Recursively free GPU resources of an object tree (skips resources tagged shared). */
export function disposeObject(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.material) {
      if (Array.isArray(o.material)) o.material.forEach(disposeMaterial);
      else disposeMaterial(o.material);
    }
    if (o.isInstancedMesh && !o.userData?.shared) o.dispose();
  });
}

const sharedGeoByCtor = new Map();

/**
 * Cached geometry constructor: `cgeo(THREE.BoxGeometry, w, h, d)` returns one shared instance per
 * unique (type, args). Geometries are never mutated by the game, so sharing is safe and they are
 * excluded from disposal.
 */
export function cgeo(Ctor, ...args) {
  let byArgs = sharedGeoByCtor.get(Ctor);
  if (!byArgs) {
    byArgs = new Map();
    sharedGeoByCtor.set(Ctor, byArgs);
  }
  const key = args.join(',');
  let g = byArgs.get(key);
  if (!g) {
    g = new Ctor(...args);
    g.userData.shared = true;
    byArgs.set(key, g);
  }
  return g;
}