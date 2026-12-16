import type { AppEnv } from "../types";

// Riwayat aktivitas disimpan per bucket di .r2-explorer/activity.json.
export const ACTIVITY_KEY = ".r2-explorer/activity.json";
const MAX_ENTRIES = 500;

export type ActivityEntry = {
	id: string;
	key: string;
	name: string;
	action: string;
	username?: string;
	at: string;
};

/**
 * Membaca riwayat aktivitas satu bucket. Data rusak dianggap kosong.
 */
export async function loadActivity(
	env: AppEnv,
	bucketName: string,
): Promise<ActivityEntry[]> {
	const bucket = env[bucketName] as R2Bucket | undefined;
	if (!bucket) return [];

	const object = await bucket.get(ACTIVITY_KEY);
	if (!object) return [];

	try {
		const parsed = await object.json();
		return Array.isArray(parsed) ? (parsed as ActivityEntry[]) : [];
	} catch {
		return [];
	}
}

/**
 * Menambah satu entri aktivitas (terbaru di atas) dan menyimpannya.
 * Mengembalikan daftar terbaru.
 */
export async function appendActivity(
	env: AppEnv,
	bucketName: string,
	entry: ActivityEntry,
): Promise<ActivityEntry[]> {
	const bucket = env[bucketName] as R2Bucket | undefined;
	if (!bucket) {
		throw new Error(`Bucket binding not found: ${bucketName}`);
	}

	const entries = await loadActivity(env, bucketName);
	const next = [entry, ...entries].slice(0, MAX_ENTRIES);
	await bucket.put(ACTIVITY_KEY, JSON.stringify(next, null, 2));
	return next;
}
