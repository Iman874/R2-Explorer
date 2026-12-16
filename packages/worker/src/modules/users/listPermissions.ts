import { OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { PERMISSIONS_KEY, loadPermissions } from "../../foundation/permissions";
import { requireAdmin } from "../../foundation/users";
import type { AppContext } from "../../types";

export class ListPermissions extends OpenAPIRoute {
	schema = {
		operationId: "get-object-permissions",
		tags: ["Users"],
		summary: "List users with access to an object",
		request: {
			params: z.object({
				bucket: z.string(),
				key: z.string().describe("base64 encoded file key"),
			}),
		},
	};

	async handle(c: AppContext) {
		requireAdmin(c);
		const data = await this.getValidatedData<typeof this.schema>();
		const filePath = decodeURIComponent(escape(atob(data.params.key)));

		const entries = await loadPermissions(c.env);
		const shared = entries.filter(
			(entry) =>
				entry.bucket === data.params.bucket &&
				(entry.key === filePath ||
					(entry.key.endsWith("/") && filePath.startsWith(entry.key))),
		);

		return c.json({
			permissions: shared.map((entry) => ({
				username: entry.username,
				role: entry.role || "viewer",
				key: entry.key,
				createdAt: entry.createdAt,
			})),
		});
	}
}
