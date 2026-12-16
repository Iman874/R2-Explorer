import { createExecutionContext, env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { USERS_KEY, usersBucket } from "../../src/foundation/users";
import { createTestApp, createTestRequest } from "./setup";

function authHeaders(username: string, password: string) {
	return { Authorization: `Basic ${btoa(`${username}:${password}`)}` };
}

describe("User management", () => {
	let app: ReturnType<typeof createTestApp>;
	const ADMIN = authHeaders("admin", "adminpass");

	beforeEach(async () => {
		app = createTestApp({
			basicAuth: { username: "admin", password: "adminpass" },
		});
		const bucket = usersBucket(env as any);
		await bucket?.delete(USERS_KEY);
	});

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

	it("starts with no extra users", async () => {
		const response = await call("/api/users");
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ users: [] });
	});

	it("creates a user, hides its hash, and authenticates it", async () => {
		const created = await call("/api/users", "POST", {
			username: "bob",
			password: "secret123",
			role: "viewer",
		});
		expect(created.status).toBe(201);

		const list = await call("/api/users");
		const body = await list.json();
		expect(body.users).toEqual([
			{ username: "bob", role: "viewer", createdAt: expect.any(String) },
		]);
		expect(JSON.stringify(body)).not.toContain("passwordHash");

		// Login dengan user baru berhasil (config server bisa dibaca)
		const asBob = await call(
			"/api/server/config",
			"GET",
			undefined,
			authHeaders("bob", "secret123"),
		);
		expect(asBob.status).toBe(200);
		expect((await asBob.json()).auth.username).toBe("bob");

		// Password salah ditolak
		const wrongPass = await call(
			"/api/server/config",
			"GET",
			undefined,
			authHeaders("bob", "wrong"),
		);
		expect(wrongPass.status).toBe(401);
	});

	it("forbids viewers from managing users", async () => {
		await call("/api/users", "POST", {
			username: "bob",
			password: "secret123",
			role: "viewer",
		});
		const viewer = authHeaders("bob", "secret123");

		expect((await call("/api/users", "GET", undefined, viewer)).status).toBe(
			403,
		);
		expect(
			(
				await call(
					"/api/users",
					"POST",
					{ username: "eve", password: "secret123" },
					viewer,
				)
			).status,
		).toBe(403);
	});

	it("rejects duplicate usernames", async () => {
		await call("/api/users", "POST", {
			username: "bob",
			password: "secret123",
		});
		const dup = await call("/api/users", "POST", {
			username: "bob",
			password: "other123",
		});
		expect(dup.status).toBe(400);
	});

	it("deletes a user as admin", async () => {
		await call("/api/users", "POST", {
			username: "bob",
			password: "secret123",
		});
		const deleted = await call("/api/users/bob", "DELETE");
		expect(deleted.status).toBe(200);

		const list = await call("/api/users");
		expect((await list.json()).users).toEqual([]);
	});

	it("refuses to delete the last admin", async () => {
		await call("/api/users", "POST", {
			username: "boss",
			password: "secret123",
			role: "admin",
		});

		const response = await call("/api/users/boss", "DELETE");
		expect(response.status).toBe(400);
	});
});
