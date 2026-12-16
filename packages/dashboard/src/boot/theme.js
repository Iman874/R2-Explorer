// Preferensi tema: light, dark, atau mengikuti sistem.

const THEME_STORAGE_KEY = "r2drive:theme";

export function systemTheme() {
	if (
		typeof window !== "undefined" &&
		window.matchMedia?.("(prefers-color-scheme: dark)").matches
	) {
		return "dark";
	}
	return "light";
}

export function resolveTheme(pref) {
	if (pref === "system") {
		return systemTheme();
	}
	return pref === "dark" ? "dark" : "light";
}

export function applyTheme(theme) {
	const root = document.documentElement;
	if (theme === "dark") {
		root.setAttribute("data-theme", "dark");
	} else {
		root.removeAttribute("data-theme");
	}
}

export function getSavedThemePref() {
	try {
		const saved = localStorage.getItem(THEME_STORAGE_KEY);
		if (saved === "dark" || saved === "light" || saved === "system") {
			return saved;
		}
	} catch (e) {
		// localStorage tidak tersedia; default terang.
	}
	return "light";
}

export function saveTheme(pref) {
	try {
		localStorage.setItem(THEME_STORAGE_KEY, pref);
	} catch (e) {
		// Abaikan; tema tetap berlaku untuk sesi ini.
	}
}

export function applyThemePref(pref, q) {
	const theme = resolveTheme(pref);
	applyTheme(theme);
	saveTheme(pref);
	// Sinkronkan juga dark mode bawaan Quasar (card, menu, dialog, input).
	q?.dark?.set?.(theme === "dark");
}

// Boot file Quasar: dipanggil sekali saat aplikasi start.
export default ({ app } = {}) => {
	const q = app?.config?.globalProperties?.$q;
	const pref = getSavedThemePref();
	const theme = resolveTheme(pref);

	applyTheme(theme);
	q?.dark?.set?.(theme === "dark");

	// Ikuti perubahan tema sistem selama preferensi "system".
	window
		.matchMedia?.("(prefers-color-scheme: dark)")
		.addEventListener?.("change", () => {
			if (getSavedThemePref() === "system") {
				const next = resolveTheme("system");
				applyTheme(next);
				q?.dark?.set?.(next === "dark");
			}
		});
};
