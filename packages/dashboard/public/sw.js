// Service worker sederhana untuk offline shell R2 Drive.
// Aset statis (JS/CSS/ikon) di-cache saat runtime; navigasi memakai
// network-first dengan fallback ke index.html yang tersimpan.
// Catatan: data bucket tetap butuh jaringan karena berasal dari API R2.

const CACHE_NAME = "r2drive-shell-v1";

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(["/", "/index.html"]))
			.catch(() => undefined)
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const request = event.request;
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// API: network-first, fallback ke cache untuk respons JSON (listing/metadata)
	// supaya daftar file yang pernah dibuka masih tampil saat offline.
	// Body file (biner) tidak pernah di-cache.
	if (url.pathname.startsWith("/api/")) {
		if (request.method === "GET") {
			event.respondWith(
				fetch(request)
					.then((response) => {
						const contentType = response.headers.get("content-type") || "";
						if (response.ok && contentType.includes("application/json")) {
							const copy = response.clone();
							caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
						}
						return response;
					})
					.catch(() => caches.match(request)),
			);
		}
		return;
	}

	if (url.pathname.startsWith("/share/")) {
		return;
	}

	// Navigasi halaman: network-first, fallback ke shell yang tersimpan.
	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request)
				.then((response) => {
					const copy = response.clone();
					caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy));
					return response;
				})
				.catch(() => caches.match("/index.html")),
		);
		return;
	}

	// Aset statis: cache-first, perbarui cache di belakang layar.
	event.respondWith(
		caches.match(request).then((cached) => {
			const network = fetch(request)
				.then((response) => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
					}
					return response;
				})
				.catch(() => cached);
			return cached || network;
		}),
	);
});
