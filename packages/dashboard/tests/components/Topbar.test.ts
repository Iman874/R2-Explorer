import Topbar from "components/main/Topbar.vue";
import { useMainStore } from "stores/main-store";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

describe("Topbar", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders the app title", async () => {
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});

		expect(wrapper.text()).toContain("Drive");
	});

	it("hides BucketPicker when only 1 bucket", async () => {
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.buckets = [{ name: "only-one" }] as any;
		await wrapper.vm.$nextTick();

		expect(wrapper.findComponent({ name: "BucketPicker" }).exists()).toBe(
			false,
		);
	});

	it("shows BucketPicker when more than 1 bucket", async () => {
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.buckets = [{ name: "bucket-a" }, { name: "bucket-b" }] as any;
		await wrapper.vm.$nextTick();

		expect(wrapper.findComponent({ name: "BucketPicker" }).exists()).toBe(true);
	});

	it("emits toggle event when menu button clicked", async () => {
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});

		// First QBtn in the template is the menu toggle button
		const btns = wrapper.findAllComponents({ name: "QBtn" });
		await btns[0].trigger("click");

		expect(wrapper.emitted("toggle")).toBeTruthy();
	});

	it("shows the offline chip while the browser is offline", async () => {
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});

		Object.defineProperty(navigator, "onLine", {
			get: () => false,
			configurable: true,
		});
		window.dispatchEvent(new Event("offline"));
		await wrapper.vm.$nextTick();
		expect(wrapper.text()).toContain("Offline");

		Object.defineProperty(navigator, "onLine", {
			get: () => true,
			configurable: true,
		});
		window.dispatchEvent(new Event("online"));
		await wrapper.vm.$nextTick();
		expect(wrapper.text()).not.toContain("Offline");
	});

	it("remembers searches and reuses them as suggestions", async () => {
		localStorage.clear();
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.query = "alpha";
		wrapper.vm.emitSearch();

		expect(JSON.parse(localStorage.getItem("r2drive:recent-searches"))).toEqual(
			["alpha"],
		);
		expect(wrapper.vm.$bus.emit).toHaveBeenCalledWith("drive:search", "alpha");

		wrapper.vm.query = "";
		wrapper.vm.applySuggestion("alpha");
		expect(wrapper.vm.query).toBe("alpha");
	});

	it("deduplicates recent searches", async () => {
		localStorage.clear();
		const wrapper = await mountWithContext(Topbar, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.query = "alpha";
		wrapper.vm.emitSearch();
		wrapper.vm.query = "beta";
		wrapper.vm.emitSearch();
		wrapper.vm.query = "alpha";
		wrapper.vm.emitSearch();

		expect(wrapper.vm.recentSearches).toEqual(["alpha", "beta"]);
	});
});
