# aditiya-sapoy.github.io

Dokumen profil Muhammad Ridho Aditiya Saputra (Aditiya Sapoy) — empat lembar bergaya terbitan hitam putih: identitas & Live Community, repositori & proyek, tools & perangkat, dan pendidikan.

## Isi halaman

- **Lembar 1 — Profil & Live Community.** Identitas, tautan sosial, daftar isi, dan Live Community: angka online eksplisit beserta waktu pembaruan (WIB) dari widget JSON Discord H.E.L.I.X (`1388310480803598458`) dan Fantasi land (`1260854220236783626`), strip 5 avatar, filter bot, dan pembaruan otomatis ±60 detik.
- **Lembar 2 — Repositori & Proyek.** Tiga repositori GitHub (situs ini, repo profil, Mirai Bot) dan tiga proyek (Situs Ponpes Raudhatul Ulum, Agentic & RE Pipelines dengan kode hasil bongkar di komentar Threads, H.E.L.I.X) — masing-masing dengan ringkasan README, screenshot, arsitektur, hasil, dan status.
- **Lembar 3 — Tools & Perangkat.** 25 tools dalam tiga tingkat penggunaan: **dikuasai**, **rutin**, dan **pernah dicoba** — lengkap dengan legenda dan dasar penilaian.
- **Lembar 4 — Pendidikan.** Linimasa MIN 1 Tangerang hingga PKBM Umar Bin Abdul Aziz (Paket B & C) dan tabel data kedua satuan pendidikan.

## Struktur berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Empat `<article class="sheet">` — Lembar 1 sampai 4 |
| `style.css` | Tema terang/gelap, marquee latar, multi-kolom ≥1884 px, responsif, reduced motion, dan gaya cetak |
| `script.js` | Tombol tema global dan loader Live Community (widget Discord, filter bot, timestamp) |
| `assets/` | Font lokal, banner, avatar, ikon 25 tools, logo server, dan screenshot proyek (`assets/projects/`) |
| `robots.txt`, `sitemap.xml` | Berkas untuk perayap mesin pencari |

## Menjalankan lokal

Tanpa build dan tanpa dependensi:

```powershell
python -m http.server 8123 --bind 127.0.0.1
# buka http://127.0.0.1:8123/
```

Halaman juga bisa dibuka langsung lewat `file://`, tetapi Live Community membutuhkan koneksi internet dan widget kedua server Discord dalam keadaan aktif.

## Catatan

- Situs statis; GitHub Pages menerbitkan dari branch `main`.
- Live Community mengambil data langsung di peramban (`credentials: 'omit'`, `cache: 'no-store'`). Bila widget hanya mengirim angka total (`presence_count`), angka itu yang dipakai; bila daftar anggota tersedia, bot disaring dari hitungan.
- Tema disimpan di `localStorage` (`theme`), dengan mode terang/gelap mengikuti preferensi sistem bila belum dipilih.
