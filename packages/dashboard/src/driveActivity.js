// Riwayat aktivitas file disimpan lokal di browser (localStorage).
// Tidak ada endpoint server untuk activity/history, jadi ini catatan per-perangkat.

const STORAGE_KEY = "r2drive:activity";
const MAX_ENTRIES = 300;

export const ACTIVITY_META = {
	star: { icon: "star", label: "Added to Starred" },
	unstar: { icon: "star_outline", label: "Removed from Starred" },
	trash: { icon: "delete", label: "Moved to Trash" },
	restore: { icon: "restore", label: "Restored from Trash" },
	move: { icon: "drive_file_move", label: "Moved" },
	rename: { icon: "edit", label: "Renamed" },
	download: { icon: "download", label: "Downloaded" },
	share: { icon: "share", label: "Share link created" },
	unshare: {
		icon: "link_off",
		label: "Share link revoked",
	},
	delete: { icon: "delete_forever", label: "Deleted permanently" },
};

export function readActivity() {
	try {
		const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
		return Array.isArray(parsed) ? parsed : [];
	} catch (e) {
		// Data rusak dianggap kosong.
		return [];
	}
}

/**
 * Mencatat satu aksi ke riwayat.
 *
 * @param {{ bucket: string, key: string, name: string, action: string }} event
 * @returns {Array<object>} seluruh riwayat setelah ditambah
 */
export function recordActivity({ bucket, key, name, action }) {
	const entries = readActivity();
	entries.unshift({
		id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		bucket,
		key,
		name,
		action,
		at: new Date().toISOString(),
	});
	const trimmed = entries.slice(0, MAX_ENTRIES);
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
	} catch (e) {
		// localStorage penuh/diblokir; riwayat tidak tersimpan.
	}
	return trimmed;
}

/**
 * Mengambil riwayat untuk satu file, terbaru lebih dulu.
 */
export function activityFor(bucket, key) {
	return readActivity().filter(
		(entry) => entry.bucket === bucket && entry.key === key,
	);
}

/**
 * Mengambil seluruh riwayat satu bucket, terbaru lebih dulu.
 */
export function activityForBucket(bucket) {
	return readActivity().filter((entry) => entry.bucket === bucket);
}

/**
 * Menghapus seluruh riwayat aktivitas.
 */
export function clearActivity() {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch (e) {
		// localStorage tidak tersedia; tidak ada yang perlu dihapus.
	}
}
