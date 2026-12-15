/* WebGIS Sebaran Fasilitas Kesehatan - Surabaya Selatan
   Leaflet 1.9.4 | data: GeoJSON hasil olahan QGIS/OSM */

const WARNA = {
  'Rumah Sakit': '#d73027',
  'Klinik/Puskesmas': '#2c7bb6',
  'Praktik Dokter': '#4d9221',
  'Praktik Bidan': '#fdb863',
  'Apotek': '#8c510a',
  'Fasilitas Lain': '#777777'
};
const RADIUS = { 'Rumah Sakit': 8.5, 'Klinik/Puskesmas': 5.5, 'Praktik Dokter': 4.5, 'Praktik Bidan': 4.5, 'Apotek': 4 };

const map = L.map('map', {
  zoomControl: true,
  minZoom: 10,
  maxZoom: 19,
  scrollWheelZoom: true
}).setView([-7.28, 112.72], 13);

const basemaps = {
  'OpenStreetMap': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'
  }),
  'Esri Light Gray': L.layerGroup([
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16, attribution: 'Tiles &copy; Esri'
    }),
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16, interactive: false
    })
  ]),
  'Citra Satelit (Esri)': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, attribution: 'Tiles &copy; Esri'
  })
};
basemaps['OpenStreetMap'].addTo(map);

L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

/* urutan tumpukan layer agar poligon cakupan tidak menutupi zona layanan */
const Z = { jalan: 330, rujukan: 334, primer: 338, kec: 344, faskes: 390 };
Object.entries(Z).forEach(([k, z]) => {
  const p = map.createPane('pane-' + k);
  p.style.zIndex = z;
});

// transparansi poligon menyesuaikan zoom agar tidak menutupi peta dasar saat diperbesar
function opasitasKec() {
  const z = map.getZoom();
  return z >= 16 ? 0.10 : z >= 15 ? 0.16 : z >= 14 ? 0.28 : 0.45;
}

function cakupanStyle(f) {
  const p = f.properties || f;
  const v = Number(p.cakupan_primer_pct ?? 0);
  let fill = '#d73027';
  if (v > 90) fill = '#1a9850';
  else if (v > 75) fill = '#91cf60';
  else if (v > 50) fill = '#fee08b';
  else if (v > 25) fill = '#fc8d59';
  return { pane: 'pane-kec', color: '#5a5a5a', weight: 1.1, fillColor: fill, fillOpacity: opasitasKec() };
}

const layerKec = L.geoJSON(null, {
  style: cakupanStyle,
  onEachFeature: (f, l) => {
    const p = f.properties;
    l.bindPopup(`
      <h3>Kecamatan ${p.kecamatan}</h3>
      <dl>
        <dt>Luas</dt><dd>${Number(p.luas_km2).toFixed(2)} km²</dd>
        <dt>Cakupan 1 km</dt><dd><b>${Number(p.cakupan_primer_pct).toFixed(1)}%</b></dd>
        <dt>Cakupan 3 km</dt><dd>${Number(p.cakupan_rujukan_pct).toFixed(1)}%</dd>
        <dt>Jumlah faskes</dt><dd>${p.total_faskes} (${Number(p.kepadatan_per_km2).toFixed(2)}/km²)</dd>
        <dt>Jarak ke RS</dt><dd>${p.jarak_rs_km != null ? Number(p.jarak_rs_km).toFixed(2) + ' km' : '-'}</dd>
      </dl>`);
    l.on('mouseover', () => l.setStyle({ weight: 2.4, fillOpacity: Math.min(opasitasKec() + 0.2, 0.8) }));
    l.on('mouseout', () => layerKec.resetStyle(l));
  }
});

const layerFaskes = L.geoJSON(null, {
  pointToLayer: (f, latlng) => L.circleMarker(latlng, {
    pane: 'pane-faskes',
    radius: RADIUS[f.properties.jenis] || 4.5,
    color: '#ffffff', weight: 1.4, opacity: 1,
    fillColor: WARNA[f.properties.jenis] || '#777', fillOpacity: 0.92
  }),
  onEachFeature: (f, l) => {
    const p = f.properties;
    const warna = WARNA[p.jenis] || '#777';
    const baris = [
      p.alamat ? `<dt>Alamat</dt><dd>${p.alamat}</dd>` : '',
      p.operator ? `<dt>Pengelola</dt><dd>${p.operator}</dd>` : '',
      p.telp ? `<dt>Telepon</dt><dd>${p.telp}</dd>` : '',
      `<dt>Kelas</dt><dd>${p.kelas_layanan || '-'}</dd>`
    ].join('');
    l.bindPopup(`
      <h3>${p.nama}</h3>
      <span class="tag" style="background:${warna}">${p.jenis}</span>
      <dl>${baris}</dl>`);
    l.bindTooltip(p.nama, { direction: 'top', offset: [0, -6], opacity: 0.9 });
    l._nama = (p.nama || '').toLowerCase();
    l._jenis = p.jenis;
  }
});

const layerBufferPrimer = L.geoJSON(null, {
  style: { pane: 'pane-primer', color: '#e6a817', weight: 1, fillColor: '#eeCD6D', fillOpacity: 0.18, interactive: false }
});
const layerBufferRujukan = L.geoJSON(null, {
  style: { pane: 'pane-rujukan', color: '#d53e4f', weight: 1, fillColor: '#f46d43', fillOpacity: 0.12, interactive: false }
});
const layerJalan = L.geoJSON(null, {
  style: f => ({
    pane: 'pane-jalan',
    color: f.properties.kelas_jalan === 'Arteri' ? '#8a8a8a' : '#b8b8b8',
    weight: f.properties.kelas_jalan === 'Arteri' ? 2.2 : 1.2,
    opacity: 0.85
  }),
  onEachFeature: (f, l) => { if (f.properties.name) l.bindTooltip(f.properties.name, { sticky: true }); }
});

