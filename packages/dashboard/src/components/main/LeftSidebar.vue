<template>
  <div class="drive-nav">
    <div class="drive-nav-top">
      <q-btn v-if="!mainStore.apiReadonly" class="drive-new-btn" no-caps unelevated icon="add" label="New">
        <q-menu anchor="bottom left" self="top left">
          <q-list style="min-width: 220px">
            <q-item clickable v-close-popup @click="$refs.createFile.open()">
              <q-item-section avatar><q-icon name="note_add" /></q-item-section>
              <q-item-section>New file</q-item-section>
            </q-item>
            <q-item clickable v-close-popup @click="$refs.createFolder.open()">
              <q-item-section avatar><q-icon name="create_new_folder" /></q-item-section>
              <q-item-section>New folder</q-item-section>
            </q-item>
            <q-separator class="q-my-xs" />
            <q-item clickable v-close-popup @click="$bus.emit('openFilesUploader')">
              <q-item-section avatar><q-icon name="upload_file" /></q-item-section>
              <q-item-section>Upload files</q-item-section>
            </q-item>
            <q-item clickable v-close-popup @click="$bus.emit('openFoldersUploader')">
              <q-item-section avatar><q-icon name="drive_folder_upload" /></q-item-section>
              <q-item-section>Upload folder</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <div v-else class="drive-readonly">
        <q-icon name="lock" size="16px" />
        Read only
      </div>
    </div>

    <nav class="drive-nav-list">
      <div class="drive-nav-item" :class="{ active: isFilesNavActive }" @click="gotoFiles">
        <q-icon name="folder" size="20px" />
        <span>Files</span>
      </div>
      <div class="drive-nav-item" :class="{ active: driveView === 'recent' }" @click="gotoView('recent')">
        <q-icon name="schedule" size="20px" />
        <span>Recent</span>
      </div>
      <div class="drive-nav-item" :class="{ active: driveView === 'starred' }" @click="gotoView('starred')">
        <q-icon name="star_outline" size="20px" />
        <span>Starred</span>
      </div>
      <div class="drive-nav-item" :class="{ active: driveView === 'trash' }" @click="gotoView('trash')">
        <q-icon name="delete_outline" size="20px" />
        <span>Trash</span>
      </div>
      <div class="drive-nav-item" :class="{ active: driveView === 'activity' }" @click="gotoView('activity')">
        <q-icon name="history" size="20px" />
        <span>Activity</span>
      </div>
      <div
        v-if="mainStore.config && mainStore.config.emailRouting !== false"
        class="drive-nav-item"
        :class="{ active: selectedApp === 'email' }"
        @click="gotoEmail"
      >
        <q-icon name="mail_outline" size="20px" />
        <span>Emails</span>
      </div>
    </nav>

    <div class="drive-nav-section" v-if="mainStore.buckets.length > 1">
      <div class="drive-nav-section-title">Buckets</div>
      <div
        v-for="bucket in mainStore.buckets"
        :key="bucket.name"
        class="drive-nav-item"
        :class="{ active: isBucketNavActive(bucket.name) }"
        @click="changeBucket(bucket.name)"
      >
        <q-icon name="cloud_queue" size="20px" />
        <span class="ellipsis">{{ bucket.name }}</span>
      </div>
    </div>

    <div class="drive-nav-footer">
      <div class="drive-nav-storage">
        <q-linear-progress
          v-if="mainStore.quotaGb > 0"
          :value="storagePercent"
          rounded
          size="6px"
          color="primary"
          track-color="var(--drive-border)"
          class="q-mx-sm"
        />
        <div class="drive-nav-storage-text">
          <q-icon name="cloud_queue" size="14px" class="q-mr-xs" />
          {{ storageUsedText }}
        </div>
      </div>
      <div class="drive-nav-item" @click="infoPopup = true">
        <q-icon name="info_outline" size="20px" />
        <span>Info</span>
      </div>
      <div class="drive-nav-version">v{{ mainStore.version }}</div>
    </div>
  </div>

  <q-dialog v-model="infoPopup">
    <q-card class="dlg-card drive-info-card">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Thank you for using R2-Explorer</h3>
          <p class="dlg-desc">Informasi versi dan konfigurasi server aktif.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
      </div>

      <div class="dlg-body drive-info-body">
        You are running version <b>{{ mainStore.version }}</b><br>
        <template v-if="updateAvailable">
          Latest version is <b>{{ latestVersion }}</b>. Learn how to
          <a href="https://r2explorer.com/getting-started/updating-your-project/" target="_blank">update your instance here</a>.<br>
        </template>
        <br>
        <template v-if="mainStore.auth">
          <b>Authentication</b><br>
          Method: {{ mainStore.auth.type }}<br>
          Username: {{ mainStore.auth.username }}
        </template>
        <template v-else>
          Not authenticated
        </template>
        <br><br>
        <b>Server configuration</b>
        <pre class="drive-info-config">{{ JSON.stringify(mainStore.config, null, 2) }}</pre>
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="OK" v-close-popup />
      </div>
    </q-card>
  </q-dialog>

  <create-folder ref="createFolder" />
  <create-file ref="createFile" />
