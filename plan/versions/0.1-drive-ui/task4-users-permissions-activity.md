# Task 4 - Users, Permissions, Activity

## Judul

Manajemen user, izin per file, dan activity log di worker + UI.

## Deskripsi

Menambah penyimpanan user di sisi backend, izin per user per object (viewer/editor),
enforcement izin pada operasi tulis, serta activity log yang bisa dibaca halaman
Activity dan tab Details.

## Tujuan Teknis

- User disimpan di `.r2-explorer/users.json` di bucket R2 pertama; password di-hash SHA-256.
- Izin disimpan di `.r2-explorer/permissions.json` (role viewer/editor per key per user).
- Activity disimpan di `.r2-explorer/activity.json` dan dibaca UI (server-first, fallback lokal).
- Middleware worker menolak operasi tulis untuk user viewer pada key yang dibatasi.
- Endpoint baru:
  - `GET/POST /api/users`, `DELETE /api/users/:username`
  - `GET/POST /api/buckets/:bucket/:key/permissions`, `DELETE .../permissions/:username`
  - `GET/POST /api/buckets/:bucket/activity`

## Scope

- `packages/worker/src/foundation/users.ts`, `permissions.ts`, `accessControl.ts`, `activityLog.ts`
- `packages/worker/src/modules/users/*`, `modules/buckets/listActivity.ts`, `recordActivity.ts`
- `packages/worker/src/index.ts` (registrasi route + enforcement)
- `packages/worker/tests/integration/users.test.ts`, `permissions.test.ts`, `activity.test.ts`
- `packages/dashboard/src/components/main/SettingsDialog.vue` (tab Users)
- `packages/dashboard/src/pages/activity/ActivityPage.vue`
- `packages/dashboard/src/pages/files/FilesFolderPage.vue` (tab Activity di details)

## Langkah Implementasi

1. Foundation user store (baca/tulis JSON, hash password, validasi).
2. Permission store + access control helper (role per key).
3. Middleware enforcement untuk operasi tulis.
4. Activity log: catat aksi tulis, endpoint list.
5. UI: kelola user di Settings, halaman Activity, tab Activity per file.
6. Test integrasi worker untuk ketiga endpoint.

## Output yang Diharapkan

Admin bisa mengelola user dan izin, activity tercatat di server dan tampil di UI,
user viewer tidak bisa menulis pada key yang dibatasi.

## Dependencies

Task 3 (aksi Drive yang dicatat) dan worker dasar yang sudah ada.

## Acceptance Criteria

- CRUD user bekerja; password tidak pernah dikembalikan mentah.
- Izin viewer/editor ditegakkan pada operasi tulis (403 bila ditolak).
- Activity server tampil di halaman Activity dan tab Details.
- Test integrasi users/permissions/activity lulus.

## Estimasi

4 jam.
