<template>
  <q-page class="drive-activity-page">
    <div class="drive-scroll drive-scroll-area">
      <div class="drive-activity-content">
        <div class="drive-activity-header">
          <div class="drive-activity-title">Activity</div>
          <q-space />
          <q-btn
            v-if="entries.length"
            flat
            round
            dense
            icon="delete_sweep"
            class="drive-icon-btn"
            @click="clearHistory"
          >
            <q-tooltip>Clear activity history</q-tooltip>
          </q-btn>
        </div>

        <div v-if="source === 'local'" class="drive-activity-source">
          Showing local history - server unavailable
        </div>

        <div
          v-for="group in groupedEntries"
          :key="group.label"
          class="drive-activity-group"
        >          <div class="drive-activity-group-label">{{ group.label }}</div>
          <div
            v-for="entry in group.entries"
            :key="entry.id"
            class="drive-activity-row"
            @click="openEntry(entry)"
          >
            <q-icon :name="metaFor(entry).icon" size="22px" class="drive-activity-row-icon" />
            <div class="drive-activity-row-body">
              <div class="drive-activity-row-title">{{ metaFor(entry).label }}</div>
              <div class="drive-activity-row-file ellipsis">{{ entry.name }}</div>
            </div>
            <div class="drive-activity-row-time">{{ formatTime(entry.at) }}</div>
          </div>
        </div>

        <div v-if="!entries.length" class="drive-empty">
          <q-icon name="history" size="64px" />
          <div class="drive-empty-title">No activity yet</div>
          <div class="drive-empty-sub">Actions like star, move, rename and delete will show up here</div>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script>
import { apiHandler, encode, timeSince } from "src/appUtils";
import {
	ACTIVITY_META,
	activityForBucket,
	clearActivity,
} from "src/driveActivity";
import { defineComponent } from "vue";

export default defineComponent({
	name: "ActivityPage",
	data: () => ({
		entries: [],
		source: "local",
	}),
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		groupedEntries: function () {
			const groups = new Map();
			for (const entry of this.entries) {
				const label = this.dayLabel(entry.at);
				if (!groups.has(label)) groups.set(label, []);
				groups.get(label).push(entry);
			}
			return [...groups.entries()].map(([label, entries]) => ({
				label,
				entries,
			}));
		},
	},
	methods: {
		dayLabel: (iso) => {
			const date = new Date(iso);
			const today = new Date();
			const yesterday = new Date();
			yesterday.setDate(today.getDate() - 1);
			const sameDay = (a, b) =>
				a.getFullYear() === b.getFullYear() &&
				a.getMonth() === b.getMonth() &&
				a.getDate() === b.getDate();
			if (sameDay(date, today)) return "Today";
			if (sameDay(date, yesterday)) return "Yesterday";
			return date.toLocaleDateString();
		},
		metaFor: (entry) =>
			ACTIVITY_META[entry.action] || { icon: "history", label: entry.action },
		formatTime: (iso) => timeSince(new Date(iso)),
		loadEntries: function () {
			this.loadEntriesFromServer();
		},
		loadEntriesFromServer: async function () {
			try {
				const response = await apiHandler.listActivity(this.selectedBucket);
				const serverEntries = response?.data?.activity;
				if (Array.isArray(serverEntries)) {
					this.entries = serverEntries;
					this.source = "server";
					return;
				}
			} catch (err) {
				// Offline atau server menolak: pakai riwayat lokal browser.
			}
			this.entries = activityForBucket(this.selectedBucket);
			this.source = "local";
		},
		clearHistory: function () {
			clearActivity();
			this.entries = [];
		},
		openEntry: function (entry) {
			const folder = entry.key.split("/").slice(0, -1).join("/");
			if (!folder) {
				this.$router.push({
					name: "files-home",
					params: { bucket: this.selectedBucket },
				});
				return;
			}
			this.$router.push({
				name: "files-folder",
				params: {
					bucket: this.selectedBucket,
					folder: encode(`${folder}/`),
				},
			});
		},
	},
	watch: {
		selectedBucket: function () {
			this.loadEntries();
		},
	},
	created() {
		this.loadEntries();
	},
});
</script>

<style scoped>
.drive-activity-page {
  height: calc(100vh - 64px);
  display: flex;
  flex-direction: column;
}

.drive-scroll {
  flex: 1;
  overflow-y: auto;
}

.drive-activity-content {
  max-width: 860px;
  margin: 0 auto;
  padding: 0 24px 40px;
}

.drive-activity-header {
  display: flex;
  align-items: center;
  min-height: 52px;
}

.drive-activity-title {
  font-size: 19px;
  line-height: 26px;
  font-weight: 600;
  color: var(--drive-text);
  letter-spacing: -0.3px;
}

.drive-activity-source {
  padding: 0 8px 8px;
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-activity-group {
  padding-top: 8px;
}

.drive-activity-group-label {
  padding: 12px 8px 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--drive-text-muted);
}

.drive-activity-row {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 52px;
  padding: 0 12px;
  border-radius: var(--drive-radius-sm);
  cursor: pointer;
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.drive-activity-row:hover {
  background: var(--drive-hover);
}

.drive-activity-row-icon {
  color: var(--drive-text-muted);
  flex-shrink: 0;
}

.drive-activity-row-body {
  flex: 1;
  min-width: 0;
}

.drive-activity-row-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--drive-text);
}

.drive-activity-row-file {
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-activity-row-time {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--drive-text-muted);
}
</style>
