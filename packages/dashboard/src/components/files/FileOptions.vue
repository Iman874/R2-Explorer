<template>
  <q-dialog v-model="deleteModal" @hide="reset">
    <q-card class="dlg-card dlg-card-sm">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Delete</h3>
          <p class="dlg-desc">Tindakan ini tidak dapat dibatalkan.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
      </div>

      <div class="dlg-body" v-if="row">
        <div class="fopt-confirm">
          <span class="fopt-confirm-icon is-danger">
            <q-icon name="delete_outline" size="20px" />
          </span>
          <span v-if="row.type === 'folder'">Are you sure you want to delete the folder <code>{{row.name}}</code>, and
            <code v-if="deleteFolderInnerFilesCount !== null">{{deleteFolderInnerFilesCount}}</code>
            <code v-else><q-spinner color="primary" size="14px"/></code>
            files inside?</span>
          <span v-else>Are you sure you want to delete the file <code>{{row.name}}</code>?</span>
        </div>
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="Cancel" v-close-popup />
        <q-btn class="dlg-btn-danger" unelevated no-caps label="Delete" :loading="loading" @click="deleteConfirm" />
      </div>
    </q-card>
  </q-dialog>

  <q-dialog v-model="renameModal" @hide="reset">
    <q-card class="dlg-card dlg-card-sm">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Rename</h3>
          <p class="dlg-desc">Masukkan nama baru untuk item ini.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
      </div>

      <div class="dlg-body" v-if="row">
        <q-input outlined dense v-model="renameInput" label="Name" />
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="Cancel" v-close-popup />
        <q-btn class="dlg-btn-primary" unelevated no-caps label="Rename" :loading="loading" @click="renameConfirm" />
      </div>
    </q-card>
  </q-dialog>

  <q-dialog v-model="updateMetadataModal" @hide="reset">
    <q-card class="dlg-card fopt-meta-card">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Update Metadata</h3>
          <p class="dlg-desc">Atur HTTP header dan metadata kustom untuk objek ini.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
      </div>

      <div class="dlg-body fopt-meta-body" v-if="row">
        <div class="fopt-meta-head">
          <span class="fopt-meta-title">HTTP Metadata</span>
          <q-btn class="fopt-meta-add" round flat dense icon="add" aria-label="Add HTTP metadata" @click="updateHttpMetadata.push({key: '', value: ''})" />
        </div>
        <div class="fopt-meta-row" v-for="(val, index) in updateHttpMetadata" :key="`http-${index}`">
          <q-input outlined dense v-model="updateHttpMetadata[index].key" label="Key" aria-label="Key" class="col" />
          <q-input outlined dense v-model="updateHttpMetadata[index].value" label="Value" aria-label="Value" class="col" />
          <q-btn class="fopt-meta-remove" round flat dense icon="remove" aria-label="Remove HTTP metadata" @click="updateHttpMetadata.splice(index, 1)" />
        </div>
        <div v-if="!updateHttpMetadata.length" class="fopt-meta-empty">Belum ada entri.</div>

        <div class="fopt-meta-head fopt-meta-head-next">
          <span class="fopt-meta-title">Custom Metadata</span>
          <q-btn class="fopt-meta-add" round flat dense icon="add" aria-label="Add custom metadata" @click="updateCustomMetadata.push({key: '', value: ''})" />
        </div>
        <div class="fopt-meta-row" v-for="(val, index) in updateCustomMetadata" :key="`custom-${index}`">
          <q-input outlined dense v-model="updateCustomMetadata[index].key" label="Key" aria-label="Key" class="col" />
          <q-input outlined dense v-model="updateCustomMetadata[index].value" label="Value" aria-label="Value" class="col" />
          <q-btn class="fopt-meta-remove" round flat dense icon="remove" aria-label="Remove custom metadata" @click="updateCustomMetadata.splice(index, 1)" />
        </div>
        <div v-if="!updateCustomMetadata.length" class="fopt-meta-empty">Belum ada entri.</div>
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="Cancel" v-close-popup />
        <q-btn class="dlg-btn-primary" unelevated no-caps label="Update Metadata" :loading="loading" @click="updateConfirm" />
      </div>
    </q-card>
  </q-dialog>
</template>

