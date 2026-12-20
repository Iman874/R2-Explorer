import { OpenAPIRoute } from "chanfana";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import type { AppContext, ShareMetadata } from "../../types";

// Batas jumlah object yang ditampilkan pada satu halaman share folder.
const FOLDER_PAGE_LIMIT = 1000;

/**
 * Meng-escape teks agar aman disisipkan ke HTML halaman share folder.
 * Nama object berasal dari user, jadi tidak boleh dirender mentah.
 */
function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (char) => {
		switch (char) {
			case "&":
				return "&amp;";
			case "<":
				return "&lt;";
			case ">":
				return "&gt;";
			case '"':
				return "&quot;";
			default:
				return "&#39;";
		}
	});
}

/**
 * Format ukuran byte menjadi teks ringkas untuk halaman share.
 */
function formatBytes(bytes: number | undefined): string {
	if (!bytes) return "0 B";
	const units = ["B", "KB", "MB", "GB", "TB"];
	const exponent = Math.min(
		Math.floor(Math.log(bytes) / Math.log(1024)),
		units.length - 1,
	);
	const value = bytes / 1024 ** exponent;
	return `${value >= 10 || exponent === 0 ? Math.round(value) : value.toFixed(1)} ${units[exponent]}`;
}

/**
 * Membuat halaman HTML publik yang mendaftar isi folder yang dibagikan.
 * Setiap file ditautkan ke endpoint share yang sama dengan query `path`.
 */
