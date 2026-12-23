# Plan Design - Drive UI 0.1

Status: selesai dikerjakan (lokal). Dokumen ini bukan kontrak; nomor versi dan path bisa berubah.

## Latar Belakang

Fork R2-Explorer (`Iman874/R2-Explorer`) sebelumnya memakai header hijau, drawer ikon 100px,
dan tabel file gaya Quasar default. Pemilik proyek ingin dashboard yang tampilan dan fiturnya
semirip mungkin dengan Google Drive, tetap dideploy lewat GitHub Actions ke Cloudflare
Workers/R2 tanpa mengubah cara deploy.

## Tujuan (terukur)

1. Shell aplikasi mengikuti Drive: topbar putih dengan search pill, sidebar 240px berisi
   tombol New dan navigasi pill, konten putih, mode gelap mengikuti tema Drive.
2. Halaman file punya breadcrumb, toolbar ikon, kolom Name/Last modified/File size,
   baris file dengan hover/selection Drive, context menu berikon, list/grid, thumbnail.
3. Fitur Drive inti tersedia: multi-select, star, trash + restore, move/copy rekursif,
   rename inline, clipboard, share link + izin per user, activity, settings, offline.
4. Semua fitur lama tetap jalan: upload drag/drop, preview, metadata, delete,
   infinite scroll, bucket switcher, email view.
5. Verifikasi terukur: unit test worker + dashboard lulus, e2e Playwright lulus,
   `pnpm build-dashboard` sukses, audit computed style light/dark di browser.

## Scope

Dikerjakan:
- `packages/dashboard/src` (shell, halaman file, komponen, store, boot, CSS)
- `packages/dashboard/e2e`, `packages/dashboard/tests`, `playwright.config.ts`
- `packages/worker/src` (endpoint user, permission, activity, enforcement)
- `packages/worker/tests` (test integrasi baru)
- `plan/versions/0.1-drive-ui/`

Tidak dikerjakan (jujur di luar scope):
- Kuota storage dari server: R2 tidak punya kuota; kuota di app hanya angka pilihan user.
- Cache offline otomatis untuk semua file: hanya file yang ditandai manual.
- Branding resmi Google (logo/nama Google Drive tidak dipakai).
- Commit/push otomatis ke remote.

## Breakdown Task

Rincian ada di file task:

1. `task1-shell-ui.md` - shell, topbar, sidebar, login, tema.
2. `task2-file-browsing.md` - halaman file, list/grid, thumbnail, preview, sorting.
3. `task3-drive-operations.md` - multi-select, star, trash, move/copy, rename, clipboard, share.
4. `task4-users-permissions-activity.md` - store user, permission per key, activity server.
5. `task5-offline-pwa.md` - service worker, cache listing dan file, boot offline.
6. `task6-verification.md` - unit test, e2e, build, audit CSS.

## Design Teknis

File terdampak utama:
- `packages/dashboard/src/layouts/MainLayout.vue`, `components/main/Topbar.vue`, `LeftSidebar.vue`
- `packages/dashboard/src/pages/files/FilesFolderPage.vue`, `FileContextMenu.vue`, `ShareFile.vue`
- `packages/dashboard/src/components/files/MoveDialog.vue`, `MoveTreeNode.vue`, `FileThumb.vue`
- `packages/dashboard/src/components/main/SettingsDialog.vue`, `pages/activity/ActivityPage.vue`
- `packages/dashboard/src/stores/main-store.js`, `boot/theme.js`, `boot/pwa.js`
- `packages/dashboard/src/offlineCache.js`, `driveActivity.js`, `driveState.js`, `fileTypes.js`
- `packages/dashboard/src/css/app.scss`
- `packages/worker/src/index.ts`, `foundation/users.ts`, `permissions.ts`, `accessControl.ts`, `activityLog.ts`
- `packages/worker/src/modules/users/*`, `modules/buckets/listActivity.ts`, `recordActivity.ts`

Endpoint baru di worker (di balik basic auth yang sudah ada):
- `GET/POST /api/users`, `DELETE /api/users/:username`
- `GET/POST /api/buckets/:bucket/:key/permissions`, `DELETE .../permissions/:username`
- `GET/POST /api/buckets/:bucket/activity`

Penyimpanan: user di `.r2-explorer/users.json` (SHA-256 password), izin di
`.r2-explorer/permissions.json` (role viewer/editor per key), activity di
`.r2-explorer/activity.json`, semuanya di bucket R2 pertama yang terdaftar.

Flow data tidak berubah untuk fitur lama: pencarian lewat `$bus` (`drive:search`),
listing lewat `apiHandler.fetchFilePage`, context menu tetap meng-emit event yang sama.
Enforcement: middleware worker memeriksa role editor untuk operasi tulis per key.

## Dampak ke Sistem

- Dashboard dan worker sama-sama berubah; kontrak API lama tetap kompatibel,
  endpoint baru hanya menambah.
