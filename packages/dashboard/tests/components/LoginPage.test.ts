import { flushPromises } from "@vue/test-utils";
import { api } from "boot/axios";
import LoginPage from "pages/auth/LoginPage.vue";
import { useAuthStore } from "stores/auth-store";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockServerConfig, mountWithContext } from "../helpers";

describe("LoginPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders login form with Sign in title", async () => {
		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		expect(wrapper.text()).toContain("Sign in");
	});

	it("has remember me toggle defaulting to true", async () => {
		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		expect(wrapper.vm.form.remind).toBe(true);
	});

	it("calls authStore.LogIn on form submit", async () => {
		// Mock the API to return a valid config (LogIn calls loadServerConfigs internally)
		const serverConfig = mockServerConfig();
		vi.mocked(api.get).mockResolvedValue({ data: serverConfig });

		Object.defineProperty(window, "location", {
			value: {
				href: "http://localhost/auth/login",
				origin: "http://localhost",
			},
			writable: true,
		});

		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		wrapper.vm.form.username = "admin";
		wrapper.vm.form.password = "secret";

		await wrapper.vm.onSubmit();
		await flushPromises();

		// Verify the auth header was set (LoginPage uses the real authStore)
		const expectedToken = btoa("admin:secret");
		expect(api.defaults.headers.common.Authorization).toBe(
			`Basic ${expectedToken}`,
		);
	});

	it("shows error message on login failure", async () => {
		vi.mocked(api.get).mockRejectedValue({
			response: { status: 401, data: "Unauthorized" },
		});

		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		wrapper.vm.form.username = "admin";
		wrapper.vm.form.password = "wrong";

		// Tanpa rethrow: kegagalan login hanya menampilkan pesan, tidak melempar error.
		await wrapper.vm.onSubmit();
		await flushPromises();

		expect(wrapper.vm.showError).toBe("Invalid username or password");
		expect(wrapper.vm.loading).toBe(false);
	});

	it("requires username and password before calling the API", async () => {
		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		// Form kosong: tidak boleh memanggil jaringan, cukup tampilkan pesan.
		await wrapper.vm.onSubmit();

		expect(api.get).not.toHaveBeenCalled();
		expect(wrapper.vm.showError).toBe("Isi username dan password");
		expect(wrapper.vm.loading).toBe(false);
	});

	it("sets loading state during submit", async () => {
		let resolveApi: (value: any) => void;
		const apiPromise = new Promise((r) => {
			resolveApi = r;
		});
		vi.mocked(api.get).mockReturnValue(apiPromise as any);

		const wrapper = await mountWithContext(LoginPage, {
			initialRoute: "/auth/login",
		});

		expect(wrapper.vm.loading).toBe(false);

		// onSubmit memvalidasi field kosong lebih dulu, jadi isi form seperti pengguna nyata.
		wrapper.vm.form.username = "admin";
		wrapper.vm.form.password = "admin";

		const submitPromise = wrapper.vm.onSubmit();
		expect(wrapper.vm.loading).toBe(true);

		Object.defineProperty(window, "location", {
			value: {
				href: "http://localhost/auth/login",
				origin: "http://localhost",
			},
			writable: true,
		});

		resolveApi!({ data: mockServerConfig() });
		await submitPromise;
		expect(wrapper.vm.loading).toBe(false);
	});
});