<script>
import { useQuasar } from "quasar";
import { ROOT_FOLDER, apiHandler, decode, encode } from "src/appUtils";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "FileOptions",
	data: () => ({
		row: null,
		deleteFolderContents: [],
		deleteModal: false,
		renameModal: false,
		updateMetadataModal: false,
		deleteFolderInnerFilesCount: null,
		newFolderName: "",
		renameInput: "",
		updateCustomMetadata: [],
		updateHttpMetadata: [],
		loading: false,
	}),
	methods: {
		deleteObject: async function (row) {
			this.deleteModal = true;
			this.row = row;
			if (row.type === "folder") {
				this.deleteFolderContents = await apiHandler.fetchFile(
					this.selectedBucket,
					row.key,
					"",
				);
				this.deleteFolderInnerFilesCount = this.deleteFolderContents.length;
			}
		},
		renameObject: async function (row) {
			this.renameModal = true;
			this.row = row;
			// console.log(row)
			this.renameInput = row.name;
		},
		updateMetadataObject: async function (row) {
			this.updateMetadataModal = true;
			this.row = row;
			if (row.httpMetadata) {
				this.updateHttpMetadata = Object.entries(row.httpMetadata).map(
					([key, value]) => {
						return { key: key, value: value };
					},
				);
			}
			if (row.customMetadata) {
				this.updateCustomMetadata = Object.entries(row.customMetadata).map(
					([key, value]) => {
						return { key: key, value: value };
					},
				);
			}
		},
		generateCopyName: (key, isFolder) => {
			if (isFolder) {
				const base = key.replace(/\/$/, "");
				return `${base} (copy)/`;
			}
			const lastDot = key.lastIndexOf(".");
			const lastSlash = key.lastIndexOf("/");
			if (lastDot > lastSlash + 1) {
				return `${key.substring(0, lastDot)} (copy)${key.substring(lastDot)}`;
			}
			return `${key} (copy)`;
		},
		duplicateObject: async function (row) {
			if (row.type === "folder") {
				const folderContents = await apiHandler.fetchFile(
					this.selectedBucket,
					row.key,
					"",
				);

				const sourcePrefix = row.key;
				const destPrefix = this.generateCopyName(sourcePrefix, true);

				const notif = this.q.notify({
					group: false,
					spinner: true,
					message: "Duplicating folder...",
					caption: "0%",
					timeout: 0,
				});

				await apiHandler.createFolder(destPrefix, this.selectedBucket);

				for (const [i, innerFile] of folderContents.entries()) {
					if (innerFile.key && !innerFile.key.endsWith("/")) {
						const newKey = innerFile.key.replace(sourcePrefix, destPrefix);
						await apiHandler.copyObject(
							this.selectedBucket,
							innerFile.key,
							newKey,
						);
					}
					notif({
						caption: `${Number.parseInt((i * 100) / folderContents.length)}%`,
					});
				}

				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: "Folder duplicated!",
					timeout: 2500,
				});
			} else {
				const destKey = this.generateCopyName(row.key, false);
				await apiHandler.copyObject(this.selectedBucket, row.key, destKey);
				this.q.notify({
					group: false,
					icon: "done",
					spinner: false,
					message: "File duplicated!",
					timeout: 2500,
				});
			}

			this.$bus.emit("fetchFiles");
		},
		renameConfirm: async function () {
			if (this.renameInput.length === 0) {
				return;
			}

			this.loading = true;
			try {
				if (this.row.type === "folder") {
					await this.renameFolder(
						this.row.key.endsWith("/") ? this.row.key : `${this.row.key}/`,
						this.renameInput,
					);
				} else {
					await apiHandler.renameObject(
						this.selectedBucket,
						this.row.key,
						this.row.key
							.split("/")
							.slice(0, -1)
							.concat(this.renameInput)
							.join("/"),
					);
				}

				this.q.notify({
					group: false,
					icon: "done", // we add an icon
					spinner: false, // we reset the spinner setting so the icon can be displayed
					message: "Renamed!",
					timeout: 2500, // we will timeout it in 2.5s
				});
			} catch (err) {
				this.q.notify({
					group: false,
					icon: "error",
					spinner: false,
					message: `Rename failed: ${err.message || err}`,
					timeout: 4000,
				});
			} finally {
				this.$bus.emit("fetchFiles");
				this.reset();
			}
		},
		// Ganti nama folder = pindahkan seluruh isi ke prefix baru, lalu hapus
		// penanda folder lama. Menolak bila tujuan berada di dalam folder asal.
		renameFolder: async function (oldPrefix, newName) {
			const parent = oldPrefix.split("/").slice(0, -2).join("/");
			const newPrefix = `${parent ? `${parent}/` : ""}${newName}/`;

			if (newPrefix === oldPrefix) {
				return;
			}
			if (newPrefix.startsWith(oldPrefix)) {
				throw new Error("Cannot move a folder into itself");
			}

			const contents = await apiHandler.fetchFile(
				this.selectedBucket,
				oldPrefix,
				"",
			);
			await apiHandler.createFolder(newPrefix, this.selectedBucket);
			for (const inner of contents) {
				if (!inner.key || inner.key.endsWith("/")) continue;
				const rel = inner.key.slice(oldPrefix.length);
				await apiHandler.renameObject(
					this.selectedBucket,
					inner.key,
					`${newPrefix}${rel}`,
				);
			}
			await apiHandler
				.deleteObject(oldPrefix, this.selectedBucket)
				.catch(() => null);
		},
		updateConfirm: async function () {
			this.loading = true;
			await apiHandler.updateMetadata(
				this.selectedBucket,
				this.row.key,
				this.updateCustomMetadata.reduce(
					(a, v) => ({ ...a, [v.key]: v.value }),
					{},
				),
				this.updateHttpMetadata.reduce(
					(a, v) => ({ ...a, [v.key]: v.value }),
					{},
				),
			);
			this.$bus.emit("fetchFiles");
			this.reset();
			this.q.notify({
				group: false,
				icon: "done", // we add an icon
				spinner: false, // we reset the spinner setting so the icon can be displayed
				message: "File Updated!",
				timeout: 2500, // we will timeout it in 2.5s
			});
		},
		deleteConfirm: async function () {
			if (this.row.type === "folder") {
				// When deleting folders, first must copy the objects, because the popup close forces a reset on properties
				const originalFolder = { ...this.row };
				const folderContents = [...this.deleteFolderContents];
				const folderContentsCount = this.deleteFolderInnerFilesCount;

				this.deleteModal = false;

				const notif = this.q.notify({
					group: false,
					spinner: true,
					message: "Deleting files...",
					caption: "0%",
					timeout: 0,
				});

				for (const [i, innerFile] of folderContents.entries()) {
					if (innerFile.key) {
						await apiHandler.deleteObject(innerFile.key, this.selectedBucket);
					}
					notif({
						caption: `${Number.parseInt((i * 100) / (folderContentsCount + 1))}%`, // +1 because still needs to delete the folder
					});
				}

				await apiHandler.deleteObject(originalFolder.key, this.selectedBucket);

				notif({
					icon: "done", // we add an icon
					spinner: false, // we reset the spinner setting so the icon can be displayed
					caption: "100%",
					message: "Folder deleted!",
					timeout: 2500, // we will timeout it in 2.5s
				});
			} else {
				this.deleteModal = false;
				await apiHandler.deleteObject(this.row.key, this.selectedBucket);
				this.q.notify({
					group: false,
					icon: "done", // we add an icon
					spinner: false, // we reset the spinner setting so the icon can be displayed
					message: "File deleted!",
					timeout: 2500, // we will timeout it in 2.5s
				});
			}

			this.$bus.emit("fetchFiles");
			this.reset();
		},
		reset: function () {
			this.loading = false;
			this.deleteModal = false;
			this.renameModal = false;
			this.updateMetadataModal = false;
			this.renameInput = "";
			this.updateCustomMetadata = [];
			this.updateHttpMetadata = [];
			this.row = null;
			this.deleteFolderInnerFilesCount = null;
			this.deleteFolderContents = [];
		},
		onSubmit: async function () {
			await apiHandler.createFolder(
				`${this.selectedFolder + this.newFolderName}/`,
				this.selectedBucket,
			);
			this.$bus.emit("fetchFiles");
			this.modal = false;
		},
		open: function () {
			this.modal = true;
		},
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
	},
	setup() {
		return {
			mainStore: useMainStore(),
			q: useQuasar(),
		};
	},
});
</script>

