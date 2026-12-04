// Reel 04-12-2026: estudiante de 17 años contratado por vacaciones en una bodega.
// Tomás (inseguro: polera roja, sin casco) maneja la grúa horquilla y después trepa la estantería.
// Carlos, el encargado (seguro: chaleco reflectante azul, casco blanco), lo detiene, bloquea la grúa,
// lo baja y le da una tarea a nivel de piso: etiquetar cajas. Luego muestra su carpeta al día
// (Código del Trabajo, arts. 14 y 15; Decreto N° 1 de 2021, art. 4, A.7 y A.30).
//
// Las pastillas secundarias que pidió el redactor (pastilla_2 / pastilla_3) van aquí como etiquetas 3D,
// porque armar-reel-3d.py dibuja solo una `pastilla` por escena. Este archivo agrega los elementos extra
// (techo alto de la grúa, medidor de 1,8 m, candado, etiquetas de cajas, carpeta) sin tocar motor.js:
// captura la escena al primer scene.add y se actualiza en cada window.renderAt.
import * as THREE from 'three';

// ---------- tiempos ----------
const E = (i, d = 0) => (window.TIEMPOS?.escenas?.[i]?.inicio ?? 0) + d;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const pop = (t, a, b) => {  // aparece con rebote en a, desaparece en b
  if (t < a || t > b) return 0;
  const k = seg(t, a, a + 0.35); const s = k < 1 ? eo(k) * (1 + 0.25 * Math.sin(Math.PI * k)) : 1;
  return s * (1 - eo(seg(t, b - 0.25, b)));
};
// momento en que la voz dice una palabra (sirve con la voz real y con tiempos estimados)
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^a-zñ0-9]/g, '');
function palabra(i, raiz, extra = 0) {
  const ps = window.TIEMPOS?.escenas?.[i]?.palabras || [];
  const w = ps.find(p => norm(p.p).startsWith(raiz));
  return (w ? w.t : E(i)) + extra;
}

// ---------- utilidades de modelado ----------
const mat = (c, r = 0.45, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const caja = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
function lienzo(w, h, dibujar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dibujar(cv.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function etiqueta(tx, ancho, alto) {  // sprite siempre de frente a la cámara y encima de todo
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false }));
  s.renderOrder = 20; s.userData.base = [ancho, alto]; s.scale.set(ancho, alto, 1); return s;
}
function pastilla3d(txt, bg, fg, ancho) {
  const W = 1024, H = 190;
  const tx = lienzo(W, H, (g) => {
    g.font = '800 82px Outfit, sans-serif'; const tw = Math.min(W - 40, g.measureText(txt).width + 110);
    g.fillStyle = 'rgba(0,0,0,.35)'; redondo(g, (W - tw) / 2, 30, tw, H - 36, 80); g.fill();
    g.fillStyle = bg; redondo(g, (W - tw) / 2, 8, tw, H - 36, 80); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, 8 + (H - 36) / 2 + 4, W - 90);
  });
  return etiqueta(tx, ancho, ancho * H / W);
}
const escala = (s, k) => { const [w, h] = s.userData.base; s.scale.set(w * Math.max(k, 0.001), h * Math.max(k, 0.001), 1); s.visible = k > 0.001; };

