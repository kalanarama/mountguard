import * as THREE from '../vendor/three.module.min.js';

const LEBAR = 948, TINGGI = 1068, SX = 3.55, SY = 4;
const px = (x, y) => [(x / LEBAR - 0.5) * SX, (0.5 - y / TINGGI) * SY];

// Komponen di dalam jaket: kotak pada gambar (piksel), kelompok, tebal lapisan
const KOMPONEN = [
  { grup: 'otak', kotak: [384, 242, 486, 392], tebal: 0.07, jarak: 0.75 },
  { grup: 'otak', kotak: [379, 454, 502, 553], tebal: 0.06, jarak: 0.5 },
  { grup: 'pemanas', kotak: [152, 526, 309, 708], tebal: 0.04, jarak: 0.55 },
  { grup: 'pemanas', kotak: [559, 526, 718, 708], tebal: 0.04, jarak: 0.55 },
  { grup: 'kipas', kotak: [172, 744, 270, 840], tebal: 0.13, jarak: 0.6 },
  { grup: 'kipas', kotak: [594, 744, 693, 840], tebal: 0.13, jarak: 0.6 },
  { grup: 'daya', kotak: [329, 858, 527, 1012], tebal: 0.12, jarak: 0.6 },
];

// Bentuk kain: kedalaman dari peta + lengkung badan + gelombang angin
const BENTUK = /* glsl */ `
  uniform sampler2D uDalam; uniform float uWaktu, uAngin, uGelombang;
  vec2 keUv(vec2 p){ return vec2(p.x/${SX.toFixed(2)}+.5, p.y/${SY.toFixed(1)}+.5); }
  float kain(vec2 p){
    vec4 d = texture2D(uDalam, keUv(p));
    float bebas = smoothstep(1.6,-2.,p.y)*.7+.3, tepi = smoothstep(.3,1.75,abs(p.x));
    float ombak = sin(p.y*2.3-uWaktu*1.7+p.x*1.2)*.045 + sin(p.x*3.4+uWaktu*1.25+p.y*1.1)*.03 + sin(p.y*5.1+uWaktu*2.6)*.012*tepi;
    return (d.r-.502)*2.05 - .10*p.x*p.x + ombak*bebas*(.55+tepi)*uGelombang*(1.+uAngin*.9);
  }
  float punggung(vec2 p){
    vec4 d = texture2D(uDalam, keUv(p));
    return -.86 - .10*p.x*p.x - .42*d.g + sin(p.y*2.3-uWaktu*1.7+p.x)*.03*uGelombang;
  }
`;
const VERTEKS = /* glsl */ `
  ${BENTUK}
  uniform float uAngkat, uLapis, uSisi; varying vec2 vUv; varying vec3 vN, vP;
  float z(vec2 p){ return uSisi > .5 ? punggung(p) : kain(p); }
  void main(){
    vec3 p = position; vUv = keUv(p.xy); float e = .035;
    float a = z(p.xy), b = z(p.xy+vec2(e,0.)), c = z(p.xy+vec2(0.,e));
    vec3 n = normalize(vec3(-(b-a)/e, -(c-a)/e, 1.)); if(uSisi > .5) n = -n;
    p.z = a + uAngkat + uLapis;
    vec4 m = modelMatrix*vec4(p,1.); vP = m.xyz; vN = normalize(mat3(modelMatrix)*n);
    gl_Position = projectionMatrix*viewMatrix*m;
  }
`;
const CAHAYA = /* glsl */ `
  uniform vec3 uLampu; varying vec2 vUv; varying vec3 vN, vP;
  float terang(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
  // cahaya + serat kain halus supaya tetap tajam saat kamera dekat
  vec3 sinari(vec3 w, float serat){
    vec3 n = normalize(vN); float t = terang(w);
    n = normalize(n + vec3(-dFdx(t), -dFdy(t), 0.)*1.6*serat);
    vec3 l = normalize(uLampu-vP), v = normalize(cameraPosition-vP), h = normalize(l+v);
    float d = max(dot(n,l),0.), k = pow(max(dot(n,h),0.),28.), r = pow(1.-max(dot(n,v),0.),3.);
    vec2 s = vUv*vec2(420.,470.); float jauh = smoothstep(9.,4.,length(cameraPosition-vP));
    float tenun = (sin(s.x*6.283)*sin(s.y*6.283))*.035*jauh*serat;
    return w*(.62+.62*d+tenun) + vec3(.9,.95,1.)*(k*.10+r*.05);
  }
`;
const F_JAKET = /* glsl */ `
  ${CAHAYA} uniform sampler2D uDasar; uniform float uPanas; uniform vec2 uPemanas[2];
  void main(){
    vec4 c = texture2D(uDasar, vUv); if(c.a < .45) discard;
    vec3 w = sinari(c.rgb, 1.); vec2 q = (vUv-.5)*vec2(${SX.toFixed(2)},${SY.toFixed(1)});
    float g = exp(-pow(length(q-uPemanas[0]),2.)*3.2)+exp(-pow(length(q-uPemanas[1]),2.)*3.2);
    w += vec3(1.,.36,.05)*g*uPanas*.42;
    gl_FragColor = vec4(w, 1.);
  }
`;
const F_PUNGGUNG = /* glsl */ `
  ${CAHAYA} uniform sampler2D uDasar;
  void main(){ if(texture2D(uDasar, vUv).a < .45) discard; gl_FragColor = vec4(sinari(vec3(.25,.25,.275),.6), 1.); }
`;
const F_KOMPONEN = /* glsl */ `
  ${CAHAYA} uniform sampler2D uHangat, uMati; uniform float uPanas, uPutar, uGelap; uniform vec4 uKotak; uniform vec3 uPusat;
  void main(){
    vec2 p = vec2(vUv.x*${LEBAR}., (1.-vUv.y)*${TINGGI}.), t = (uKotak.xy+uKotak.zw)*.5, s = (uKotak.zw-uKotak.xy)*.5;
    vec2 q = abs(p-t)-s+7.; float tepi = length(max(q,0.))+min(max(q.x,q.y),0.)-7.;
    if(tepi > 0.) discard;
    vec2 u = vUv;
    if(uPusat.z > 0.){ vec2 r = p-uPusat.xy; if(length(r) < uPusat.z){ float a = uPutar; r = mat2(cos(a),-sin(a),sin(a),cos(a))*r; vec2 f = uPusat.xy+r; u = vec2(f.x/${LEBAR}., 1.-f.y/${TINGGI}.); } }
    vec3 mati = texture2D(uMati,u).rgb, nyala = texture2D(uHangat,u).rgb, w = mix(mati, nyala, uPanas);
    vec3 h = sinari(w, .5); h = mix(h, w*1.12, uPanas*smoothstep(.45,.8,w.r)*step(w.b,.5));
    gl_FragColor = vec4(h*uGelap, 1.);
  }
`;