<style scoped>
.fopt-confirm {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--drive-text-secondary);
}

.fopt-confirm-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--drive-muted-bg);
  color: var(--drive-text-secondary);
}

.fopt-confirm-icon.is-danger {
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
}

.fopt-meta-card {
  width: 640px;
}

.fopt-meta-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 60vh;
  overflow-y: auto;
}

.fopt-meta-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
}

.fopt-meta-head-next {
  margin-top: 12px;
}

.fopt-meta-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--drive-text-muted);
}

.fopt-meta-add {
  width: 28px;
  height: 28px;
  min-height: 28px;
  padding: 0;
  border: 1px solid var(--drive-border-soft);
  color: var(--drive-text-secondary);
}

.fopt-meta-add:hover {
  background: var(--drive-hover);
  color: var(--drive-text);
}

.fopt-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fopt-meta-row .col {
  min-width: 0;
}

.fopt-meta-remove {
  flex: 0 0 auto;
  color: var(--drive-text-muted);
}

.fopt-meta-remove:hover {
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
}

.fopt-meta-empty {
  padding: 8px 0 2px;
  font-size: 12px;
  color: var(--drive-text-muted);
}

code {
  background-color: var(--drive-code-bg);
  padding: 0.25em;
  border-radius: 4px;
}
</style>
