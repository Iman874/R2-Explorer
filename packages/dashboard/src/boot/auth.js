import { boot } from "quasar/wrappers";
import { useAuthStore } from "stores/auth-store";
import { useMainStore } from "stores/main-store";

const SESSION_KEY = "r2_explorer_session_token";

export default boot(async ({ app, router, store }) => {
	const authStore = useAuthStore(store);
	const hasStoredToken =
		sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);

	if (hasStoredToken) {
		// Token tersimpan: coba validasi. CheckLoginInStorage mengembalikan true
		// bila berhasil, false bila token invalid (dan sudah membersihkan header).
		await authStore.CheckLoginInStorage(router, app.config.globalProperties.$q);
		return;
	}

	// Tidak ada token tersimpan: coba tanpa auth, atau redirect ke login.
	const mainStore = useMainStore(store);
	await mainStore.loadServerConfigs(
		router,
		app.config.globalProperties.$q,
		true,
	);
});