- Risiko regresi: behavior baris (klik vs dobel klik), context menu di dua tempat,
  menu bucket, dan restart e2e. Mitigasi: 147 unit test dashboard, 106 test worker,
  53 e2e Playwright, dan audit browser terukur.
- Catatan lingkungan: Wrangler Local Explorer proxy crash di Node 26 saat beban e2e;
  `playwright.config.ts` menonaktifkannya (`X_LOCAL_EXPLORER=false`) dan memakai
  `127.0.0.1`. Backend dev manual sebaiknya dijalankan dengan env yang sama.
- Kios/lapangan tidak terdampak: ini aplikasi web admin, bukan kios.

## Update - putaran 7 (login native + progress ZIP)

Dua keluhan pemilik ditutup:

- Dialog login basic auth bawaan browser (tampak seperti prompt JS) muncul sebelum halaman
  login aplikasi. Penyebab: middleware `hono/basicAuth` mengirim `WWW-Authenticate`.
  Diganti middleware sendiri di `packages/worker/src/index.ts` yang tetap memvalidasi
  kredensial config dan user store, tetapi tidak mengirim header itu. Terverifikasi:
  `HTTP/1.1 401 Unauthorized` tanpa `WWW-Authenticate`; login valid tetap 200.
- Unduh ZIP dibuat ulang dengan panel transfer ala Google Drive di kanan bawah
  (`drive-transfer-panel`): nama arsip, jumlah item, progress bar, persen, tombol
  batal, status selesai/gagal. Progress dihitung dari byte (`sizeRaw`) dan tetap
  bergerak saat ukuran file tidak diketahui; 8% terakhir disisakan untuk `zipSync`.

Test: worker 108 lulus (2 test baru: tanpa `WWW-Authenticate`, header rusak), dashboard
149 lulus (2 test baru: progress per byte, pembatalan), e2e 53 lulus, build sukses.

## Update - putaran 8 (login bersih tanpa JS lama)

Keluhan "login masih pakai JS, terlihat website lama" ditutup di dua tempat:

- `packages/dashboard/index.html`: loader pra-aplikasi yang dulu disuntik lewat
  `<script> elem.innerHTML = ...` diganti splash HTML/CSS statis (logo SVG + ring
  berputar, ikut dark mode dan `prefers-reduced-motion`). Tidak ada JavaScript inline
  sama sekali; Vue mengosongkan container saat mount sehingga splash hilang sendiri.
- `packages/dashboard/src/pages/auth/LoginPage.vue`: kartu login dirapikan - label
  eksplisit di atas input, `form` + `@submit.prevent` (Enter berfungsi, tanpa handler
  klik ganda), validasi field kosong sebelum memanggil API, pesan error dengan ikon dan
  `role="alert"`, tombol tampil/sembunyikan password dengan aria-label, serta footer
  kecil. `authStore` dipanggil di `setup()` agar binding Pinia pasti aktif.

## Update - putaran 9 (ikon hover + share folder)

- Ikon/thumbnail baris tidak lagi hilang saat hover. Penyebab: CSS menyembunyikan
  `.drive-row-thumb` ketika `.drive-check-wrap` muncul. Sekarang checkbox memesan ruang
  tetap dengan `visibility`, jadi ikon tetap tampil 24px dan nama file tidak bergeser.
- Share link folder (eksternal):
  - `createShareLink` menerima key folder (berakhiran "/"), memverifikasi prefix lewat
    `bucket.list`, dan menyimpan `isFolder: true` di metadata.
  - `GET /share/:id` untuk folder mengembalikan halaman HTML daftar file (tanpa script,
    nama di-escape). `?path=` mengunduh satu file di dalam folder; `..` ditolak 400.
  - Password, expiry, dan max downloads tetap berlaku; hitungan unduhan bertambah per file.
  - UI: context menu dan panel detail menampilkan "Share folder link" untuk folder,
    dialog berjudul "Share Folder" dengan penjelasan singkat.

Test: worker 113 lulus (5 test folder share baru), dashboard 159 lulus (3 test UI baru),
e2e 53 lulus, build sukses.

## Update - putaran 10 (modernisasi tampilan)

Keluhan "UI terlalu kaku" dijawab dengan lapisan desain, bukan ganti framework:

- Token baru: skala radius (8/12/20), elevasi berlapis (elev-1/2/3), border lembut,
  permukaan translusen, kurva gerak `--drive-ease` dan durasi `--drive-dur`.
- Topbar memakai `backdrop-filter: blur(12px)` dengan latar translusen (light dan dark).
- Item navigasi 40px dengan sudut 12px; tombol New punya elevasi dan animasi tekan.
- Grid tile: sudut 16px, border lembut, angkat 2px + elevasi saat hover.
- Menu, dialog, input, notifikasi, dan tombol memakai radius/elevasi baru dengan
  transisi 160ms; ditambah cincin fokus `:focus-visible` untuk navigasi keyboard.

Terverifikasi lewat computed style (light dan dark): nav 40px/12px, header blur 12px,
grid 16px, token dark benar. Unit 159, e2e 53, build sukses.

