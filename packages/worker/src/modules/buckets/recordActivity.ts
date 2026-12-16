import { OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { appendActivity } from "../../foundation/activityLog";
import type { AppContext } from "../../types";

export class RecordActivity extends OpenAPIRoute {
	schema = {
		operationId: "post-bucket-activity",
		tags: ["Buckets"],
		summary: "Record an activity entry",
		request: {
			params: z.object({
				bucket: z.string(),
			}),
			body: {
				content: {
					"application/json": {
						schema: z.object({
							key: z.string().describe("base64 encoded file key"),
							name: z.string().min(1),
							action: z.string().min(1).max(40),
						}),
					},
				},
			},
		},
	};

	async handle(c: AppContext) {
		const data = await this.getValidatedData<typeof this.schema>();
		const bucketName = data.params.bucket;

		let key: string;
		try {
			key = decodeURIComponent(escape(atob(data.body.key)));
		} catch {
			return c.json({ message: "Invalid key encoding" }, 400);
		}

		const entry = {
			id: crypto.randomUUID(),
			key,
			name: data.body.name,
			action: data.body.action,
			username: c.get("authentication_username"),
			at: new Date().toISOString(),
		};

		await appendActivity(c.env, bucketName, entry);

		return c.json({ entry }, 201);
	}
}
