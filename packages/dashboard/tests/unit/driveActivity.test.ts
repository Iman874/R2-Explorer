import { activityFor, readActivity, recordActivity } from "src/driveActivity";
import { beforeEach, describe, expect, it } from "vitest";

describe("driveActivity", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("records an activity newest first", () => {
		recordActivity({
			bucket: "b",
			key: "a.txt",
			name: "a.txt",
			action: "star",
		});
		recordActivity({
			bucket: "b",
			key: "a.txt",
			name: "a.txt",
			action: "trash",
		});

		const entries = activityFor("b", "a.txt");
		expect(entries).toHaveLength(2);
		expect(entries[0].action).toBe("trash");
		expect(entries[1].action).toBe("star");
	});

	it("filters by bucket and key", () => {
		recordActivity({
			bucket: "b1",
			key: "x.txt",
			name: "x.txt",
			action: "download",
		});
		recordActivity({
			bucket: "b2",
			key: "x.txt",
			name: "x.txt",
			action: "download",
		});
		recordActivity({
			bucket: "b1",
			key: "y.txt",
			name: "y.txt",
			action: "star",
		});

		expect(activityFor("b1", "x.txt")).toHaveLength(1);
		expect(activityFor("b2", "x.txt")).toHaveLength(1);
		expect(activityFor("b1", "y.txt")).toHaveLength(1);
	});

	it("returns an empty list when storage is empty or corrupt", () => {
		expect(readActivity()).toEqual([]);
		localStorage.setItem("r2drive:activity", "bukan-json");
		expect(readActivity()).toEqual([]);
	});
});
