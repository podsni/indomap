# Changelog

Semua perubahan signifikan pada proyek **IndoMap Pro** dicatat di sini.

## [2.2.0] - 2026-06-14 (Sesi Ini)

### Added

- **Multi-Level GIS Visualizer:** Implementasi visualisasi peta 4-level (Provinsi -> Kota -> Kecamatan -> Desa) menggunakan Leaflet dan GeoJSON dinamis.
- **Performance Cache Engine:** Sistem caching dua tingkat (In-memory + Disk) untuk endpoint GeoJSON guna memastikan pemuatan peta yang instan.
- **Advanced 4-Level Address Mapping:** Sistem pemetaan kode wilayah yang akurat untuk menghubungkan database SQLite dengan sumber GeoJSON eksternal.
- **Interactive API Playground:** Dokumentasi API interaktif yang terintegrasi langsung dalam dashboard untuk pengujian endpoint secara real-time.
- **API Health Check & Logging:** Endpoint `/health` dan middleware logging Hono untuk pemantauan stabilitas sistem.
- **Visual Enhancements:**
  - Sidebar premium dengan desain Glassmorphism dan efek blur.
  - Kartu alamat berbasis CSS Grid yang simetris dan responsif.
  - Integrasi Lucide Icons untuk navigasi yang lebih intuitif.
- **Mobile-First Responsive Design:** Optimalisasi penuh untuk perangkat mobile dengan sidebar yang dapat beradaptasi.

### Changed

- **API Architecture:** Refactor `api.ts` dengan pola asinkronus dan penanganan error yang lebih tangguh.
- **Type Safety:** Migrasi total dari `any` ke interface TypeScript yang ketat (`AddressRow`, `GeoJSONCollection`, dll).
- **Styling System:** Modernisasi CSS menggunakan variabel kustom (CSS Variables) untuk kemudahan pemeliharaan.
- **Build Configuration:** Penyesuaian `tsconfig.json` untuk mengabaikan script utility dalam proses kompilasi utama.

### Fixed

- **Coordinate Precision:** Perbaikan perhitungan rata-rata koordinat untuk penempatan pin peta yang lebih akurat.
- **UI Consistency:** Memperbaiki penyelarasan teks dan elemen visual di berbagai ukuran layar.
- **Zero Warnings Gate:** Pembersihan console logs dan variabel tidak terpakai untuk memenuhi standar `oxlint`.

---

## [2.1.0] - 2026-06-14

### Added

- Implementasi awal dashboard monitoring dengan grafik statistik (placeholder).
- Fitur pencarian alamat global berbasis SQLite `LIKE` operator.
- Skema database `indonesia_addr.db` dengan indeks pada kolom-kolom utama.

### Changed

- Migrasi backend dari script sederhana ke Hono framework untuk performa lebih baik.

---

## [1.0.0] - 2026-02-19

### Added

- Inisialisasi awal proyek menggunakan Bun + TypeScript + Oxc template.
- Struktur folder dasar dan script scraping data awal.

---

_Format changelog ini didasarkan pada [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), dan proyek ini mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html)._
