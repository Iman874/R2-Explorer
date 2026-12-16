# Task 2 - File Browsing

## Judul

Halaman file Drive: list/grid, thumbnail, preview, sorting, breadcrumb.

## Deskripsi

Membangun ulang `FilesFolderPage` agar browsing file terasa seperti Drive: header
breadcrumb, toolbar ikon, kolom Name/Last modified/File size, baris hover/selection,
grid tile dengan thumbnail, skeleton loading, empty state, dan preview file.

## Tujuan Teknis

- `src/fileTypes.js`: pemetaan ekstensi ke ikon dan warna Drive.
- `FileThumb.vue`: ikon berwarna dan thumbnail gambar lazy-load
  (IntersectionObserver, cache object URL per sesi, batas ukuran 10 MB).
- Mode list/grid disimpan sebagai preferensi; sorting kolom Name/Modified/Size.
- Preview file (`FilePreview.vue`) mendukung navigasi prev/next dan fallback cache offline.

## Scope

- `src/pages/files/FilesFolderPage.vue`
- `src/components/files/FileThumb.vue`
- `src/components/preview/FilePreview.vue`
- `tests/components/FilesFolderPage.test.ts`, `FilePreview.test.ts`

## Langkah Implementasi

1. Header breadcrumb dan toolbar (refresh, view toggle, details, upload).
2. Baris file full-width ala Drive dan grid tile (thumbnail 16:10 + nama).
3. FileThumb dengan lazy-load thumbnail dan fallback ikon berwarna.
4. Skeleton, empty state per view, dan infinite scroll dengan cursor.
5. Preview dengan navigasi antar file dan fallback cache.

## Output yang Diharapkan

Halaman file dengan tampilan list/grid Drive, thumbnail gambar, preview, dan sorting yang bekerja.

## Dependencies

Task 1 (token dan shell).

## Acceptance Criteria

- List dan grid bisa ditukar dan preferensinya tersimpan.
- Thumbnail gambar muncul untuk file kecil; file besar memakai ikon.
- Preview bisa pindah file sebelumnya/berikutnya.
- Unit test halaman file lulus.

## Estimasi

4 jam.
