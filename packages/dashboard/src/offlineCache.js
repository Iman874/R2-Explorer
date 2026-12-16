// Cache isi file untuk akses offline, memakai Cache Storage browser.
// Hanya file yang sengaja ditandai user yang disimpan (bukan seluruh bucket).

const CACHE_NAME = "r2drive-files-v1";

function fileUrl(bucket, key) {
	return `${location.origin}/__offline__/${encodeURIComponent(bucket)}/${encodeURIComponent(key)}`;
}

function bucketPrefix(bucket) {
	return `${location.origin}/__offline__/${encodeURIComponent(bucket)}/`;
}

function hasCacheStorage() {
	return typeof caches !== "undefined";
}

/**
 * Menyimpan isi file ke cache offline.
 *
 * @param {string} bucket nama bucket
 * @param {string} key key objek
 * @param {ArrayBuffer} data isi file
 * @returns {Promise<boolean>} true bila tersimpan
 */
export async function cacheFile(bucket, key, data) {
	if (!hasCacheStorage()) return false;
	const cache = await caches.open(CACHE_NAME);
	await cache.put(
		fileUrl(bucket, key),
		new Response(data, {
			headers: { "content-type": "application/octet-stream" },
		}),
	);
	return true;
}

/**
 * Membaca isi file dari cache offline, atau null bila tidak ada.
 */
export async function getCachedFile(bucket, key) {
	if (!hasCacheStorage()) return null;
	const cache = await caches.open(CACHE_NAME);
	const response = await cache.match(fileUrl(bucket, key));
	return response ? await response.arrayBuffer() : null;
}

/**
 * Daftar key file yang tersimpan offline untuk satu bucket.
 */
export async function listCachedFiles(bucket) {
	if (!hasCacheStorage()) return [];
	const cache = await caches.open(CACHE_NAME);
	const requests = await cache.keys();
	const prefix = bucketPrefix(bucket);
	return requests
		.filter((request) => request.url.startsWith(prefix))
		.map((request) => decodeURIComponent(request.url.slice(prefix.length)));
}

/**
 * Menghapus satu file dari cache offline.
 */
export async function removeCachedFile(bucket, key) {
	if (!hasCacheStorage()) return;
	const cache = await caches.open(CACHE_NAME);
	await cache.delete(fileUrl(bucket, key));
}