function buildFolderPage(
	origin: string,
	shareId: string,
	metadata: ShareMetadata,
	objects: R2Object[],
	password: string | undefined,
): string {
	const folderName =
		metadata.key.replace(/\/$/, "").split("/").pop() || "Shared folder";
	const passwordQuery = password
		? `&password=${encodeURIComponent(password)}`
		: "";

	const rows = objects
		.map((object) => {
			const relative = object.key.slice(metadata.key.length);
			if (!relative) return "";
			const href = `${origin}/share/${shareId}?path=${encodeURIComponent(relative)}${passwordQuery}`;
			return `<li class="file">
        <a href="${escapeHtml(href)}">${escapeHtml(relative)}</a>
        <span class="size">${formatBytes(object.size)}</span>
      </li>`;
		})
		.join("\n");

	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(folderName)} - Shared folder</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; font-family: Roboto, Arial, Helvetica, sans-serif; background: #f8fafd; color: #1f1f1f; }
  main { max-width: 720px; margin: 48px auto; padding: 0 20px; }
  h1 { font-size: 22px; font-weight: 500; margin: 0 0 4px; }
  p.meta { margin: 0 0 24px; color: #5f6368; font-size: 13px; }
  ul { list-style: none; margin: 0; padding: 0; background: #fff; border: 1px solid #e1e5ea; border-radius: 12px; overflow: hidden; }
  li.file { display: flex; justify-content: space-between; gap: 16px; padding: 12px 16px; border-top: 1px solid #e1e5ea; }
  li.file:first-child { border-top: 0; }
  li.file a { color: #0b57d0; text-decoration: none; word-break: break-all; }
  li.file a:hover { text-decoration: underline; }
  .size { color: #5f6368; font-size: 12px; white-space: nowrap; }
  .empty { padding: 24px 16px; color: #5f6368; }
  @media (prefers-color-scheme: dark) {
    body { background: #131314; color: #e8eaed; }
    p.meta, .size, .empty { color: #9aa0a6; }
    ul { background: #1e1f20; border-color: #28292a; }
    li.file { border-top-color: #28292a; }
    li.file a { color: #8ab4f8; }
  }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(folderName)}</h1>
  <p class="meta">${objects.length} file dibagikan</p>
  ${
		objects.length
			? `<ul>${rows}</ul>`
			: '<ul><li class="empty">Folder kosong.</li></ul>'
	}
</main>
</body>
</html>`;
}

export class GetShareLink extends OpenAPIRoute {
	schema = {
		operationId: "get-share-link",
		tags: ["Sharing"],
		summary: "Access shared file or folder",
		security: [], // Public endpoint - no auth required
		request: {
			params: z.object({
				shareId: z.string().describe("10-character share ID"),
			}),
			query: z.object({
				password: z
					.string()
					.optional()
					.describe("Password for protected shares"),
				path: z
					.string()
					.optional()
					.describe("Relative file path inside a shared folder"),
			}),
		},
		responses: {
			"200": {
				description: "File retrieved successfully",
			},
			"401": {
				description: "Password required or incorrect",
			},
			"404": {
				description: "Share link not found",
			},
			"410": {
				description: "Share link expired",
			},
			"403": {
				description: "Download limit reached",
			},
		},
	};

	async handle(c: AppContext) {
		const data = await this.getValidatedData<typeof this.schema>();
		const shareId = data.params.shareId;

		// Search all buckets for the share metadata
		let shareMetadata: ShareMetadata | null = null;
		let bucket: R2Bucket | null = null;

		for (const key in c.env) {
			if (key === "ASSETS") continue;

			const currentBucket = c.env[key] as R2Bucket;
			if (!currentBucket.get || typeof currentBucket.get !== "function") {
				continue;
			}

			const shareObject = await currentBucket.get(
				`.r2-explorer/sharable-links/${shareId}.json`,
			);

			if (shareObject) {
				shareMetadata = JSON.parse(await shareObject.text()) as ShareMetadata;
				bucket = currentBucket;
				break;
			}
		}

		if (!shareMetadata || !bucket) {
			throw new HTTPException(404, {
				message: "Share link not found",
			});
		}

		// Check expiration
		if (shareMetadata.expiresAt && Date.now() > shareMetadata.expiresAt) {
			throw new HTTPException(410, {
				message: "Share link expired",
			});
		}

		// Check download limit
		if (
			shareMetadata.maxDownloads &&
			shareMetadata.currentDownloads >= shareMetadata.maxDownloads
		) {
			throw new HTTPException(403, {
				message: "Download limit reached",
			});
		}

		// Validate password if required
		if (shareMetadata.passwordHash) {
			if (!data.query.password) {
				throw new HTTPException(401, {
					message: "Password required",
				});
			}

			const encoder = new TextEncoder();
			const passwordData = encoder.encode(data.query.password);
			const hashBuffer = await crypto.subtle.digest("SHA-256", passwordData);
			const providedHash = Array.from(new Uint8Array(hashBuffer))
				.map((b) => b.toString(16).padStart(2, "0"))
				.join("");

			if (providedHash !== shareMetadata.passwordHash) {
				throw new HTTPException(401, {
					message: "Incorrect password",
				});
			}
		}

		const origin = new URL(c.req.url).origin;

		// Folder share: tanpa `path` tampilkan daftar file, dengan `path` unduh satu file.
		if (shareMetadata.isFolder) {
			const requested = (data.query.path || "").replace(/^\/+/, "");

			if (!requested) {
				const listing = await bucket.list({
					prefix: shareMetadata.key,
					limit: FOLDER_PAGE_LIMIT,
				});
				return c.html(
					buildFolderPage(
						origin,
						shareId,
						shareMetadata,
						listing.objects,
						data.query.password,
					),
				);
			}

			// Tolak path yang mencoba keluar dari prefix folder yang dibagikan.
			if (requested.includes("..")) {
				throw new HTTPException(400, { message: "Invalid path" });
			}

			const objectKey = shareMetadata.key + requested;
			if (!objectKey.startsWith(shareMetadata.key)) {
				throw new HTTPException(400, { message: "Invalid path" });
			}

			const folderFile = await bucket.get(objectKey);
			if (!folderFile) {
				throw new HTTPException(404, {
					message: "Shared file not found",
				});
			}

			shareMetadata.currentDownloads++;
			await bucket.put(
				`.r2-explorer/sharable-links/${shareId}.json`,
				JSON.stringify(shareMetadata),
				{
					httpMetadata: { contentType: "application/json" },
					customMetadata: {
						targetBucket: shareMetadata.bucket,
						targetKey: shareMetadata.key,
					},
				},
			);

			const folderHeaders = new Headers();
			folderFile.writeHttpMetadata(folderHeaders);
			folderHeaders.set("etag", folderFile.httpEtag);
			folderHeaders.set(
				"Content-Disposition",
				`attachment; filename="${encodeURIComponent(objectKey.split("/").pop() || "download")}"`,
			);

			return new Response(folderFile.body, { headers: folderHeaders });
		}

		// Get the actual file before incrementing counter
		const file = await bucket.get(shareMetadata.key);

		if (!file) {
			throw new HTTPException(404, {
				message: "Shared file not found",
			});
		}

		// Increment download counter only after confirming file exists
		shareMetadata.currentDownloads++;
		await bucket.put(
			`.r2-explorer/sharable-links/${shareId}.json`,
			JSON.stringify(shareMetadata),
			{
				httpMetadata: { contentType: "application/json" },
				customMetadata: {
					targetBucket: shareMetadata.bucket,
					targetKey: shareMetadata.key,
				},
			},
		);

		// Return the file with proper headers
		const headers = new Headers();
		file.writeHttpMetadata(headers);
		headers.set("etag", file.httpEtag);

		// Add content disposition for download
		const fileName = shareMetadata.key.split("/").pop() || "download";
		headers.set(
			"Content-Disposition",
			`attachment; filename="${encodeURIComponent(fileName)}"`,
		);

		return new Response(file.body, {
			headers,
		});
	}
}
