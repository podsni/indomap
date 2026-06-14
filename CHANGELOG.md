# Changelog
 
 Semua perubahan signifikan pada proyek **IndoMap Pro** dicatat di sini.
 
-## [2.1.0] - 2026-06-14 (Sesi Ini)
+## [2.2.0] - 2026-06-14 (Sesi Ini)
+
+### Added
+
+- **Interactive API Playground:** Implementasi dokumentasi API interaktif di `/api/docs` yang memungkinkan pengguna untuk "Try It Out" langsung dari browser.
+- **API Health Check:** Endpoint `/health` untuk pemantauan status server secara real-time.
+- **API Logging:** Integrasi middleware `logger` dari Hono untuk visibilitas request yang lebih baik.
+- **Visual Enhancements:**
+  - **Glassmorphism Sidebar:** Desain sidebar premium dengan efek blur dan shadow yang elegan.
+  - **Grid-based Address Card:** Tata letak informasi alamat yang lebih simetris dan rapi menggunakan CSS Grid.
+  - **Loading Spinner:** Indikator visual terpadu pada logo saat pengambilan data API sedang berlangsung.
+- **Mobile Optimizations:** Peningkatan responsivitas sidebar dan kartu alamat untuk kenyamanan akses melalui smartphone.
+
+### Changed
+
+- **Code Quality:** Migrasi penggunaan `any` ke interface TypeScript yang ketat untuk meningkatkan keamanan tipe data.
+- **Styling System:** Refactor CSS untuk mendukung variabel kustom yang lebih fleksibel dan maintainable.
+- **Error Handling:** Peningkatan ketangguhan pengambilan data GeoJSON dan penanganan geolocation pada sisi klien.
+
+### Fixed
+
+- **Text Alignment:** Memperbaiki penyelarasan teks pada elemen kartu alamat agar lebih konsisten di berbagai ukuran layar.
+- **Linting Warnings:** Mencapai status "Zero Warnings" dengan menghapus console logs yang tidak diperlukan dan memperbaiki variabel yang tidak terpakai.
+
+## [2.1.0] - 2026-06-14
 
 ### Added
 
@@ -58,3 +81,11 @@ Semua perubahan signifikan pada proyek **IndoMap Pro** dicatat di sini.
 - Inisialisasi awal proyek.
 - Struktur folder dasar dan script scraping data.
+
+---
+
+*Format changelog ini didasarkan pada [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), dan proyek ini mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html).*
+