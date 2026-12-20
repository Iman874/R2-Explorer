import { flushPromises } from "@vue/test-utils";
import { api } from "boot/axios";
import SettingsDialog from "components/main/SettingsDialog.vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

describe("SettingsDialog", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		document.documentElement.removeAttribute("data-theme");
	});

	afterEach(() => {
		document.documentElement.removeAttribute("data-theme");
		localStorage.clear();
	});

	it("renders settings sections when open", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		const text = wrapper.text();
		expect(text).toContain("Settings");
		expect(text).toContain("Appearance");
		expect(text).toContain("Account");
		expect(text).toContain("About");
	});

	it("memakai tab General/Account/Users/About dan bisa berpindah", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		const tabs = wrapper.findAll('[role="tab"]');
		expect(tabs.map((tab) => tab.text())).toEqual([
			"General",
			"Account",
			"Users",
			"About",
		]);
		expect(wrapper.vm.activeTab).toBe("general");

		await tabs[1].trigger("click");
		expect(wrapper.vm.activeTab).toBe("account");
		expect(tabs[1].attributes("aria-selected")).toBe("true");
		expect(tabs[0].attributes("aria-selected")).toBe("false");
	});

	it("applies and stores dark theme when Dark is chosen", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.setTheme("dark");

		expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
		expect(localStorage.getItem("r2drive:theme")).toBe("dark");
	});

	it("stores default view and notifies the files page", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.setDefaultView("grid");

		expect(localStorage.getItem("r2drive:view")).toBe("grid");
		expect(wrapper.vm.$bus.emit).toHaveBeenCalledWith("r2drive:view", "grid");
	});

	it("persists hidden-files preference and refetches", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.setHiddenFiles(true);

		expect(localStorage.getItem("r2drive:showHidden")).toBe("true");
		expect(wrapper.vm.$bus.emit).toHaveBeenCalledWith("fetchFiles");
	});

	it("stores the storage quota", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.mainStore.setQuotaGb(20);

		expect(localStorage.getItem("r2drive:quotaGb")).toBe("20");
		expect(wrapper.vm.mainStore.quotaGb).toBe(20);
	});

	it("loads users when the dialog opens", async () => {
		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: false },
			initialRoute: "/my-bucket/files",
		});

		vi.mocked(api.get).mockResolvedValue({
			data: { users: [{ username: "bob", role: "viewer" }] },
		} as any);

		await wrapper.setProps({ modelValue: true });
		await flushPromises();

		expect(api.get).toHaveBeenCalledWith("/users");
		expect(wrapper.vm.users).toEqual([{ username: "bob", role: "viewer" }]);
	});

	it("adds a user through the API", async () => {
		vi.mocked(api.post).mockResolvedValue({
			data: { users: [] },
		} as any);
		vi.mocked(api.get).mockResolvedValue({ data: { users: [] } } as any);

		const wrapper = await mountWithContext(SettingsDialog, {
			props: { modelValue: true },
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.newUser = {
			username: "alice",
			password: "secret123",
			role: "admin",
		};
		await wrapper.vm.addUser();

		expect(api.post).toHaveBeenCalledWith("/users", {
			username: "alice",
			password: "secret123",
			role: "admin",
		});
	});
});
