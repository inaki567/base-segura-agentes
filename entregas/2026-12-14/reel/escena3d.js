// Reel 14-12-2026: alargador pelado en la obra.
// Pedro (inseguro: polera roja, sin casco) conecta la betonera a un alargador con el forro roto, uniones con
// cinta y tirado en un charco de barro. Destello justo antes del contacto (sin mostrar lesión).
// Ana (segura: chaleco reflectante azul, casco blanco) no lo toca, corta la energía en el tablero (candado),
// pide ayuda (Mutualidad / ISL), cambia el alargador dañado por uno sano y elevado, y la betonera parte.
// DS 594, arts. 37 y 39; Código del Trabajo, art. 184.
//
// Elementos extra (betonera, tablero con palanca, charco, alargadores, soportes, cinta de peligro, candado,
// chispas, destello, teléfono, letrero MUTUALIDAD / ISL, tarro con X roja) se agregan aquí sin tocar motor.js:
// se captura la escena en el primer scene.add y se actualizan justo antes de cada render.
import * as THREE from 'three';

// ---------- tiempos ----------
const E = (i, d = 0) => (window.TIEMPOS?.escenas?.[i]?.inicio ?? 0) + d;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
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
const cil = (r, h, c, x, y, z, s = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const bola = (r, c, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat(c, 0.3)); m.position.set(x, y, z); m.castShadow = true; return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function lienzo(w, h, dibujar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dibujar(cv.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.userData = { cv }; return tx;
}
const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function etiqueta(tx, ancho, alto) {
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
const escala = (s, k) => { const [w, h] = s.userData.base; s.scale.set(w * Math.max(k, 1e-4), h * Math.max(k, 1e-4), 1); s.visible = true; };

// elementos fijos en pantalla (hijos de la cámara): posición en píxeles del cuadro 1080x1920
const D = 5, PX = 1 / (2 * D * Math.tan(THREE.MathUtils.degToRad(19)) / 1920);
const enPantalla = (s, px, py, anchoPx) => { s.position.set((px - 540) / PX, (960 - py) / PX, -D); const [w, h] = s.userData.base; s.userData.base = [anchoPx / PX, anchoPx / PX * h / w]; };

// cable como tubo que se rehace cada cuadro
function cable(g, color, r = 0.035) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), mat(color, 0.55)); m.castShadow = true; g.add(m);
  return {
    m,
    set(pts, n = 40) {
      m.geometry.dispose();
      m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 8, false);
    },
  };
}

// ---------- puntos clave ----------
const TAB = V(-3.3, 0, -0.9);           // tablero eléctrico de la obra
const BET = V(1.0, 0, 0.15);            // betonera
const SALIDA = V(0.45, 0.62, 0.55);     // salida del cable del motor de la betonera
const SOCK = V(-0.85, 0.09, 1.25);      // enchufe hembra del alargador pelado, dentro del charco
const CHARCO = V(-1.15, 0.055, 1.05);
const TARRO = V(-4.1, 0, 2.0);
const CONTACTO = 'e1+3.1';              // destello justo antes del contacto
const tt = v => { const m = /^e(\d+)([+-][\d.]+)?$/.exec(String(v)); return m ? E(+m[1], m[2] ? parseFloat(m[2]) : 0) : +v; };

// alargador pelado: del tablero al charco
const VIEJO = [V(-3.12, 0.95, -0.72), V(-3.05, 0.3, -0.62), V(-2.9, 0.06, -0.3), V(-2.4, 0.05, 0.35), V(-1.85, 0.05, 0.85), V(-1.35, 0.05, 1.2), SOCK.clone().setY(0.06)];
// alargador nuevo, elevado en soportes por detrás del charco
const SOPORTES = [V(-2.45, 0, -0.25), V(-1.25, 0, -0.1), V(-0.05, 0, 0.05)];
const NUEVO = [V(-3.12, 0.95, -0.72), V(-2.95, 0.62, -0.45), SOPORTES[0].clone().setY(0.62), V(-1.85, 0.55, -0.17), SOPORTES[1].clone().setY(0.62), V(-0.65, 0.55, -0.03), SOPORTES[2].clone().setY(0.62), V(0.3, 0.62, 0.35), SALIDA];

