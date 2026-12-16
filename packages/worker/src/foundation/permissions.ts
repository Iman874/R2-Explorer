import type { AppEnv } from "../types";
import { usersBucket } from "./users";

// Izin berbagi disimpan satu file JSON di bucket yang sama dengan users.json.
export const PERMISSIONS_KEY = ".r2-explorer/permissions.json";

export type PermissionEntry = {
	bucket: string;
	key: string;
	username: string;
	// Entri lama tanpa role dianggap viewer.
	role?: "viewer" | "editor";
	createdAt: string;
};

/**
 * Membaca semua entri izin. Data rusak dianggap kosong agar akses lama tetap jalan.
 */
export async function loadPermissions(env: AppEnv): Promise<PermissionEntry[]> {
	const bucket = usersBucket(env);
	if (!bucket) return [];

	const object = await bucket.get(PERMISSIONS_KEY);
	if (!object) return [];

	try {
		const parsed = await object.json();
		return Array.isArray(parsed) ? (parsed as PermissionEntry[]) : [];
	} catch {
		return [];
	}
}

/**
 * Menyimpan seluruh entri izin.
 */
export async function savePermissions(
	env: AppEnv,
	entries: PermissionEntry[],
): Promise<void> {
	const bucket = usersBucket(env);
	if (!bucket) {
		throw new Error("No R2 bucket binding available for permission storage");
	}
	await bucket.put(PERMISSIONS_KEY, JSON.stringify(entries, null, 2));
}

/**
 * Viewer boleh membaca key bila key persis dibagikan, atau key berada di bawah
 * prefix folder yang dibagikan (entri folder selalu diakhiri "/").
 */
export function hasReadAccess(
	entries: PermissionEntry[],
	bucket: string,
	key: string,
	username: string,
): boolean {
	return entries.some(
		(entry) =>
			entry.bucket === bucket &&
			entry.username === username &&
			(entry.key === key ||
				(entry.key.endsWith("/") && key.startsWith(entry.key))),
	);
}

/**
 * Seperti hasReadAccess, tapi hanya entri ber-role editor yang dihitung.
 */
export function hasEditAccess(
	entries: PermissionEntry[],
	bucket: string,
	key: string,
	username: string,
): boolean {
	return entries.some(
		(entry) =>
			entry.bucket === bucket &&
			entry.username === username &&
			entry.role === "editor" &&
			(entry.key === key ||
				(entry.key.endsWith("/") && key.startsWith(entry.key))),
	);
}