// ---------- elementos extra ----------
function armar(scene) {
  const X = {}; const g = new THREE.Group(); scene.add(g);

  // grúa: techo de protección más alto para que el conductor quepa sentado
  let grua = null; scene.traverse(o => { if (o.name === 'horquilla') grua = o.parent; });
  if (grua) {
    grua.children.forEach(c => {
      const p = c.geometry?.parameters;
      if (c.isMesh && p && Math.abs(c.position.y - 1.9) < 0.01 && Math.abs(c.position.x + 0.05) < 0.01) c.position.y = 2.45;   // techo
      if (c.isMesh && c.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.035) { c.scale.y = 1.55; c.position.y = 0.9 + 1.55 / 2; } // pilares
      if (c.name === 'baliza') c.position.y = 2.55;
    });
    // asiento
    const as = caja(0.42, 0.1, 0.5, '#222', -0.25, 1.0, 0); grua.add(as);
    const resp = caja(0.08, 0.5, 0.5, '#222', -0.47, 1.25, 0); grua.add(resp);
    // volante
    const vol = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), mat('#111')); vol.position.set(0.3, 1.35, 0); vol.rotation.y = Math.PI / 2; vol.rotation.x = 0.5; grua.add(vol);
  }

  // medidor de altura junto a la estantería: 1,8 m
  const med = new THREE.Group(); med.position.set(1.85, 0, -2.45); g.add(med); X.med = med;
  for (let i = 0; i < 9; i++) med.add(caja(0.08, 0.2, 0.08, i % 2 ? '#0D1117' : '#FFC53D', 0, 0.1 + i * 0.2, 0));
  med.add(caja(0.5, 0.05, 0.05, '#E5484D', -0.2, 1.8, 0));
  X.lMed = pastilla3d('1,8 m', '#E5484D', '#fff', 1.0); X.lMed.position.set(2.45, 1.8, -2.45); g.add(X.lMed);
  X.lAltura = pastilla3d('MÁS DE 1,8 m DE ALTURA', '#E5484D', '#fff', 2.4); X.lAltura.position.set(0.7, 0.75, -1.9); g.add(X.lAltura);

  // grúa bloqueada: candado y etiqueta (la grúa queda en x = -0.6)
  X.candado = etiqueta(lienzo(256, 300, (c) => {
    c.lineWidth = 26; c.strokeStyle = '#d9dee6'; c.beginPath(); c.arc(128, 120, 62, Math.PI, 0); c.lineTo(190, 160); c.moveTo(66, 120); c.lineTo(66, 160); c.stroke();
    c.fillStyle = '#FFC53D'; redondo(c, 28, 140, 200, 150, 28); c.fill(); c.lineWidth = 8; c.strokeStyle = '#0D1117'; c.stroke();
    c.fillStyle = '#0D1117'; c.beginPath(); c.arc(128, 200, 20, 0, 7); c.fill(); c.fillRect(120, 205, 16, 50);
  }), 0.55, 0.65);
  X.candado.position.set(-0.6, 2.85, 2.6); g.add(X.candado);
  X.lGrua = pastilla3d('GRÚA BLOQUEADA', '#1FA9E8', '#fff', 2.1); X.lGrua.position.set(0.45, 2.05, 3.3); g.add(X.lGrua);

  // etiquetas blancas que aparecen en el frente de las cajas del pallet (x 2.5 / 3.12, y 0.41 / 0.91, frente z = -0.14)
  const tEt = lienzo(256, 160, (c, w, h) => {
    c.fillStyle = '#fff'; redondo(c, 4, 4, w - 8, h - 8, 16); c.fill();
    c.fillStyle = '#0D1117'; for (let i = 0; i < 22; i++) c.fillRect(24 + i * 9, 26, i % 3 ? 4 : 7, 70);
    c.fillStyle = '#1FA9E8'; c.fillRect(24, 110, 140, 22); c.fillStyle = '#25D366'; c.fillRect(180, 106, 50, 30);
  });
  X.etiquetas = [];
  for (const [x, y] of [[2.5, 0.91], [3.12, 0.91], [2.5, 0.41], [3.12, 0.41]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshStandardMaterial({ map: tEt, roughness: 0.6 }));
    m.position.set(x, y + 0.02, -0.135); g.add(m); X.etiquetas.push(m);
  }
  X.lPiso = pastilla3d('CAJAS LIVIANAS Y SIN ALTURA', '#25D366', '#0D1117', 2.6); X.lPiso.position.set(2.75, 2.75, -0.4); g.add(X.lPiso);

  // carpeta del estudiante con sus 3 documentos
  X.carpeta = etiqueta(lienzo(320, 260, (c) => {
    c.fillStyle = '#F2A33A'; redondo(c, 10, 10, 130, 60, 18); c.fill(); redondo(c, 10, 40, 300, 210, 22); c.fill();
    c.fillStyle = '#fff'; redondo(c, 40, 20, 240, 150, 10); c.fill();
    c.fillStyle = '#9aa6b8'; for (let i = 0; i < 4; i++) c.fillRect(64, 44 + i * 28, 190 - (i % 2) * 50, 12);
    c.fillStyle = '#f7b955'; redondo(c, 10, 110, 300, 140, 22); c.fill();
    c.fillStyle = '#0D1117'; c.font = '900 46px Outfit, sans-serif'; c.textAlign = 'center'; c.fillText('CARPETA', 160, 200);
  }), 0.9, 0.73);
  X.docs = [
    pastilla3d('AUTORIZACIÓN ESCRITA', '#25D366', '#0D1117', 2.8),
    pastilla3d('CERTIFICADO ALUMNO REGULAR', '#25D366', '#0D1117', 2.8),
    pastilla3d('MÁX. 8 H DIARIAS · SIN HORAS EXTRA', '#25D366', '#0D1117', 2.8),
  ];
  X.docs.forEach(d => g.add(d)); g.add(X.carpeta);
  return X;
}

