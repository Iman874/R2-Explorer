import { OpenAPIRoute } from "chanfana";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import {
	hashPassword,
	loadUsers,
	requireAdmin,
	saveUsers,
} from "../../foundation/users";
import type { AppContext } from "../../types";

export class CreateUser extends OpenAPIRoute {
	schema = {
		operationId: "post-user",
		tags: ["Users"],
		summary: "Create an app user",
		request: {
			body: {
				content: {
					"application/json": {
						schema: z.object({
							username: z.string().min(1),
							password: z.string().min(6),
							role: z.enum(["admin", "viewer"]).optional(),
						}),
					},
				},
			},
		},
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const data = await this.getValidatedData<typeof this.schema>();

		const username = data.body.username.trim();
		const role = data.body.role || "viewer";
		const users = await loadUsers(c.env);

		if (users.some((user) => user.username === username)) {
			throw new HTTPException(400, { message: "Username already exists" });
		}

		users.push({
			username,
			passwordHash: await hashPassword(data.body.password),
			role,
			createdAt: new Date().toISOString(),
		});
		await saveUsers(c.env, users);

		return c.json({ username, role }, 201);
	}
}
