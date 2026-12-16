import { api } from "boot/axios";
import { defineStore } from "pinia";

export const useMainStore = defineStore("main", {
	state: () => ({
		// Config
		apiReadonly: true,
		auth: {},
		config: {},
		version: "",
		showHiddenFiles: false,

		// Frontend data
		buckets: [],
		storageTotal: 0,
		storageLoaded: false,
		// Kuota diatur user (R2 tidak punya kuota); 0 = tidak ditampilkan.
		quotaGb: (() => {
			try {
				return Number(localStorage.getItem("r2drive:quotaGb")) || 0;
			} catch (e) {
				return 0;
			}
		})(),
	}),
	getters: {
		serverUrl() {
			if (process.env.NODE_ENV === "development") {
				return process.env.VUE_APP_SERVER_URL || "http://localhost:8787";
			}
			return window.location.origin;
		},
	},
	actions: {
		// Terapkan data /server/config ke store. Dipakai juga saat offline
		// dengan config terakhir yang tersimpan.
		applyServerConfig: function (data) {
			this.apiReadonly = data.config?.readonly ?? true;
			this.config = data.config || {};
			this.auth = data.auth || {};
			this.version = data.version || "";
			this.showHiddenFiles = data.config?.showHiddenFiles ?? false;
			this.buckets = data.buckets || [];

			try {
				const hiddenOverride = localStorage.getItem("r2drive:showHidden");
				if (hiddenOverride !== null) {
					this.showHiddenFiles = hiddenOverride === "true";
				}
			} catch (e) {
				// localStorage tidak tersedia; pakai nilai dari server.
			}
		},
		cachedServerConfig: () => {
			try {
				const raw = localStorage.getItem("r2drive:last-config");
				return raw ? JSON.parse(raw) : null;
			} catch (e) {
				return null;
			}
		},
		async loadServerConfigs(router, q, handleError = false) {
			// This is the initial requests to server, that also checks if user needs auth

			try {
				const response = await api.get("/server/config", {
					validateStatus: (status) => status >= 200 && status < 300,
				});

				this.applyServerConfig(response.data);
				try {
					// Simpan untuk boot offline berikutnya.
					localStorage.setItem(
						"r2drive:last-config",
						JSON.stringify(response.data),
					);
				} catch (e) {
					// localStorage penuh/diblokir; offline boot tidak tersedia.
				}

				const url = new URL(window.location.href);
				if (url.searchParams.get("next")) {
					await router.replace(url.searchParams.get("next"));
				} else if (url.pathname === "/" || url.pathname === "/auth/login") {
					await router.push({
						name: "files-home",
						params: { bucket: this.buckets[0].name },
					});
				}

				return true;
			} catch (error) {
				console.log(error);

				// Offline / jaringan mati: pakai config terakhir yang tersimpan,
				// sehingga daftar file dari cache service worker tetap bisa dibuka.
				if (!error.response) {
					const cached = this.cachedServerConfig();
					if (cached) {
						this.applyServerConfig(cached);
						return true;
					}
				}

				if (error.response?.status === 302) {
					// Handle cloudflare access login page
					const nextUrl = error.response.headers.Location;
					if (nextUrl) {
						window.location.replace(nextUrl);
					}
				}

				if (handleError) {
					const respText = await error.response?.data;
					if (respText === "Authentication error: Basic Auth required") {
						await router.push({
							name: "login",
							query: { next: router.currentRoute.value.fullPath },
						});
						return;
					}

					q.notify({
						type: "negative",
						message: respText,
						timeout: 10000, // we will timeout it in 10s
					});
				} else {
					throw error;
				}
			}

			return false;
		},
		setStorageInfo: function (totalBytes, loaded) {
			this.storageTotal = totalBytes;
			this.storageLoaded = loaded;
		},
		setQuotaGb: function (value) {
			const quota = Math.max(0, Number(value) || 0);
			this.quotaGb = quota;
			try {
				if (quota > 0) {
					localStorage.setItem("r2drive:quotaGb", String(quota));
				} else {
					localStorage.removeItem("r2drive:quotaGb");
				}
			} catch (e) {
				// localStorage tidak tersedia; kuota berlaku di sesi ini saja.
			}
		},
	},
});
