# Task 6 - Verifikasi

## Judul

Verifikasi akhir: unit test, e2e, build, dan audit CSS terukur.

## Deskripsi

Menjalankan dan merapikan seluruh gerbang verifikasi, termasuk memperbaiki infra e2e
yang flaky di mesin lokal dan mengaudit computed style light/dark di browser.

## Tujuan Teknis

- Unit test worker (`pnpm --filter r2-explorer test`) dan dashboard
  (`pnpm --filter r2-explorer-dashboard test`) lulus.
- `pnpm build-dashboard` sukses.
- `pnpm test:e2e` lulus dalam satu run tanpa retry.
- Audit CSS terukur: warna, radius, dan ukuran elemen kunci di light dan dark mode.

## Scope

- `packages/dashboard/playwright.config.ts`
- `packages/dashboard/e2e/helpers.ts`
- `packages/dashboard/e2e/drive-features.spec.ts`
- `packages/dashboard/src/css/app.scss` (koreksi ukuran hasil audit)

## Langkah Implementasi

1. Perbaiki e2e: `baseURL` ke `127.0.0.1` (Node 26 me-resolve `localhost` ke `::1`),
   override `E2E_BASE_URL` di helper, dan nonaktifkan Local Explorer proxy Wrangler
   (`X_LOCAL_EXPLORER=false`) yang crash di Node 26 saat beban tes.
2. Jalankan unit test worker dan dashboard.
3. Jalankan build lalu e2e penuh.
4. Audit di browser: computed style header/sidebar/search/tombol di light dan dark mode;
   sesuaikan token yang masih melenceng (search bar, ukuran tombol New, lebar sidebar).

## Output yang Diharapkan

Semua gerbang lulus dan tercatat; hasil audit terdokumentasi di laporan plan-design.

## Dependencies

Task 1-5.

## Acceptance Criteria

- Worker: 106 lulus, 7 skipped. Dashboard: 147 lulus. E2E: 53 lulus dalam satu run.
- Build sukses.
- Tidak ada token tema yang tertinggal antar mode.
- Format Biome bersih untuk file yang diubah (selain CRLF bawaan repo e2e).

## Estimasi

2-3 jam.
