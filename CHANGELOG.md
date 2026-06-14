# CHANGELOG

Semua perubahan signifikan pada proyek **IndoMap Pro** dicatat di sini.

## [2.1.0] - 2026-06-14 (Sesi Ini)

### Added
- **Premium UI Overhaul:** Desain antarmuka "Command Center" dengan font Plus Jakarta Sans dan efek Glassmorphism.
- **Mobile-First Design:** Implementasi layout responsif dengan Bottom Sheet untuk pengalaman mobile yang mulus.
- **Smart Address Card:** Panel alamat detail dengan fitur **Editable Address 1** (nomor rumah kustom) dan **Auto RT/RW Generator**.
- **Copy-to-Clipboard (⧉):** Tombol salin pada setiap elemen alamat (Kelurahan, Kecamatan, Kode Pos, dll).
- **Geo-Spatial Features:**
  - **Boundary Mapping:** Menampilkan garis batas resmi provinsi menggunakan GeoJSON.
  - **Nearby API:** Pencarian wilayah terdekat menggunakan rumus Haversine (spherical geometry) di level SQL.
  - **Live Geolocation:** Tombol "Cari Disekitar Saya" untuk mendeteksi lokasi user via GPS.
- **Stats API:** Endpoint `/api/stats` untuk menampilkan jumlah Kota/Kecamatan/Desa per provinsi.
- **Toast Notifications:** Sistem notifikasi elegan (non-blocking) untuk konfirmasi aksi copy.
- **Automated Testing:** 7 test case komprehensif menggunakan `bun:test` untuk memverifikasi seluruh alur API.

### Changed
- **Database Engine:** Migrasi dari ribuan folder/file JSON ke **Single SQLite Database** (81.248 baris data) untuk performa instan.
- **Backend Architecture:** Menggunakan framework **Hono** yang sangat ringan dan siap untuk Vercel Edge Functions.
- **Data Accuracy:** Sinkronisasi total dengan standar Kemendagri terbaru (2025).
- **Search Optimization:** Implementasi *Debouncing* pada input pencarian untuk menghemat resource bandwidth dan CPU.

### Fixed
- **City Selection Bug:** Memperbaiki kegagalan pemuatan kecamatan saat kota tertentu dipilih.
- **Coordinate Drift:** Memperbaiki akurasi titik peta dengan menggunakan rata-rata koordinat (centroid) wilayah.
- **Static Asset Conflict:** Memperbaiki urutan routing server agar file CSS dan HTML dimuat dengan benar tanpa bentrok dengan endpoint API.

## [1.0.0] - 2026-06-13
### Added
- Inisialisasi awal proyek.
- Struktur folder dasar dan script scraping data.
