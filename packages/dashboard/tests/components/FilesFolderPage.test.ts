import { flushPromises } from "@vue/test-utils";
import FilesFolderPage from "pages/files/FilesFolderPage.vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

// Mock the apiHandler
vi.mock("src/appUtils", async (importOriginal) => {
	const actual = (await importOriginal()) as any;
	return {
		...actual,
		apiHandler: {
			...actual.apiHandler,
			fetchFilePage: vi.fn().mockResolvedValue({
				files: [],
				truncated: false,
				cursor: null,
			}),
			fetchFile: vi.fn().mockResolvedValue([]),
			headFile: vi.fn(),
			listObjects: vi.fn(),
			renameObject: vi.fn().mockResolvedValue({}),
			createFolder: vi.fn().mockResolvedValue({}),
			deleteObject: vi.fn().mockResolvedValue({}),
			updateMetadata: vi.fn().mockResolvedValue({}),
			copyObject: vi.fn().mockResolvedValue({}),
			downloadFile: vi.fn().mockResolvedValue({ data: new ArrayBuffer(0) }),
			postActivity: vi.fn().mockResolvedValue({}),
			listActivity: vi.fn().mockResolvedValue({ data: { activity: [] } }),
		},
	};
});

import { apiHandler } from "src/appUtils";

// QTable stub with sort method that FilesFolderPage.mounted() calls
const QTableStub = {
	name: "QTable",
	props: ["rows", "columns", "loading"],
	template:
		'<div class="q-table"><slot name="body" /><slot name="no-data" /><slot name="loading" /><slot /></div>',
	methods: {
		sort: vi.fn(),
	},
};

async function mountPage(route = "/my-bucket/files") {
	return mountWithContext(FilesFolderPage, {
		initialRoute: route,
		global: {
			stubs: {
				QTable: QTableStub,
				// Stub child components that have complex templates
				FilePreview: {
					name: "FilePreview",
					template: "<div />",
					methods: { openFile: vi.fn() },
				},
				FileContextMenu: true,
				FileOptions: true,
				DragAndDrop: { name: "DragAndDrop", template: "<div><slot /></div>" },
				ShareFile: {
					name: "ShareFile",
					template: "<div />",
					methods: { openManageShares: vi.fn(), openCreateShare: vi.fn() },
				},
			},
		},
	});
}