function actualizar(X, t) {
  // medidor de altura y etiqueta mientras Tomás está en la estantería
  const kMed = t > E(1, 2.6) && t < E(3, 1.2) ? 1 : 0; X.med.visible = kMed > 0;
  escala(X.lMed, pop(t, E(1, 3.0), E(3, 1.2)));
  escala(X.lAltura, pop(t, E(1, 3.4), E(2, 0.3)));
  // grúa bloqueada (paso 1) y candado que se queda
  escala(X.lGrua, pop(t, E(2, 2.0), E(3)));
  escala(X.candado, pop(t, E(2, 1.8), 1e9));
  // etiquetas en las cajas (paso 2), una por una
  X.etiquetas.forEach((m, i) => { const k = pop(t, E(3, 2.6 + i * 0.45), 1e9); m.scale.setScalar(Math.max(k, 0.001)); m.visible = k > 0.01; });
  escala(X.lPiso, pop(t, E(3, 2.4), E(4)));
  // carpeta y documentos (paso 3), sincronizados con la voz
  const C = [3.75, 0.5];  // Carlos en el paso 3
  X.carpeta.position.set(C[0] + 0.75, 1.55, C[1] + 0.2);
  escala(X.carpeta, pop(t, E(4, 0.2), E(5)));
  const tDoc = [palabra(4, 'autoriz', -0.15), palabra(4, 'certific', -0.15), palabra(4, 'maximo', -0.15)];
  X.docs.forEach((d, i) => { d.position.set(2.85, 3.3 - i * 0.48, -0.2); escala(d, pop(t, tDoc[i], E(5))); });
}

// ---------- enganche con el motor (sin modificarlo) ----------
let ESCENA = null, X = null;
const addOrig = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...o) { if (this.isScene && !ESCENA) ESCENA = this; return addOrig.apply(this, o); };
let ra = null;
Object.defineProperty(window, 'renderAt', {
  configurable: true,
  get() { return ra; },
  set(f) { ra = t => { if (ESCENA && !X) X = armar(ESCENA); if (X) actualizar(X, t); return f(t); }; },
});

