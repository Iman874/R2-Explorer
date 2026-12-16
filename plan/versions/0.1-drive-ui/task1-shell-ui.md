# Task 1 - Shell UI Drive

## Judul

Shell aplikasi bergaya Google Drive: layout, topbar, sidebar, login, tema.

## Deskripsi

Mengganti shell dashboard lama dengan tata letak Drive: header 64-65px putih, search pill,
sidebar navigasi pill dengan tombol New dan storage, halaman login bergaya Google sign-in,
serta dukungan tema Light/Dark/System.

## Tujuan Teknis

- Token warna Drive terpusat di `app.scss` (light dan `[data-theme="dark"]`).
- Layout memakai `q-header`/`q-drawer` dengan kelas `drive-*`; drawer 240px.
- Preferensi tema disimpan di localStorage (`r2drive:theme`) lewat `boot/theme.js`
  dan disinkronkan ke dark mode Quasar (`q.dark.set`).

## Scope

- `src/css/app.scss`, `src/css/quasar.variables.scss`
- `src/layouts/MainLayout.vue`, `AuthLayout.vue`
- `src/components/main/Topbar.vue`, `LeftSidebar.vue`, `BucketPicker.vue`
- `src/pages/auth/LoginPage.vue`, `index.html`, `boot/theme.js`
- Test: `tests/components/MainLayout.test.ts`, `Topbar.test.ts`, `LeftSidebar.test.ts`, `LoginPage.test.ts`

## Langkah Implementasi

1. Definisikan token `--drive-*` untuk mode terang dan gelap.
2. Rebuild MainLayout: header + drawer + container halaman.
3. Topbar: brand, search pill (kirim `drive:search` lewat bus), tombol Settings/Account.
4. LeftSidebar: tombol New, item Files/Recent/Starred/Trash/Activity/Emails, storage.
5. Login page: card membulat, input outlined, tombol pill.
6. `boot/theme.js`: baca preferensi, terapkan atribut `data-theme` + `q.dark`.

## Output yang Diharapkan

Shell Drive yang responsif, konsisten di light/dark, dengan navigasi dan pencarian bekerja.

## Dependencies

Tidak ada (fondasi untuk task lain).

## Acceptance Criteria

- Header, sidebar, dan konten memakai token tema; tidak ada warna hijau lama.
- Toggle tema di Settings langsung mengubah `data-theme` dan warna Quasar.
- Unit test komponen shell lulus.

## Estimasi

3-4 jam.
