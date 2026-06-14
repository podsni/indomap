# Data Wilayah Indonesia (Ultimate Edition)

Saya telah menggabungkan seluruh data ke dalam **satu file tunggal** untuk efisiensi maksimal. Tidak ada lagi ribuan folder atau file kecil.

## Pilihan Format Data

1.  **`indonesia_addr.db` (SQLite - Rekomendasi)**
    - **Keunggulan:** Sangat cepat, bisa query langsung (SQL), dan hemat penyimpanan.
    - **Cocok untuk:** Backend API, pencarian cepat, atau aplikasi desktop.
    - **Total Data:** 81,248 baris alamat lengkap.

2.  **`indonesia_addr.json` (Single JSON)**
    - **Keunggulan:** Mudah dibaca oleh JavaScript/TypeScript.
    - **Cocok untuk:** Frontend (dimuat sekali), integrasi cepat.

## Cara Menggunakan (Contoh Query SQL)

Jika Anda ingin mencari kelurahan "BUKIT LAMA":

```sql
SELECT * FROM addresses WHERE village = 'BUKIT LAMA';
```

Jika ingin list kota di Sumatera Selatan:

```sql
SELECT DISTINCT city FROM addresses WHERE province = 'SUMATERA SELATAN';
```

## Maintenance

Gunakan script ini untuk mengupdate data secara otomatis dari sumber real:

```bash
bun run scripts/generate_final_data.ts
```

## Struktur Tabel SQLite

| Column        | Type | Description         |
| :------------ | :--- | :------------------ |
| `province`    | TEXT | Nama Provinsi       |
| `city`        | TEXT | Nama Kota/Kabupaten |
| `district`    | TEXT | Nama Kecamatan      |
| `village`     | TEXT | Nama Kelurahan/Desa |
| `postal_code` | TEXT | Kode Pos            |
| `country`     | TEXT | Indonesia           |
