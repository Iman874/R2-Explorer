import { api } from "boot/axios";
import ShareFile from "components/files/ShareFile.vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

const row = {
	key: "photos/image.jpg",
	name: "image.jpg",
	type: "file",
};

describe("ShareFile permissions", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("menampilkan mode folder saat membagikan folder", async () => {
		vi.mocked(api.get).mockResolvedValue({ data: { permissions: [] } } as any);

		const wrapper = await mountWithContext(ShareFile, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.openCreateShare({
			key: "photos/",
			name: "photos/",
			type: "folder",
		});
		await Promise.resolve();
		await Promise.resolve();

		expect(wrapper.vm.isFolder).toBe(true);
		const text = wrapper.text();
		expect(text).toContain("Share Folder");
		expect(text).toContain("browse this folder");
	});

	it("menampilkan mode file untuk file biasa", async () => {
		vi.mocked(api.get).mockResolvedValue({ data: { permissions: [] } } as any);

		const wrapper = await mountWithContext(ShareFile, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.openCreateShare(row);
		await Promise.resolve();
		await Promise.resolve();

		expect(wrapper.vm.isFolder).toBe(false);
		expect(wrapper.text()).toContain("Share File");
	});

	it("loads people with access when opening share dialog", async () => {
		vi.mocked(api.get).mockResolvedValue({
			data: { permissions: [{ username: "bob" }] },
		} as any);

		const wrapper = await mountWithContext(ShareFile, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.openCreateShare(row);
		await Promise.resolve();
		await Promise.resolve();

		expect(api.get).toHaveBeenCalledWith(
			"/buckets/my-bucket/cGhvdG9zL2ltYWdlLmpwZw==/permissions",
		);
		expect(wrapper.text()).toContain("bob");
	});

	it("adds access for a username", async () => {
		vi.mocked(api.get).mockResolvedValue({ data: { permissions: [] } } as any);
		vi.mocked(api.post).mockResolvedValue({ data: {} } as any);

		const wrapper = await mountWithContext(ShareFile, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.openCreateShare(row);
		wrapper.vm.newPermissionUser = "alice";
		await wrapper.vm.addPermission();

		expect(api.post).toHaveBeenCalledWith(
			"/buckets/my-bucket/cGhvdG9zL2ltYWdlLmpwZw==/permissions",
			{ username: "alice", role: "viewer" },
		);
	});

	it("removes access for a username", async () => {
		vi.mocked(api.get).mockResolvedValue({
			data: { permissions: [{ username: "bob" }] },
		} as any);
		vi.mocked(api.delete).mockResolvedValue({ data: {} } as any);

		const wrapper = await mountWithContext(ShareFile, {
			initialRoute: "/my-bucket/files",
		});

		wrapper.vm.openCreateShare(row);
		await wrapper.vm.removePermission("bob");

		expect(api.delete).toHaveBeenCalledWith(
			"/buckets/my-bucket/cGhvdG9zL2ltYWdlLmpwZw==/permissions/bob",
		);
	});
});
