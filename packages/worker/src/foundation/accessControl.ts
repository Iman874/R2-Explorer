import { HTTPException } from "hono/http-exception";
import type { AppContext } from "../types";
import { hasEditAccess, hasReadAccess, loadPermissions } from "./permissions";

type KeyRequirement = { key: string; mode: "read" | "edit" };

// Segmen path yang bukan base64 file key.
const KEYLESS_SEGMENTS = new Set([
	"multipart",
	"shares",
	"share",
	"folder",
	"upload",
	"delete",
	"move",
	"copy",
	"activity",
]);

function decodeKey(value: string): string | null {
	try {
		return decodeURIComponent(escape(atob(value)));
	} catch {
		return null;
	}
}

function bucketFromPath(pathname: string): string | null {
	const segments = pathname.split("/").filter(Boolean);
	if (segments[0] === "api" && segments[1] === "buckets" && segments[2]) {
		return segments[2];
	}
	return null;
}

/**
 * Menentukan key objek yang disentuh sebuah request tulis beserta level akses
 * yang dibutuhkan. Semua key di body/query dikirim dalam base64.
 */
export async function extractKeyRequirements(
	c: AppContext,
): Promise<KeyRequirement[]> {
	const url = new URL(c.req.url);
	const requirements: KeyRequirement[] = [];
	const requirementsSeen = new Set<string>();
	const add = (key: string | null, mode: "read" | "edit") => {
		if (!key) return;
		const id = `${mode}:${key}`;
		if (requirementsSeen.has(id)) return;
		requirementsSeen.add(id);
		requirements.push({ key, mode });
	};

	// Key di path: /api/buckets/:bucket/:key/...
	const segments = url.pathname.split("/").filter(Boolean);
	if (segments.length >= 4) {
		const candidate = segments[3];
		if (!KEYLESS_SEGMENTS.has(candidate)) {
			add(decodeKey(candidate), "edit");
		}
	}

	// Key di query string (?key=...).
	add(decodeKey(url.searchParams.get("key") || ""), "edit");

	// Key di body JSON. Pakai clone supaya body asli tetap bisa dibaca handler;
	// hanya dicoba bila content-type memang JSON (upload biner tidak disentuh).
	const contentType = c.req.header("content-type") || "";
	if (
		["POST", "PUT", "PATCH"].includes(c.req.method) &&
		contentType.includes("application/json")
	) {
		try {
			const body = (await c.req.raw.clone().json()) as Record<
				string,
				string
			> | null;
			if (body && typeof body === "object") {
				add(decodeKey(body.key || ""), "edit");
				add(decodeKey(body.oldKey || ""), "edit");
				add(decodeKey(body.newKey || ""), "edit");
				add(decodeKey(body.sourceKey || ""), "read");
				add(decodeKey(body.destinationKey || ""), "edit");
			}
		} catch {
			// Body bukan JSON valid; abaikan dan biarkan handler yang menilai.
		}
	}

	return requirements;
}

/**
 * Middleware izin untuk user ber-role viewer global:
 * - endpoint non-bucket (user/permission management) sudah ditolak terpisah,
 * - operasi tulis bucket hanya boleh untuk key yang dibagikan dengan role editor.
 * Bila key target tidak bisa ditentukan, akses ditolak (fail-closed).
 */
export async function enforceViewerAccess(
	c: AppContext,
	next: () => Promise<void>,
): Promise<void> {
	if (c.get("authentication_role") !== "viewer") {
		await next();
		return;
	}

	// Operasi baca sudah dibatasi oleh filter listing dan cek get/head.
	if (["GET", "HEAD", "OPTIONS"].includes(c.req.method)) {
		await next();
		return;
	}

	const username = c.get("authentication_username") || "";
	const bucket = bucketFromPath(new URL(c.req.url).pathname);
	const requirements = await extractKeyRequirements(c);

	if (!bucket || requirements.length === 0) {
		throw new HTTPException(403, {
			message: "No edit access to this object",
		});
	}

	const entries = await loadPermissions(c.env);
	for (const requirement of requirements) {
		const allowed =
			requirement.mode === "edit"
				? hasEditAccess(entries, bucket, requirement.key, username)
				: hasReadAccess(entries, bucket, requirement.key, username);

		if (!allowed) {
			throw new HTTPException(403, {
				message: `No ${requirement.mode} access to ${requirement.key}`,
			});
		}
	}

	await next();
}
