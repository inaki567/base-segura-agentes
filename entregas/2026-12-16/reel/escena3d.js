// Reel 16-12-2026: caída de cajas desde la estantería en la bodega.
// Pedro (inseguro: polera roja, sin EPP) trepa la estantería para bajar una caja pesada mal apilada arriba;
// la caja cae cerca de él (golpe y temblor, sin lesión explícita), se cae y se levanta.
// Ana (segura: chaleco reflectante azul, casco blanco) lo atiende y detiene la tarea (cinta de peligro),
// ordena (lo pesado abajo, al pallet) y usa la escalera para lo alto. Luis (jefe) anota en la matriz.
// DS 44, art. 7; Código del Trabajo, art. 184.
//
// Elementos extra (cinta de peligro, pizarra "MATRIZ DE RIESGOS", etiquetas 3D) se agregan sin tocar motor.js:
// se captura la escena en el primer scene.add y se actualizan justo antes de cada render.
import * as THREE from 'three';

// ---------- tiempos ----------
const E = (i, d = 0) => (window.TIEMPOS?.escenas?.[i]?.inicio ?? 0) + d;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const pop = (t, a, b) => {
  if (t < a || t > b) return 0;
  const k = seg(t, a, a + 0.35); const s = k < 1 ? eo(k) * (1 + 0.25 * Math.sin(Math.PI * k)) : 1;
  return s * (1 - eo(seg(t, b - 0.25, b)));
};

// ---------- utilidades ----------
const mat = (c, r = 0.45, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const caja = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cil = (r, h, c, x, y, z, s = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
function lienzo(w, h, dibujar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dibujar(cv.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function etiqueta(tx, ancho, alto) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, fog: false }));
  s.renderOrder = 20; s.userData.base = [ancho, alto]; s.scale.set(ancho, alto, 1); return s;
}
function pastilla3d(texto, bg, fg, ancho, W = 1024) {
  const H = 166;
  const tx = lienzo(W, H, (g) => {
    g.font = '800 80px Outfit, sans-serif';
    const tw = Math.min(W - 30, g.measureText(texto).width + 110);
    g.fillStyle = 'rgba(0,0,0,.35)'; redondo(g, (W - tw) / 2, 22, tw, H - 30, 70); g.fill();
    g.fillStyle = bg; redondo(g, (W - tw) / 2, 6, tw, H - 30, 70); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texto, W / 2, 6 + (H - 30) / 2 + 2, W - 90);
  });
  return etiqueta(tx, ancho, ancho * H / W);
}
const escala = (s, k) => { const [w, h] = s.userData.base; s.scale.set(w * Math.max(k, 1e-4), h * Math.max(k, 1e-4), 1); s.visible = k > 0.001; };

