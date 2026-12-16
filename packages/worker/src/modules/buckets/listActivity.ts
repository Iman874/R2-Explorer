import { OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { loadActivity } from "../../foundation/activityLog";
import { hasReadAccess, loadPermissions } from "../../foundation/permissions";
import type { AppContext } from "../../types";

export class ListActivity extends OpenAPIRoute {
	schema = {
		operationId: "get-bucket-activity",
		tags: ["Buckets"],
		summary: "List the activity log of a bucket",
		request: {
			params: z.object({
				bucket: z.string(),
			}),
		},
	};

	async handle(c: AppContext) {
		const data = await this.getValidatedData<typeof this.schema>();
		const bucketName = data.params.bucket;

		let entries = await loadActivity(c.env, bucketName);

		// Viewer hanya melihat aktivitas objek yang dibagikan kepadanya.
		if (c.get("authentication_role") === "viewer") {
			const username = c.get("authentication_username") || "";
			const permissions = await loadPermissions(c.env);
			entries = entries.filter((entry) =>
				hasReadAccess(permissions, bucketName, entry.key, username),
			);
		}

		return c.json({ activity: entries.slice(0, 200) });
	}
}
