// Reel 11-12-2026: lesión en la fiesta de fin de año organizada por la empresa.
// Diego (inseguro: polera roja, sin casco) se sube a una silla con ruedas para colgar una guirnalda y se cae.
// Paula, la encargada (segura: chaleco reflectante azul, casco blanco), lo atiende sin moverlo, lo lleva a la
// mutual y denuncia (DIAT). Al final cuelga la guirnalda desde una escalera de tijera que sujeta una compañera.
// Ley 16.744 arts. 5 y 76; Compendio de Normas Suseso, Libro III.
//
// Elementos extra (silla con ruedas, guirnaldas, mesa de fiesta, globos, letrero MUTUAL, formulario DIAT,
// reloj, X roja) se agregan aquí sin tocar motor.js: se captura la escena en el primer scene.add y se
// actualizan justo antes de cada render (con las poses de los actores ya calculadas).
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
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^a-zñ0-9]/g, '');
function palabra(i, raiz, extra = 0) {
  const ps = window.TIEMPOS?.escenas?.[i]?.palabras || [];
  const w = ps.find(p => norm(p.p).startsWith(raiz));
  return (w ? w.t : E(i)) + extra;
}

// ---------- utilidades de modelado ----------
const mat = (c, r = 0.45, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const caja = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cil = (r, h, c, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const bola = (r, c, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat(c, 0.3)); m.position.set(x, y, z); m.castShadow = true; return m; };
function lienzo(w, h, dibujar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dibujar(cv.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.userData = { cv }; return tx;
}
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function etiqueta(tx, ancho, alto) {  // sprite de frente a la cámara y encima de todo
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, fog: false }));
  s.renderOrder = 20; s.userData.base = [ancho, alto]; s.scale.set(ancho, alto, 1); return s;
}
function pastilla3d(lineas, bg, fg, ancho, W = 1024) {
  lineas = [].concat(lineas); const LH = 96, H = 70 + LH * lineas.length;
  const tx = lienzo(W, H, (g) => {
    g.font = '800 80px Outfit, sans-serif';
    const tw = Math.min(W - 30, Math.max(...lineas.map(l => g.measureText(l).width)) + 110);
    g.fillStyle = 'rgba(0,0,0,.35)'; redondo(g, (W - tw) / 2, 22, tw, H - 30, 70); g.fill();
    g.fillStyle = bg; redondo(g, (W - tw) / 2, 6, tw, H - 30, 70); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lineas.forEach((l, i) => g.fillText(l, W / 2, 6 + 20 + LH / 2 + i * LH + 2, W - 90));
  });
  return etiqueta(tx, ancho, ancho * H / W);
}
const escala = (s, k) => { const [w, h] = s.userData.base; s.scale.set(w * Math.max(k, 1e-4), h * Math.max(k, 1e-4), 1); s.visible = true; };  // siempre visible (diminuto) para evitar el cuadro de retraso al aparecer

// elementos fijos en pantalla (hijos de la cámara): posición en píxeles del cuadro 1080x1920
const D = 5, PX = 1 / (2 * D * Math.tan(THREE.MathUtils.degToRad(19)) / 1920);  // px por unidad a 5 m
const enPantalla = (s, px, py, anchoPx) => { s.position.set((px - 540) / PX, (960 - py) / PX, -D); const [w, h] = s.userData.base; s.userData.base = [anchoPx / PX, anchoPx / PX * h / w]; };

// ---------- guirnalda de banderines ----------
const COLS = ['#E5484D', '#FFC53D', '#1FA9E8', '#25D366', '#F2A33A', '#8e6bd8'];
function guirnalda(g, maxN = 26) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 0, 0, 0.1, 0, 0, 0, -0.22, 0], 3)); geo.computeVertexNormals();
  const flags = []; for (let i = 0; i < maxN; i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLS[i % 6], side: THREE.DoubleSide, roughness: 0.6 })); m.castShadow = true; g.add(m); flags.push(m); }
  const cuerdas = []; for (let i = 0; i < maxN; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), mat('#f4efe6')); g.add(c); cuerdas.push(c); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const punto = (s, sag, out) => out.lerpVectors(a, b, s).add(new THREE.Vector3(0, -sag * 4 * s * (1 - s), 0));
  return {
    set(P1, P2, sag = 0.25, visible = true) {
      a.copy(P1); b.copy(P2); const n = visible ? Math.min(maxN, Math.max(2, Math.round(a.distanceTo(b) / 0.26))) : 0;
      flags.forEach((f, i) => { f.visible = i < n; if (i < n) { punto((i + 0.5) / n, sag, f.position); } });
      cuerdas.forEach((c, i) => {
        c.visible = i < n; if (i >= n) return;
        punto(i / n, sag, p); punto((i + 1) / n, sag, q); const l = p.distanceTo(q);
        c.position.copy(p).add(q).multiplyScalar(0.5); c.scale.set(1, Math.max(l, 0.001), 1);
        c.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize());
      });
    },
  };
}