// ---------- elementos extra ----------
function armar(scene, cam) {
  const X = {}; const g = new THREE.Group(); scene.add(g); scene.add(cam);

  // cinta de peligro rojo y blanco que cierra el pasillo de la estantería
  const tCinta = lienzo(512, 32, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#E5484D'; c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, h); c.lineTo(i * 32 - 16, h); c.fill(); } });
  tCinta.wrapS = THREE.RepeatWrapping;
  X.cinta = new THREE.Group(); g.add(X.cinta);
  const esq = [[-4.0, -2.55], [-4.0, -1.75], [-1.1, -1.75], [-1.1, -2.55]];
  esq.forEach(([x, z]) => { X.cinta.add(cil(0.035, 0.9, '#FFC53D', x, 0.45, z, 10)); X.cinta.add(cil(0.12, 0.05, '#222', x, 0.025, z, 12)); });
  for (let i = 0; i < 3; i++) {
    const [x, z] = esq[i], [x2, z2] = esq[i + 1]; const l = Math.hypot(x2 - x, z2 - z);
    const tx = tCinta.clone(); tx.repeat.set(l * 2, 1); tx.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.1), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.6 }));
    b.position.set((x + x2) / 2, 0.8, (z + z2) / 2); b.rotation.y = -Math.atan2(z2 - z, x2 - x); X.cinta.add(b);
  }

  // pizarra "MATRIZ DE RIESGOS (IPER)" con la fila de caída de objetos y un ticket verde
  X.tMat = (ok) => lienzo(640, 520, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1FA9E8'; c.fillRect(0, 0, w, 96);
    c.fillStyle = '#fff'; c.font = '900 46px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MATRIZ DE RIESGOS', w / 2, 50);
    c.textAlign = 'left'; c.font = '700 34px Manrope, sans-serif';
    const filas = ['Caída de objetos · Bodega', 'Caída a distinto nivel', 'Manejo manual de carga'];
    filas.forEach((f, i) => {
      const y = 160 + i * 110;
      c.fillStyle = i === 0 ? '#fff4d6' : '#f1f3f6'; c.fillRect(24, y - 44, w - 48, 88);
      c.fillStyle = '#0D1117'; c.fillText(f, 44, y, w - 170);
      if (i === 0 && ok) {
        c.fillStyle = '#25D366'; c.beginPath(); c.arc(w - 80, y, 34, 0, 7); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(w - 96, y); c.lineTo(w - 84, y + 13); c.lineTo(w - 62, y - 14); c.stroke();
      }
    });
  });
  const piz = new THREE.Group(); piz.position.set(1.3, 0, -0.55); piz.rotation.y = -0.1; g.add(piz); X.piz = piz;
  for (const x of [-0.6, 0.6]) piz.add(caja(0.06, 2.0, 0.06, '#555', x, 1.0, 0));
  X.matA = new THREE.MeshStandardMaterial({ map: X.tMat(false), roughness: 0.5 });
  X.matB = new THREE.MeshStandardMaterial({ map: X.tMat(true), roughness: 0.5 });
  const blanco = mat('#e9edf2');
  X.panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.22, 0.06), [blanco, blanco, blanco, blanco, X.matA, blanco]);
  X.panel.position.y = 2.35; X.panel.castShadow = true; piz.add(X.panel);

  // etiquetas 3D
  X.lMal = pastilla3d('MAL APILADA', '#E5484D', '#fff', 1.4); X.lMal.position.set(-1.1, 3.3, -2.4); g.add(X.lMal);
  X.lPes = pastilla3d('PESADO ABAJO', '#25D366', '#0D1117', 1.5); X.lPes.position.set(0.9, 1.3, -1.0); g.add(X.lPes);
  X.lEsc = pastilla3d('ESCALERA', '#25D366', '#0D1117', 1.2); X.lEsc.position.set(-3.4, 2.75, -1.75); g.add(X.lEsc);
  return X;
}

function actualizar(X, t) {
  const kc = Math.max(1e-4, Math.min(eo(seg(t, E(2, 2.6), E(2, 3.2))), 1 - eo(seg(t, E(3, 0.2), E(3, 0.7)))));
  X.cinta.scale.set(1, kc, 1); X.cinta.visible = kc > 0.01;
  X.piz.scale.setScalar(Math.max(1e-4, eo(seg(t, E(4, 0.0), E(4, 0.5)))));
  X.panel.material[4] = t > E(4, 2.4) ? X.matB : X.matA;
  escala(X.lMal, pop(t, E(0, 1.8), E(1, 4.9)));
  escala(X.lPes, pop(t, E(3, 2.7), E(4)));
  escala(X.lEsc, pop(t, E(3, 5.0), E(4)));
}

// ---------- enganche con el motor (sin modificarlo) ----------
let X = null, T = 0, ESCENA = null;
const addOrig = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...o) { if (this.isScene && !ESCENA) { ESCENA = this; this.onBeforeRender = antesDeRender; } return addOrig.apply(this, o); };
function inclinar(t) {
  if (t < E(1)) return 0.09;
  if (t < E(5)) return 0.04;
  if (t < E(6)) return -0.1;
  return 0.04;
}
function antesDeRender(renderer, scene, cam) {
  if (!X) { X = armar(scene, cam); window.__X = X; }
  cam.rotateX(inclinar(T));
  actualizar(X, T);
  scene.updateMatrixWorld();
}
let ra = null;
Object.defineProperty(window, 'renderAt', {
  configurable: true,
  get() { return ra; },
  set(f) { ra = t => { T = t; return f(t); }; },
});

