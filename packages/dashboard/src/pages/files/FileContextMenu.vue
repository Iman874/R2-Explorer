<template>
  <q-list class="drive-context-menu" style="min-width: 240px">
    <q-item clickable v-close-popup @click="openObject">
      <q-item-section avatar><q-icon name="open_in_new" size="20px" /></q-item-section>
      <q-item-section>Open</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="downloadObject" v-if="prop.row.type === 'file'">
      <q-item-section avatar><q-icon name="download" size="20px" /></q-item-section>
      <q-item-section>Download</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="downloadFolderZip" v-if="prop.row.type === 'folder'">
      <q-item-section avatar><q-icon name="folder_zip" size="20px" /></q-item-section>
      <q-item-section>Download as ZIP</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="renameObject" v-if="prop.row.type === 'file' && !isTrashView">
      <q-item-section avatar><q-icon name="edit" size="20px" /></q-item-section>
      <q-item-section>Rename</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="duplicateObject" v-if="!isTrashView">
      <q-item-section avatar><q-icon name="content_copy" size="20px" /></q-item-section>
      <q-item-section>Duplicate</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="updateMetadataObject" v-if="prop.row.type === 'file' && !isTrashView">
      <q-item-section avatar><q-icon name="edit_note" size="20px" /></q-item-section>
      <q-item-section>Update Metadata</q-item-section>
    </q-item>

    <q-separator class="q-my-xs" />

    <q-item clickable v-close-popup @click="toggleStar" v-if="!isTrashView">
      <q-item-section avatar>
        <q-icon :name="isStarred ? 'star' : 'star_outline'" size="20px" />
      </q-item-section>
      <q-item-section>{{ isStarred ? "Remove from Starred" : "Add to Starred" }}</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="moveObject" v-if="!isTrashView">
      <q-item-section avatar><q-icon name="drive_file_move" size="20px" /></q-item-section>
      <q-item-section>Move to folder</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="restoreObject" v-if="isTrashView">
      <q-item-section avatar><q-icon name="restore" size="20px" /></q-item-section>
      <q-item-section>Restore</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="deletePermanent" v-if="isTrashView">
      <q-item-section avatar><q-icon name="delete_forever" size="20px" /></q-item-section>
      <q-item-section class="drive-context-danger-text">Delete forever</q-item-section>
    </q-item>

    <q-separator class="q-my-xs" />

    <q-item clickable v-close-popup @click="createShareLink" v-if="!isTrashView">
      <q-item-section avatar><q-icon name="share" size="20px" /></q-item-section>
      <q-item-section>
        <q-item-label>{{ prop.row.type === "folder" ? "Share folder link" : "Create Share Link" }}</q-item-label>
        <q-item-label caption>Public link with optional password</q-item-label>
      </q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="openInNewTab">
      <q-item-section avatar><q-icon name="open_in_new" size="20px" /></q-item-section>
      <q-item-section>Open in new tab</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="copyInternalLink">
      <q-item-section avatar><q-icon name="link" size="20px" /></q-item-section>
      <q-item-section>
        <q-item-label>Copy Internal Link</q-item-label>
        <q-item-label caption>Link to view in dashboard</q-item-label>
      </q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="copyPublicUrl" v-if="prop.row.type === 'file' && bucketPublicUrl">
      <q-item-section avatar><q-icon name="public" size="20px" /></q-item-section>
      <q-item-section>
        <q-item-label>Copy Public URL</q-item-label>
        <q-item-label caption>Direct link via public domain</q-item-label>
      </q-item-section>
    </q-item>

    <q-separator class="q-my-xs" />

    <q-item clickable v-close-popup @click="trashObject" v-if="!isTrashView">
      <q-item-section avatar><q-icon name="delete" size="20px" /></q-item-section>
      <q-item-section class="drive-context-danger-text">Move to Trash</q-item-section>
    </q-item>
    <q-item clickable v-close-popup @click="deleteObject" v-if="isTrashView">
      <q-item-section avatar><q-icon name="delete" size="20px" /></q-item-section>
      <q-item-section class="drive-context-danger-text">Delete</q-item-section>
    </q-item>
  </q-list>
</template>
<script>
import { useQuasar } from "quasar";
import { ROOT_FOLDER, apiHandler, decode, encode } from "src/appUtils";
import { isStarred, isTrashed, parseDriveMeta } from "src/driveState";
import { useMainStore } from "stores/main-store";

