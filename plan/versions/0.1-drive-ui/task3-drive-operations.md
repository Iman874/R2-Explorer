# Task 3 - Operasi Drive

## Judul

Operasi file ala Drive: multi-select, star, trash, move/copy, rename, clipboard, share.

## Deskripsi

Menambah operasi Drive inti di halaman file: seleksi banyak item (checkbox + toolbar batch),
star, trash dengan restore dan undo notification, move/copy rekursif lewat dialog pohon folder,
rename inline (F2), clipboard (Ctrl+C/X/V), drag-move, download folder ZIP, dan share.

## Tujuan Teknis

- Move/copy rekursif untuk folder, dengan pengaman anti memindahkan folder ke dalam dirinya.
- Trash menyimpan metadata `meta.trash`; restore membersihkannya.
- Undo notification untuk aksi yang bisa dibatalkan.
- Share link publik dengan password/expiry/max downloads dan share per user (viewer/editor).
- Keyboard shortcut dan dialog bantuan `?`.

## Scope

- `src/pages/files/FilesFolderPage.vue`, `FileContextMenu.vue`
- `src/components/files/MoveDialog.vue`, `MoveTreeNode.vue`, `ShareFile.vue`
- `src/driveActivity.js`, `src/driveState.js`
- Test: `FilesFolderPage.test.ts`, `FileContextMenu.test.ts`, `ShareFile.test.ts`

## Langkah Implementasi

1. Multi-select: checkbox, shift/ctrl click, toolbar aksi batch.
2. Star dan trash/restore dengan undo.
3. Dialog move/copy dengan pohon folder (komponen SFC, bukan runtime template).
4. Rename inline, clipboard, drag-move, ZIP download folder.
5. Share link + izin per user; catat activity lokal.

## Output yang Diharapkan

Semua operasi file Drive inti bekerja di UI tanpa regresi fitur lama.

## Dependencies

Task 2.

## Acceptance Criteria

- Multi-select + aksi batch bekerja; seleksi dipertahankan selama item ada.
- Move folder ke dalam dirinya sendiri ditolak.
- Trash lalu restore mengembalikan file.
- Share link dan izin viewer/editor tersimpan dan terbaca lagi.
- Unit test terkait lulus.

## Estimasi

4 jam.
