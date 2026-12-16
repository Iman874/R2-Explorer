import { createExecutionContext, env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { ACTIVITY_KEY } from "../../src/foundation/activityLog";
import { createTestApp, createTestRequest } from "./setup";

describe("Activity log", () => {
	let app: ReturnType<typeof createTestApp>;
	const BUCKET = "MY_TEST_BUCKET_1";

	beforeEach(async () => {
		app = createTestApp();
		await env.MY_TEST_BUCKET_1.delete(ACTIVITY_KEY);
	});

	async function call(path: string, method = "GET", body?: any) {
		return app.fetch(
			createTestRequest(path, method, body),
			env,
			createExecutionContext(),
		);
	}

	it("records and lists activity newest first", async () => {
		const first = await call(`/api/buckets/${BUCKET}/activity`, "POST", {
			key: btoa("a.txt"),
			name: "a.txt",
			action: "star",
		});
		expect(first.status).toBe(201);

		const second = await call(`/api/buckets/${BUCKET}/activity`, "POST", {
			key: btoa("b.txt"),
			name: "b.txt",
			action: "trash",
		});
		expect(second.status).toBe(201);

		const response = await call(`/api/buckets/${BUCKET}/activity`);
		expect(response.status).toBe(200);
		const body = await response.json();
		expect(body.activity.map((entry: any) => entry.name)).toEqual([
			"b.txt",
			"a.txt",
		]);
		expect(body.activity[0]).toMatchObject({ action: "trash", key: "b.txt" });
	});

	it("rejects an invalid key encoding", async () => {
		const response = await call(`/api/buckets/${BUCKET}/activity`, "POST", {
			key: "%%%",
			name: "x.txt",
			action: "star",
		});
		expect(response.status).toBe(400);
	});
});
