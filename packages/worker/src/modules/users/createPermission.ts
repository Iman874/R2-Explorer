import { OpenAPIRoute } from "chanfana";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { loadPermissions, savePermissions } from "../../foundation/permissions";
import { loadUsers, requireAdmin } from "../../foundation/users";
import type { AppContext } from "../../types";

export class CreatePermission extends OpenAPIRoute {
	schema = {
		operationId: "post-object-permission",
		tags: ["Users"],
		summary: "Share an object (or folder prefix) with a user",
		request: {
			params: z.object({
				bucket: z.string(),
				key: z.string().describe("base64 encoded file key"),
			}),
			body: {
				content: {
					"application/json": {
						schema: z.object({
							username: z.string().min(1),
							role: z.enum(["viewer", "editor"]).optional(),
						}),
					},
				},
			},
		},
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const data = await this.getValidatedData<typeof this.schema>();
		const filePath = decodeURIComponent(escape(atob(data.params.key)));
		const username = data.body.username.trim();

		// Hanya username yang dikenal (user store) yang boleh diberi akses.
		const users = await loadUsers(c.env);
		if (!users.some((user) => user.username === username)) {
			throw new HTTPException(404, { message: "User not found" });
		}

		const entries = await loadPermissions(c.env);
		const exists = entries.find(
			(entry) =>
				entry.bucket === data.params.bucket &&
				entry.key === filePath &&
				entry.username === username,
		);
		const role = data.body.role || "viewer";
		if (exists) {
			if ((exists.role || "viewer") !== role) {
				exists.role = role;
				await savePermissions(c.env, entries);
			}
			return c.json({
				bucket: data.params.bucket,
				key: filePath,
				username,
				role,
			});
		}

		entries.push({
			bucket: data.params.bucket,
			key: filePath,
			username,
			role,
			createdAt: new Date().toISOString(),
		});
		await savePermissions(c.env, entries);

		return c.json(
			{ bucket: data.params.bucket, key: filePath, username, role },
			201,
		);
	}
}
