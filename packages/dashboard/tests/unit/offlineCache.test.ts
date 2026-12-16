import {
	cacheFile,
	getCachedFile,
	listCachedFiles,
	removeCachedFile,
} from "src/offlineCache";
import { beforeEach, describe, expect, it } from "vitest";

// Cache Storage tiruan untuk test (happy-dom tidak menyediakannya).
class FakeCache {
	constructor() {
		this.map = new Map();
	}
	async put(request, response) {
		this.map.set(String(request), response);
	}
	async match(request) {
		return this.map.get(String(request));
	}
	async keys() {
		return [...this.map.keys()].map((url) => ({ url }));
	}
	async delete(request) {
		return this.map.delete(String(request));
	}
}

describe("offlineCache", () => {
	beforeEach(() => {
		const fake = new FakeCache();
		globalThis.caches = { open: async () => fake };
	});

	it("stores and reads file bytes", async () => {
		const bytes = new TextEncoder().encode("hello offline").buffer;
		expect(await cacheFile("my-bucket", "docs/a.txt", bytes)).toBe(true);

		const cached = await getCachedFile("my-bucket", "docs/a.txt");
		expect(new TextDecoder().decode(cached)).toBe("hello offline");
	});

	it("returns null for files that are not cached", async () => {
		expect(await getCachedFile("my-bucket", "missing.txt")).toBeNull();
	});

	it("lists cached files per bucket", async () => {
		await cacheFile("my-bucket", "a.txt", new ArrayBuffer(1));
		await cacheFile("my-bucket", "folder/b.txt", new ArrayBuffer(1));
		await cacheFile("other-bucket", "c.txt", new ArrayBuffer(1));

		const listed = await listCachedFiles("my-bucket");
		expect(listed.sort()).toEqual(["a.txt", "folder/b.txt"]);
	});

	it("removes one cached file", async () => {
		await cacheFile("my-bucket", "a.txt", new ArrayBuffer(1));
		await removeCachedFile("my-bucket", "a.txt");

		expect(await getCachedFile("my-bucket", "a.txt")).toBeNull();
	});
});
