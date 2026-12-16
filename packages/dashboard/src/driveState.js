// State khusus UI Drive (star, trash) yang disimpan di customMetadata objek R2.
// Konvensi:
//   customMetadata.r2d = JSON { v:1, star: true|false, trash: { key, at } | null }
// Trash = soft-delete: file dipindah ke prefix __trash__/<timestamp>/ dan metadata
// dicatat, sehingga bisa direstore atau dihapus permanen.

export const TRASH_PREFIX = "__trash__/";
export const DRIVE_META_KEY = "r2d";

export function encodeDriveMeta(meta) {
	return JSON.stringify({ v: 1, ...meta });
}

export function parseDriveMeta(obj) {
	try {
		if (obj?.customMetadata?.[DRIVE_META_KEY]) {
			return JSON.parse(obj.customMetadata[DRIVE_META_KEY]);
		}
	} catch (e) {
		// Metadata rusak dianggap tidak ada; jangan gagalkan listing.
	}
	return {};
}

export function isTrashed(row) {
	return Boolean(parseDriveMeta(row).trash);
}

export function isStarred(row) {
	return Boolean(parseDriveMeta(row).star);
}

export function isHiddenDriveKey(key) {
	if (!key) return false;
	if (key.startsWith(".r2-explorer")) return true;
	if (key.startsWith(TRASH_PREFIX)) return true;
	return false;
}