// ---------- puntos clave de la historia ----------
const ZG = -2.5, YG = 2.6;                       // altura y profundidad de la guirnalda
const GA = [new THREE.Vector3(3.0, YG, ZG), new THREE.Vector3(0.8, YG, ZG)];   // tramo ya colgado
const GB = new THREE.Vector3(-1.3, YG, ZG);      // donde Diego quería colgarla
const GC = new THREE.Vector3(-3.7, YG, ZG);      // tramo que cuelga Paula desde la escalera
const SILLA0 = [0.0, -2.3];                      // silla con ruedas
const CAIDA = 'e1+4.25';                         // momento de la caída
const tt = v => { const m = /^e(\d+)([+-][\d.]+)?$/.exec(String(v)); return m ? E(+m[1], m[2] ? parseFloat(m[2]) : 0) : +v; };

// ---------- elementos extra ----------
function armar(scene, cam) {
  const X = {}; const g = new THREE.Group(); scene.add(g); scene.add(cam);
  X.act = scene.children.filter(c => c.userData && c.userData.brazoD);   // diego, paula, sofia (orden de `actores`)

  // silla con ruedas: reemplaza el cono que se declaró como objeto 'silla'
  const silla = scene.children.find(c => Math.abs(c.position.x - SILLA0[0]) < 1e-6 && Math.abs(c.position.z - SILLA0[1]) < 1e-6 && c.children.length === 3);
  if (silla) {
    silla.children.forEach(c => { c.visible = false; });
    const negro = '#262c36';
    silla.add(caja(0.56, 0.09, 0.52, negro, 0, 0.5, 0));
    silla.add(caja(0.52, 0.5, 0.07, negro, 0, 0.82, -0.24));
    silla.add(cil(0.04, 0.36, '#9aa0aa', 0, 0.28, 0));
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2; const pata = caja(0.34, 0.05, 0.06, '#3a414d', Math.sin(a) * 0.17, 0.11, Math.cos(a) * 0.17); pata.rotation.y = a + Math.PI / 2; silla.add(pata);
      silla.add(bola(0.055, '#111', Math.sin(a) * 0.32, 0.055, Math.cos(a) * 0.32));
    }
    X.silla = silla;
  }

  // cartel de la fiesta sobre el letrero del local
  const tCartel = lienzo(1024, 220, (c, w, h) => {
    c.fillStyle = '#1b2a4a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = COLS[i % 6]; c.beginPath(); c.arc((i * 137) % w, (i * 71) % h, 6, 0, 7); c.fill(); }
    c.fillStyle = '#FFC53D'; c.font = '900 110px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FIESTA DE FIN DE AÑO', w / 2, h / 2 + 6, w - 60);
  });
  const cartel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 0.06), [mat('#1b2a4a'), mat('#1b2a4a'), mat('#1b2a4a'), mat('#1b2a4a'), new THREE.MeshStandardMaterial({ map: tCartel, roughness: 0.5 }), mat('#1b2a4a')]);
  cartel.position.set(-1.2, 3.0, -3.62); g.add(cartel);

  // ganchos de la guirnalda (en la pared, con un hilo hasta la altura de la guirnalda)
  for (const P of [GA[0], GA[1], GB, GC]) { const h = cil(0.012, 0.8, '#f4efe6', P.x, YG + 0.4, ZG); g.add(h); }

  // mesa de la fiesta con mantel, torta, vasos y globos
  const mesa = new THREE.Group(); mesa.position.set(2.75, 0, -2.55); g.add(mesa);
  mesa.add(caja(1.9, 0.08, 0.8, '#ffffff', 0, 0.76, 0));
  mesa.add(caja(1.92, 0.3, 0.82, '#E5484D', 0, 0.6, 0));
  for (const [x, z] of [[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]]) mesa.add(caja(0.06, 0.74, 0.06, '#8a6a4a', x, 0.37, z));
  mesa.add(cil(0.22, 0.18, '#f7d9b0', -0.2, 0.9, 0)); mesa.add(cil(0.16, 0.12, '#fff', -0.2, 1.04, 0)); mesa.add(cil(0.012, 0.1, '#FFC53D', -0.2, 1.15, 0));
  for (let i = 0; i < 4; i++) mesa.add(cil(0.05, 0.14, COLS[i + 1], 0.35 + i * 0.16, 0.87, 0.18 - (i % 2) * 0.3));
  for (const [x, z, c, h] of [[-1.05, 0.1, '#E5484D', 2.1], [-1.15, -0.2, '#FFC53D', 2.35], [1.05, 0.0, '#1FA9E8', 2.2], [1.15, -0.25, '#25D366', 2.0]]) {
    const b = bola(0.2, c, x, h, z); b.scale.set(1, 1.18, 1); mesa.add(b); mesa.add(cil(0.006, h - 0.2, '#ddd', x, (h - 0.2) / 2, z));
  }
  // globos también junto a la escalera
  for (const [x, z, c, h] of [[-4.3, -2.6, '#8e6bd8', 2.2], [-4.55, -2.4, '#E5484D', 1.95]]) { const b = bola(0.2, c, x, h, z); b.scale.set(1, 1.18, 1); g.add(b); g.add(cil(0.006, h - 0.2, '#ddd', x, (h - 0.2) / 2, z)); }

  // guirnaldas
  X.gA = guirnalda(g); X.gB = guirnalda(g); X.gC = guirnalda(g);
  X.gA.set(GA[0], GA[1], 0.28);

  // letrero MUTUAL (salida a la derecha)
  const tMut = lienzo(512, 400, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#25D366'; c.fillRect(196, 30, 120, 230); c.fillRect(141, 85, 230, 120);
    c.fillStyle = '#0D1117'; c.font = '900 110px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MUTUAL', w / 2, 330);
  });
  const mut = new THREE.Group(); mut.position.set(4.5, 0, 1.6); mut.rotation.y = -0.7; g.add(mut);
  mut.add(caja(0.08, 1.6, 0.08, '#555', 0, 0.8, 0));
  const tab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.94, 0.06), [mat('#fff'), mat('#fff'), mat('#fff'), mat('#fff'), new THREE.MeshStandardMaterial({ map: tMut, roughness: 0.5 }), mat('#fff')]);
  tab.position.y = 2.0; tab.castShadow = true; mut.add(tab); X.mut = mut;

  // computador en el mostrador (mostrador en 3.2, -1.2, girado -0.3)
  const pc = new THREE.Group(); pc.position.set(2.6, 1.06, -1.0); pc.rotation.y = Math.PI - 0.3; g.add(pc);
  pc.add(caja(0.08, 0.3, 0.08, '#333', 0, 0.15, -0.05));
  pc.add(caja(0.75, 0.48, 0.05, '#222', 0, 0.5, 0));
  X.tPantalla = lienzo(512, 320, () => {});
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), new THREE.MeshBasicMaterial({ map: X.tPantalla })); pant.position.set(0, 0.5, 0.03); pc.add(pant);

  // ---- elementos de pantalla (fijos al cuadro) ----
  X.tres = pastilla3d('3 COSAS · DE INMEDIATO', '#FFC53D', '#0D1117', 1); enPantalla(X.tres, 540, 500, 760); cam.add(X.tres);
  // formulario DIAT que se completa solo
  X.tForm = lienzo(700, 760, () => {});
  X.form = etiqueta(X.tForm, 1, 760 / 700); enPantalla(X.form, 800, 690, 440); cam.add(X.form);
  // reloj
  X.reloj = etiqueta(lienzo(256, 256, (c) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.lineWidth = 14; c.strokeStyle = '#E5484D'; c.stroke();
    c.fillStyle = '#0D1117'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.beginPath(); c.arc(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92, 7, 0, 7); c.fill(); }
  }), 1, 1); enPantalla(X.reloj, 170, 560, 190); cam.add(X.reloj);
  X.aguja = etiqueta(lienzo(256, 256, (c) => { c.fillStyle = '#E5484D'; redondo(c, 120, 40, 16, 96, 8); c.fill(); c.fillStyle = '#0D1117'; c.beginPath(); c.arc(128, 128, 16, 0, 7); c.fill(); }), 1, 1);
  enPantalla(X.aguja, 170, 560, 190); X.aguja.renderOrder = 21; cam.add(X.aguja);
  // regla de la Suseso
  X.suseso = pastilla3d(['SUSESO: SI LA EMPRESA LA ORGANIZA,', 'HAY COBERTURA AUNQUE SEA VOLUNTARIA'], '#1FA9E8', '#fff', 1, 1600); enPantalla(X.suseso, 540, 520, 960); cam.add(X.suseso);
  // X roja sobre la silla
  X.cruz = etiqueta(lienzo(256, 256, (c) => {
    c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 64; c.beginPath(); c.moveTo(50, 50); c.lineTo(206, 206); c.moveTo(206, 50); c.lineTo(50, 206); c.stroke();
    c.strokeStyle = '#E5484D'; c.lineWidth = 40; c.stroke();
  }), 0.9, 0.9); g.add(X.cruz);
  X.lSilla = pastilla3d('NUNCA UNA SILLA', '#E5484D', '#fff', 1.8); g.add(X.lSilla);
  X.lEsc = pastilla3d('ESCALERA TIJERA', '#25D366', '#0D1117', 1.8); g.add(X.lEsc);
  X.formK = -1;
  return X;
}