</template>

<script>
import CreateFile from "components/files/CreateFile.vue";
import CreateFolder from "components/files/CreateFolder.vue";
import { useQuasar } from "quasar";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "LeftSidebar",
	data: () => ({
		infoPopup: false,
		updateAvailable: false,
		latestVersion: "",
	}),
	components: { CreateFolder, CreateFile },
	methods: {
		gotoEmail: function () {
			if (this.selectedApp !== "email") this.changeApp("email");
		},
		gotoFiles: function () {
			// selectedApp bernilai "files" juga di rute files-recent/starred/trash/activity,
			// jadi cek driveView agar klik Files tetap berpindah dari view tersebut.
			if (this.selectedApp !== "files" || this.driveView !== "files") {
				this.changeApp("files");
			}
		},
		recentClick: function () {
			this.gotoView("recent");
		},
		gotoView: function (view) {
			this.$router.push({
				name: `files-${view}`,
				params: { bucket: this.selectedBucket },
			});
		},
		changeApp: function (app) {
			this.$router.push({
				name: `${app}-home`,
				params: { bucket: this.selectedBucket },
			});
		},
		changeBucket: function (bucket) {
			// Pertahankan halaman aktif saat pindah bucket: Recent tetap Recent,
			// bukan dilempar ke root bucket. driveView "files" berarti rute files-home.
			let name = `${this.selectedApp}-home`;
			if (this.selectedApp === "files" && this.driveView !== "files") {
				name = `files-${this.driveView}`;
			}
			this.$router.push({ name, params: { bucket } });
		},
		isUpdateAvailable: (currentVersion, latestVersion) => {
			// Split versions into parts and convert to numbers
			const current = currentVersion.split(".").map(Number);
			const latest = latestVersion.split(".").map(Number);

			// Compare major version
			if (latest[0] > current[0]) return true;
			if (latest[0] < current[0]) return false;

			// Compare minor version
			if (latest[1] > current[1]) return true;
			if (latest[1] < current[1]) return false;

			// Compare patch version
			if (latest[2] > current[2]) return true;

			return false;
		},
		formatBytes: (bytes) => {
			const sizes = ["B", "KB", "MB", "GB", "TB"];
			if (bytes === 0) return "0 B";
			const i = Math.floor(Math.log(bytes) / Math.log(1024));
			return `${Math.round((bytes / 1024 ** i) * 10) / 10} ${sizes[i]}`;
		},
	},
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		selectedApp: function () {
			return this.$route.name?.split("-")[0] || "files";
		},
		driveView: function () {
			const name = this.$route.name || "";
			if (name === "files-starred") return "starred";
			if (name === "files-recent") return "recent";
			if (name === "files-trash") return "trash";
			if (name === "files-activity") return "activity";
			return "files";
		},
		// Files hanya aktif pada tampilan files; rute files-* lain punya item sendiri.
		// Tanpa ini, split("-")[0] === "files" membuat Files dan Recent aktif bersamaan.
		isFilesNavActive: function () {
			return this.selectedApp === "files" && this.driveView === "files";
		},
		// Bucket adalah konteks, bukan halaman: jangan menyala bersamaan dengan
		// Recent/Starred/Trash/Activity atau halaman email.
		isBucketNavActive: function () {
			return (bucketName) =>
				bucketName === this.selectedBucket &&
				this.selectedApp === "files" &&
				this.driveView === "files";
		},
		storageUsedText: function () {
			if (!this.mainStore.storageLoaded) {
				return "R2 Drive storage";
			}
			const used = this.formatBytes(this.mainStore.storageTotal);
			if (this.mainStore.quotaGb > 0) {
				return `Storage used: ${used} of ${this.mainStore.quotaGb} GB`;
			}
			return `Storage used: ${used}`;
		},
		storagePercent: function () {
			const quotaBytes = this.mainStore.quotaGb * 1024 * 1024 * 1024;
			if (!quotaBytes) return 0;
			return Math.min(1, this.mainStore.storageTotal / quotaBytes);
		},
	},
	async mounted() {
		const resp = await fetch(
			"https://api.github.com/repos/G4brym/R2-Explorer/releases/latest",
		);
		if (!resp.ok) {
			console.log("Unable to retrieve latest r2-explorer updates :(");
			console.log(
				"Manually check them here: https://github.com/G4brym/R2-Explorer/releases",
			);
		} else {
			const parsed = await resp.json();
			const latestVersion = parsed.tag_name.replace("v", "");
			if (this.isUpdateAvailable(this.mainStore.version, latestVersion)) {
				this.latestVersion = latestVersion;
				this.updateAvailable = true;
			}
		}
	},
	setup() {
		const mainStore = useMainStore();
		const q = useQuasar();

		return {
			mainStore,
			q,
		};
	},
});
</script>