export function buatJaket(kanvas, halus) {
  const r = new THREE.WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2)); r.setClearColor(0, 0);
  const layar = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 60), badan = new THREE.Group();
  layar.add(badan);
  const pemuat = new THREE.TextureLoader();
  const tekstur = (n) => pemuat.loadAsync(new URL(`../img/${n}.webp`, import.meta.url).href).then((t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; });

  const u = {
    uDalam: { value: null }, uDasar: { value: null }, uHangat: { value: null }, uMati: { value: null },
    uWaktu: { value: 0 }, uAngin: { value: 0 }, uGelombang: { value: halus ? 0.15 : 1 }, uPanas: { value: 0 }, uPutar: { value: 0 },
    uLampu: { value: new THREE.Vector3(-2.5, 3.5, 6) },
    uPemanas: { value: [new THREE.Vector2(...px(230, 617)), new THREE.Vector2(...px(638, 617))] },
  };
  const bahan = (fragmen, sendiri = {}) => new THREE.ShaderMaterial({
    vertexShader: VERTEKS, fragmentShader: fragmen, side: THREE.DoubleSide,
    uniforms: { ...u, uAngkat: { value: 0 }, uLapis: { value: 0 }, uSisi: { value: 0 }, ...sendiri },
  });
  const lembar = new THREE.PlaneGeometry(SX, SY, 130, 146);
  badan.add(new THREE.Mesh(lembar, bahan(F_JAKET)), new THREE.Mesh(lembar, bahan(F_PUNGGUNG, { uSisi: { value: 1 } })));

  const angkat = { otak: 0, pemanas: 0, kipas: 0, daya: 0 }, lepas = [];
  for (const k of KOMPONEN) {
    const [x0, y0, x1, y1] = k.kotak, [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
    const bidang = new THREE.PlaneGeometry(((x1 - x0) / LEBAR) * SX, ((y1 - y0) / TINGGI) * SY, 10, 10).translate(cx, cy, 0);
    const naik = { value: 0 }, n = 8;
    for (let i = 0; i < n; i++) {
      badan.add(new THREE.Mesh(bidang, bahan(F_KOMPONEN, {
        uAngkat: naik, uLapis: { value: 0.004 + (k.tebal * (i + 1)) / n }, uGelap: { value: i === n - 1 ? 1 : 0.34 + 0.2 * (i / n) },
        uKotak: { value: new THREE.Vector4(...k.kotak) },
        uPusat: { value: new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, k.grup === 'kipas' ? 40 : 0) },
      })));
    }
    lepas.push({ ...k, naik });
  }

  // butiran salju dan aliran udara dari kipas
  const titik = (n, warna, ukuran, isi) => {
    const p = new Float32Array(n * 3), b = Array.from({ length: n }, (_, i) => isi(i)), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ size: ukuran, color: warna, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 });
    const o = new THREE.Points(g, m); o.frustumCulled = false; return { p, b, g, m, o };
  };
  const acak = (a, b) => a + Math.random() * (b - a);
  const salju = titik(halus ? 60 : 260, '#ffffff', 0.09, () => [acak(-6, 6), acak(-4, 4), acak(-3, 4), acak(0.25, 0.7), acak(0, 6)]);
  const udara = titik(140, '#2f9fd0', 0.075, (i) => [i % 2 ? 643 : 221, acak(0, 6.28), acak(0.1, 1), Math.random()]);
  layar.add(salju.o); badan.add(udara.o);

  const kondisi = { x: 0, y: 0, z: 8.7, tx: 0, ty: 0, tz: 0, geser: 0, turun: 0.07, panas: 0, angin: 0, salju: 1, angkat };
  let w = 1, h = 1, mx = 0, my = 0, hx = 0, hy = 0, lalu = 0;
  function ukur() { w = kanvas.clientWidth || 1; h = kanvas.clientHeight || 1; r.setSize(w, h, false); }
  addEventListener('resize', ukur); ukur();
  if (!halus) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } }, { passive: true });

  function gambar(ms) {
    const dt = Math.min(0.05, (ms - lalu) / 1000 || 0.016), t = ms / 1000, a = w / h, sempit = w < 760; lalu = ms;
    hx += (mx - hx) * 0.06; hy += (my - hy) * 0.06;
    u.uWaktu.value = t; u.uPanas.value = kondisi.panas * (halus ? 1 : 0.93 + 0.07 * Math.sin(t * 3.2)); u.uAngin.value = kondisi.angin; u.uPutar.value -= dt * kondisi.angin * 16;
    for (const k of lepas) k.naik.value = k.jarak * angkat[k.grup];
    badan.rotation.set(hy * 0.16, hx * 0.42 + (halus ? 0 : Math.sin(t * 0.55) * 0.07), halus ? 0 : Math.sin(t * 0.8) * 0.012);
    badan.position.y = halus ? 0 : Math.sin(t * 0.95) * 0.045;
    u.uLampu.value.set(-2.5 + hx * 5, 3.5 - hy * 3, 6);
    const jauh = a < 0.95 ? 1 + (0.95 - a) * 1.15 : 1;
    kamera.aspect = a;
    kamera.position.set(kondisi.tx + (kondisi.x - kondisi.tx) * jauh, kondisi.ty + (kondisi.y - kondisi.ty) * jauh, kondisi.tz + (kondisi.z - kondisi.tz) * jauh);
    kamera.lookAt(kondisi.tx, kondisi.ty, kondisi.tz);
    kamera.setViewOffset(w, h, sempit ? 0 : -kondisi.geser * w, sempit ? h * (Math.abs(kondisi.geser) > 0.01 || kondisi.turun < 0.02 ? 0.225 : 0.02) : -kondisi.turun * h, w, h);
    if (kondisi.salju > 0.01) { salju.b.forEach((s, i) => { let y = (s[1] - t * s[3]) % 8; if (y < -4) y += 8; salju.p.set([s[0] + Math.sin(t * 0.6 + s[4]) * 0.35, y, s[2]], i * 3); }); salju.g.attributes.position.needsUpdate = true; }
    salju.m.opacity = kondisi.salju * 0.95;
    if (kondisi.angin > 0.01) { udara.b.forEach((s, i) => { const f = (s[3] + t * 0.55) % 1, [cx, cy] = px(s[0], 792), q = 0.12 + f * 0.5; udara.p.set([cx + Math.cos(s[1] + f * 2) * q * s[2], cy + Math.sin(s[1] + f * 2) * q * s[2] + f * 0.5, 0.1 + angkat.kipas * 0.6 + f * 1.5], i * 3); }); udara.g.attributes.position.needsUpdate = true; }
    udara.m.opacity = kondisi.angin * 0.8;
    r.render(layar, kamera);
  }
  const siap = Promise.all(['jaket-kedalaman', 'jaket-dasar', 'jaket-hangat', 'jaket-mati'].map(tekstur)).then(([d, b, n, m]) => { d.minFilter = THREE.LinearFilter; d.generateMipmaps = false; Object.assign(u.uDalam, { value: d }); u.uDasar.value = b; u.uHangat.value = n; u.uMati.value = m; });
  let jalan = false; const putar = (ms) => { if (jalan) { gambar(ms); requestAnimationFrame(putar); } };
  return { kondisi, siap, main() { if (!jalan) { jalan = true; requestAnimationFrame(putar); } }, jeda() { jalan = false; }, gambar };
}