describe("FilesFolderPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		vi.mocked(apiHandler.fetchFilePage).mockResolvedValue({
			files: [],
			truncated: false,
			cursor: null,
		});
	});

	it("renders breadcrumbs showing bucket name at root", async () => {
		const wrapper = await mountPage();
		await flushPromises();

		expect(wrapper.vm.breadcrumbs).toEqual([{ name: "my-bucket", path: "/" }]);
	});

	it("renders empty state text when no files", async () => {
		const wrapper = await mountPage();
		await flushPromises();

		expect(wrapper.vm.rows).toEqual([]);
	});

	it("populates rows when files exist", async () => {
		const files = [
			{
				name: "document.pdf",
				key: "document.pdf",
				hash: "hash1",
				nameHash: "nameHash1",
				lastModified: "2 hours",
				timestamp: Date.now(),
				size: "1 KB",
				sizeRaw: 1024,
				type: "file",
				icon: "article",
				color: "grey",
			},
			{
				name: "photos/",
				key: "photos/",
				hash: "hash2",
				lastModified: "--",
				timestamp: 0,
				size: "--",
				sizeRaw: 0,
				type: "folder",
				icon: "folder",
				color: "orange",
			},
		];

		vi.mocked(apiHandler.fetchFilePage).mockResolvedValue({
			files,
			truncated: false,
			cursor: null,
		});

		const wrapper = await mountPage();
		await flushPromises();

		expect(wrapper.vm.rows).toHaveLength(2);
	});

	it("computes selectedBucket from route", async () => {
		const wrapper = await mountPage();

		expect(wrapper.vm.selectedBucket).toBe("my-bucket");
	});

	it("defines correct table columns", async () => {
		const wrapper = await mountPage();

		const colNames = wrapper.vm.columns.map((c: any) => c.name);
		expect(colNames).toEqual([
			"name",
			"owner",
			"lastModified",
			"size",
			"options",
		]);
	});

	it("navigates to folder on openObject with folder", async () => {
		const wrapper = await mountPage();
		const routerPush = vi.spyOn(wrapper.vm.$router, "push");

		wrapper.vm.openObject({
			type: "folder",
			key: "photos/",
		});

		expect(routerPush).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "files-folder",
				params: expect.objectContaining({ bucket: "my-bucket" }),
			}),
		);
	});

	it("calls fetchFilePage on created", async () => {
		await mountPage();
		await flushPromises();

		expect(apiHandler.fetchFilePage).toHaveBeenCalledWith(
			"my-bucket",
			"",
			"/",
			null,
			"",
		);
	});

	it("registers fetchFiles bus event on mount", async () => {
		const wrapper = await mountPage();

		expect(wrapper.vm.$bus.on).toHaveBeenCalledWith(
			"fetchFiles",
			expect.any(Function),
		);
	});

	it("handles search by resetting and refetching", async () => {
		const wrapper = await mountPage();
		await flushPromises();
		vi.clearAllMocks();

		wrapper.vm.searchQuery = "test";
		wrapper.vm.handleSearch();
		await flushPromises();

		// Pencarian Drive-wide memakai fetchFile dari root, bukan halaman berprefix.
		expect(apiHandler.fetchFile).toHaveBeenCalledWith("my-bucket", "", "");
	});

	it("clears search resets query and refetches", async () => {
		const wrapper = await mountPage();
		await flushPromises();
		vi.clearAllMocks();

		wrapper.vm.searchQuery = "test";
		wrapper.vm.clearSearch();
		await flushPromises();

		expect(wrapper.vm.searchQuery).toBe("");
		expect(apiHandler.fetchFilePage).toHaveBeenCalled();
	});

	it("moves a folder recursively and removes the old marker", async () => {
		vi.mocked(apiHandler.fetchFile).mockResolvedValue([
			{ key: "docs/a.txt", size: 1 },
			{ key: "docs/sub/b.txt", size: 1 },
			{ key: "docs/" },
		] as any);

		const wrapper = await mountPage();
		await flushPromises();

		const result = await wrapper.vm.moveItemRecursive(
			{ type: "folder", key: "docs/", name: "docs/" },
			"backup/",
		);

		expect(result).toBe("backup/docs/");
		expect(apiHandler.createFolder).toHaveBeenCalledWith(
			"backup/docs/",
			"my-bucket",
		);
		expect(apiHandler.renameObject).toHaveBeenCalledWith(
			"my-bucket",
			"docs/a.txt",
			"backup/docs/a.txt",
		);
		expect(apiHandler.renameObject).toHaveBeenCalledWith(
			"my-bucket",
			"docs/sub/b.txt",
			"backup/docs/sub/b.txt",
		);
		expect(apiHandler.deleteObject).toHaveBeenCalledWith("docs/", "my-bucket");
	});

	it("refuses to move a folder into itself", async () => {
		const wrapper = await mountPage();
		await flushPromises();

		const result = await wrapper.vm.moveItemRecursive(
			{ type: "folder", key: "docs/", name: "docs/" },
			"docs/backup/",
		);

		expect(result).toBeNull();
		expect(apiHandler.createFolder).not.toHaveBeenCalled();
		expect(apiHandler.renameObject).not.toHaveBeenCalled();
	});

	it("generates unique copy names like Drive", async () => {
		const wrapper = await mountPage();
		const existing = new Set(["a.txt"]);

		expect(wrapper.vm.uniqueCopyName("a.txt", false, existing)).toBe(
			"a (copy).txt",
		);
		expect(wrapper.vm.uniqueCopyName("a.txt", false, existing)).toBe(
			"a (copy 2).txt",
		);
		expect(wrapper.vm.uniqueCopyName("b.txt", false, existing)).toBe("b.txt");
	});

	it("shows the last saved listing when the server fails", async () => {
		localStorage.setItem(
			"r2drive:last-listing:my-bucket:",
			JSON.stringify([
				{
					key: "cached.txt",
					name: "cached.txt",
					type: "file",
					size: "1 B",
					sizeRaw: 1,
					timestamp: 0,
					lastModified: "--",
				},
			]),
		);
		vi.mocked(apiHandler.fetchFilePage).mockRejectedValue(new Error("offline"));

		const wrapper = await mountPage();
		await flushPromises();

		expect(wrapper.vm.rows).toHaveLength(1);
		expect(wrapper.vm.rows[0].name).toBe("cached.txt");
		expect(wrapper.vm.hasMore).toBe(false);
		expect(wrapper.vm.loading).toBe(false);
	});

	it("tracks zip progress per byte and finishes at 100%", async () => {
		vi.mocked(apiHandler.downloadFile).mockResolvedValue({
			data: new Uint8Array([1, 2, 3, 4]).buffer,
		});
		// saveBlob membuat anchor dan URL.createObjectURL; cukup diamkan di jsdom.
		vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
		vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

		const wrapper = await mountPage();
		await flushPromises();

		const files = [
			{
				key: "a.txt",
				name: "a.txt",
				type: "file",
				size: "4 B",
				sizeRaw: 4,
				timestamp: 0,
				lastModified: "--",
			},
			{
				key: "b.txt",
				name: "b.txt",
				type: "file",
				size: "4 B",
				sizeRaw: 4,
				timestamp: 0,
				lastModified: "--",
			},
		];

		await wrapper.vm.downloadRows(files);

		expect(wrapper.vm.zipTask).not.toBeNull();
		expect(wrapper.vm.zipTask.state).toBe("done");
		expect(wrapper.vm.zipTask.percent).toBe(100);
		expect(wrapper.vm.zipTask.filesDone).toBe(2);
		// Progres berbasis byte, bukan sekadar jumlah file.
		expect(wrapper.vm.zipTask.bytesDone).toBe(8);
		expect(apiHandler.downloadFile).toHaveBeenCalledTimes(2);
	});

	it("cancels a running zip without writing the archive", async () => {
		vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
		vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

		const wrapper = await mountPage();
		await flushPromises();

		// Batalkan tepat saat file pertama selesai diunduh: loop berikutnya harus berhenti.
		let calls = 0;
		vi.mocked(apiHandler.downloadFile).mockImplementation(async () => {
			calls += 1;
			if (calls === 1) wrapper.vm.cancelZip();
			return { data: new Uint8Array([1, 2]).buffer };
		});

		const files = ["a.txt", "b.txt", "c.txt"].map((name) => ({
			key: name,
			name,
			type: "file",
			size: "2 B",
			sizeRaw: 2,
			timestamp: 0,
			lastModified: "--",
		}));

		await wrapper.vm.downloadRows(files);

		expect(wrapper.vm.zipTask.state).toBe("error");
		expect(wrapper.vm.zipTask.error).toBe("Dibatalkan");
		// Hanya file pertama yang terunduh; sisanya dilewati karena dibatalkan.
		expect(calls).toBe(1);
	});

	it("merges server and local activity in the details tab", async () => {
		const wrapper = await mountPage();
		await flushPromises();

		wrapper.vm.rows = [
			{
				key: "a.txt",
				name: "a.txt",
				type: "file",
				size: "1 B",
				sizeRaw: 1,
				timestamp: 0,
				lastModified: "--",
			},
		];
		wrapper.vm.selectedKeys = ["a.txt"];
		wrapper.vm.serverActivity = [
			{
				id: "srv-1",
				key: "a.txt",
				name: "a.txt",
				action: "move",
				at: new Date().toISOString(),
			},
		];
		await wrapper.vm.$nextTick();

		expect(wrapper.vm.detailsActivity[0].meta.label).toBe("Moved");
		expect(wrapper.vm.detailsActivity[0].source).toBe("server");
	});

	it("pastes copied files without overwriting existing ones", async () => {
		vi.mocked(apiHandler.fetchFile).mockResolvedValue([
			{ name: "a.txt", key: "a.txt", type: "file" },
		] as any);

		const wrapper = await mountPage();
		await flushPromises();

		wrapper.vm.clipboard = {
			mode: "copy",
			rows: [{ type: "file", key: "src/a.txt", name: "a.txt" }],
		};
		await wrapper.vm.pasteClipboard();

		expect(apiHandler.copyObject).toHaveBeenCalledWith(
			"my-bucket",
			"src/a.txt",
			"a (copy).txt",
		);
	});
});