// ---------- elementos extra ----------
function armar(scene, cam) {
  const X = {}; const g = new THREE.Group(); scene.add(g); scene.add(cam);
  X.act = scene.children.filter(c => c.userData && c.userData.brazoD);   // pedro, ana, luis (orden de `actores`)

  // barro y charcos
  const barro = new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 1 });
  for (const [x, z, r] of [[-1.3, 1.1, 1.55], [0.6, 1.6, 0.9], [-2.6, 0.2, 0.8], [1.8, 0.9, 0.7]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), barro); m.rotation.x = -Math.PI / 2; m.scale.y = 0.7; m.position.set(x, 0.052, z); m.receiveShadow = true; g.add(m);
  }
  const agua = new THREE.MeshStandardMaterial({ color: '#56788f', roughness: 0.08, metalness: 0.35 });
  const ch = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), agua); ch.rotation.x = -Math.PI / 2; ch.scale.y = 0.62; ch.position.copy(CHARCO); ch.receiveShadow = true; g.add(ch);
  const ch2 = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), agua); ch2.rotation.x = -Math.PI / 2; ch2.scale.y = 0.6; ch2.position.set(-2.3, 0.055, 0.45); g.add(ch2);

  // betonera (trompo naranjo sobre bastidor con ruedas)
  const bet = new THREE.Group(); bet.position.copy(BET); bet.rotation.y = -0.5; g.add(bet);
  for (const [x, z] of [[-0.45, -0.35], [-0.45, 0.35], [0.45, -0.35], [0.45, 0.35]]) bet.add(caja(0.07, 0.75, 0.07, '#3a414d', x, 0.37, z));
  bet.add(caja(1.0, 0.08, 0.8, '#3a414d', 0, 0.72, 0));
  for (const z of [-0.45, 0.45]) { const r = cil(0.22, 0.1, '#1a1a1a', -0.55, 0.22, z); r.rotation.x = Math.PI / 2; bet.add(r); }
  const motor = caja(0.42, 0.34, 0.36, '#2f7a4a', -0.05, 0.92, 0.42); bet.add(motor);
  const trompo = new THREE.Group(); trompo.position.set(0.05, 1.35, 0); trompo.rotation.z = 0.55; bet.add(trompo);
  const tambor = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.18, -0.55), new THREE.Vector2(0.48, -0.35), new THREE.Vector2(0.52, 0.0), new THREE.Vector2(0.42, 0.3), new THREE.Vector2(0.24, 0.58), new THREE.Vector2(0.24, 0.62)], 32), mat('#F2A33A', 0.4, { side: THREE.DoubleSide }));
  tambor.castShadow = true; trompo.add(tambor);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const f = caja(0.05, 0.5, 0.05, '#c9651e', Math.cos(a) * 0.49, -0.12, Math.sin(a) * 0.49); f.rotation.y = -a; trompo.add(f); }
  X.trompo = trompo;
  X.bet = bet;
  const lBet = pastilla3d('BETONERA', '#FFC53D', '#0D1117', 1.3); lBet.position.set(BET.x, 2.45, BET.z); g.add(lBet); X.lBet = lBet;

  // tablero eléctrico en un poste
  const tab = new THREE.Group(); tab.position.copy(TAB); g.add(tab);
  tab.add(caja(0.12, 1.9, 0.12, '#6b5a45', 0, 0.95, -0.2));
  tab.add(caja(0.75, 0.9, 0.28, '#c9ccd2', 0, 1.35, 0));
  tab.add(caja(0.66, 0.08, 0.32, '#FFC53D', 0, 1.82, 0));
  const tRayo = lienzo(128, 128, (c) => { c.fillStyle = '#FFC53D'; c.beginPath(); c.moveTo(64, 8); c.lineTo(118, 112); c.lineTo(10, 112); c.closePath(); c.fill(); c.fillStyle = '#0D1117'; c.font = '900 70px Outfit'; c.textAlign = 'center'; c.fillText('!', 64, 100); });
  const rayo = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: tRayo, transparent: true })); rayo.position.set(-0.16, 1.55, 0.145); tab.add(rayo);
  X.luz = bola(0.06, '#25D366', 0.2, 1.62, 0.15); X.luz.material.emissive = new THREE.Color('#25D366'); tab.add(X.luz);
  const palanca = new THREE.Group(); palanca.position.set(0.17, 1.3, 0.16); tab.add(palanca);
  const pl = caja(0.07, 0.3, 0.07, '#E5484D', 0, 0.15, 0); palanca.add(pl); palanca.add(bola(0.06, '#0D1117', 0, 0.3, 0));
  X.palanca = palanca;
  // candado
  const cand = new THREE.Group(); cand.position.set(0.17, 1.02, 0.22); tab.add(cand);
  cand.add(caja(0.2, 0.17, 0.08, '#E5484D', 0, 0, 0));
  const arco = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 16, Math.PI), mat('#c9ccd2', 0.3, { metalness: 0.6 })); arco.position.y = 0.08; cand.add(arco);
  X.cand = cand;
  X.lTab = pastilla3d('TABLERO', '#1FA9E8', '#fff', 1.2); X.lTab.position.set(TAB.x, 2.35, TAB.z); g.add(X.lTab);

  // alargador pelado (naranjo) con tramos de cobre a la vista y uniones con cinta
  X.viejoG = new THREE.Group(); g.add(X.viejoG);
  const curva = new THREE.CatmullRomCurve3(VIEJO);
  const viejo = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.035, 8, false), mat('#F2A33A', 0.55)); viejo.castShadow = true; X.viejoG.add(viejo);
  const tramo = (k0, k1, color, r, extra = {}) => {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(curva.getPoint(k0 + (k1 - k0) * i / 8));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, r, 8, false), mat(color, 0.3, extra)); X.viejoG.add(m); return m;
  };
  for (const [a, b] of [[0.55, 0.6], [0.8, 0.86]]) tramo(a, b, '#d98b4a', 0.042, { metalness: 0.8, emissive: new THREE.Color('#6b3510'), emissiveIntensity: 0.3 });   // cobre
  for (const [a, b] of [[0.38, 0.43], [0.68, 0.72]]) tramo(a, b, '#111', 0.05);   // cinta aislante
  const hembra = caja(0.22, 0.12, 0.15, '#F2A33A', SOCK.x, SOCK.y, SOCK.z); X.viejoG.add(hembra);
  X.lPelado = pastilla3d('CABLE PELADO', '#E5484D', '#fff', 1.5); g.add(X.lPelado);
  X.lCinta = pastilla3d('UNIONES CON CINTA', '#E5484D', '#fff', 1.7); g.add(X.lCinta);
  X.curva = curva;

  // cable de la betonera (negro) hasta la mano de Pedro y su enchufe macho
  X.cBet = cable(g, '#1a1a1a', 0.03);
  X.macho = caja(0.16, 0.1, 0.12, '#222', 0, 0, 0); g.add(X.macho);

  // alargador nuevo sobre soportes
  X.soportes = SOPORTES.map(p => {
    const s = new THREE.Group(); s.position.copy(p); g.add(s);
    s.add(cil(0.025, 0.66, '#FFC53D', 0, 0.33, 0, 10));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const pa = caja(0.04, 0.03, 0.3, '#3a414d', Math.sin(a) * 0.12, 0.02, Math.cos(a) * 0.12); pa.rotation.y = a; s.add(pa); }
    const gancho = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), mat('#FFC53D')); gancho.position.y = 0.63; gancho.rotation.z = Math.PI; s.add(gancho);
    return s;
  });
  const nuevo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(NUEVO), 80, 0.038, 8, false), mat('#1FA9E8', 0.45)); nuevo.castShadow = true; g.add(nuevo);
  X.nuevo = nuevo; X.nuevoN = nuevo.geometry.index.count;
  X.lNuevo = pastilla3d('CABLE SANO Y ELEVADO', '#25D366', '#0D1117', 1.9); g.add(X.lNuevo);

  // cinta de peligro alrededor del charco
  const tCinta = lienzo(512, 32, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#E5484D'; c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, h); c.lineTo(i * 32 - 16, h); c.fill(); } });
  tCinta.wrapS = THREE.RepeatWrapping;
  X.cinta = new THREE.Group(); X.cinta.position.copy(CHARCO).setY(0); g.add(X.cinta);
  const esq = [[-1.45, -0.95], [1.35, -0.95], [1.35, 0.95], [-1.45, 0.95]];
  esq.forEach(([x, z]) => { X.cinta.add(cil(0.035, 0.9, '#FFC53D', x, 0.45, z, 10)); X.cinta.add(cil(0.12, 0.05, '#222', x, 0.025, z, 12)); });
  esq.forEach(([x, z], i) => {
    const [x2, z2] = esq[(i + 1) % 4]; const l = Math.hypot(x2 - x, z2 - z);
    const tx = tCinta.clone(); tx.repeat.set(l * 2, 1); tx.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.1), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.6 }));
    b.position.set((x + x2) / 2, 0.8, (z + z2) / 2); b.rotation.y = -Math.atan2(z2 - z, x2 - x); X.cinta.add(b);
  });

  // chispas en el enchufe
  X.chispas = [];
  for (let i = 0; i < 10; i++) { const s = bola(0.035, '#fff6a0', 0, 0, 0); s.material.emissive = new THREE.Color('#FFC53D'); s.material.emissiveIntensity = 2; s.castShadow = false; g.add(s); X.chispas.push(s); }
  X.luzChispa = new THREE.PointLight('#ffe27a', 0, 5); g.add(X.luzChispa);

  // tarro de basura con X roja (para el alargador dañado)
  const tarro = new THREE.Group(); tarro.position.copy(TARRO); g.add(tarro); X.tarro = tarro;
  tarro.add(cil(0.34, 0.8, '#5b6578', 0, 0.4, 0, 24));
  const rollo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), mat('#F2A33A')); rollo.rotation.x = Math.PI / 2; rollo.position.y = 0.84; tarro.add(rollo); X.rollo = rollo;
  X.cruz = etiqueta(lienzo(256, 256, (c) => {
    c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 64; c.beginPath(); c.moveTo(50, 50); c.lineTo(206, 206); c.moveTo(206, 50); c.lineTo(50, 206); c.stroke();
    c.strokeStyle = '#E5484D'; c.lineWidth = 40; c.stroke();
  }), 0.8, 0.8); X.cruz.position.set(TARRO.x, 1.55, TARRO.z); g.add(X.cruz);

  // letrero MUTUALIDAD / ISL
  const tMut = lienzo(512, 400, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#25D366'; c.fillRect(206, 24, 100, 200); c.fillRect(156, 74, 200, 100);
    c.fillStyle = '#0D1117'; c.font = '900 72px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MUTUALIDAD', w / 2, 290, w - 30); c.fillText('/ ISL', w / 2, 360);
  });
  const mut = new THREE.Group(); mut.position.set(-4.4, 0, 0.6); mut.rotation.y = 0.5; g.add(mut);
  mut.add(caja(0.08, 1.7, 0.08, '#555', 0, 0.85, 0));
  const pm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.98, 0.06), [mat('#fff'), mat('#fff'), mat('#fff'), mat('#fff'), new THREE.MeshStandardMaterial({ map: tMut, roughness: 0.5 }), mat('#fff')]);
  pm.position.y = 2.1; pm.castShadow = true; mut.add(pm); X.mut = mut;

  // ---- elementos de pantalla ----
  X.flash = etiqueta(lienzo(64, 64, (c) => { c.fillStyle = '#fffbe6'; c.fillRect(0, 0, 64, 64); }), 1, 1); enPantalla(X.flash, 540, 960, 1300); X.flash.userData.base[1] = X.flash.userData.base[0] * 2; X.flash.renderOrder = 30; cam.add(X.flash);
  X.tres = pastilla3d('3 COSAS · DE INMEDIATO', '#FFC53D', '#0D1117', 1); enPantalla(X.tres, 540, 480, 760); cam.add(X.tres);
  X.tTel = lienzo(520, 900, () => {}); X.tel = etiqueta(X.tTel, 1, 900 / 520); enPantalla(X.tel, 850, 790, 280); cam.add(X.tel);
  X.telK = -1;
  return X;
}