export default {
	name: "FileContextMenu",
	props: {
		prop: {},
	},
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		selectedFolder: function () {
			if (
				this.$route.params.folder &&
				this.$route.params.folder !== ROOT_FOLDER
			) {
				return decode(this.$route.params.folder);
			}
			return "";
		},
		isTrashView: function () {
			return this.$route.name === "files-trash";
		},
		isStarred: function () {
			return isStarred(this.prop.row);
		},
		isTrashed: function () {
			return isTrashed(this.prop.row);
		},
		bucketPublicUrl: function () {
			const bucket = this.mainStore.buckets.find(
				(b) => b.name === this.selectedBucket,
			);
			return bucket?.publicUrl || null;
		},
	},
	methods: {
		renameObject: function () {
			this.$emit("renameObject", this.prop.row);
		},
		duplicateObject: function () {
			this.$emit("duplicateObject", this.prop.row);
		},
		updateMetadataObject: function () {
			this.$emit("updateMetadataObject", this.prop.row);
		},
		openObject: function () {
			this.$emit("openObject", this.prop.row);
		},
		deleteObject: function () {
			this.$emit("deleteObject", this.prop.row);
		},
		createShareLink: function () {
			this.$emit("createShareLink", this.prop.row);
		},
		toggleStar: function () {
			this.$emit("starObject", this.prop.row);
		},
		moveObject: function () {
			this.$emit("moveObject", this.prop.row);
		},
		trashObject: function () {
			this.$emit("trashObject", this.prop.row);
		},
		restoreObject: function () {
			this.$emit("restoreObject", this.prop.row);
		},
		deletePermanent: function () {
			this.$emit("deletePermanent", this.prop.row);
		},
		downloadFolderZip: function () {
			this.$emit("downloadFolderZip", this.prop.row);
		},
		openInNewTab: function () {
			window.open(this.internalUrl(), "_blank");
		},
		// URL internal dashboard untuk file/folder ini.
		internalUrl: function () {
			if (this.prop.row.type === "folder") {
				return (
					window.location.origin +
					this.$router.resolve({
						name: "files-folder",
						params: {
							bucket: this.selectedBucket,
							folder: encode(this.prop.row.key),
						},
					}).href
				);
			}
			return (
				window.location.origin +
				this.$router.resolve({
					name: "files-file",
					params: {
						bucket: this.selectedBucket,
						folder: this.selectedFolder
							? encode(this.selectedFolder)
							: ROOT_FOLDER,
						file: this.prop.row.nameHash,
					},
				}).href
			);
		},
		copyInternalLink: async function () {
			const url = this.internalUrl();

			try {
				await navigator.clipboard.writeText(url);
				this.q.notify({
					message: "Link to file copied to clipboard!",
					timeout: 5000,
					type: "positive",
				});
			} catch (err) {
				this.q.notify({
					message: `Failed to copy: ${err}`,
					timeout: 5000,
					type: "negative",
				});
			}
		},
		copyPublicUrl: async function () {
			const baseUrl = this.bucketPublicUrl.replace(/\/+$/, "");
			const url = `${baseUrl}/${this.prop.row.key}`;

			try {
				await navigator.clipboard.writeText(url);
				this.q.notify({
					message: "Public URL copied to clipboard!",
					timeout: 5000,
					type: "positive",
				});
			} catch (err) {
				this.q.notify({
					message: `Failed to copy: ${err}`,
					timeout: 5000,
					type: "negative",
				});
			}
		},
		downloadObject: async function () {
			try {
				const response = await apiHandler.downloadFile(
					this.selectedBucket,
					this.prop.row.key,
					{ downloadType: "objectUrl" },
				);

				const blob = new Blob([response.data]);
				const url = URL.createObjectURL(blob);
				const link = document.createElement("a");
				link.download = this.prop.row.name;
				link.href = url;
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
				URL.revokeObjectURL(url);
			} catch (err) {
				this.q.notify({
					message: `Download failed: ${err.message || err}`,
					timeout: 5000,
					type: "negative",
				});
			}
		},
	},
	setup() {
		return {
			mainStore: useMainStore(),
			q: useQuasar(),
		};
	},
};
</script>

<style scoped>
.drive-context-menu {
  padding: 0;
}

.drive-context-menu .q-item {
  min-height: 34px;
  margin: 1px 0;
  border-radius: 8px;
}

.drive-context-menu .q-item:has(.drive-context-danger-text) .q-icon {
  color: var(--drive-danger);
}

.drive-context-menu .q-item:has(.drive-context-danger-text):hover {
  background: var(--drive-danger-bg);
}

.drive-context-danger-text {
  color: var(--drive-danger);
}
</style>
