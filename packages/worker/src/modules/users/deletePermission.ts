import { OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { loadPermissions, savePermissions } from "../../foundation/permissions";
import { requireAdmin } from "../../foundation/users";
import type { AppContext } from "../../types";

export class DeletePermission extends OpenAPIRoute {
	schema = {
		operationId: "delete-object-permission",
		tags: ["Users"],
		summary: "Remove a user's access to an object",
		request: {
			params: z.object({
				bucket: z.string(),
				key: z.string().describe("base64 encoded file key"),
				username: z.string(),
			}),
		},
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const data = await this.getValidatedData<typeof this.schema>();
		const filePath = decodeURIComponent(escape(atob(data.params.key)));

		const entries = await loadPermissions(c.env);
		const remaining = entries.filter(
			(entry) =>
				!(
					entry.bucket === data.params.bucket &&
					entry.key === filePath &&
					entry.username === data.params.username
				),
		);

		if (remaining.length !== entries.length) {
			await savePermissions(c.env, remaining);
		}

		return c.json({ removed: data.params.username });
	}
}
