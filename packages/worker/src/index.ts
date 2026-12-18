import { cloudflareAccess } from "@hono/cloudflare-access";
import {
	type OpenAPIObjectConfigV31,
	extendZodWithOpenApi,
	fromHono,
} from "chanfana";
import { type ExecutionContext, Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { enforceViewerAccess } from "./foundation/accessControl";
import { readOnlyMiddleware } from "./foundation/middlewares/readonly";
import { settings } from "./foundation/settings";
import { hashPassword, loadUsers } from "./foundation/users";
import { CopyObject } from "./modules/buckets/copyObject";
import { CreateFolder } from "./modules/buckets/createFolder";
import { CreateShareLink } from "./modules/buckets/createShareLink";
import { DeleteObject } from "./modules/buckets/deleteObject";
import { DeleteShareLink } from "./modules/buckets/deleteShareLink";
import { GetObject } from "./modules/buckets/getObject";
import { GetShareLink } from "./modules/buckets/getShareLink";
import { HeadObject } from "./modules/buckets/headObject";
import { ListActivity } from "./modules/buckets/listActivity";
import { ListObjects } from "./modules/buckets/listObjects";
import { ListShares } from "./modules/buckets/listShares";
import { MoveObject } from "./modules/buckets/moveObject";
import { CompleteUpload } from "./modules/buckets/multipart/completeUpload";
import { CreateUpload } from "./modules/buckets/multipart/createUpload";
import { PartUpload } from "./modules/buckets/multipart/partUpload";
import { PutMetadata } from "./modules/buckets/putMetadata";
import { PutObject } from "./modules/buckets/putObject";
import { RecordActivity } from "./modules/buckets/recordActivity";
import { dashboardIndex, dashboardRedirect } from "./modules/dashboard";
import { receiveEmail } from "./modules/emails/receiveEmail";
import { SendEmail } from "./modules/emails/sendEmail";
import { GetInfo } from "./modules/server/getInfo";
import { CreatePermission } from "./modules/users/createPermission";
import { CreateUser } from "./modules/users/createUser";
import { DeletePermission } from "./modules/users/deletePermission";
import { DeleteUser } from "./modules/users/deleteUser";
import { ListPermissions } from "./modules/users/listPermissions";
import { ListUsers } from "./modules/users/listUsers";
import type {
	AppEnv,
	AppVariables,
	BasicAuthType,
	R2ExplorerConfig,
} from "./types";

export function R2Explorer(config?: R2ExplorerConfig) {
	extendZodWithOpenApi(z);
	config = config || {};
	if (config.readonly !== false) config.readonly = true;

	const openapiSchema: OpenAPIObjectConfigV31 = {
		openapi: "3.1.0",
		info: {
			title: "R2 Explorer API",
			version: settings.version,
		},
	};

	if (config.basicAuth) {
		openapiSchema["security"] = [
			{
				basicAuth: [],
			},
		];
	}

	const app = new Hono<{ Bindings: AppEnv; Variables: AppVariables }>();
	app.use("*", async (c, next) => {
		c.set("config", config);
		await next();
	});

	const openapi = fromHono(app, {
		schema: openapiSchema,
		raiseUnknownParameters: true,
		generateOperationIds: false,
	});

	if (config.cors === true) {
		app.use("/api/*", cors());
	}

	if (config.readonly === true) {
		app.use("/api/*", readOnlyMiddleware);
	}

	if (config.cfAccessTeamName) {
		app.use("/api/*", cloudflareAccess(config.cfAccessTeamName));
		app.use("/api/*", async (c, next) => {
			c.set("authentication_type", "cloudflare-access");
			c.set("authentication_username", c.get("accessPayload").email);
			await next();
		});
	}

	if (config.basicAuth) {
		openapi.registry.registerComponent("securitySchemes", "basicAuth", {
			type: "http",
			scheme: "basic",
		});
		// Middleware sendiri, bukan hono/basicAuth, karena basicAuth bawaan mengirim
		// header WWW-Authenticate yang memicu dialog login native browser sebelum
		// halaman login aplikasi sempat tampil. Dashboard punya form login sendiri.
		app.use("/api/*", async (c, next) => {
			const header = c.req.header("Authorization") || "";
			const encoded = header.startsWith("Basic ") ? header.slice(6) : "";

			let username = "";
			let password = "";
			if (encoded) {
				try {
					const decoded = atob(encoded);
					const separator = decoded.indexOf(":");
					if (separator >= 0) {
						username = decoded.slice(0, separator);
						password = decoded.slice(separator + 1);
					}
				} catch (e) {
					// Header rusak/bukan base64 valid; anggap tidak terautentikasi.
				}
			}

			if (username) {
				const users = (
					Array.isArray(c.get("config").basicAuth)
						? c.get("config").basicAuth
						: [c.get("config").basicAuth]
				) as BasicAuthType[];

				for (const user of users) {
					if (user.username === username && user.password === password) {
						c.set("authentication_type", "basic-auth");
						c.set("authentication_username", username);
						// User dari config deploy diperlakukan sebagai admin.
						c.set("authentication_role", "admin");
						return next();
					}
				}

				// User tambahan dari user store di R2.
				const storedUsers = await loadUsers(c.env);
				const stored = storedUsers.find((user) => user.username === username);
				if (stored && stored.passwordHash === (await hashPassword(password))) {
					c.set("authentication_type", "basic-auth");
					c.set("authentication_username", username);
					c.set("authentication_role", stored.role);
					return next();
				}
			}

			// Tanpa WWW-Authenticate: browser tidak menampilkan dialog basic auth,
			// sehingga dashboard bisa mengarahkan pengguna ke halaman login sendiri.
			return c.text("Authentication error: Basic Auth required", 401);
		});
	}

	openapi.get("/api/server/config", GetInfo);

	// Viewer hanya boleh membaca. Endpoint non-bucket (user/izin) ditolak penuh;
	// operasi tulis bucket dicek per-key oleh enforceViewerAccess di bawah.
	app.use("/api/*", async (c, next) => {
		const isWrite = !["GET", "HEAD", "OPTIONS"].includes(c.req.method);
		const isBucketRoute = new URL(c.req.url).pathname.startsWith(
			"/api/buckets/",
		);
		if (
			c.get("authentication_role") === "viewer" &&
			isWrite &&
			!isBucketRoute
		) {
			throw new HTTPException(403, {
				message: "Viewer accounts are read-only",
			});
		}
		await next();
	});

	// Izin editor per key untuk user viewer.
	app.use("/api/buckets/*", enforceViewerAccess);

	openapi.get("/api/buckets/:bucket", ListObjects);
	openapi.post("/api/buckets/:bucket/move", MoveObject);
	openapi.post("/api/buckets/:bucket/copy", CopyObject);
	openapi.post("/api/buckets/:bucket/folder", CreateFolder);
	openapi.post("/api/buckets/:bucket/upload", PutObject);
	openapi.post("/api/buckets/:bucket/multipart/create", CreateUpload);
	openapi.post("/api/buckets/:bucket/multipart/upload", PartUpload);
	openapi.post("/api/buckets/:bucket/multipart/complete", CompleteUpload);
	openapi.post("/api/buckets/:bucket/delete", DeleteObject);
	openapi.on("head", "/api/buckets/:bucket/:key", HeadObject);
	openapi.get("/api/buckets/:bucket/:key/head", HeadObject); // There are some issues with calling the head method

	// Share link routes
	openapi.post("/api/buckets/:bucket/:key/share", CreateShareLink);
	openapi.get("/api/buckets/:bucket/shares", ListShares);
	openapi.delete("/api/buckets/:bucket/share/:shareId", DeleteShareLink);

	// Activity log (harus sebelum route objek generik :key)
	openapi.get("/api/buckets/:bucket/activity", ListActivity);
	openapi.post("/api/buckets/:bucket/activity", RecordActivity);

	// These object routes should be defined last
	openapi.get("/api/buckets/:bucket/:key", GetObject);
	openapi.post("/api/buckets/:bucket/:key", PutMetadata);

	openapi.post("/api/emails/send", SendEmail);

	// User management (admin only, enforced in each handler)
	openapi.get("/api/users", ListUsers);
	openapi.post("/api/users", CreateUser);
	openapi.delete("/api/users/:username", DeleteUser);

	// Per-user sharing of objects/folders (admin only)
	openapi.get("/api/buckets/:bucket/:key/permissions", ListPermissions);
	openapi.post("/api/buckets/:bucket/:key/permissions", CreatePermission);
	openapi.delete(
		"/api/buckets/:bucket/:key/permissions/:username",
		DeletePermission,
	);

	// Public share access (no authentication required)
	openapi.get("/share/:shareId", GetShareLink);

	openapi.get("/", dashboardIndex);
	openapi.get("*", dashboardRedirect);

	app.all("*", () =>
		Response.json({ msg: "404, not found!" }, { status: 404 }),
	);

	return {
		// TODO: improve event type
		async email(
			event: { raw: unknown; rawSize: unknown },
			env: AppEnv,
			context: ExecutionContext,
		) {
			await receiveEmail(event, env, context, config);
		},
		async fetch(request: Request, env: unknown, context: ExecutionContext) {
			return app.fetch(request, env as AppEnv, context);
		},
	};
}
