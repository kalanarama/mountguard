import { adegan, hitung } from './adegan.js';

const { gsap, ScrollTrigger, SplitText } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);
const halus = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (s) => document.querySelector(s);
const layar = $('.layar'), geser = $('#suhu');

const keadaan = { x: 0, y: 0, z: 8.7, tx: 0, ty: 0, tz: 0, geser: 0, turun: 0.07, panas: 0, angin: 0, salju: 1, angkat: { otak: 0, pemanas: 0, kipas: 0, daya: 0 } };
await document.fonts.ready;

// panas dan angin punya dua sumber: alur gulir, lalu simulasi di adegan terakhir
const alur = { panas: 0, angin: 0, simulasi: 0 }, uji = { panas: 0.6, angin: 0 };
const campur = () => { keadaan.panas = alur.panas + uji.panas * alur.simulasi; keadaan.angin = alur.angin + uji.angin * alur.simulasi; };

const tl = gsap.timeline({
  onUpdate: campur,
  scrollTrigger: { trigger: '.panggung', start: 'top top', end: 'bottom bottom', scrub: halus ? true : 0.9, onUpdate: (s) => gsap.set('#laju', { scaleX: s.progress }) },
});
adegan.forEach((a, i) => {
  const panjang = a.sampai - a.dari, d = panjang * 0.5, el = $(`[data-adegan=${a.id}]`), judul = el.querySelector('h2');
  if (i) {
    const [x, y, z] = a.kamera, [tx, ty, tz] = a.target;
    tl.to(keadaan, { x, y, z, tx, ty, tz, geser: a.geser, turun: a.turun, salju: i === 1 ? 1 : 0, duration: d, ease: 'power2.inOut' }, a.dari);
    tl.to(layar, { '--atas': a.latar[0], '--bawah': a.latar[1], duration: d, ease: 'none' }, a.dari);
    tl.to(alur, { panas: a.panas || 0, angin: a.angin || 0, simulasi: a.id === 'coba' ? 1 : 0, duration: d, ease: 'power1.inOut' }, a.dari);
    tl.to(keadaan.angkat, { otak: 0, pemanas: 0, kipas: 0, daya: 0, ...(a.angkat ? { [a.angkat]: 1 } : {}), duration: d, ease: 'power2.inOut' }, a.dari);
    const sisa = [...el.children].filter((e) => e !== judul), huruf = halus ? [judul] : new SplitText(judul, { type: 'words,chars' }).chars;
    gsap.set(el, { autoAlpha: 0 });
    tl.set(el, { autoAlpha: 1 }, a.dari + panjang * 0.22);
    tl.fromTo(huruf, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: panjang * 0.16, stagger: { amount: panjang * 0.1 }, ease: 'power2.out' }, a.dari + panjang * 0.24);
    tl.fromTo(sisa, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: panjang * 0.18, stagger: panjang * 0.03, ease: 'power2.out' }, a.dari + panjang * 0.32);
  }
  if (i < adegan.length - 1) tl.to(el, { autoAlpha: 0, y: i ? -30 : 20, duration: panjang * (i ? 0.1 : 0.45), ease: 'power1.in' }, a.sampai - panjang * (i ? 0.08 : 0.55));
});
tl.to('.kata', { yPercent: -45, opacity: 0, duration: 0.06, ease: 'power1.in' }, 0.015)
  .to('.layar .g1', { y: 120, duration: 0.2, ease: 'none' }, 0.02).to('.layar .g2', { y: 260, duration: 0.2, ease: 'none' }, 0.02).to('.layar .g3', { y: 430, duration: 0.2, ease: 'none' }, 0.02)
  .to('.layar .gunung', { autoAlpha: 0, duration: 0.06 }, 0.2);
tl.to({}, { duration: 0.001 }, 0.999);

// simulasi suhu
const campurWarna = gsap.utils.interpolate(['#8fc1e6', '#cfe3ef', '#e4eef3', '#ffd3b0']);
function ubahSuhu() {
  const s = +geser.value, h = hitung(s);
  $('#suhu-angka').textContent = `${s}°C`;
  const st = $('#status'); st.dataset.jenis = h.status[2]; st.children[0].textContent = h.status[0]; st.children[1].textContent = h.status[1];
  $('#m-panas').style.width = `${h.pemanas}%`; $('#n-panas').textContent = h.pemanas ? `${h.pemanas}%` : 'Mati';
  $('#m-angin').style.width = `${h.ventilasi}%`; $('#n-angin').textContent = h.ventilasi ? `${h.ventilasi}%` : 'Mati';
  geser.setAttribute('aria-valuetext', `${s} derajat Celsius, ${h.status[0]}`);
  gsap.to(uji, { panas: h.pemanas / 100, angin: h.ventilasi / 100, duration: halus ? 0 : 0.6, overwrite: true, onUpdate: campur, onComplete: campur });
  if (tl.scrollTrigger.progress > 0.84) gsap.to(layar, { '--atas': campurWarna(s / 26), duration: halus ? 0 : 0.6 });
}
geser.addEventListener('input', ubahSuhu); ubahSuhu();

if (!halus) gsap.utils.toArray('.hape img').forEach((e, i) => gsap.fromTo(e, { y: [70, 10, 100][i] }, { y: [10, -26, 22][i], ease: 'none', scrollTrigger: { trigger: '.hape', start: 'top bottom', end: 'center center', scrub: 0.6 } }));

if (!halus) {
  const st = { trigger: '.obrolan', start: 'top 85%', end: 'top 25%', scrub: 0.6 };
  gsap.from('.obrolan', { y: 160, ease: 'none', scrollTrigger: st });
  gsap.from('.obrolan .b', { y: 24, scale: 0.9, autoAlpha: 0, stagger: 0.4, scrollTrigger: { trigger: '.obrolan', start: 'top 62%', toggleActions: 'play none none none' } });
  gsap.from('.depan use', { x: -130, ease: 'none', scrollTrigger: { ...st, end: 'bottom bottom' } });
}

$('.putar').addEventListener('click', (e) => {
  const b = e.currentTarget, f = document.createElement('iframe'), w = document.createElement('div');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1&rel=0`; f.title = 'Video MOUNTGUARD'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  w.className = 'putar'; w.append(f); b.replaceWith(w);
});

// Gulir halus hanya saat tautan diklik. Kalau dipasang di CSS (scroll-behavior), ScrollTrigger
// salah menghitung titik awal ketika ukuran jendela berubah dan adegannya jadi tersangkut.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), t = a && document.getElementById(a.hash.slice(1));
  if (!t || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); history.pushState(null, '', a.hash);
  t.scrollIntoView({ behavior: halus ? 'auto' : 'smooth', block: 'start' });
});

// jaket 3D menyusul belakangan, halaman sudah bisa dipakai lebih dulu
let jaket = null;
try {
  const { buatJaket } = await import('./jaket3d.js');
  jaket = buatJaket($('#jaket'), halus, keadaan);
  await jaket.siap;
  jaket.gambar(performance.now());
  document.documentElement.classList.add('siap-3d');
  new IntersectionObserver(([e]) => (e.isIntersecting ? jaket.main() : jaket.jeda())).observe(layar);
} catch (e) {
  console.warn('3D tidak tersedia, memakai gambar biasa.', e);
}
window.mg = { tl, keadaan, jaket };