function dibujarTel(X, t) {
  const c = X.tTel.userData.cv.getContext('2d'), w = 520, h = 900;
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,.35)'; redondo(c, 14, 22, w - 24, h - 26, 60); c.fill();
  c.fillStyle = '#0D1117'; redondo(c, 8, 8, w - 24, h - 26, 60); c.fill();
  c.fillStyle = '#1b2a4a'; redondo(c, 30, 30, w - 68, h - 70, 44); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const pts = '.'.repeat(1 + Math.floor(t * 3) % 3);
  c.font = '700 40px Manrope, sans-serif'; c.fillText('Llamando' + pts, w / 2 - 4, 110);
  const r = 90 + 14 * Math.sin(t * 8);
  c.fillStyle = 'rgba(37,211,102,.25)'; c.beginPath(); c.arc(w / 2 - 4, 330, r + 30, 0, 7); c.fill();
  c.fillStyle = '#25D366'; c.beginPath(); c.arc(w / 2 - 4, 330, 90, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.fillRect(w / 2 - 4 - 18, 270, 36, 120); c.fillRect(w / 2 - 4 - 60, 312, 120, 36);
  c.font = '900 54px Outfit, sans-serif'; c.fillText('MUTUALIDAD', w / 2 - 4, 520); c.fillText('O ISL', w / 2 - 4, 585);
  c.fillStyle = '#E5484D'; c.beginPath(); c.arc(w / 2 - 4, 750, 56, 0, 7); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2 - 34, 750); c.lineTo(w / 2 + 26, 750); c.stroke();
  X.tTel.needsUpdate = true;
}

