# Task 5 - Offline PWA

## Judul

Dukungan offline: service worker, cache listing, cache file, boot tanpa server.

## Deskripsi

Membuat dashboard bisa dibuka dan menampilkan data terakhir saat server tidak terjangkau:
service worker meng-cache shell aplikasi dan response JSON listing, config server terakhir
disimpan di localStorage, dan file tertentu bisa disimpan manual untuk dibuka offline.

## Tujuan Teknis

- `public/sw.js`: cache-first untuk shell dan aset statis, network-first dengan fallback
  cache untuk response JSON API listing.
- `boot/pwa.js`: registrasi service worker yang tetap jalan bila event `load` sudah lewat.
- `src/offlineCache.js`: helper Cache Storage per file (simpan/baca/hapus), dipakai preview.
- `main-store.js`: simpan config terakhir `/server/config` di localStorage; saat request
  gagal karena jaringan, boot memakai config tersimpan (tidak dilempar ke login).
- Halaman file: listing terakhir per bucket+folder di-cache; saat gagal ditampilkan
  dengan notifikasi; saat `navigator.onLine` false cache dipakai langsung.

## Scope

- `packages/dashboard/public/sw.js`
- `packages/dashboard/src/boot/pwa.js`
- `packages/dashboard/src/offlineCache.js`
- `packages/dashboard/src/stores/main-store.js`
- `packages/dashboard/src/pages/files/FilesFolderPage.vue`
- `packages/dashboard/src/components/preview/FilePreview.vue`
- `packages/dashboard/tests/unit/offlineCache.test.ts`, `main-store.test.ts`

## Langkah Implementasi

1. Service worker: precache shell hasil build, strategi untuk navigasi dan JSON.
2. Boot: daftar SW tanpa bergantung `load`; fallback config tersimpan.
3. Listing cache per folder dengan fallback dan jalur cepat saat offline.
4. Per file: tombol "Make available offline", simpan ke Cache Storage, preview fallback.
5. Test unit untuk helper cache dan fallback store.

## Output yang Diharapkan

Halaman dan daftar file tetap tampil tanpa server; file yang ditandai bisa dibuka offline.

## Dependencies

Task 2.

## Acceptance Criteria

- Dengan server dimatikan setelah load online, reload menampilkan shell dan listing terakhir.
- Tidak ada spinner menggantung saat request gagal.
- File yang ditandai offline bisa dipreview tanpa server.
- Test unit offline lulus.

## Estimasi

3-4 jam.
