import { HTTPException } from "hono/http-exception";
import type { AppContext, AppEnv } from "../types";

// User tambahan disimpan di bucket R2 pertama yang ter-bind.
// Password tidak pernah disimpan mentah, hanya hash SHA-256.
export const USERS_KEY = ".r2-explorer/users.json";

export type UserRole = "admin" | "viewer";

export type StoredUser = {
	username: string;
	passwordHash: string;
	role: UserRole;
	createdAt: string;
};

/**
 * Mengembalikan binding R2 pertama, tempat users.json disimpan.
 * Null bila worker tidak punya binding bucket sama sekali.
 */
export function usersBucket(env: AppEnv): R2Bucket | null {
	for (const value of Object.values(env)) {
		if (
			value &&
			typeof value === "object" &&
			(value as R2Bucket).constructor?.name === "R2Bucket"
		) {
			return value as R2Bucket;
		}
	}
	return null;
}

/**
 * Membaca daftar user dari R2. Data rusak/tidak ada dianggap daftar kosong
 * agar login lewat config tetap berjalan.
 */
export async function loadUsers(env: AppEnv): Promise<StoredUser[]> {
	const bucket = usersBucket(env);
	if (!bucket) return [];

	const object = await bucket.get(USERS_KEY);
	if (!object) return [];

	try {
		const parsed = await object.json();
		return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
	} catch {
		return [];
	}
}

/**
 * Menyimpan daftar user. Melempar error bila tidak ada bucket binding,
 * supaya kegagalan tidak diam-diam.
 */
export async function saveUsers(
	env: AppEnv,
	users: StoredUser[],
): Promise<void> {
	const bucket = usersBucket(env);
	if (!bucket) {
		throw new Error("No R2 bucket binding available for user storage");
	}
	await bucket.put(USERS_KEY, JSON.stringify(users, null, 2));
}

/**
 * Hash SHA-256 dalam hex, sama seperti hash password share link.
 */
export async function hashPassword(password: string): Promise<string> {
	const data = new TextEncoder().encode(password);
	const digest = await crypto.subtle.digest("SHA-256", data);
	return [...new Uint8Array(digest)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

/**
 * Menolak request dari user yang bukan admin.
 * User dari basicAuth config selalu admin; user store bisa admin/viewer.
 */
export function requireAdmin(c: AppContext): void {
	if (c.get("authentication_role") !== "admin") {
		throw new HTTPException(403, {
			message: "Only admins can manage users",
		});
	}
}