const wp = new THREE.Vector3();
const mano = a => { a.userData.brazoD.children[1].getWorldPosition(wp); return wp.clone(); };
const azar = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function actualizar(X, t, scene) {
  scene.updateMatrixWorld();
  const [pedro] = X.act;
  const tc = tt(CONTACTO), tCorte = palabra(3, 'energ', -0.1);
  const tCambio = palabra(5, 'cambiar', -0.2), tNuevo = palabra(5, 'mantener', -0.4);

  // cable de la betonera: en la mano de Pedro hasta el cambio de alargador; después queda conectado al nuevo
  const enUso = t < tCambio;
  X.cBet.m.visible = enUso; X.macho.visible = enUso;
  if (enUso) {
    let p = mano(pedro); p.y -= 0.06;
    if (t > E(3, 1.2)) p = SOCK.clone().add(V(0.25, 0, 0.05));   // Pedro lo soltó al lado del enchufe
    const mid = SALIDA.clone().lerp(p, 0.5); mid.y = Math.min(SALIDA.y, p.y) * 0.3 + 0.06;
    X.cBet.set([SALIDA, SALIDA.clone().add(V(-0.08, -0.35, 0.1)), mid, p.clone().add(V(0.12, -0.05, 0)), p], 30);
    X.macho.position.copy(p); X.macho.lookAt(SOCK.x, p.y, SOCK.z);
  }

  // destello y chispas (desde el destello hasta que Ana corta la energía)
  const kf = t >= tc && t < tc + 0.5 ? (1 - seg(t, tc, tc + 0.5)) : 0;
  escala(X.flash, kf > 0 ? 1 : 0); X.flash.material.opacity = 0.92 * kf;
  const chispa = t >= tc - 0.1 && t < tCorte;
  X.chispas.forEach((s, i) => {
    s.visible = chispa; if (!chispa) return;
    const f = (t * 3 + azar(i)) % 1, a = azar(i + 7) * 6.28 + Math.floor(t * 3 + azar(i)) * 2.1;
    s.position.set(SOCK.x + Math.cos(a) * f * 0.5, SOCK.y + 0.05 + Math.sin(f * Math.PI) * 0.45, SOCK.z + Math.sin(a) * f * 0.5);
    s.scale.setScalar(1 - f * 0.7);
  });
  X.luzChispa.position.copy(SOCK).setY(0.4); X.luzChispa.intensity = chispa ? 6 + 5 * Math.sin(t * 40) + kf * 30 : 0;

  // tablero: palanca abajo y candado al cortar; vuelve a subir con el alargador nuevo
  const tVuelve = tNuevo + 1.6;
  const kp = Math.min(eio(seg(t, tCorte, tCorte + 0.35)), 1 - eio(seg(t, tVuelve, tVuelve + 0.35)));
  X.palanca.rotation.x = kp * 2.6;
  const on = kp < 0.5;
  X.luz.material.color.set(on ? '#25D366' : '#4a4f58'); X.luz.material.emissive.set(on ? '#25D366' : '#000'); X.luz.material.emissiveIntensity = on ? 0.9 : 0;
  X.cand.scale.setScalar(Math.max(1e-4, pop(t, tCorte + 0.3, tVuelve - 0.1)));
  escala(X.lTab, pop(t, E(3, 0.1), E(4)));

  // etiquetas del alargador pelado
  X.curva.getPoint(0.57, wp); X.lPelado.position.copy(wp).setY(0.75); escala(X.lPelado, pop(t, E(1, 1.0), tc - 0.05));
  X.curva.getPoint(0.4, wp); X.lCinta.position.copy(wp).setY(0.75); escala(X.lCinta, pop(t, E(1, 1.6), tc - 0.05));
  escala(X.lBet, pop(t, E(0, 2.2), E(1, 1.0)));

  // cinta de peligro: aparece en el paso 1 y se va cuando se cambia el alargador
  const kc = Math.max(1e-4, Math.min(eo(seg(t, E(2, 0.4), E(2, 0.9))), 1 - eo(seg(t, tCambio, tCambio + 0.4))));
  X.cinta.scale.set(1, kc, 1); X.cinta.visible = kc > 0.01;

  // alargador viejo: se va al tarro; el nuevo crece sobre los soportes
  const kv = seg(t, tCambio, tCambio + 0.6);
  X.viejoG.visible = kv < 1; X.viejoG.scale.set(1, 1 - kv, 1);
  X.rollo.visible = t > tCambio + 0.4;
  X.tarro.scale.setScalar(Math.max(1e-4, Math.min(eo(seg(t, E(5, 0.1), E(5, 0.5))), 1 - eo(seg(t, E(7, 0.3), E(7, 0.8))))));
  escala(X.cruz, pop(t, tCambio + 0.4, E(6, 0.4)));
  const kn = eo(seg(t, tNuevo - 0.3, tNuevo + 1.2));
  X.soportes.forEach((s, i) => { s.scale.set(1, Math.max(1e-4, eo(seg(t, tNuevo - 0.9 + i * 0.15, tNuevo - 0.4 + i * 0.15))), 1); });
  X.nuevo.visible = kn > 0; X.nuevo.geometry.setDrawRange(0, Math.floor(X.nuevoN * kn / 3) * 3);
  X.nuevo.position.y = 0;
  X.lNuevo.position.set(SOPORTES[1].x, 1.25, SOPORTES[1].z); escala(X.lNuevo, pop(t, tNuevo + 0.9, E(6, 0.5)));

  // betonera: gira mientras tiene energía (antes del corte, como si estuviera por partir no gira) y con el cable nuevo
  const giro = t > tVuelve + 0.2 ? (t - tVuelve - 0.2) * 3.2 : 0;
  X.trompo.rotation.y = giro;

  // letrero MUTUALIDAD / ISL y teléfono
  X.mut.scale.setScalar(Math.max(pop(t, E(4, 0.1), E(5) - 0.05), 1e-4));
  escala(X.tres, pop(t, E(2, 0.05), E(5) - 0.05));
  const vt = pop(t, E(4, 0.15), E(5) - 0.05); escala(X.tel, vt);
  if (vt > 0) dibujarTel(X, t);
  scene.updateMatrixWorld();
}

