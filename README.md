# Snupod — Portfolio Landing Page

Landing page portofolio bertema gelap: tipografi besar, kartu proyek dengan efek tilt 3D, dan objek 3D interaktif di hero (Three.js). Halaman ini dinamis: data proyek dimuat dari JSON, bisa difilter, dan detailnya terbuka dalam panel interaktif. Tanpa framework dan tanpa build step, jadi bisa langsung di-host gratis di Vercel.

## Struktur

```
Portofolio/
├─ index.html            → beranda (hero, marquee, ringkasan proyek/tentang/kontak)
├─ proyek.html           → daftar proyek + filter + panel detail
├─ tentang.html          → profil, fokus, tools, status
├─ kontak.html           → email & tautan kontak
├─ 404.html              → halaman tidak ditemukan (dipakai Vercel)
├─ robots.txt
├─ assets/
│  ├─ css/style.css
│  ├─ data/projects.json  → data semua proyek/aplikasi
│  ├─ js/main.js          → link kontak + seluruh interaksi dinamis
│  ├─ js/scene.js         → scene 3D hero (Three.js)
│  ├─ js/vercel.js        → Web Analytics & Speed Insights
│  └─ favicon.svg
├─ vercel.json          → clean URLs, headers, konfigurasi Vercel
├─ serve.json           → clean URLs untuk server lokal
└─ README.md
```

## Menjalankan secara lokal

ES module tidak bisa dibuka langsung lewat `file://`, dan tautan di situs memakai clean URL (tanpa `.html`). Pakai server lokal dengan konfigurasi yang sudah disediakan:

```bash
npx serve -c serve.json .
```

Lalu buka `http://localhost:3000`. (`serve.json` mengaktifkan clean URLs; di Vercel hal yang sama diatur oleh `vercel.json`.)

## Kustomisasi

| Apa yang diubah | Di mana |
| --- | --- |
| Proyek lokal tambahan (opsional, sekarang kosong) | `assets/data/projects.json` |
| Repositori GitHub yang ikut tampil | `GITHUB_USER` & `GITHUB_REPO_LIMIT` di `assets/js/main.js` |
| Link kontak & sosial | `LINKS` di `assets/js/main.js` |
| Nama, headline, bio, teks section | `index.html`, `proyek.html`, `tentang.html`, `kontak.html` |
| Timeline pendidikan & kejuaraan | markup di `tentang.html` (cari komentar "Timeline:") |
| Warna, font, radius, jarak | blok `:root` di `assets/css/style.css` |
| Bentuk/animasi objek 3D | `assets/js/scene.js` |

Catatan: email `hello@snupod.dev` masih placeholder. Proyek atau link sosial yang `url`-nya kosong tidak akan ditampilkan tautannya — jadi tidak ada tautan `#` yang mati di halaman. Isi `url` dengan alamat asli agar tombolnya muncul.

### Format `projects.json`

```json
{
  "id": "nebula-analytics",
  "title": "Nebula Analytics",
  "year": "2026",
  "category": "Product",
  "monogram": "N",
  "featured": true,
  "description": "Deskripsi singkat untuk kartu.",
  "details": "Deskripsi panjang untuk panel detail.",
  "tags": ["Next.js", "TypeScript"],
  "url": "https://nebula.vercel.app"
}
```

`category` otomatis berubah menjadi tombol filter, dan `featured: true` membuat kartu selebar dua kolom.

## Deploy ke Vercel (gratis)

1. Push folder ini ke repository GitHub.
2. Buka [vercel.com](https://vercel.com) → **Add New… → Project** → import repo.
3. Pengaturan:
   - **Framework Preset**: `Other`
   - **Build Command**: kosongkan
   - **Output Directory**: `.` (root)
4. Klik **Deploy**. Selesai.

Atau lewat CLI:

```bash
npm i -g vercel
vercel
```

## Fitur Vercel

- **Clean URLs** tanpa trailing slash (`vercel.json`): `/proyek`, `/tentang`, `/kontak`.
- **Security headers** dan cache aset diatur di `vercel.json`.
- **Web Analytics + Speed Insights**: dimuat oleh `assets/js/vercel.js` di deployment. Aktifkan dulu di dashboard Vercel → Project → **Analytics** dan **Speed Insights** (tersedia di free plan dengan kuota).
- **404 kustom**: `404.html` otomatis dipakai Vercel.
- **Preview deployment**: setiap branch / pull request mendapat URL preview sendiri.
- **Custom domain**: Project → Settings → Domains.
- Fitur Vercel lain seperti Functions, Cron, KV, atau Postgres bisa ditambahkan nanti kalau butuh backend; portofolio statis ini belum memerlukannya.

## Catatan teknis

- Three.js dimuat dari CDN (jsDelivr) lewat import map. Jika CDN/WebGL tidak tersedia, hero otomatis menampilkan orb CSS sebagai fallback.
- Animasi 3D dijeda saat hero tidak terlihat atau tab tidak aktif, dan dimatikan bila pengguna mengaktifkan `prefers-reduced-motion`.
- Desain responsif: scene 3D hanya dimuat di layar lebar, kartu proyek tetap interaktif di perangkat sentuh tanpa efek tilt.

## Fitur dinamis

- Proyek diambil dari repo publik GitHub (`GITHUB_USER` di `main.js`): deskripsi repo, topics, serta bahasa lengkap dengan persentasenya. Repo privat, fork, archive, dan repo profil otomatis dilewati.
- `assets/data/projects.json` sekarang kosong (`[]`) — isi hanya kalau ada proyek lokal yang tidak ada di GitHub.
- Hasil GitHub di-cache 1 jam di `localStorage` (`GITHUB_CACHE_TTL` di `main.js`) supaya rate limit API tidak cepat habis.
- Marquee teknologi di beranda diisi otomatis dari bahasa & topics repo.
- Filter kategori otomatis dari data, dengan animasi kartu saat hasil berubah.
- Panel detail proyek (drawer) dengan dukungan keyboard, `Esc`, dan focus trap.
- Headline berganti kata, angka statistik berjalan, jam WIB live di hero.
- Parallax hero saat scroll, progress bar scroll, tombol magnetik, cursor ring.
- Objek 3D hero, tilt kartu, marquee, dan reveal on scroll.
