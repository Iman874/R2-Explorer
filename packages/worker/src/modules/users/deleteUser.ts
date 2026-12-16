import { OpenAPIRoute } from "chanfana";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { loadUsers, requireAdmin, saveUsers } from "../../foundation/users";
import type { AppContext } from "../../types";

export class DeleteUser extends OpenAPIRoute {
	schema = {
		operationId: "delete-user",
		tags: ["Users"],
		summary: "Delete an app user",
		request: {
			params: z.object({
				username: z.string(),
			}),
		},
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const data = await this.getValidatedData<typeof this.schema>();
		const username = data.params.username;

		const users = await loadUsers(c.env);
		const target = users.find((user) => user.username === username);
		if (!target) {
			throw new HTTPException(404, { message: "User not found" });
		}

		// Jangan sampai tidak ada admin tersisa di user store.
		if (
			target.role === "admin" &&
			users.filter((user) => user.role === "admin").length <= 1
		) {
			throw new HTTPException(400, {
				message: "Cannot delete the last admin user",
			});
		}

		await saveUsers(
			c.env,
			users.filter((user) => user.username !== username),
		);

		return c.json({ deleted: username });
	}
}