function dibujarForm(X, k) {
  const c = X.tForm.userData.cv.getContext('2d'), w = 700, h = 760;
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,.35)'; redondo(c, 14, 22, w - 28, h - 30, 34); c.fill();
  c.fillStyle = '#fff'; redondo(c, 10, 8, w - 28, h - 30, 34); c.fill();
  c.fillStyle = '#1FA9E8'; redondo(c, 10, 8, w - 28, 150, [34, 34, 0, 0]); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 50px Outfit, sans-serif'; c.fillText('DENUNCIA DE', w / 2 - 4, 60); c.fillText('ACCIDENTE (DIAT)', w / 2 - 4, 118);
  const campos = [['Trabajador', 'Diego R.'], ['Lugar', 'Fiesta de la empresa'], ['Hecho', 'Caída desde silla'], ['Lesión', 'Tobillo']];
  c.textAlign = 'left';
  campos.forEach(([e, v], i) => {
    const y = 200 + i * 110; c.fillStyle = '#5b6578'; c.font = '700 30px Manrope, sans-serif'; c.fillText(e, 50, y);
    c.fillStyle = '#eef2f6'; redondo(c, 44, y + 18, w - 116, 56, 12); c.fill();
    const kk = cl(k * 5 - i); if (kk > 0) { c.fillStyle = '#0D1117'; c.font = '800 34px Outfit, sans-serif'; c.fillText(v.slice(0, Math.ceil(v.length * kk)), 60, y + 47); }
  });
  const env = k >= 0.95; c.fillStyle = env ? '#25D366' : '#c9ccd2'; redondo(c, 44, 640, w - 116, 70, 35); c.fill();
  c.fillStyle = env ? '#0D1117' : '#fff'; c.textAlign = 'center'; c.font = '900 38px Outfit, sans-serif'; c.fillText(env ? 'ENVIADA A LA MUTUAL ✓' : 'ENVIAR', w / 2 - 4, 676);
  X.tForm.needsUpdate = true;
  // pantalla del computador
  const p = X.tPantalla.userData.cv.getContext('2d');
  p.fillStyle = '#fff'; p.fillRect(0, 0, 512, 320); p.fillStyle = '#1FA9E8'; p.fillRect(0, 0, 512, 80);
  p.fillStyle = '#fff'; p.font = '900 46px Outfit, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('DIAT', 256, 42);
  for (let i = 0; i < 4; i++) { p.fillStyle = '#d5dbe3'; p.fillRect(40, 110 + i * 48, 432, 28); const kk = cl(k * 5 - i); p.fillStyle = '#0D1117'; p.fillRect(40, 110 + i * 48, 432 * kk * 0.8, 28); }
  X.tPantalla.needsUpdate = true;
}