const ASIENTO = 0.2;  // altura del conductor sentado en la grúa
export default {
  escenario: 'transito',
  actores: {
    tomas: { tipo: 'inseguro', pos: [-3.45, 2.4], rot: Math.PI / 2, pelo: '#3a2416' },   // estudiante de 17 años, sin casco ni EPP
    carlos: { tipo: 'seguro', pos: [5.4, 0.9], rot: -1.6 },                              // encargado: chaleco azul, casco blanco
  },
  objetos: {
    valla1: { tipo: 'valla', pos: [-0.75, -1.2, 3.45], rot: 0 },        // cinta de peligro que sube al bloquear la grúa
    valla2: { tipo: 'valla', pos: [1.55, -1.2, 2.4], rot: Math.PI / 2 },
  },
  pasos: [
    // e0 gancho: Tomás sentado en la grúa, con cara de duda
    { t: 0, a: 'tomas', hacer: 'subir', altura: ASIENTO, dur: 0.01 },
    { t: 'e0+2.2', a: 'tomas', hacer: 'alerta', dur: 2.6, marca: 'peligro' },
    // e1 la situación: avanza con el pallet en alto y luego trepa la estantería
    { t: 'e1', o: 'grua', hacer: 'mover', hacia: [-0.6, 0, 2.4], dur: 2.2 },
    { t: 'e1', a: 'tomas', hacer: 'caminar', hacia: [-0.85, 2.4], dur: 2.2, mirar: Math.PI / 2 },
    { t: 'e1+0.2', o: 'grua', hacer: 'horquilla', altura: 0.9, dur: 1.4 },
    { t: 'e1+2.25', a: 'tomas', hacer: 'subir', altura: 0, dur: 0.25 },
    { t: 'e1+2.5', a: 'tomas', hacer: 'correr', hacia: [0.3, -2.3], dur: 0.9, mirar: Math.PI },
    { t: 'e1+3.4', a: 'tomas', hacer: 'subir', altura: 1.35, dur: 1.0 },
    { t: 'e1+4.3', a: 'tomas', hacer: 'tambalear', dur: 2.2, marca: 'peligro' },
    { t: 'e1+2.4', a: 'carlos', hacer: 'caminar', hacia: [2.6, 0.2], dur: 1.6 },
    { t: 'e1+4.0', a: 'carlos', hacer: 'alerta', dur: 1.2, mirarA: 'tomas' },
    // e2 paso 1: Carlos detiene la tarea; la grúa queda bloqueada con cinta y candado
    { t: 'e2', a: 'carlos', hacer: 'caminar', hacia: [1.4, -1.3], dur: 0.9 },
    { t: 'e2+0.9', a: 'carlos', hacer: 'apuntar', dur: 2.6, mirarA: 'tomas' },
    { t: 'e2+1.0', a: 'tomas', hacer: 'girar', rot: 0.6, dur: 0.5 },
    { t: 'e2+1.6', o: 'grua', hacer: 'horquilla', altura: 0.12, dur: 0.01 },
    { t: 'e2+1.7', o: 'valla1', hacer: 'mover', hacia: [-0.75, 0, 3.45], dur: 0.7 },
    { t: 'e2+1.8', o: 'valla2', hacer: 'mover', hacia: [1.55, 0, 2.4], dur: 0.7 },
    // e3 paso 2: lo baja y le da una tarea a nivel de piso (etiquetar cajas del pallet)
    { t: 'e3', a: 'tomas', hacer: 'subir', altura: 0, dur: 0.9 },
    { t: 'e3+1.0', a: 'tomas', hacer: 'caminar', hacia: [1.95, 0.1], dur: 1.4, mirar: 2.2 },
    { t: 'e3+0.6', a: 'carlos', hacer: 'caminar', hacia: [3.75, 0.5], dur: 1.6, mirar: -0.5 },
    { t: 'e3+2.3', a: 'carlos', hacer: 'apuntar', dur: 1.2, mirarA: 'caja1' },
    { t: 'e3+2.5', a: 'tomas', hacer: 'apuntar', dur: 2.2 },
    { t: 'e3+4.0', a: 'tomas', hacer: 'girar', rot: 0.5, dur: 0.4 },
    { t: 'e3+4.2', a: 'tomas', hacer: 'feliz', dur: 0.9, marca: 'ok' },
    // e4 paso 3: Carlos muestra la carpeta; Tomás sigue etiquetando
    { t: 'e4', a: 'carlos', hacer: 'girar', rot: -0.2, dur: 0.4 },
    { t: 'e4+0.2', a: 'carlos', hacer: 'apuntar', dur: 7.5, marca: 'ok' },
    { t: 'e4+0.3', a: 'tomas', hacer: 'girar', rot: 2.2, dur: 0.4 },
    { t: 'e4+0.8', a: 'tomas', hacer: 'apuntar', dur: 6.8 },
    // e5 ley y e6 cierre: todo en orden
    { t: 'e5+0.3', a: 'carlos', hacer: 'saludo', dur: 30 },
    { t: 'e5+0.3', a: 'tomas', hacer: 'girar', rot: 0.4, dur: 0.5 },
    { t: 'e5+0.8', a: 'tomas', hacer: 'feliz', dur: 30 },
  ],
  camara: [
    { t: 0, plano: 'medio', mirar: [-5.0, 0, -0.2], ang: 0.55 },
    { t: 'e0+2.0', plano: 'medio', mirar: [-4.55, 0, 0.0], ang: 0.65, dur: 2.5 },
    { t: 'e1', plano: 'general', mirar: [-1.4, 0, 0.6], ang: 0.25 },
    { t: 'e1+2.6', plano: 'general', mirar: [0.8, 0, -1.6], ang: 0.4 },
    { t: 'e2', plano: 'general', mirar: [0.3, 0, -0.1], ang: 0.45 },
    { t: 'e2+1.6', plano: 'medio', mirar: [-0.5, 0, 0.6], ang: 0.3 },
    { t: 'e3', plano: 'medio', mirar: [1.2, 0, -1.2], ang: 0.45 },
    { t: 'e3+2.0', plano: 'medio', mirar: [2.7, 0, -0.7], ang: -0.25 },
    { t: 'e4', plano: 'general', mirar: [3.0, 0, -0.4], ang: 0.15 },
    { t: 'e5', plano: 'alto', mirar: [1.4, 0, 0.6], ang: 0.3, orbita: 0.04 },
    { t: 'e6', plano: 'general', mirar: [0.5, 0, 0.3], orbita: 0.05 },
  ],
};
