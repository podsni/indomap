# 🇮🇩 IndoMap Pro

IndoMap Pro adalah solusi **Full-Stack Ultimate** untuk data wilayah administratif Indonesia. Aplikasi ini menggabungkan database performa tinggi (SQLite), API modern (Hono), dan Dashboard interaktif dengan fitur Geospasial canggih.

![Version](https://img.shields.io/badge/version-2.1.0-red)
![Runtime](https://img.shields.io/badge/runtime-Bun-black)
![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ Fitur Unggulan

- **81,248 Data Terverifikasi:** Sinkronisasi 100% dengan kode wilayah Kemendagri terbaru.
- **Smart Address Generator:** Menghasilkan format alamat lengkap yang siap salin (termasuk RT/RW dan Kode Pos).
- **Advanced Geo-Spatial:**
  - Peta Interaktif (Leaflet) dengan Boundary (garis batas) Provinsi.
  - Fitur "Cari Disekitar Saya" menggunakan Geolocation GPS.
  - Pencarian lokasi terdekat menggunakan rumus Haversine langsung di level SQL.
- **Premium Dashboard UI:** Antarmuka modern dengan gaya _Command Center_, Glassmorphism, dan responsif (Mobile-Friendly).
- **High-Performance API:** Dibangun dengan Hono + Bun untuk latensi minimal (< 50ms).
- **Smart Copy (⧉):** Salin elemen alamat secara individual atau sekaligus.

## 🚀 Teknologi yang Digunakan

- **Runtime:** [Bun](https://bun.sh/) (High-performance JS runtime)
- **Backend API:** [Hono](https://hono.dev/) (Ultrafast web framework)
- **Database:** [SQLite](https://bun.sh/docs/api/sqlite) (Single file, ultra-fast queries)
- **Frontend:** Vanilla JS + CSS (optimized for speed)
- **Maps:** [Leaflet.js](https://leafletjs.com/)
- **Data Source:** Kemendagri, OpenSource Community (cahyadsn/wilayah).

## 🛠 Instalasi & Menjalankan

### Persyaratan

- [Bun](https://bun.sh/) v1.0.0 atau lebih baru.

### Langkah-langkah

1. **Clone & Install:**

   ```bash
   bun install
   ```

2. **Generate Database (Opsional):**
   _(Database sudah disertakan, gunakan ini jika ingin update data baru)_

   ```bash
   bun run scripts/generate_final_data.ts
   ```

3. **Menjalankan Server:**

   ```bash
   bun start
   ```

4. **Akses Dashboard:**
   Buka browser di `http://localhost:3000` (atau port yang Anda tentukan).

## 📖 Dokumentasi API

Semua endpoint mengembalikan format JSON.

| Method | Endpoint                               | Deskripsi                           |
| :----- | :------------------------------------- | :---------------------------------- |
| `GET`  | `/api/provinces`                       | List semua provinsi                 |
| `GET`  | `/api/cities?province=...`             | List kota dalam satu provinsi       |
| `GET`  | `/api/districts?city=...&province=...` | List kecamatan dalam kota           |
| `GET`  | `/api/villages?district=...&city=...`  | List desa & kode pos                |
| `GET`  | `/api/search?q=...`                    | Pencarian global (Desa/Kec/Kota)    |
| `GET`  | `/api/stats?province=...`              | Statistik wilayah administratif     |
| `GET`  | `/api/nearby?lat=...&lng=...`          | Wilayah terdekat dari koordinat GPS |

## 📦 Struktur Folder

```text
├── src/
│   ├── api.ts              # Entry point Backend (Hono)
│   └── index.test.ts       # Automated Testing
├── public/
│   ├── index.html          # Dashboard UI
│   └── style.css           # Premium Styling
├── datawilayah/
│   └── indonesia_addr.db   # Database SQLite Utama
├── scripts/
│   └── generate_final_data.ts # Script Sync Data
└── README.md
```

## 📄 Lisensi

Proyek ini dilisensikan di bawah MIT License. Data administratif adalah milik negara dan disediakan untuk tujuan kemudahan pengembangan aplikasi di Indonesia.