const wp = new THREE.Vector3();
const mano = a => { a.userData.brazoD.children[1].getWorldPosition(wp); return wp.clone(); };

function actualizar(X, t, scene) {
  scene.updateMatrixWorld();
  const [diego, paula] = X.act;
  // tramo B: en la mano de Diego hasta la caída; luego cae al piso; en la escena 6 aparece colgado
  const tCaida = tt(CAIDA);
  if (t < E(6)) {
    const hm = mano(diego);
    if (t < tCaida) X.gB.set(GA[1], hm, hm.y > 2.2 ? 0.25 : 0.05);
    else {
      const suelo = new THREE.Vector3(0.55, 0.1, -2.7); const k = eo(seg(t, tCaida, tCaida + 0.5));
      X.gB.set(GA[1], hm.lerp(suelo, k).setY(Math.max(0.1, hm.y * (1 - k) + 0.1 * k)), 0.05);
    }
    X.gC.set(GB, GC, 0, false);
  } else {
    X.gB.set(GA[1], GB, 0.28);
    const kc = eo(seg(t, palabra(6, 'escalera', -0.6), palabra(6, 'nunca', 0.2)));
    const hm = mano(paula); const fin = hm.clone().lerp(GC, kc);
    X.gC.set(GB, t > E(6, 2.2) ? fin : GB, 0.25 * kc + 0.05, t > E(6, 2.2));
  }
  // letrero MUTUAL
  const km = pop(t, E(3, 0.1), E(4) - 0.05); X.mut.scale.setScalar(Math.max(km, 1e-4));
  // pantalla: 3 cosas, DIAT y reloj
  escala(X.tres, pop(t, E(2, 0.05), E(4) - 0.05));
  const kf = seg(t, E(4, 0.5), E(5, -0.6));
  if (Math.abs(kf - X.formK) > 0.01) { dibujarForm(X, kf); X.formK = kf; }
  const vf = pop(t, E(4, 0.15), E(5) - 0.05); escala(X.form, vf); escala(X.reloj, vf); escala(X.aguja, vf);
  X.aguja.material.rotation = -(t - E(4)) * 2.2;
  // Suseso y silla con X roja
  escala(X.suseso, pop(t, E(6, 0.25), palabra(6, 'para', -0.1)));
  const sp = X.silla ? X.silla.position : new THREE.Vector3();
  X.cruz.position.set(sp.x, 0.85, sp.z + 0.3); escala(X.cruz, pop(t, palabra(6, 'nunca', -0.15), E(7)));
  X.lSilla.position.set(sp.x, 1.65, sp.z + 0.3); escala(X.lSilla, pop(t, palabra(6, 'nunca', 0.05), E(7)));
  escala(X.lEsc, 0);
  scene.updateMatrixWorld();  // las escalas y posiciones de arriba deben valer en este mismo cuadro
}