<style scoped>
.drive-nav {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px 0 12px;
  gap: 4px;
}

.drive-nav-top {
  padding: 4px 12px 14px;
}

.drive-new-btn {
  width: 100%;
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
  font-size: 13.5px;
  font-weight: 600;
  justify-content: flex-start;
  box-shadow: 0 1px 2px rgba(9, 9, 11, 0.14);
  transition:
    background-color var(--drive-dur) var(--drive-ease),
    box-shadow var(--drive-dur) var(--drive-ease),
    filter var(--drive-dur) var(--drive-ease),
    transform var(--drive-dur) var(--drive-ease);
}

.drive-new-btn:hover {
  filter: brightness(1.06);
  box-shadow: 0 2px 6px rgba(9, 9, 11, 0.18);
}

.drive-new-btn:active {
  transform: translateY(1px);
}

.drive-readonly {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
  font-size: 13px;
  font-weight: 500;
}

.drive-nav-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 0 4px;
}

.drive-nav-section {
  margin-top: 16px;
  padding: 0 4px;
}

.drive-nav-section-title {
  padding: 0 22px 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--drive-text-muted);
}

.drive-nav-storage {
  margin: 0 12px 8px;
  padding: 10px 12px 8px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 10px;
  background: var(--drive-surface);
}

.drive-nav-storage-text {
  display: flex;
  align-items: center;
  padding: 6px 0 0;
  font-size: 11px;
  line-height: 1.35;
  color: var(--drive-text-muted);
}

.drive-nav-footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.drive-nav-version {
  padding: 4px 24px 0;
  font-size: 10.5px;
  color: var(--drive-text-muted);
}

.drive-info-card {
  width: 480px;
}

.drive-info-body {
  font-size: 13px;
  color: var(--drive-text-secondary);
  line-height: 1.6;
}

.drive-info-config {
  margin: 6px 0 0;
  padding: 12px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 10px;
  background: var(--drive-muted-bg);
  color: var(--drive-text);
  font-size: 12px;
  overflow: auto;
}
</style>
