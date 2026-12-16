import { test, expect } from "@playwright/test";
import { uploadFile, deleteObject, cleanupPrefix, BUCKET } from "./helpers";

// Fitur Drive baru: grid view, multi-select, star, trash/restore, activity, settings.
test.describe("Drive features", () => {
	const fileA = "e2e-drive-alpha.txt";
	const fileB = "e2e-drive-beta.txt";

	test.beforeAll(async ({ request }) => {
		// Sisa trash dari run sebelumnya bisa membuat locator ambigu.
		await cleanupPrefix(request, "__trash__/");
		await uploadFile(request, fileA, "alpha content");
		await uploadFile(request, fileB, "beta content");
	});

	test.afterAll(async ({ request }) => {
		await deleteObject(request, fileA);
		await deleteObject(request, fileB);
		await cleanupPrefix(request, "__trash__/");
	});

	test("toggles between list and grid view", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator(".drive-list-head")).toBeVisible({ timeout: 10_000 });

		await page.getByRole("button", { name: "Grid view" }).click();
		await expect(page.locator(".drive-grid-card").first()).toBeVisible();

		await page.getByRole("button", { name: "List view" }).click();
		await expect(page.locator(".drive-list-head")).toBeVisible();
	});

	test("multi-select shows the selection toolbar", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator(`text=${fileA}`)).toBeVisible({ timeout: 10_000 });

		await page.locator(".drive-row", { hasText: fileA }).click();
		await page.locator(".drive-row", { hasText: fileB }).click({ modifiers: ["Control"] });

		await expect(page.locator(".drive-toolbar-selection")).toContainText("2");
	});

	test("starred view lists starred files", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator(`text=${fileA}`)).toBeVisible({ timeout: 10_000 });

		await page.locator(".drive-row", { hasText: fileA }).click({ button: "right" });
		await page.locator(".q-menu:visible").getByText("Add to Starred").click();

		await page.locator(".drive-nav-item", { hasText: "Starred" }).click();
		await expect(page.locator(`.drive-row:has-text("${fileA}")`)).toBeVisible({
			timeout: 10_000,
		});
	});

	test("trash view shows deleted files and restores them", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator(`text=${fileB}`)).toBeVisible({ timeout: 10_000 });

		await page.locator(".drive-row", { hasText: fileB }).click({ button: "right" });
		await page.locator(".q-menu:visible").getByText("Move to Trash").click();
		await expect(page.locator(`.drive-row:has-text("${fileB}")`)).not.toBeVisible({
			timeout: 10_000,
		});

		await page.locator(".drive-nav-item", { hasText: "Trash" }).click();
		await expect(page.locator(`.drive-row:has-text("${fileB}")`).first()).toBeVisible({
			timeout: 10_000,
		});

		await page.locator(".drive-row", { hasText: fileB }).first().click();
		await page.getByRole("button", { name: "Restore" }).click();

		await page.locator(".drive-nav-item", { hasText: "Files" }).click();
		await expect(page.locator(`.drive-row:has-text("${fileB}")`)).toBeVisible({
			timeout: 10_000,
		});
	});

	test("activity page shows recorded actions", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator(`text=${fileA}`)).toBeVisible({ timeout: 10_000 });

		await page.locator(".drive-row", { hasText: fileA }).click({ button: "right" });
		const menu = page.locator(".q-menu:visible");
		// Status star bisa tersisa dari test sebelumnya; klik aksi apa pun yang ada.
		if (await menu.getByText("Add to Starred").count()) {
			await menu.getByText("Add to Starred").click();
		} else {
			await menu.getByText("Remove from Starred").click();
		}

		await page.locator(".drive-nav-item", { hasText: "Activity" }).click();
		await expect(page.locator(".drive-activity-row").first()).toBeVisible({
			timeout: 10_000,
		});
		await expect(page.locator(".drive-activity-content")).toContainText(
			/Added to Starred|Removed from Starred/,
		);
	});

	test("settings dialog opens from the top bar", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await page.getByRole("button", { name: "Settings" }).click();

		await expect(page.locator(".drive-settings-card")).toContainText("Appearance");
		await expect(page.locator(".drive-settings-card")).toContainText("Account");
	});
});
