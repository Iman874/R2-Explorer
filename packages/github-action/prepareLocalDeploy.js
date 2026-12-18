// Menyiapkan konfigurasi deploy dari kode fork lokal, bukan paket npm upstream.
// Dipanggil .github/workflows/deploy.yml setelah dashboard dan worker dibangun.
// Membaca env: R2EXPLORER_WORKER_NAME, R2EXPLORER_BUCKETS, R2EXPLORER_CONFIG, R2EXPLORER_DOMAIN.
const fs = require("node:fs");
const path = require("node:path");

const WORKER_NAME = process.env.R2EXPLORER_WORKER_NAME;
const BUCKETS = process.env.R2EXPLORER_BUCKETS;
const CONFIG = process.env.R2EXPLORER_CONFIG;
const DOMAIN = process.env.R2EXPLORER_DOMAIN;

if (!WORKER_NAME) {
	console.error("R2EXPLORER_WORKER_NAME variable is required to continue!");
	process.exit(1);
}
if (!BUCKETS) {
	console.error("R2EXPLORER_BUCKETS variable is required to continue!");
	process.exit(1);
}
if (!CONFIG) {
	console.error("R2EXPLORER_CONFIG variable is required to continue!");
	process.exit(1);
}

const baseDir = __dirname;
const repoRoot = path.resolve(baseDir, "../..");
const dashboardDist = path.join(repoRoot, "packages/dashboard/dist/spa");
// Impor hasil build worker (tsup sudah mem-bundle dependency), bukan sumber mentah,
// supaya resolusi node_modules tidak bergantung pada layout pnpm workspace.
const workerDist = path.join(repoRoot, "packages/worker/dist");

if (!fs.existsSync(dashboardDist)) {
	console.error("packages/dashboard/dist/spa tidak ditemukan. Jalankan build-dashboard dulu.");
	process.exit(1);
}
if (!fs.existsSync(workerDist)) {
	console.error("packages/worker/dist tidak ditemukan. Jalankan build-worker dulu.");
	process.exit(1);
}
const builtEntry = ["index.mjs", "index.js", "index.cjs"]
	.map((name) => path.join(workerDist, name))
	.find((file) => fs.existsSync(file));
if (!builtEntry) {
	console.error("Build worker tidak menghasilkan index.js/index.mjs/index.cjs.");
	process.exit(1);
}
const importTarget = `../../worker/dist/${path.basename(builtEntry)}`;

const entryPath = path.join(baseDir, "src/index.ts");
fs.mkdirSync(path.dirname(entryPath), { recursive: true });
// Pola sama dengan dev/index.ts: R2Explorer(config) mengembalikan objek berisi fetch/email.
fs.writeFileSync(
	entryPath,
	`import { R2Explorer } from ${JSON.stringify(importTarget)};

const config = ${CONFIG};

export default {
	fetch(request: Request, env: unknown, context: ExecutionContext) {
		return R2Explorer(config).fetch(request, env, context);
	},
	email(event: unknown, env: unknown, context: ExecutionContext) {
		return R2Explorer(config).email(event, env, context);
	},
};
`,
);

let wranglerConfig = `name = "${WORKER_NAME}"
compatibility_date = "2024-11-06"
main = "src/index.ts"
assets = { directory = "../../packages/dashboard/dist/spa", binding = "ASSETS", html_handling = "auto-trailing-slash", not_found_handling = "single-page-application", run_worker_first = ["/api/*", "/share/*"] }
`;

if (DOMAIN) {
	wranglerConfig += `
workers_dev = false
routes = [
  { pattern = "${DOMAIN}", custom_domain = true }
]
`;
} else {
	wranglerConfig += `
workers_dev = true
`;
}

for (const rawBucket of BUCKETS.split("\n")) {
	const bucket = rawBucket.trim();
	if (!bucket) continue;
	const split = bucket.split(":");
	if (split.length !== 2 && split.length !== 3) {
		console.error("R2EXPLORER_BUCKETS is not set correctly!");
		console.error(`"${bucket}" bukan format ALIAS:BUCKET_NAME[:JURISDICTION]`);
		process.exit(1);
	}

	const [alias, bucketName, jurisdiction] = split;
	wranglerConfig += `
[[r2_buckets]]
binding = '${alias}'
bucket_name = '${bucketName}'
preview_bucket_name = '${bucketName}'
`;
	if (jurisdiction) {
		wranglerConfig += `jurisdiction = '${jurisdiction}'
`;
	}
}

fs.writeFileSync(path.join(baseDir, "wrangler.toml"), wranglerConfig);
console.log(wranglerConfig);
console.log("Deploy memakai build lokal dari repo ini.");
