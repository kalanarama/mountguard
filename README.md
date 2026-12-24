# MOUNTGUARD

Situs perkenalan MOUNTGUARD, jaket pintar untuk pendaki Indonesia dari VISANTARA Technologies. Proyek mata kuliah kewirausahaan.

## Isi

- Jaket 3D dengan kain yang bergerak. Komponennya terangkat satu per satu saat halaman digulir.
- Simulasi suhu: geser suhunya, lalu lihat pemanas dan ventilasi menyesuaikan.
- Tampilan aplikasi, harga beli dan sewa, video, serta tanya jawab.

## Menjalankan

Tidak perlu proses build. Jalankan server lokal di folder ini, lalu buka http://localhost:8000.

```
python3 -m http.server 8000
```

## Susunan

| Berkas | Isi |
| --- | --- |
| `index.html` | Isi halaman |
| `css/style.css` | Tampilan |
| `js/adegan.js` | Urutan adegan dan rumus simulasi suhu |
| `js/jaket3d.js` | Jaket 3D (three.js) |
| `js/main.js` | Animasi gulir dan interaksi |

Produk masih berupa konsep prototipe. Sumber dan lisensi ada di [KREDIT.md](KREDIT.md).
