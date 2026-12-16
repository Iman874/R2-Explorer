import { OpenAPIRoute } from "chanfana";
import { loadUsers, requireAdmin } from "../../foundation/users";
import type { AppContext } from "../../types";

export class ListUsers extends OpenAPIRoute {
	schema = {
		operationId: "get-users",
		tags: ["Users"],
		summary: "List users stored in the app",
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const users = await loadUsers(c.env);

		// Jangan pernah mengembalikan hash password.
		return c.json({
			users: users.map((user) => ({
				username: user.username,
				role: user.role,
				createdAt: user.createdAt,
			})),
		});
	}
}