const overlays = {
  'Fasilitas Kesehatan': layerFaskes,
  'Cakupan Layanan per Kecamatan': layerKec,
  'Zona Layanan Primer (1 km)': layerBufferPrimer,
  'Zona Layanan Rujukan (3 km)': layerBufferRujukan,
  'Jalan Utama': layerJalan
};
L.control.layers(basemaps, overlays, { collapsed: window.innerWidth <= 860, position: 'topright' }).addTo(map);

layerFaskes.addTo(map);
layerKec.addTo(map);
layerBufferPrimer.addTo(map);

const files = {
  faskes: 'data/faskes.geojson',
  kecamatan: 'data/kecamatan.geojson',
  buffer_primer: 'data/buffer_primer.geojson',
  buffer_rujukan: 'data/buffer_rujukan.geojson',
  jalan: 'data/jalan_utama.geojson'
};

const state = { faskes: [], all: [] };

function isiRingkasan() {
  const f = state.faskes;
  document.getElementById('stat-faskes').textContent = f.length;
  document.getElementById('stat-rs').textContent = f.filter(x => x.feature.properties.jenis === 'Rumah Sakit').length;
  document.getElementById('stat-kec').textContent = state.kecCount || '–';
  document.getElementById('stat-cakupan').textContent = state.cakupan ? state.cakupan + '%' : '–';
}

function muatLayer([key, url]) {
  // bila data sudah ditanamkan (data_embed.js), tidak perlu fetch -> aman dibuka via file://
  if (window.WEBGIS_DATA && window.WEBGIS_DATA[key]) {
    return Promise.resolve([key, window.WEBGIS_DATA[key]]);
  }
  return fetch(url).then(r => {
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.json();
  }).then(j => [key, j]).catch(e => { console.warn('gagal memuat', url, e); return [key, null]; });
}

Promise.all(Object.entries(files).map(muatLayer)).then(hasil => {
  const d = Object.fromEntries(hasil);
  if (d.faskes) {
    layerFaskes.addData(d.faskes);
    state.faskes = layerFaskes.getLayers();
    state.all = state.faskes.slice();
  }
  if (d.kecamatan) {
    layerKec.addData(d.kecamatan);
    const feats = d.kecamatan.features || [];
    state.kecCount = feats.length;
    const rata = feats.reduce((a, f) => a + Number(f.properties.cakupan_primer_pct || 0), 0) / (feats.length || 1);
    state.cakupan = rata.toFixed(1);
  }
  if (d.buffer_primer) layerBufferPrimer.addData(d.buffer_primer);
  if (d.buffer_rujukan) layerBufferRujukan.addData(d.buffer_rujukan);
  if (d.jalan) layerJalan.addData(d.jalan);

  isiRingkasan();

  if (state.faskes.length) {
    const b = (layerKec.getLayers().length ? layerKec.getBounds() : L.featureGroup(state.faskes).getBounds()).pad(0.04);
    const apply = () => {
      map.invalidateSize();
      const fit = map.getBoundsZoom(b, false, L.point(20, 20));
      const z = Math.max(fit, window.innerWidth <= 860 ? 13 : 11);
      map.setView(b.getCenter(), z, { animate: false });
    };
    if (map._loaded) apply(); else map.whenReady(apply);
    setTimeout(() => { apply(); bukaDariTautan(); }, 700);
  }
});

/* ---------- tautan langsung ke fasilitas (#faskes=Nama) ---------- */
function bukaDariTautan() {
  const h = decodeURIComponent(location.hash || '');
  if (h.indexOf('#faskes=') === 0) {
    const nama = h.slice(8);
    const l = state.faskes.find(x => x.feature.properties.nama === nama);
    if (l) {
      map.setView(l.getLatLng(), 16, { animate: false });
      l.openPopup();
    }
  } else if (h === '#panel' && window.innerWidth <= 860) {
    document.getElementById('sidebar').classList.add('open');
  }
}

/* ---------- pencarian fasilitas ---------- */
const input = document.getElementById('search');
const hasil = document.getElementById('search-results');

input.addEventListener('input', () => {
  const q = input.value.trim().toLowerCase();
  hasil.innerHTML = '';
  if (q.length < 2) return;
  const match = state.all.filter(l => (l._nama || '').includes(q)).slice(0, 8);
  if (!match.length) {
    hasil.innerHTML = '<li><small>Tidak ditemukan</small></li>';
    return;
  }
  match.forEach(l => {
    const li = document.createElement('li');
    const p = l.feature.properties;
    li.innerHTML = `${p.nama}<small>${p.jenis}${p.alamat ? ' &middot; ' + p.alamat : ''}</small>`;
    li.addEventListener('click', () => {
      map.flyTo(l.getLatLng(), 17, { duration: 0.8 });
      l.openPopup();
      history.replaceState(null, '', '#faskes=' + encodeURIComponent(p.nama));
      if (window.innerWidth <= 860) document.getElementById('sidebar').classList.remove('open');
    });
    hasil.appendChild(li);
  });
});

/* ---------- panel mobile ---------- */
document.getElementById('btn-panel').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});
map.on('click', () => {
  if (window.innerWidth <= 860) document.getElementById('sidebar').classList.remove('open');
});

map.on('zoomend', () => { layerKec.setStyle(cakupanStyle); });

window.addEventListener('hashchange', () => { if (state.faskes.length) bukaDariTautan(); });






