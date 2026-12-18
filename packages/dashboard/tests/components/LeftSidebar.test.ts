import { flushPromises } from "@vue/test-utils";
import LeftSidebar from "components/main/LeftSidebar.vue";
import { useMainStore } from "stores/main-store";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

describe("LeftSidebar", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(globalThis, "fetch").mockResolvedValue({
			ok: false,
		} as Response);
	});

	it("shows 'Read only' label when apiReadonly is true", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.apiReadonly = true;
		await wrapper.vm.$nextTick();

		expect(wrapper.text()).toContain("Read only");
	});

	it("shows 'New' label when not readonly", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.apiReadonly = false;
		await wrapper.vm.$nextTick();

		expect(wrapper.text()).toContain("New");
	});

	it("hides 'New' when readonly", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.apiReadonly = true;
		await wrapper.vm.$nextTick();

		const btns = wrapper.findAllComponents({ name: "QBtn" });
		const newBtn = btns.find((b) => b.props("label") === "New");
		expect(newBtn).toBeUndefined();
	});

	it("shows Files button", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});

		expect(wrapper.text()).toContain("Files");
	});

	it("aktifkan hanya Recent (bukan Files) saat di halaman Recent", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/recent",
		});
		await wrapper.vm.$nextTick();

		const items = wrapper.findAll(".drive-nav-item");
		const label = (el) => el.text().replace(/\s+/g, " ").trim();
		const active = items
			.filter((el) => el.classes().includes("active"))
			.map(label);

		// Bug lama: Files aktif karena selectedApp = "files" untuk semua rute files-*.
		expect(active).toContain("Recent");
		expect(active).not.toContain("Files");
		expect(active).toHaveLength(1);
	});

	it("aktifkan Files saat berada di folder", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files/Documents",
		});
		await wrapper.vm.$nextTick();

		expect(wrapper.vm.isFilesNavActive).toBe(true);
		expect(wrapper.vm.driveView).toBe("files");
	});

	it("tidak menandai bucket aktif di halaman Recent", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/recent",
		});
		const store = useMainStore();
		store.buckets = [{ name: "my-bucket" }, { name: "other-bucket" }];
		await wrapper.vm.$nextTick();

		// Bucket adalah konteks, bukan halaman; jangan menyala bersamaan dengan Recent.
		expect(wrapper.vm.isBucketNavActive("my-bucket")).toBe(false);
		expect(wrapper.vm.isBucketNavActive("other-bucket")).toBe(false);
	});

	it("klik Files dari halaman Recent berpindah kembali ke Files", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/recent",
		});
		await wrapper.vm.$nextTick();

		// Bug lama: selectedApp === "files" di Recent, jadi gotoFiles tidak melakukan apa pun.
		wrapper.vm.gotoFiles();
		await flushPromises();

		expect(wrapper.vm.$route.name).toBe("files-home");
		expect(wrapper.vm.$route.params.bucket).toBe("my-bucket");
	});

	it("klik Files dari halaman Starred berpindah kembali ke Files", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/starred",
		});
		await wrapper.vm.$nextTick();

		wrapper.vm.gotoFiles();
		await flushPromises();

		expect(wrapper.vm.$route.name).toBe("files-home");
	});

	it("pindah bucket di halaman Recent tetap di Recent", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/recent",
		});
		await wrapper.vm.$nextTick();

		wrapper.vm.changeBucket("other-bucket");
		await flushPromises();

		expect(wrapper.vm.$route.name).toBe("files-recent");
		expect(wrapper.vm.$route.params.bucket).toBe("other-bucket");
	});

	it("pindah bucket di root Files menuju files-home bucket baru", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		await wrapper.vm.$nextTick();

		wrapper.vm.changeBucket("other-bucket");
		await flushPromises();

		// driveView "files" harus memetakan ke files-home, bukan files-files.
		expect(wrapper.vm.$route.name).toBe("files-home");
		expect(wrapper.vm.$route.params.bucket).toBe("other-bucket");
	});

	it("shows Email nav when emailRouting is enabled", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.config = { emailRouting: true } as any;
		await wrapper.vm.$nextTick();

		expect(wrapper.text()).toContain("Email");
	});

	it("hides Email nav when emailRouting is false", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});
		const store = useMainStore();
		store.config = { emailRouting: false } as any;
		await wrapper.vm.$nextTick();

		expect(wrapper.text()).not.toContain("Email");
	});

	it("shows Info button", async () => {
		const wrapper = await mountWithContext(LeftSidebar, {
			initialRoute: "/my-bucket/files",
		});

		expect(wrapper.text()).toContain("Info");
	});

	describe("isUpdateAvailable", () => {
		it("returns true when latest is newer major", async () => {
			const w = await mountWithContext(LeftSidebar, {
				initialRoute: "/my-bucket/files",
			});
			expect(w.vm.isUpdateAvailable("1.0.0", "2.0.0")).toBe(true);
		});

		it("returns true when latest is newer minor", async () => {
			const w = await mountWithContext(LeftSidebar, {
				initialRoute: "/my-bucket/files",
			});
			expect(w.vm.isUpdateAvailable("1.0.0", "1.1.0")).toBe(true);
		});

		it("returns true when latest is newer patch", async () => {
			const w = await mountWithContext(LeftSidebar, {
				initialRoute: "/my-bucket/files",
			});
			expect(w.vm.isUpdateAvailable("1.0.0", "1.0.1")).toBe(true);
		});

		it("returns false when versions are equal", async () => {
			const w = await mountWithContext(LeftSidebar, {
				initialRoute: "/my-bucket/files",
			});
			expect(w.vm.isUpdateAvailable("1.0.0", "1.0.0")).toBe(false);
		});

		it("returns false when current is newer", async () => {
			const w = await mountWithContext(LeftSidebar, {
				initialRoute: "/my-bucket/files",
			});
			expect(w.vm.isUpdateAvailable("2.0.0", "1.0.0")).toBe(false);
		});
	});
});