// estante (izq.) en (-2.6, 0, -3.1); niveles con cajas a y≈0.43, 1.58, 2.74; caja_alta6..8 = nivel de arriba (x local -0.8, 0, 0.8)
export default {
  escenario: 'bodega',
  actores: {
    pedro: { tipo: 'inseguro', pos: [-1.75, -1.9], rot: 0.35 },   // polera roja, sin casco
    ana: { tipo: 'seguro', pos: [2.2, 0.3], rot: -0.6 },          // chaleco reflectante azul, casco blanco
    luis: { tipo: 'jefe', pos: [6.8, 1.0], rot: -1.4 },            // jefe, llega en el paso 3
  },
  objetos: {
    pesada: { tipo: 'caja', color: '#9c6b3a', pos: [-2.55, 3.24, -2.85], rot: 0.25 },   // caja pesada encima de todo, mal apilada
    pal2: { tipo: 'pallet', pos: [0.9, 0.08, -1.0] },
    esc: { tipo: 'escalera', pos: [-3.4, 0, -2.05] },
  },
  pasos: [
    // caja de arriba sobresale del borde (mal apilada)
    { t: -1, o: 'caja_alta8', hacer: 'mover', hacia: [0.8, 2.74, 0.35], rot: -0.2, dur: 0.01 },
    // e0 gancho: Pedro bajo la estantería, preocupado
    { t: 'e0+0.4', a: 'pedro', hacer: 'alerta', dur: 3.4, marca: 'peligro' },
    // e1 trepa la estantería; la caja cae cerca
    { t: 'e1', a: 'pedro', hacer: 'caminar', hacia: [-1.8, -2.3], dur: 0.8, mirar: Math.PI },
    { t: 'e1+1.6', a: 'pedro', hacer: 'subir', altura: 1.25, dur: 1.6 },
    { t: 'e1+3.6', a: 'pedro', hacer: 'tambalear', dur: 1.3 },
    { t: 'e1+4.6', o: 'caja_alta8', hacer: 'caer', hasta: 0.25, avance: 1.95, lateral: 1.25, giro: 1.6, dur: 0.9 },
    { t: 'e1+4.75', a: 'pedro', hacer: 'subir', altura: 0, dur: 0.5 },
    { t: 'e1+4.75', a: 'pedro', hacer: 'caminar', hacia: [-1.75, -1.05], dur: 0.5, mirar: Math.PI },
    { t: 'e1+5.25', a: 'pedro', hacer: 'caer', dur: 0.6, marca: 'peligro' },
    { t: 'e1+5.0', a: 'ana', hacer: 'alerta', dur: 2.0 },
    // e2 paso 1: Ana lo atiende, Pedro se levanta y Ana detiene la tarea
    { t: 'e2', a: 'ana', hacer: 'correr', hacia: [-1.0, -0.75], dur: 1.0 },
    { t: 'e2+1.0', a: 'ana', hacer: 'agacharse', dur: 1.2, mirarA: 'pedro' },
    { t: 'e2+1.6', a: 'pedro', hacer: 'levantarse', dur: 1.0 },
    { t: 'e2+2.6', a: 'pedro', hacer: 'caminar', hacia: [-2.0, -0.7], dur: 0.6, mirar: 0.5 },
    { t: 'e2+2.4', a: 'ana', hacer: 'apuntar', dur: 2.8, mirarA: 'estante', marca: 'peligro' },
    // e3 paso 2: lo pesado abajo (al pallet) y escalera para lo alto
    { t: 'e3', a: 'pedro', hacer: 'caminar', hacia: [-1.9, -0.9], dur: 1.0, mirar: -0.4 },
    { t: 'e3', a: 'ana', hacer: 'caminar', hacia: [-0.6, -0.35], dur: 0.7, mirar: Math.PI },
    { t: 'e3+0.7', a: 'ana', hacer: 'agacharse', dur: 0.6 },
    { t: 'e3+1.1', a: 'ana', hacer: 'cargar', objeto: 'caja_alta8', dur: 0.1 },
    { t: 'e3+1.4', a: 'ana', hacer: 'caminar', hacia: [0.9, -0.35], dur: 0.6, mirar: Math.PI },
    { t: 'e3+2.0', a: 'ana', hacer: 'dejar', objeto: 'caja_alta8', en: [0.9, 0.41, -1.0], dur: 0.7 },
    { t: 'e3+2.8', a: 'ana', hacer: 'feliz', dur: 0.8, marca: 'ok' },
    { t: 'e3+3.7', a: 'ana', hacer: 'caminar', hacia: [-3.4, -1.55], dur: 1.3, mirar: Math.PI },
    { t: 'e3+5.0', a: 'ana', hacer: 'subir', altura: 0.66, dur: 1.0, marca: 'ok' },
    { t: 'e3+3.0', a: 'pedro', hacer: 'apuntar', dur: 3.0, mirarA: 'ana' },
    // e4 paso 3: Ana baja; Luis llega y anota en la matriz
    { t: 'e4', a: 'ana', hacer: 'subir', altura: 0, dur: 0.6 },
    { t: 'e4+0.6', a: 'ana', hacer: 'caminar', hacia: [0.0, 0.5], dur: 1.6, mirar: 0.6 },
    { t: 'e4', a: 'luis', hacer: 'caminar', hacia: [2.4, 0.5], dur: 1.8, mirar: -2.5 },
    { t: 'e4+1.9', a: 'luis', hacer: 'apuntar', dur: 2.6, marca: 'ok' },
    { t: 'e4+0.2', a: 'pedro', hacer: 'caminar', hacia: [1.0, 1.1], dur: 1.6, mirar: 0.2 },
    { t: 'e4+2.6', a: 'pedro', hacer: 'feliz', dur: 1.5 },
    // e5 ley y e6 cierre: todos tranquilos
    { t: 'e5+0.3', a: 'luis', hacer: 'girar', rot: -0.5, dur: 0.6 },
    { t: 'e5+0.5', a: 'ana', hacer: 'saludo', dur: 3 },
    { t: 'e6+0.2', a: 'ana', hacer: 'feliz', dur: 30 },
    { t: 'e6+0.4', a: 'pedro', hacer: 'feliz', dur: 30 },
    { t: 'e6+0.4', a: 'luis', hacer: 'saludo', dur: 30 },
  ],
  camara: [
    { t: 0, plano: 'general', mirar: [-1.8, 0, -1.9], ang: 0.35 },
    { t: 'e0+0.6', plano: 'medio', mirar: [-1.8, 0, -1.9], ang: 0.15, dur: 3.4 },
    { t: 'e1', plano: 'general', mirar: [-1.2, 0, -1.4], ang: 0.4, dur: 0.6 },
    { t: 'e1+4.4', plano: 'medio', mirar: [-1.6, 0, -1.6], ang: -0.35, dur: 0.6 },
    { t: 'e2', plano: 'medio', mirar: [-1.3, 0, -1.0], ang: -0.05, dur: 0.6 },
    { t: 'e3', plano: 'medio', mirar: [0.2, 0, -0.6], ang: -0.3, dur: 0.6 },
    { t: 'e3+3.6', plano: 'medio', mirar: [-2.8, 0, -1.6], ang: 0.3, dur: 1.2 },
    { t: 'e4', plano: 'medio', mirar: [1.2, 0, 0.4], ang: 0.25, dur: 0.6 },
    { t: 'e5', plano: 'alto', mirar: [-0.5, 0, -0.5], ang: 0.2, orbita: 0.05 },
    { t: 'e6', plano: 'general', mirar: [-0.5, 0, -0.3], orbita: 0.05 },
  ],
};
