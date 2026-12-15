# WebGIS Sebaran Fasilitas Kesehatan & Cakupan Layanan — Surabaya Selatan

Aplikasi WebGIS statis berbasis **Leaflet 1.9.4** yang menampilkan hasil analisis sebaran 110 fasilitas kesehatan dan cakupan layanan di 10 kecamatan wilayah Surabaya Selatan. Dibuat untuk Tugas Akhir mata kuliah Sistem Informasi Geografis.

**Demo online:** <https://unknown32232.github.io/webgis-surabaya-selatan/>

![Tampilan desktop](screenshots/preview_desktop.jpg)

## Fitur

- Peta interaktif (geser, zoom, skala) dengan 3 pilihan peta dasar: OpenStreetMap, Esri Light Gray, dan citra satelit Esri.
- **5 layer** yang dapat dinyalakan/dimatikan:
  1. Fasilitas Kesehatan (110 titik; rumah sakit, klinik/puskesmas, praktik dokter, praktik bidan, apotek)
  2. Cakupan Layanan per Kecamatan (koroplet 5 kelas)
  3. Zona Layanan Primer 1 km
  4. Zona Layanan Rujukan 3 km
  5. Jalan Utama (arteri & kolektor)
- Pop-up atribut untuk titik fasilitas dan poligon kecamatan.
- Legenda, ringkasan statistik, dan skala.
- Pencarian fasilitas berdasarkan nama + tautan langsung `#faskes=<nama>`.
- Responsif: panel informasi dapat dibuka lewat tombol **Panel** pada layar kecil.

![Pop-up fasilitas](screenshots/preview_popup.jpg)

## Struktur

```
index.html              halaman aplikasi
css/style.css           tampilan desktop & seluler
js/app.js               logika peta, layer, popup, pencarian
data/data_embed.js      data GeoJSON yang ditanamkan (dipakai lebih dulu)
data/*.geojson          data sumber per layer
screenshots/            pratinjau untuk README
```

## Menjalankan secara lokal

Data sudah ditanamkan, jadi cukup buka `index.html` di peramban (klik dua kali). Koneksi internet diperlukan untuk memuat Leaflet dari CDN dan ubin peta dasar.

Alternatif dengan server lokal:

```bash
python -m http.server 8000
# buka http://localhost:8000
```

## Sumber data

- **OpenStreetMap** — © OpenStreetMap contributors, lisensi [ODbL 1.0](https://opendatacommons.org/licenses/odbl/). Ekstrak Jawa Timur, diolah dengan QGIS 3.44 LTR dan Python (geopandas, shapely).
- **Batas kecamatan** — OSM `admin_level=6`, diverifikasi dengan GADM 4.1.
- **Peta dasar** — © OpenStreetMap contributors; © Esri, HERE, Garmin, USGS, NOAA.
- **Leaflet 1.9.4** — lisensi BSD-2-Clause.

## Catatan metodologi

- Cakupan layanan dihitung dengan buffer Euclidean: 1 km dari fasilitas primer, 3 km dari rumah sakit, lalu di-overlay dengan batas kecamatan.
- Hasil: cakupan wilayah primer 65,7%; rujukan 94,3%; cakupan permukiman primer 36,3%. Kecamatan prioritas: Wiyung (4,9%) dan Karang Pilang (8,6%).
- Data OSM bersifat partisipatif sehingga jumlah fasilitas dapat berbeda bila diekstraksi ulang.

![Tampilan seluler](screenshots/preview_mobile.jpg)
