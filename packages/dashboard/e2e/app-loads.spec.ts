import { test, expect } from "@playwright/test";
import { BUCKET } from "./helpers";

test.describe("App loads", () => {
	test("renders the app shell with header and sidebar", async ({ page }) => {
		await page.goto("/");

		// Header dengan brand Drive
		await expect(page.locator(".drive-topbar")).toContainText("Drive", {
			timeout: 10_000,
		});

		// Navigasi sidebar
		await expect(page.locator(".drive-nav")).toContainText("Files");
		await expect(page.locator(".drive-nav")).toContainText("Info");
	});

	test("shows the file list when navigating to a bucket", async ({
		page,
	}) => {
		await page.goto(`/${BUCKET}/files`);

		// Header kolom daftar file harus render
		await expect(page.locator(".drive-list-head")).toBeVisible({
			timeout: 10_000,
		});
	});
});
