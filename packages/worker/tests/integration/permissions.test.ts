import { createExecutionContext, env } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PERMISSIONS_KEY } from "../../src/foundation/permissions";
import { USERS_KEY, usersBucket } from "../../src/foundation/users";
import { createTestApp, createTestRequest } from "./setup";

function authHeaders(username: string, password: string) {
	return { Authorization: `Basic ${btoa(`${username}:${password}`)}` };
}

describe("Per-user sharing", () => {
	let app: ReturnType<typeof createTestApp>;
	const ADMIN = authHeaders("admin", "adminpass");
	const BOB = authHeaders("bob", "secret123");
	const BUCKET = "MY_TEST_BUCKET_1";
	const SHARED_KEY = "shared.txt";
	const PRIVATE_KEY = "private.txt";

	async function call(
		path: string,
		method = "GET",
		body?: any,
		headers: HeadersInit = ADMIN,
	) {
		return app.fetch(
			createTestRequest(path, method, body, headers),
			env,
			createExecutionContext(),
		);
	}

	beforeEach(async () => {
		app = createTestApp({
			basicAuth: { username: "admin", password: "adminpass" },
		});
		const bucket = usersBucket(env as any);
		await bucket?.delete(USERS_KEY);
		await bucket?.delete(PERMISSIONS_KEY);

		await call("/api/users", "POST", {
			username: "bob",
			password: "secret123",
			role: "viewer",
		});

		await env.MY_TEST_BUCKET_1.put(SHARED_KEY, "shared content");
		await env.MY_TEST_BUCKET_1.put(PRIVATE_KEY, "private content");
	});

	afterEach(async () => {
		await env.MY_TEST_BUCKET_1.delete([SHARED_KEY, PRIVATE_KEY]);
	});

	async function shareSharedFile(role = "viewer") {
		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}/permissions`,
			"POST",
			{ username: "bob", role },
		);
		expect(response.status).toBe(201);
	}

	it("viewer only sees shared objects in listings", async () => {
		await shareSharedFile();

		const response = await call(
			`/api/buckets/${BUCKET}?delimiter=`,
			"GET",
			undefined,
			BOB,
		);
		expect(response.status).toBe(200);
		const body = await response.json();
		const keys = body.objects.map((obj: any) => obj.key);

		expect(keys).toContain(SHARED_KEY);
		expect(keys).not.toContain(PRIVATE_KEY);
	});

	it("viewer can read shared object but not others", async () => {
		await shareSharedFile();

		const allowed = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}`,
			"GET",
			undefined,
			BOB,
		);
		expect(allowed.status).toBe(200);
		// Konsumsi body agar stream R2 ditutup dan tidak mengunci storage test.
		expect(await allowed.text()).toBe("shared content");

		const denied = await call(
			`/api/buckets/${BUCKET}/${btoa(PRIVATE_KEY)}`,
			"GET",
			undefined,
			BOB,
		);
		expect(denied.status).toBe(403);
	});

	it("viewer cannot write", async () => {
		const response = await call(
			`/api/buckets/${BUCKET}/upload?key=${btoa("new.txt")}`,
			"POST",
			"data",
			BOB,
		);
		expect(response.status).toBe(403);
	});

	it("admin can revoke access", async () => {
		await shareSharedFile();

		const removed = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}/permissions/bob`,
			"DELETE",
		);
		expect(removed.status).toBe(200);

		const response = await call(
			`/api/buckets/${BUCKET}?delimiter=`,
			"GET",
			undefined,
			BOB,
		);
		const body = await response.json();
		expect(body.objects.map((obj: any) => obj.key)).not.toContain(SHARED_KEY);
	});

	it("rejects sharing with unknown users", async () => {
		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}/permissions`,
			"POST",
			{ username: "nobody" },
		);
		expect(response.status).toBe(404);
	});

	it("lists who has access to an object", async () => {
		await shareSharedFile();

		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}/permissions`,
		);
		expect(response.status).toBe(200);
		const body = await response.json();
		expect(body.permissions).toEqual([
			expect.objectContaining({
				username: "bob",
				role: "viewer",
				key: SHARED_KEY,
			}),
		]);
	});

	it("viewer with edit role can modify the shared object", async () => {
		await shareSharedFile("editor");

		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}`,
			"POST",
			{ customMetadata: { edited: "yes" }, httpMetadata: {} },
			BOB,
		);
		expect(response.status, await response.clone().text()).toBe(200);
	});

	it("viewer with edit role cannot modify objects outside the share", async () => {
		await shareSharedFile("editor");

		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(PRIVATE_KEY)}`,
			"POST",
			{ customMetadata: {}, httpMetadata: {} },
			BOB,
		);
		expect(response.status).toBe(403);
	});

	it("viewer with edit role can upload inside a shared folder prefix", async () => {
		await env.MY_TEST_BUCKET_1.put("shared-folder/existing.txt", "x");
		const share = await call(
			`/api/buckets/${BUCKET}/${btoa("shared-folder/")}/permissions`,
			"POST",
			{ username: "bob", role: "editor" },
		);
		expect(share.status).toBe(201);

		const response = await call(
			`/api/buckets/${BUCKET}/upload?key=${btoa("shared-folder/new.txt")}`,
			"POST",
			"new content",
			{ "Content-Type": "application/octet-stream", ...BOB },
		);
		expect(response.status, await response.clone().text()).toBe(200);

		// Di luar prefix tetap ditolak.
		const denied = await call(
			`/api/buckets/${BUCKET}/upload?key=${btoa("outside.txt")}`,
			"POST",
			"nope",
			{ "Content-Type": "application/octet-stream", ...BOB },
		);
		expect(denied.status).toBe(403);

		await env.MY_TEST_BUCKET_1.delete([
			"shared-folder/existing.txt",
			"shared-folder/new.txt",
		]);
	});

	it("viewer role cannot write even when the object is shared", async () => {
		await shareSharedFile("viewer");

		const response = await call(
			`/api/buckets/${BUCKET}/${btoa(SHARED_KEY)}`,
			"POST",
			{ customMetadata: {}, httpMetadata: {} },
			BOB,
		);
		expect(response.status).toBe(403);
	});
});
