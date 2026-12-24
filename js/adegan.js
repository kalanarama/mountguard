// Susunan adegan. Pola "satu adegan = kamera + target + rentang gulir" diadaptasi dari
// Codrops "Cinematic 3D Scroll Experiences" karya Joseph Santamaria (lihat KREDIT.md).
// geser: posisi jaket di layar (+ ke kanan, - ke kiri). angkat: komponen yang terangkat.
export const adegan = [
  { id: 'buka', dari: 0, sampai: 0.09, kamera: [0, 0, 8.7], target: [0, 0, 0], geser: 0, turun: 0.07, latar: ['#bfe0f6', '#f4f9fc'] },
  { id: 'masalah', dari: 0.09, sampai: 0.23, kamera: [-3.4, 0.5, 7.9], target: [0, 0, 0], geser: 0.2, turun: 0, latar: ['#7fb0d3', '#dcebf5'] },
  { id: 'sensor', dari: 0.23, sampai: 0.35, kamera: [2.2, 1.3, 4.3], target: [0.35, 0.72, 0], geser: 0.2, turun: 0, latar: ['#cfe3ef', '#f7fafc'] },
  { id: 'otak', dari: 0.35, sampai: 0.47, kamera: [-2.1, 1.2, 4.2], target: [-0.15, 0.5, 0], geser: -0.2, turun: 0, latar: ['#dfe6ea', '#fafbfc'], angkat: 'otak' },
  { id: 'pemanas', dari: 0.47, sampai: 0.59, kamera: [1.7, -0.1, 5.2], target: [-0.1, -0.3, 0], geser: 0.2, turun: 0, latar: ['#ffc59b', '#fff3ea'], angkat: 'pemanas', panas: 1 },
  { id: 'kipas', dari: 0.59, sampai: 0.71, kamera: [-2.0, -1.5, 4.8], target: [-0.1, -0.85, 0], geser: -0.2, turun: 0, latar: ['#a9dcf0', '#f1fafd'], angkat: 'kipas', angin: 1 },
  { id: 'daya', dari: 0.71, sampai: 0.82, kamera: [1.6, -2.4, 4.3], target: [-0.17, -1.35, 0], geser: 0.2, turun: 0, latar: ['#d8dde3', '#fafbfc'], angkat: 'daya' },
  { id: 'coba', dari: 0.82, sampai: 1, kamera: [-1.2, 0.2, 8.1], target: [0, 0, 0], geser: -0.2, turun: 0, latar: ['#cfe3ef', '#f7fafc'] },
];

// Angka contoh untuk simulasi, disamakan dengan tampilan aplikasi: 8 derajat = pemanas 60%, 4 derajat = 100%.
export function hitung(suhu) {
  const pemanas = Math.max(0, Math.min(100, 140 - 10 * suhu));
  const ventilasi = suhu > 16 ? Math.min(100, (suhu - 14) * 10) : 0;
  let status = ['Nyaman', 'Pemanas dan kipas istirahat', 'aman'];
  if (suhu <= 4) status = ['Bahaya dingin', 'Suhu turun, segera berteduh', 'bahaya'];
  else if (pemanas > 0) status = ['Udara dingin', 'Pemanas menyala otomatis', 'dingin'];
  else if (ventilasi > 0) status = ['Mulai gerah', 'Ventilasi menyala otomatis', 'gerah'];
  return { pemanas, ventilasi, status };
}
