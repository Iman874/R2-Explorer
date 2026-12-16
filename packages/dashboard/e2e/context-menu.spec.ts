import { test, expect } from "@playwright/test";
import { uploadFile, createFolder, deleteObject, BUCKET } from "./helpers";

test.describe("Context menu", () => {
	test.beforeAll(async ({ request }) => {
		await uploadFile(request, "e2e-ctx-file.txt", "context menu test");
		await createFolder(request, "e2e-ctx-folder");
	});

	test.afterAll(async ({ request }) => {
		await deleteObject(request, "e2e-ctx-file.txt");
		await deleteObject(request, "e2e-ctx-folder/");
	});

	test("shows file menu items on right-click", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator("text=e2e-ctx-file.txt")).toBeVisible({
			timeout: 10_000,
		});

		await page.locator("text=e2e-ctx-file.txt").click({ button: "right" });

		// File context menu should show all file-specific items (scoped to menu)
		const menu = page.locator(".q-menu:visible");
		await expect(menu.getByText("Open", { exact: true })).toBeVisible();
		await expect(menu.getByText("Download", { exact: true })).toBeVisible();
		await expect(menu.getByText("Rename", { exact: true })).toBeVisible();
		await expect(menu.getByText("Update Metadata")).toBeVisible();
		await expect(menu.getByText("Create Share Link")).toBeVisible();
		await expect(menu.getByText("Copy Internal Link")).toBeVisible();
		await expect(menu.getByText("Move to Trash")).toBeVisible();
	});

	test("shows folder menu items on right-click (no Download/Rename)", async ({
		page,
	}) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator("text=e2e-ctx-folder/")).toBeVisible({
			timeout: 10_000,
		});

		await page.locator("text=e2e-ctx-folder/").click({ button: "right" });

		const menu = page.locator(".q-menu:visible");

		// Folder-specific: should have Open and Move to Trash
		await expect(menu.getByText("Open", { exact: true })).toBeVisible();
		await expect(menu.getByText("Move to Trash")).toBeVisible();

		// Should NOT have file-only items
		await expect(menu.getByText("Download", { exact: true })).not.toBeVisible();
		await expect(menu.getByText("Rename", { exact: true })).not.toBeVisible();
		await expect(menu.getByText("Update Metadata")).not.toBeVisible();
	});

	test("opens file via context menu Open", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator("text=e2e-ctx-file.txt")).toBeVisible({
			timeout: 10_000,
		});

		await page.locator("text=e2e-ctx-file.txt").click({ button: "right" });
		await page.locator(".q-menu:visible").getByText("Open", { exact: true }).click();

		// File preview should open
		await expect(page.locator("text=context menu test")).toBeVisible({
			timeout: 10_000,
		});
	});

	test("opens folder via context menu Open", async ({ page }) => {
		await page.goto(`/${BUCKET}/files`);
		await expect(page.locator("text=e2e-ctx-folder/")).toBeVisible({
			timeout: 10_000,
		});

		await page.locator("text=e2e-ctx-folder/").click({ button: "right" });
		await page.locator(".q-menu:visible").getByText("Open", { exact: true }).click();

		// Should navigate into the folder (URL changes)
		await expect(page).toHaveURL(/\/files\//, { timeout: 5_000 });
	});
});