// inclinación vertical de la cámara (positivo = la escena baja en el cuadro)
function inclinar(t) {
  if (t < E(1)) return 0.065;
  if (t < E(2)) return 0.06;
  if (t < E(5)) return 0.06;
  if (t < E(6)) return -0.03;
  if (t < E(7)) return -0.08;
  return 0.05;
}

// ---------- enganche con el motor (sin modificarlo) ----------
let ESCENA = null, X = null, T = 0;
const addOrig = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...o) { if (this.isScene && !ESCENA) { ESCENA = this; this.onBeforeRender = antesDeRender; } return addOrig.apply(this, o); };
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

export default {
  escenario: 'obra',
  actores: {
    pedro: { tipo: 'inseguro', pos: [-0.2, 1.55], rot: -0.6 },      // polera roja, sin casco
    ana: { tipo: 'seguro', pos: [-7, -0.35], rot: 0.6 },          // entra en la escena 1 (fuera del gancho)            // chaleco reflectante azul, casco blanco
    luis: { tipo: 'jefe', pos: [6.5, 3.0], rot: -1.2 },             // jefe de obra, llega a ayudar
  },
  objetos: {},
  pasos: [
    // la valla de adelante tapa el charco: se corre a un costado
    { t: -1, o: 'valla', hacer: 'mover', hacia: [3.4, 0, 2.6], rot: 1.2, dur: 0.01 },
    // e0 gancho: Pedro con el enchufe de la betonera, mira el alargador con cara de preocupación
    { t: 'e0+0.3', a: 'pedro', hacer: 'apuntar', dur: 1.6 },
    { t: 'e0+1.6', a: 'pedro', hacer: 'alerta', dur: 2.2 },
    { t: 'e0+3.9', a: 'pedro', hacer: 'apuntar', dur: 1.6 },
    // e1 se acerca al enchufe en el charco; Ana levanta la mano al fondo; destello justo antes del contacto
    { t: 'e1+0.3', a: 'pedro', hacer: 'caminar', hacia: [-0.45, 1.6], dur: 0.7, mirar: -1.3 },
    { t: 'e1+1.2', a: 'pedro', hacer: 'agacharse', dur: 2.3 },
    { t: 'e1+1.4', a: 'pedro', hacer: 'apuntar', dur: 1.9 },
    { t: 'e1-0.05', a: 'ana', hacer: 'caminar', hacia: [-1.9, -0.35], dur: 0.01, mirar: 0.6 },
    { t: 'e1+1.0', a: 'ana', hacer: 'apuntar', dur: 2.4, mirarA: 'pedro' },
    { t: CONTACTO, a: 'pedro', hacer: 'tambalear', dur: 2.6, marca: 'peligro' },
    // e2 paso 1: Ana se detiene a distancia y no lo toca; cinta de peligro alrededor del charco
    { t: 'e2', a: 'ana', hacer: 'caminar', hacia: [-2.25, 1.85], dur: 0.8 },
    { t: 'e2+0.9', a: 'ana', hacer: 'apuntar', dur: 4.6, mirarA: 'pedro', marca: 'ok' },
    { t: 'e2', a: 'pedro', hacer: 'tambalear', dur: 5.6 },
    // e3 paso 2: Ana corta la energía en el tablero (candado)
    { t: 'e3-0.1', a: 'ana', hacer: 'caminar', hacia: [-3.95, -0.35], dur: 0.7, mirar: Math.PI - 0.6 },
    { t: 'e3-0.1', a: 'pedro', hacer: 'tambalear', dur: 1.3 },
    { t: 'e3+0.6', a: 'ana', hacer: 'apuntar', dur: 1.3 },
    // e4 paso 3: Ana pide ayuda por teléfono; Pedro sale del charco y llega Luis corriendo
    { t: 'e4', a: 'ana', hacer: 'caminar', hacia: [-2.8, 0.7], dur: 0.9, mirar: 0.5 },
    { t: 'e4+0.5', a: 'ana', hacer: 'apuntar', dur: 2.4, mirarA: 'luis' },
    { t: 'e4+0.1', a: 'pedro', hacer: 'caminar', hacia: [-1.3, 2.35], dur: 1.2, mirar: -0.6 },
    { t: 'e4', a: 'luis', hacer: 'correr', hacia: [-0.45, 2.75], dur: 1.6, mirar: -1.2 },
    { t: 'e4+1.7', a: 'luis', hacer: 'apuntar', dur: 1.5, mirarA: 'pedro' },
    // e5 prevenir: Ana revisa el cable, lo cambia por uno sano y elevado; la betonera parte
    { t: 'e5', a: 'ana', hacer: 'caminar', hacia: [-2.55, 0.55], dur: 0.9, mirar: 2.4 },
    { t: 'e5+1.0', a: 'ana', hacer: 'agacharse', dur: 2.0, marca: 'ok' },
    { t: 'e5', a: 'luis', hacer: 'caminar', hacia: [1.9, 1.3], dur: 1.2, mirar: -0.8 },
    { t: 'e5', a: 'pedro', hacer: 'caminar', hacia: [0.7, 0.95], dur: 1.4, mirar: -0.9 },
        { t: 'e5+4.6', a: 'ana', hacer: 'girar', rot: 0.5, dur: 0.5 },
    { t: 'e5+5.0', a: 'ana', hacer: 'feliz', dur: 1.5 },
    // e6 ley: todo en calma
    { t: 'e6+0.3', a: 'pedro', hacer: 'girar', rot: 0, dur: 0.6 },
    { t: 'e6+0.6', a: 'ana', hacer: 'saludo', dur: 2.6 },
    // e7 cierre
    { t: 'e7+0.2', a: 'ana', hacer: 'feliz', dur: 30 },
    { t: 'e7+0.4', a: 'pedro', hacer: 'feliz', dur: 30 },
    { t: 'e7+0.4', a: 'luis', hacer: 'saludo', dur: 30 },
  ],
  camara: [
    { t: 0, plano: 'medio', a: 'pedro', ang: 0.35 },
    { t: 'e0+2.5', plano: 'cerca', a: 'pedro', ang: 0.05, dur: 3.0 },
    { t: 'e1', plano: 'general', mirar: [-1.0, 0, 0.6], ang: 0.25, dur: 0.6 },
    { t: 'e1+1.8', plano: 'cerca', mirar: [-0.8, 0, 1.3], ang: -0.75, dur: 0.8 },
    { t: 'e2', plano: 'medio', mirar: [-1.35, 0, 1.6], ang: 0.05, dur: 0.6 },
    { t: 'e3', plano: 'medio', mirar: [-3.4, 0, -0.5], ang: 0.3, dur: 0.6 },
    { t: 'e4', plano: 'medio', mirar: [-2.3, 0, 1.6], ang: -0.25, dur: 0.6 },
    { t: 'e5', plano: 'medio', mirar: [-1.6, 0, 0.3], ang: 0.35, dur: 0.6 },
    { t: 'e6', plano: 'alto', mirar: [-1.0, 0, 0.6], ang: 0.2, orbita: 0.05 },
    { t: 'e7', plano: 'general', mirar: [-0.8, 0, 0.6], orbita: 0.05 },
  ],
};
