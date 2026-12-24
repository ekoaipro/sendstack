# WA BLAST — Chrome Extension

WA BLAST adalah extension Chrome Manifest V3 untuk membantu pengguna mengelola pengiriman pesan yang relevan melalui WhatsApp Web dan Gmail. Aplikasi web SendStack di repository induk tetap dipertahankan; extension ini berada di folder `chrome-extension/`.

## Fitur

- Panel pengiriman WhatsApp Web dan Gmail.
- Impor daftar kontak dari CSV.
- Tempel nomor satu per baris atau salin tabel dari spreadsheet.
- Deteksi kolom nama, nomor telepon, dan email.
- Penghapusan kontak duplikat berdasarkan nomor/email sesuai mode pengiriman.
- Template pesan dengan variabel seperti `{{Name}}`.
- Pengaturan jeda, batch, cooldown, dan batas harian.
- Statistik dan log hasil pengiriman.

## Build

Persyaratan: Node.js 20 atau lebih baru dan npm.

```bash
cd chrome-extension
npm ci
npm run typecheck
npm run build
```

Hasil build ada di `chrome-extension/dist/`.

## Pasang di Chrome

1. Jalankan build di atas.
2. Buka `chrome://extensions`.
3. Aktifkan **Developer mode**.
4. Klik **Load unpacked**.
5. Pilih folder `chrome-extension/dist`.
6. Buka WhatsApp Web atau Gmail, lalu klik ikon WA BLAST.

## Format tempel kontak

- Satu nomor telepon per baris; atau
- Salin tabel spreadsheet dengan kolom seperti Nama, Phone, Email.
- Untuk data CSV, gunakan baris pertama sebagai header, misalnya `Name,Phone,Email`.

## Catatan penggunaan

Gunakan extension hanya untuk kontak yang memberikan persetujuan menerima pesan. Patuhi ketentuan WhatsApp, Gmail, privasi, dan peraturan anti-spam yang berlaku. Jeda dan batas harian adalah kontrol kehati-hatian, bukan jaminan bebas pembatasan platform.

## Status

Versi extension: 1.1.0. Fitur impor XLSX langsung dan integrasi lisensi KAFA Digital belum termasuk dalam rilis ini.
