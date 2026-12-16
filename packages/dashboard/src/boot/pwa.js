// Registrasi service worker hanya di build produksi; dev server Vite
// tidak dilayani service worker agar HMR tidak terganggu.
export default () => {
	if (process.env.MODE === "development") {
		return;
	}
	if (!("serviceWorker" in navigator)) {
		return;
	}

	const register = () => {
		navigator.serviceWorker.register("/sw.js").catch((err) => {
			console.warn("Service worker gagal didaftarkan:", err);
		});
	};

	// Event "load" bisa sudah lewat sebelum boot berjalan; daftar langsung
	// bila dokumen sudah selesai dimuat.
	if (document.readyState === "complete") {
		register();
	} else {
		window.addEventListener("load", register, { once: true });
	}
};
