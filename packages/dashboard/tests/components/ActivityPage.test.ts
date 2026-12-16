import { flushPromises } from "@vue/test-utils";
import { api } from "boot/axios";
import ActivityPage from "pages/activity/ActivityPage.vue";
import { recordActivity } from "src/driveActivity";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountWithContext } from "../helpers";

describe("ActivityPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
	});

	it("groups bucket activity by day, newest first", async () => {
		recordActivity({ bucket: "my-bucket", key: "a.txt", name: "a.txt", action: "star" });
		recordActivity({ bucket: "my-bucket", key: "b.txt", name: "b.txt", action: "trash" });
		recordActivity({ bucket: "other", key: "c.txt", name: "c.txt", action: "move" });

		const wrapper = await mountWithContext(ActivityPage, {
			initialRoute: "/my-bucket/activity",
		});
		await flushPromises();

		expect(wrapper.vm.entries).toHaveLength(2);
		expect(wrapper.vm.entries[0].name).toBe("b.txt");
		expect(wrapper.vm.groupedEntries[0].label).toBe("Today");
		expect(wrapper.text()).toContain("Moved to Trash");
		expect(wrapper.text()).toContain("a.txt");
		expect(wrapper.text()).not.toContain("c.txt");
	});

	it("prefers activity stored on the server", async () => {
		recordActivity({ bucket: "my-bucket", key: "local.txt", name: "local.txt", action: "star" });
		vi.mocked(api.get).mockResolvedValue({
			data: {
				activity: [
					{
						id: "srv-1",
						key: "server.txt",
						name: "server.txt",
						action: "move",
						at: new Date().toISOString(),
					},
				],
			},
		} as any);

		const wrapper = await mountWithContext(ActivityPage, {
			initialRoute: "/my-bucket/activity",
		});
		await flushPromises();

		expect(wrapper.vm.source).toBe("server");
		expect(wrapper.vm.entries).toHaveLength(1);
		expect(wrapper.vm.entries[0].name).toBe("server.txt");
	});

	it("falls back to local history when the server fails", async () => {
		recordActivity({ bucket: "my-bucket", key: "a.txt", name: "a.txt", action: "star" });
		vi.mocked(api.get).mockRejectedValue(new Error("offline"));

		const wrapper = await mountWithContext(ActivityPage, {
			initialRoute: "/my-bucket/activity",
		});
		await flushPromises();

		expect(wrapper.vm.source).toBe("local");
		expect(wrapper.vm.entries).toHaveLength(1);
	});

	it("clears history", async () => {
		recordActivity({ bucket: "my-bucket", key: "a.txt", name: "a.txt", action: "star" });
		const wrapper = await mountWithContext(ActivityPage, {
			initialRoute: "/my-bucket/activity",
		});
		await flushPromises();

		wrapper.vm.clearHistory();

		expect(wrapper.vm.entries).toEqual([]);
		expect(localStorage.getItem("r2drive:activity")).toBeNull();
	});
});
