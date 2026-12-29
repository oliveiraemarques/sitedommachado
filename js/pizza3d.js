// Pizza em 3D da capa. Usa as fotos de img/3d (um sabor por vez) e o relevo de cada foto.
// Se o aparelho não tiver 3D ou pedir menos movimento, o site mostra a pizza de fotos (js/site.js).
import * as T from "./three/three.module.min.js";
import { RoomEnvironment } from "./three/RoomEnvironment.js";

const $ = q => document.querySelector(q), raiz = document.documentElement;
const arq = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
// Recortes de cada foto (848 x 834): [raio em pixels, oito fatias [x, y, ângulo] só com cobertura, sem borda]
const RECORTES = {
  "file-ao-alho": [600, [[48, 423, 13], [28, 534, 300], [610, 16, 159], [676, 254, 114], [601, 755, 194], [99, 11, 77], [684, 644, 244], [152, 11, 30]]],
  "costela-desfiada": [350, [[398, 422, 20], [398, 422, 65], [398, 422, 110], [398, 422, 155], [398, 422, 200], [398, 422, 245], [398, 422, 290], [398, 422, 335]]],
  "pepperoni-tradicional": [600, [[741, 745, 234], [331, 353, 355], [139, 27, 54], [332, 518, 272], [631, 309, 92], [173, 823, 334], [844, 49, 160], [644, 486, 164]]],
  "dom-supreme-carne": [610, [[807, 221, 161], [403, 300, 90], [322, 781, 342], [835, 554, 248], [303, 10, 24], [814, 807, 216], [196, 735, 295], [837, 162, 111]]],
  "chocobranco-com-morango": [500, [[384, 630, 328], [400, 432, 284], [835, 9, 153], [415, 105, 16], [775, 654, 180], [406, 38, 77], [813, 236, 108], [840, 528, 222]]],
  "parmegiana-de-file": [600, [[618, 824, 253], [841, 104, 114], [336, 3, 26], [307, 826, 338], [323, 306, 77], [266, 531, 304], [771, 119, 166], [825, 523, 248]]],
  "calabresa-com-cebola": [610, [[785, 630, 212], [179, 544, 293], [321, 8, 29], [837, 165, 113], [274, 739, 348], [745, 36, 160], [179, 210, 66], [709, 587, 262]]],
  "moda-dom-machado": [540, [[745, 196, 169], [783, 4, 104], [361, 520, 346], [268, 119, 66], [690, 468, 266], [254, 551, 293], [264, 16, 23], [834, 590, 220]]]
};
const G = Math.PI / 180, A = 21.9 * G, mistura = T.MathUtils.lerp, prende = T.MathUtils.clamp;
const passo = (a, b, x) => { const t = prende((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const acaso = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(4242);
const onda = (x, z) => Math.sin(x * 9 + z * 5) * .5 + Math.sin(x * 21 - z * 17) * .3 + Math.sin(x * 37 + z * 41) * .2;

async function iniciar() {
  const tela = $("#tela3d"), palco = $(".palco"), capa = $(".capa"), rotulos = [...document.querySelectorAll(".camadas li")];
  const R = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: "high-performance" });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.08;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60);
  const pm = new T.PMREMGenerator(R); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .45;
  const sol = new T.DirectionalLight("#fff1dc", 2.15); sol.position.set(-3, 5.5, 2.2); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 1, far: 13 }); cena.add(sol);

  // ---------- Texturas ----------
  const carrega = u => new T.TextureLoader().loadAsync(u);
  const nomes = DOM.fatias.map(arq);
  const leitor = document.createElement("canvas"); leitor.width = 212; leitor.height = 208; const lx = leitor.getContext("2d", { willReadFrequently: true });
  const max = Math.min(8, R.capabilities.getMaxAnisotropy()), sabores = [];
  // Cada sabor é carregado uma vez: foto, relevo e a leitura do relevo
  const sabor = i => sabores[i] ||= Promise.all([carrega(`img/3d/${nomes[i]}.jpg`), carrega(`img/3d/${nomes[i]}-relevo.jpg`)]).then(([foto, rel]) => {
    foto.colorSpace = T.SRGBColorSpace; foto.anisotropy = max; lx.drawImage(rel.image, 0, 0, 212, 208);
    const [raio, cortes] = RECORTES[nomes[i]]; return { foto, rel, raio, cortes, d: lx.getImageData(0, 0, 212, 208).data };
  });
  const primeiro = await sabor(window.domCapa.sel());
  const bordas = await Promise.all([0, 1, 3].map(async i => { const t = await carrega(`img/3d/borda-${i}.jpg`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }));
  const pincel = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const borrao = (g, x, y, r, cor) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, cor); d.addColorStop(1, cor.slice(0, 7) + "00"); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); };
  // Corte da massa: miolo claro com bolhas, molho e queijo na beirada de cima
  const corte = pincel(256, 64, (g, w, h) => {
    g.fillStyle = "#f3dcae"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = acaso() > .5 ? "#fff1cf" : "#d9b67a"; g.beginPath(); g.ellipse(acaso() * w, acaso() * h, 2 + acaso() * 6, 1 + acaso() * 3, 0, 0, 7); g.fill(); }
    g.fillStyle = "#b07a42"; g.fillRect(0, h - 5, w, 5);
  });
  const beira = pincel(256, 32, (g, w, h) => {
    g.fillStyle = "#efcf86"; g.fillRect(0, 0, w, h); g.fillStyle = "#b02a10"; g.fillRect(0, h * .72, w, h);
    for (let i = 0; i < 40; i++) borrao(g, acaso() * w, acaso() * h * .7, 4 + acaso() * 9, acaso() > .5 ? "#fff0b8cc" : "#dd9a34aa");
  });
  const texQueijo = pincel(512, 512, (g, w, h) => {
    g.fillStyle = "#ffd766"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) borrao(g, acaso() * w, acaso() * h, 8 + acaso() * 34, ["#fff1bdcc", "#ffe28aaa", "#f2ac3a88"][i % 3]);
    for (let i = 0; i < 70; i++) borrao(g, acaso() * w, acaso() * h, 4 + acaso() * 15, "#a85a18bb");
  });
  const texMolho = pincel(512, 512, (g, w, h) => {
    g.fillStyle = "#b5220c"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) borrao(g, acaso() * w, acaso() * h, 6 + acaso() * 30, ["#e2492299", "#8c140699", "#f0703a77"][i % 3]);
    g.fillStyle = "#4f6b1d"; for (let i = 0; i < 90; i++) g.fillRect(acaso() * w, acaso() * h, 2 + acaso() * 5, 2);
  });
  const texMassa = pincel(512, 512, (g, w, h) => {
    g.fillStyle = "#f2d6a2"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) borrao(g, acaso() * w, acaso() * h, 6 + acaso() * 26, acaso() > .4 ? "#fff0cc88" : "#d9a45c77");
  });
  const fosco = (map, m = {}) => new T.MeshStandardMaterial({ map, roughness: .85, side: T.DoubleSide, ...m });
  const mCorte = fosco(corte), mBeira = fosco(beira, { roughness: .5 }), mMassa = fosco(texMassa);

  // ---------- Geometria: um pedaço de anel com topo em relevo ----------
  const malha = (pos, uv, idx) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const tira = (idx, a, b, c, d) => idx.push(a, b, c, b, d, c);
  const pedaco = (r0, r1, nr, na, topo, fundo, arco) => {
    const pos = [], uv = [], idx = [], P = (i, j) => { const r = mistura(r0, r1, i / nr), a = mistura(-A, A, j / na); return [r * Math.sin(a), topo(r, a), -r * Math.cos(a), r]; };
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const [x, y, z] = P(i, j); pos.push(x, y, z); arco ? uv.push(j / na, i / nr) : uv.push(.5 + x / .7656, prende(-z, 0, 1)); }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const k = i * (na + 1) + j; tira(idx, k, k + 1, k + na + 1, k + na + 2); }
    const p2 = [], u2 = [], i2 = [], parede = l => { const b = p2.length / 3; l.forEach(([x, y, z, r], k) => { p2.push(x, fundo, z, x, y, z); u2.push(r + k * .01, 0, r + k * .01, 1); if (k) tira(i2, b + k * 2 - 2, b + k * 2, b + k * 2 - 1, b + k * 2 + 1); }); };
    const R1 = [...Array(nr + 1).keys()], A1 = [...Array(na + 1).keys()];
    parede(R1.map(i => P(i, 0))); parede(R1.map(i => P(i, na))); parede(A1.map(j => P(nr, j))); parede(A1.map(j => P(0, j)));
    const b = p2.length / 3; A1.forEach(j => { for (const i of [0, nr]) { const q = P(i, j); p2.push(q[0], fundo, q[2]); u2.push(q[3], .02); } if (j) tira(i2, b + j * 2 - 2, b + j * 2 - 1, b + j * 2, b + j * 2 + 1); });
    return [malha(pos, uv, idx), malha(p2, u2, i2)];
  };
  const junta = (g, geos, mats) => geos.forEach((x, i) => { const m = new T.Mesh(x, mats[i]); m.castShadow = m.receiveShadow = true; g.add(m); });

  const pizza = new T.Group(); cena.add(pizza);
  // Põe um sabor numa fatia: ajusta o relevo e o pedaço da foto que aparece
  const vestir = (f, i, s) => {
    const [ax, ay, ga] = s.cortes[i], ux = Math.cos(ga * G), uy = Math.sin(ga * G), g = f.topo, p = g.attributes.position, u = g.attributes.uv;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), rr = Math.hypot(x, z), a = Math.atan2(x, -z), px = ax + s.raio * (-z * ux - x * uy), py = ay + s.raio * (-z * uy + x * ux);
      const alto = s.d[(prende(Math.round(py / 4), 0, 207) * 212 + prende(Math.round(px / 4), 0, 211)) * 4] / 255 - .5, dentro = A - Math.abs(a);
      p.setY(k, .092 + alto * .1 * passo(.02, .12, rr) * (1 - passo(.78, .84, rr)) * passo(0, .05, dentro) - passo(0, .035, .035 - dentro) * .012); u.setXY(k, px / 848, 1 - py / 834);
    }
    p.needsUpdate = u.needsUpdate = true; g.computeVertexNormals(); f.m.map = s.foto; f.m.bumpMap = s.rel; f.m.needsUpdate = true;
  };
  const fatias = [...Array(8)].map((_, i) => {
    const m = new T.MeshStandardMaterial({ map: primeiro.foto, bumpMap: primeiro.rel, bumpScale: 1.6, roughness: .5, envMapIntensity: .7 }), mb = new T.MeshStandardMaterial({ map: bordas[i % 3], bumpMap: bordas[i % 3], bumpScale: 2.5, roughness: .78 });
    const cob = new T.Group(), base = new T.Group(), pai = new T.Group();
    junta(cob, pedaco(.015, .85, 44, 26, () => .092, .06), [m, mBeira]);
    const bolha = i * 1.7;
    junta(base, pedaco(.8, 1, 18, 26, (r, a) => .07 + .135 * Math.pow(Math.sin(Math.PI * prende((r - .795) / .215, 0, 1)), .7) * (1 + .2 * Math.sin(a * 11 + bolha) + .1 * Math.sin(a * 27 + bolha)), 0, true), [mb, mCorte]);
    junta(base, pedaco(.015, .81, 10, 12, (r, a) => .055 + onda(r * 2, a * 3) * .006, 0), [mMassa, mCorte]);
    pai.add(base, cob); pizza.add(pai); cob.traverse(o => { o.userData.f = i; }); base.traverse(o => { o.userData.f = i; });
    const f = { pai, cob, base, m, topo: cob.children[0].geometry, sai: 0, pulo: 0, fila: null }; vestir(f, i, primeiro); return f;
  });

  // Discos de molho e queijo, que só aparecem quando a pizza se abre
  const disco = (raio, map, rug, escorre) => {
    const pos = [], uv = [], idx = [], nr = 40, na = 220;
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
      const t = i / nr, a = j / na * Math.PI * 2, lado = 1 + .025 * Math.sin(a * 5) + .02 * Math.sin(a * 11 + 1), r = raio * t * lado, x = r * Math.sin(a), z = -r * Math.cos(a);
      const pinga = escorre * passo(.9, 1, t) * Math.pow(Math.max(0, Math.sin(a * 8 + Math.sin(a * 3) * 1.6)), 3) * (.55 + .45 * Math.sin(a * 5 + 2));
      pos.push(x, .03 + onda(x * 1.4, z * 1.4) * .014 - passo(.93, 1, t) * .05 - pinga, z); uv.push(.5 + x * .55, .5 + z * .55);
    }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const k = i * (na + 1) + j; tira(idx, k, k + 1, k + na + 1, k + na + 2); }
    const m = new T.Mesh(malha(pos, uv, idx), new T.MeshStandardMaterial({ map, roughness: rug, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; pizza.add(m); return m;
  };
  const molho = disco(.83, texMolho, .32, .02), queijo = disco(.85, texQueijo, .3, .24);

  // Forma preta, como a placa da fachada
  const forma = new T.Mesh(new T.LatheGeometry([[0, -.05], [1.06, -.05], [1.11, -.01], [1.125, .03], [1.1, .034], [1.075, -.004], [1.05, -.012], [0, -.012]].map(p => new T.Vector2(...p)), 96), new T.MeshStandardMaterial({ color: "#0b0b0b", roughness: .38, metalness: .55, side: T.DoubleSide }));
  forma.receiveShadow = forma.castShadow = true; pizza.add(forma);
  const sombra = new T.Mesh(new T.PlaneGeometry(2.86, 2.86), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: pincel(256, 256, g => { const d = g.createRadialGradient(128, 128, 88, 128, 128, 127); d.addColorStop(0, "#1c120a88"); d.addColorStop(.45, "#1c120a33"); d.addColorStop(1, "#1c120a00"); g.fillStyle = d; g.fillRect(0, 0, 256, 256); }) }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.set(.05, -.1, .07); cena.add(sombra);

  // ---------- Queijo puxando ----------
  const NF = 6, SEG = 14, VOL = 7, mFio = new T.MeshStandardMaterial({ color: "#ffe39a", emissive: "#c98a2c", emissiveIntensity: .35, roughness: .35, envMapIntensity: 1.1 });
  const fios = [...Array(NF * 2)].map((_, i) => {
    const g = new T.BufferGeometry(), idx = []; g.setAttribute("position", new T.Float32BufferAttribute((SEG + 1) * VOL * 3, 3)); g.attributes.position.array = new Float32Array((SEG + 1) * VOL * 3);
    g.setAttribute("position", new T.BufferAttribute(new Float32Array((SEG + 1) * VOL * 3), 3));
    for (let a = 0; a < SEG; a++) for (let b = 0; b < VOL; b++) { const n = (b + 1) % VOL; tira(idx, a * VOL + b, a * VOL + n, (a + 1) * VOL + b, (a + 1) * VOL + n); }
    g.setIndex(idx); const m = new T.Mesh(g, mFio); m.frustumCulled = false; m.castShadow = true; pizza.add(m);
    return { m, lado: i % 2 ? 1 : -1, r: .14 + (i >> 1) / NF * .66 + acaso() * .04, dr: (acaso() - .5) * .2, g: .006 + acaso() ** 2 * .03, cai: .01 + acaso() * .07 };
  });
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), up = new T.Vector3(0, 1, 0), n1 = new T.Vector3(), n2 = new T.Vector3(), tg = new T.Vector3();
  const ponto = (f, r, lado, v) => { v.set(r * Math.sin(A * lado) * .985, .072, -r * Math.cos(A)); f.pai.updateMatrix(); return v.applyMatrix4(f.pai.matrix); };
  const puxar = sel => {
    const f = fatias[sel], forca = f.sai;
    for (const x of fios) {
      x.m.visible = forca > .04 && entrada >= 1 && !fatias[(sel + x.lado + 8) % 8].pulo; if (!x.m.visible) continue;
      ponto(f, x.r, x.lado, va); ponto(fatias[(sel + x.lado + 8) % 8], prende(x.r + .04 + x.dr, .05, .8), -x.lado, vb); tg.subVectors(vb, va);
      const comp = tg.length(); tg.normalize(); n1.crossVectors(tg, up).normalize(); n2.crossVectors(n1, tg);
      const arr = x.m.geometry.attributes.position.array;
      for (let a = 0; a <= SEG; a++) {
        const t = a / SEG, meio = Math.sin(Math.PI * t), g = x.g * (.5 + 1.5 * Math.pow(1 - meio, 4)) * Math.min(1, forca * 4); vc.lerpVectors(va, vb, t); vc.y -= meio * x.cai * comp * 1.6;
        for (let b = 0; b < VOL; b++) { const w = b / VOL * Math.PI * 2, c = Math.cos(w) * g, s = Math.sin(w) * g, k = (a * VOL + b) * 3; arr[k] = vc.x + n1.x * c + n2.x * s; arr[k + 1] = vc.y + n1.y * c + n2.y * s; arr[k + 2] = vc.z + n1.z * c + n2.z * s; }
      }
      x.m.geometry.attributes.position.needsUpdate = true; x.m.geometry.computeVertexNormals();
    }
  };

  // ---------- Medidas e enquadramento ----------
  let nivel = 0, lento = 16, conta60 = 0, ultimo = 0;
  let W = 1, H = 1, largo = true, q0 = {}, q1 = {}, vao = .5, alvoAng = 0, ang = 0, livre = null, sel = 0, p = 0, pa = 0, frente = 0, mx = 0, my = 0, sx = 0, sy = 0, entrada = 0;
  const cabe = (px, diam) => diam / (px / H * 2 * Math.tan(15 * G)); // distância para um diâmetro ocupar px na tela
  const medir = () => {
    W = palco.clientWidth; H = palco.clientHeight; largo = W > 800;
    R.setPixelRatio(Math.min(devicePixelRatio, [largo ? 2 : 1.75, 1.1, .85][nivel])); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    if (largo) {
      const d = Math.min(W * .52, H * 1.02); q0 = { el: 50, d: cabe(d, 2.35), cx: Math.max(.5 + d / W * .33, .705), cy: .5 };
      vao = .52; q1 = { el: 15, d: Math.max(cabe(H * .78, 2.35 * .26 + vao * 3), cabe(W * .5, 2.35)), cx: .69, cy: .58 };
    } else {
      const b = palco.getBoundingClientRect().top, y0 = $(".capa .sub").getBoundingClientRect().bottom - b, y1 = $("#ficha").getBoundingClientRect().top - b, alt = Math.max(180, y1 - y0);
      q0 = { el: 50, d: cabe(Math.min(W * 1.06, alt * 1.22), 2.35), cx: .5, cy: (y0 + y1) / 2 / H - .01 };
      const d = cabe(W * .72, 2.35); vao = (H * .205) / (H / (d * 2 * Math.tan(15 * G))) / Math.cos(15 * G); q1 = { el: 15, d, cx: .5, cy: .605 };
    }
    rolar();
  };
  const rolar = () => { const b = capa.getBoundingClientRect(); p = prende((72 - b.top) / (b.height - H), 0, 1); pedir(); };

  // ---------- Quadro ----------
  let antes = 0, rodando = false, visivel = true;
  const pedir = () => { if (!rodando && visivel && !document.hidden) { rodando = true; antes = ultimo = performance.now(); requestAnimationFrame(quadro); } };
  const vai = (a, b, k, dt) => mistura(a, b, 1 - Math.exp(-k * dt));
  function quadro(agora) {
    if (!visivel || document.hidden) { rodando = false; return; }
    const real = Math.max(0, (agora - antes) / 1000), dt = Math.min(.12, real), t = agora / 1000; antes = agora;
    pa = vai(pa, p, 9, dt); entrada = pa > .03 ? 1 : Math.min(1, entrada + Math.min(.3, real) / 1.4); sx = vai(sx, mx, 4, dt); sy = vai(sy, my, 4, dt); if (!livre) ang = vai(ang, alvoAng, 6, dt);
    const abre = passo(.12, .42, pa) * (1 - passo(.72, .92, pa)), conta = passo(.1, .4, pa), cima = passo(.74, 1, pa), heroi = 1 - passo(.04, .14, pa);
    const el = mistura(mistura(q0.el, q1.el, conta), 84, cima) * G, d = mistura(mistura(q0.d, q1.d, conta), q0.d * (largo ? .78 : .7), cima), cx = mistura(mistura(q0.cx, q1.cx, conta), .5, cima), cy = mistura(mistura(q0.cy, q1.cy, conta), .55, cima);
    const g = vao * abre, alvoY = g * 1.5 + .05;
    cam.position.set(sx * .35, alvoY + Math.sin(el) * d, Math.cos(el) * d); cam.lookAt(0, alvoY, 0); cam.setViewOffset(W, H, (.5 - cx) * W, (.5 - cy) * H, W, H);
    pizza.rotation.set(sy * .05 * heroi + Math.sin(t * .8) * .012, -(ang * G + pa * 3.4), -sx * .05 * heroi);

    fatias.forEach((f, i) => {
      const cai = passo(0, 1, prende(entrada * 2.1 - i * .15, 0, 1)), quer = i === frente && !f.fila && !f.vira && entrada >= 1 ? heroi : 0; f.sai = vai(f.sai, quer, 5, dt); 
      if (f.fila && (f.fila.espera -= dt) <= 0 && !f.vira) { f.vira = true; f.pulo = 1; }
      f.pulo = Math.max(0, f.pulo - dt * 1.7); if (f.vira && f.fila && f.pulo < .5) { vestir(f, i, f.fila.s); f.fila = null; } if (f.pulo === 0) f.vira = false;
      const a = i * 45 * G, o = f.sai * .25 + .004, s = Math.sin(f.pulo * Math.PI) * (f.vira ? .5 : .3);
      f.pai.position.set(Math.sin(a) * o, f.sai * .3 + s + (1 - cai) * (2.4 + i * .1), -Math.cos(a) * o); f.pai.rotation.order = "YXZ"; f.pai.rotation.z = f.vira ? passo(0, 1, 1 - f.pulo) * Math.PI * 2 : 0; f.pai.rotation.y = -a; f.pai.rotation.x = f.sai * .13 + (1 - cai) * .7; f.pai.visible = cai > .001;
      f.cob.position.y = g * 3; f.cob.position.z = -abre * .035; f.cob.rotation.y = 0;
    });
    puxar(frente);
    molho.visible = queijo.visible = abre > .015; molho.position.y = g + .03; queijo.position.y = g * 2 + .045; molho.rotation.y = abre * .5; queijo.rotation.y = -abre * .4;
    sombra.material.opacity = 1 - cima * .4;
    // Rótulos seguem cada camada
    palco.style.setProperty("--heroi", heroi.toFixed(3)); palco.classList.toggle("fora", heroi < .02); palco.style.setProperty("--conta", (passo(.2, .32, pa) * (1 - passo(.72, .8, pa))).toFixed(3));
    cam.updateMatrixWorld();
    rotulos.forEach((l, k) => {
      const n = 3 - k; vc.set(-1.02, n * g + .06, 0).project(cam); const x = (vc.x + 1) / 2 * W, y = (1 - vc.y) / 2 * H, on = passo(.24 + k * .04, .32 + k * .04, pa);
      l.style.opacity = on; l.style.transform = largo ? `translate(${(on - 1) * 30}px,${y}px) translateY(-34px)` : `translateY(${y - H * (k === 3 ? .137 : .127)}px)`; if (largo) l.style.width = `${Math.max(200, x - l.parentNode.offsetLeft - 14)}px`;
    });
    R.render(cena, cam);
    // Aparelho lento: menos pontos e sem sombra projetada
    if (entrada >= 1 && nivel < 2 && (lento = lento * .9 + Math.min(200, agora - ultimo) * .1) > 26 && ++conta60 > 24) { nivel++; conta60 = 0; lento = 16; R.setPixelRatio(nivel === 1 ? 1.1 : .85); if (nivel === 2) sol.castShadow = false; }
    ultimo = agora; requestAnimationFrame(quadro);
  }

  // ---------- Toque, arraste e ligação com a ficha ----------
  const FRENTE = () => largo ? 200 : 180;
  // Trocar de sabor: a pizza gira uma fatia e todas viram, uma depois da outra
  let pedidoAtual = 0;
  const trocar = async i => {
    const lado = ((i - sel + 12) % 8) - 4 < 0 ? -1 : 1; sel = i; const n = ++pedidoAtual; apontar((frente + lado + 8) % 8);
    const s = await sabor(i); if (n !== pedidoAtual) return;
    fatias.forEach((f, k) => { const l = Math.min((k - frente + 8) % 8, (frente - k + 8) % 8); f.fila = { s, espera: l * .07 }; f.vira = false; }); pedir();
  };
  const apontar = i => { frente = i; const q = FRENTE() - i * 45; alvoAng = ang + ((q - ang) % 360 + 540) % 360 - 180; pedir(); };
  document.addEventListener("dom:fatia", e => { if (e.detail !== sel) trocar(e.detail); });
  document.addEventListener("dom:pedido", e => { if (e.detail === DOM.fatias[sel]) fatias[frente].pulo = 1; });
  const raio = new T.Raycaster(), rato = new T.Vector2();
  const acerta = e => { const b = tela.getBoundingClientRect(); rato.set((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - b.top) / H * 2); raio.setFromCamera(rato, cam); return raio.intersectObjects(fatias.map(f => f.pai), true)[0]; };
  tela.addEventListener("pointerdown", e => { if (pa < .1 && acerta(e)) { livre = { x: e.clientX, a: ang, mexeu: false }; tela.setPointerCapture(e.pointerId); } });
  tela.addEventListener("pointermove", e => {
    if (livre) { const dx = e.clientX - livre.x; if (Math.abs(dx) > 6) livre.mexeu = true; if (livre.mexeu) ang = livre.a - dx / (largo ? 3.4 : 2); }
    else if (e.pointerType === "mouse") tela.style.cursor = pa < .1 && acerta(e) ? "grab" : "";
  });
  const larga = e => {
    if (!livre) return; const l = livre; livre = null;
    if (l.mexeu) { frente = ((Math.round((FRENTE() - ang) / 45) % 8) + 8) % 8; const dx = e.clientX - l.x; if (Math.abs(dx) > 50) window.domCapa.mostrar(sel + (dx < 0 ? 1 : -1)); else apontar(frente); }
    else if (e.type === "pointerup") { const h = acerta(e); if (h) apontar(h.object.userData.f); }
  };
  tela.addEventListener("pointerup", larga); tela.addEventListener("pointercancel", larga);
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener("scroll", rolar, { passive: true }); new ResizeObserver(medir).observe(palco);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; pedir(); }).observe(palco); document.addEventListener("visibilitychange", pedir);
  document.fonts?.ready.then(medir);
  tela.addEventListener("webglcontextlost", () => raiz.classList.remove("tem3d", "pronto3d"));
  medir(); pa = p; sel = window.domCapa.sel(); apontar(0); ang = alvoAng - 150; await R.compileAsync(cena, cam); raiz.classList.add("pronto3d"); pedir(); nomes.forEach((_, i) => sabor(i));
}
if (raiz.classList.contains("tem3d")) iniciar().catch(e => { console.warn("Sem 3D, usando a pizza de fotos:", e); raiz.classList.remove("tem3d", "pronto3d"); });