## Update - putaran 11 (Settings bergaya shadcn)

Settings didesain ulang mengikuti bahasa visual shadcn, tanpa mengganti framework:

- Header dialog dengan judul + deskripsi, garis pemisah tipis, maks lebar 640px.
- Section Appearance/Account/Users/About dengan judul + deskripsi.
- Segmented control (wadah abu, item aktif seperti kartu kecil dengan elevasi).
- Switch kustom 38x22 (`role="switch"`, `aria-checked`) menggantikan q-toggle.
- Badge role, avatar inisial, tombol ikon hapus user, form grid dua kolom.
- Semua kontrol punya transisi 160ms dan cincin fokus.

Catatan: migrasi penuh ke shadcn-vue + Tailwind (mengganti Quasar) tidak dilakukan
karena berarti menulis ulang seluruh aplikasi; ini hanya lapisan desain.

Test: dashboard 159 lulus, e2e 53 lulus (selector `.set-card`), build sukses.

## Update - putaran 12 (tab settings + polish global)

- Settings dipecah menjadi tab `General`, `Account`, `Users`, `About` dengan gaya
  underline shadcn (`role="tablist"`, `role="tab"`, `aria-selected`, panel `role="tabpanel"`).
  Semua panel memakai `v-show` sehingga isi tetap ada di DOM untuk pencarian dan test.
- Lapisan global: tombol berlabel bersudut 8px dan tebal 500, separator memakai border
  lembut, tooltip 8px, tabel dibuat tenang (header 12px muted, hover baris bertransisi).

Test: dashboard 160 lulus (1 test tab baru), e2e 53 lulus, build sukses.

## Update - putaran 13 (modernisasi UI non-Settings)

Modernisasi lanjutan untuk seluruh permukaan di luar Settings, tetap memakai Quasar
dengan token dan kelas shadcn-like:

- Token baru di `app.scss`: `--drive-border-strong`, `--drive-muted-bg`, `--drive-ring`,
  `--drive-dialog-shadow`, `--drive-dialog-overlay`, plus permukaan grid netral.
- Lapisan global: menu bersudut 12px dengan padding, dialog kartu berbingkai radius 16px
  dan overlay blur, input outlined radius 10px dengan focus ring, checkbox kotak 16px,
  notifikasi, breadcrumb, tabel, serta kelas bersama `.dlg-card`, `.dlg-header`,
  `.dlg-title`, `.dlg-desc`, `.dlg-body`, `.dlg-footer`, `.dlg-btn-*`, `.dlg-empty*`.
- Sidebar: tombol New menjadi primary penuh 40px, item nav 38px dengan latar aktif abu
  dan ikon aksen, judul seksi uppercase 11px, kartu penyimpanan berbingkai, dialog Info
  memakai `.dlg-*`.
- Topbar: tinggi 60px, brand 19px 600, kolom search berbingkai dengan focus ring,
  dropdown saran bergaya menu, avatar 32px.
- Halaman file: toolbar dengan segmented control `.drive-view-toggle`, selection bar
  radius 8px, header list uppercase 11px, baris 44px dengan margin 8px dan radius 8px,
  input rename dengan ring, grid hover halus, dialog shortcuts memakai `.dlg-*`.
- Dialog: ShareFile (create + manage) memakai `.dlg-*` dengan target chip, section
  permission, empty state; CreateFolder/CreateFile/MoveDialog/FileOptions/Rename/Delete
  memakai header, deskripsi, footer tombol shadcn. Metadata dialog 640px dengan baris
  key/value dan tombol tambah/hapus bulat ber-aria-label agar selector e2e tetap cocok.
  Dialog lebar dibebaskan dari batas 560px Quasar lewat
  `.q-dialog__inner--minimized > .dlg-card`.
- Preview file: header baru `.preview-head` dengan judul 14px 600 dan tombol ikon aksi.
- Activity: judul dan spacing selaras halaman file, label grup uppercase, baris 52px.
- Context menu: item radius 8px, aksi hapus berwarna danger dan hover latar danger.
- BucketPicker: trigger 32px berbingkai radius 8px, label menu uppercase.

Test: dashboard 160 lulus (18 file), worker 113 lulus 7 skipped, e2e 53 lulus,
build sukses, verifikasi visual screenshot 1440x900 untuk file list, grid, menu New,
context menu, dialog share/metadata/rename/create folder, dan Settings.

## Definition of Done

- `pnpm lint`/Biome bersih untuk file yang diubah.
- `pnpm build-dashboard` sukses.
- Unit test dashboard (150) dan worker (108 lulus, 7 skipped) lulus.
- `pnpm test:e2e` lulus dalam satu run (53 passed).
- Audit login di browser: splash terhapus setelah mount, login valid redirect ke `/`,
  login kosong menampilkan pesan tanpa memanggil API, dark mode `#131314`.
- Penilaian visual akhir oleh pemilik proyek (agen tidak bisa melihat gambar).