// inclinación vertical de la cámara (radianes; positivo = la escena baja en el cuadro, deja aire para los textos)
function inclinar(t) {
  if (t < E(1)) return 0.12;
  if (t < E(1, 3.2)) return 0.05;
  if (t < E(4)) return -0.04;
  if (t < E(5)) return 0.1;
  if (t < E(6)) return -0.06;
  if (t < E(7)) return -0.02;
  return 0.05;
}

// ---------- enganche con el motor (sin modificarlo) ----------
let ESCENA = null, X = null, T = 0;
const addOrig = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...o) { if (this.isScene && !ESCENA) { ESCENA = this; this.onBeforeRender = antesDeRender; } return addOrig.apply(this, o); };
// three.js llama a scene.onBeforeRender después de posar actores y cámara y antes de armar la lista de render
function antesDeRender(renderer, scene, cam) {
  if (!X) { X = armar(scene, cam); window.__X = X; }
  cam.rotateX(inclinar(T));
  actualizar(X, T, scene);
}
let ra = null;
Object.defineProperty(window, 'renderAt', {
  configurable: true,
  get() { return ra; },
  set(f) { ra = t => { T = t; return f(t); }; },
});

const ALTO_SILLA = 0.55;
export default {
  escenario: 'local',
  actores: {
    diego: { tipo: 'inseguro', pos: [-0.8, -1.55], rot: 0.15 },          // polera roja, sin casco
    paula: { tipo: 'seguro', pos: [4.4, 0.2], rot: -0.9 },             // encargada: chaleco azul, casco blanco
    sofia: { tipo: 'cliente', pos: [1.75, -1.75], rot: -0.6, pelo: '#3a2416' },   // compañera de trabajo
  },
  objetos: {
    silla: { tipo: 'cono', pos: [SILLA0[0], 0, SILLA0[1]], rot: 0 },   // se reemplaza por una silla con ruedas
  },
  pasos: [
    // la escalera de tijera queda bajo el tramo final de la guirnalda; las cajas del local se guardan
    { t: -1, o: 'caja1', hacer: 'mover', hacia: [1.8, -3, 0.6], dur: 0.01 },
    { t: -1, o: 'caja2', hacer: 'mover', hacia: [1.8, -3, 0.6], dur: 0.01 },
    { t: -1, o: 'caja3', hacer: 'mover', hacia: [1.8, -3, 0.6], dur: 0.01 },
    { t: -1, o: 'escalera', hacer: 'mover', hacia: [-3.0, 0, -2.15], dur: 0.01 },
    // e0 gancho: Diego con la guirnalda, mira la silla con cara de preocupación
    { t: 'e0+1.2', a: 'diego', hacer: 'girar', rot: 0.45, dur: 0.6 },
    { t: 'e0+1.6', a: 'diego', hacer: 'alerta', dur: 3.6 },
    // e1 se sube a la silla con ruedas, se tambalea y cae
    { t: 'e1', a: 'diego', hacer: 'caminar', hacia: [SILLA0[0], SILLA0[1]], dur: 0.9, mirar: -1.4 },
    { t: 'e1+1.0', a: 'diego', hacer: 'subir', altura: ALTO_SILLA, dur: 0.7 },
    { t: 'e1+1.8', a: 'diego', hacer: 'feliz', dur: 1.7 },
    { t: 'e1+3.3', a: 'diego', hacer: 'tambalear', dur: 0.95, marca: 'peligro' },
    { t: 'e1+3.35', o: 'silla', hacer: 'mover', hacia: [0.18, 0, -2.25], dur: 0.3 },
    { t: 'e1+3.7', o: 'silla', hacer: 'mover', hacia: [-0.12, 0, -2.35], dur: 0.3 },
    { t: CAIDA, o: 'silla', hacer: 'mover', hacia: [1.7, 0, -1.0], rot: 1.3, dur: 0.8 },
    { t: CAIDA, a: 'diego', hacer: 'caminar', hacia: [-0.2, -0.85], dur: 0.45, mirar: 0 },
    { t: CAIDA, a: 'diego', hacer: 'caer', hasta: 0, dur: 0.55, marca: 'peligro' },
    { t: 'e1+4.35', a: 'sofia', hacer: 'alerta', dur: 1.6, mirarA: 'diego' },
    { t: 'e1+4.3', a: 'paula', hacer: 'correr', hacia: [0.6, -1.75], dur: 0.95 },
    // e2 paso 1: Paula lo atiende sin moverlo y le indica que no se mueva
    { t: 'e2', a: 'paula', hacer: 'agacharse', dur: 3.9, mirarA: 'diego' },
    { t: 'e2+0.6', a: 'paula', hacer: 'apuntar', dur: 3.2, mirarA: 'diego' },
    { t: 'e2+0.2', a: 'sofia', hacer: 'alerta', dur: 3.5, mirarA: 'diego' },
    // e3 paso 2: se levanta con ayuda y salen hacia la mutual
    { t: 'e3-0.2', a: 'diego', hacer: 'levantarse', dur: 0.55 },
    { t: 'e3+0.35', a: 'diego', hacer: 'caminar', hacia: [3.4, 1.55], dur: 2.25 },
    { t: 'e3+0.35', a: 'diego', hacer: 'tambalear', dur: 2.2 },
    { t: 'e3+0.25', a: 'paula', hacer: 'caminar', hacia: [3.75, 1.0], dur: 2.35 },
    // e4 paso 3: Paula denuncia en el computador del mostrador
    { t: 'e4-0.05', a: 'diego', hacer: 'caminar', hacia: [8, 5], dur: 0.01 },
    { t: 'e4-0.05', a: 'paula', hacer: 'caminar', hacia: [3.35, -1.95], dur: 0.01, mirar: -0.3 },
    { t: 'e4+0.3', a: 'paula', hacer: 'apuntar', dur: 2.7 },
    { t: 'e4', a: 'sofia', hacer: 'girar', rot: 0.2, dur: 0.5 },
    // e5 ley: todo en calma
    { t: 'e5+0.2', a: 'paula', hacer: 'girar', rot: 0.2, dur: 0.5 },
    { t: 'e5+0.8', a: 'paula', hacer: 'saludo', dur: 2.5 },
    // e6 prevenir: Paula cuelga la guirnalda desde la escalera de tijera; Sofía la sujeta; la silla queda a un lado con X roja
    { t: 'e6-0.05', o: 'silla', hacer: 'mover', hacia: [-1.35, 0, -1.15], rot: 0.5, dur: 0.01 },
    { t: 'e6-0.05', a: 'paula', hacer: 'caminar', hacia: [-2.2, -0.6], dur: 0.01 },
    { t: 'e6-0.05', a: 'sofia', hacer: 'caminar', hacia: [-2.25, -1.55], dur: 0.01, mirar: -1.2 },
    { t: 'e6+0.3', a: 'paula', hacer: 'caminar', hacia: [-3.0, -1.85], dur: 1.1, mirar: Math.PI },
    { t: 'e6+1.5', a: 'paula', hacer: 'subir', altura: 1.0, dur: 1.2 },
    { t: 'e6+0.5', a: 'sofia', hacer: 'apuntar', dur: 7.5, mirarA: 'escalera' },
    { t: 'e6+2.8', a: 'paula', hacer: 'feliz', dur: 4.6, marca: 'ok' },
    // e7 cierre
    { t: 'e7', a: 'paula', hacer: 'subir', altura: 0, dur: 0.8 },
    { t: 'e7+0.9', a: 'paula', hacer: 'caminar', hacia: [-3.0, -0.9], dur: 0.8, mirar: 0 },
    { t: 'e7+1.8', a: 'paula', hacer: 'saludo', dur: 30 },
    { t: 'e7+1.0', a: 'sofia', hacer: 'feliz', dur: 30 },
  ],
  camara: [
    { t: 0, plano: 'cerca', a: 'diego', ang: -0.15 },
    { t: 'e0+2.5', plano: 'cerca', a: 'diego', ang: 0.15, dur: 2.5 },
    { t: 'e1', plano: 'general', mirar: [0.3, 0, -1.4], ang: -0.35, dur: 0.6 },
    { t: 'e1+3.2', plano: 'medio', mirar: [0.0, 0, -1.6], ang: -0.45, dur: 0.8 },
    { t: 'e2', plano: 'medio', mirar: [0.2, 0, -1.5], ang: -0.75, dur: 0.6 },
    { t: 'e3', plano: 'medio', a: 'diego', ang: 0.4, dur: 0.5 },
    { t: 'e3+1.2', plano: 'medio', mirar: [3.0, 0, 0.9], ang: 0.4, dur: 1.0 },
    { t: 'e4', plano: 'medio', mirar: [3.5, 0, -1.3], ang: -0.3, dur: 0.3 },
    { t: 'e5', plano: 'alto', mirar: [0.2, 0, -1.0], ang: 0.3, orbita: 0.05 },
    { t: 'e6', plano: 'medio', mirar: [-2.5, 0, -1.3], ang: -0.75, dur: 0.5 },
    { t: 'e6+5.6', plano: 'medio', mirar: [-2.1, 0, -1.3], ang: 0.25, dur: 1.0 },
    { t: 'e7', plano: 'general', mirar: [0, 0, -1.0], orbita: 0.05 },
  ],
};
