<template>
  <q-dialog
    v-model="open"
    full-width
    full-height
    @hide="close"
  >
    <q-card class="flex column preview-card">
      <div class="preview-head">
        <template v-if="siblings.length > 1">
          <q-btn
            icon="chevron_left"
            round
            dense
            flat
            class="drive-icon-btn preview-icon-btn"
            :disable="!hasPrev"
            @click="openSibling(-1)"
          >
            <q-tooltip>Previous file</q-tooltip>
          </q-btn>
          <q-btn
            icon="chevron_right"
            round
            dense
            flat
            class="drive-icon-btn preview-icon-btn"
            :disable="!hasNext"
            @click="openSibling(1)"
          >
            <q-tooltip>Next file</q-tooltip>
          </q-btn>
        </template>

        <div class="preview-title ellipsis">{{ filename }}</div>

        <template v-if="editMode">
          <q-btn class="preview-action" flat no-caps dense label="Cancel" @click="cancelEdit" />
          <q-btn class="preview-action preview-action-primary" unelevated no-caps dense label="Save" @click="saveEdit" />
        </template>
        <template v-else>
          <q-btn class="preview-action" flat no-caps dense icon="edit" label="edit" @click="enableEdit" />
        </template>

        <q-space />
        <q-btn class="drive-icon-btn preview-icon-btn" icon="close" round dense flat v-close-popup>
          <q-tooltip>Close</q-tooltip>
        </q-btn>
      </div>

      <q-card-section class="scroll preview-body" style="flex: 1">
        <template v-if="fileData === undefined && type">

          <div class="text-center q-my-lg">
            <q-spinner
              color="primary"
              size="3em"
            />
          </div>

          <div class="text-center q-my-lg">
            <q-linear-progress stripe size="10px" :value="downloadProgress" />
          </div>

        </template>
        <template v-else>
          <template v-if="editMode">
            <div class="flex column" style="height: 100%">
              <q-card class="drive-warning-surface" flat square>
                <q-card-section>
                  File editing is still in tests!
                </q-card-section>
              </q-card>
              <div class="file-edit">
                <q-input
                  v-model="fileDataEdited"
                  filled
                  outlined
                  type="textarea"
                />
              </div>
            </div>
          </template>

          <template v-else-if="type === 'pdf'">
            <pdf-viewer :pdfUrl="fileData" />
          </template>

          <template v-else-if="type === 'image'">
            <img :src="fileData" class="preview-image" />
          </template>

          <template v-else-if="type === 'audio'">
            <div class="text-center">
              <audio controls>
                <source :src="fileData">
                Your browser does not support the audio element.
              </audio>
            </div>
          </template>

          <template v-else-if="type === 'video'">
            <div class="text-center">
              <video controls style="max-width: 100%; height: auto">
                <source :src="fileData">
                Your browser does not support the video tag.
              </video>
            </div>
          </template>

          <template v-else-if="type === 'text'">
            <div v-html="fileData.replaceAll('\n', '<br>')"></div>
          </template>

          <template v-else-if="type === 'json'">
            <pre v-html="JSON.stringify(fileData, null, 2)"></pre>
          </template>

          <template v-else-if="type === 'html'">
            <pre v-html="fileData"></pre>
          </template>

          <template v-else-if="type === 'markdown'">
            <div class="markdown" v-html="markdownParser(fileData)"></div>
          </template>

          <template v-else-if="type === 'csv'">
            <div class="markdown" v-html="csvParser(fileData)"></div>
          </template>

          <template v-else-if="type === 'logs'">
            <log-gz :filedata="fileData" />
          </template>

          <template v-else-if="type === 'email'">
            <email-viewer :filedata="fileData" />
          </template>

          <template v-else-if="fileData">
            <div class="flex column" style="height: 100%; flex-wrap: nowrap; max-width: 100%; line-break: anywhere;">
              <q-card class="drive-warning-surface" flat square>
                <q-card-section>
                  This in a unknown file type, opening as text.
                </q-card-section>
              </q-card>
              <div class="file-edit">
                <div v-html="fileData.replaceAll('\n', '<br>')"></div>
              </div>
            </div>
          </template>
        </template>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script>
import EmailViewer from "components/preview/EmailViewer.vue";
import PdfViewer from "components/preview/PdfViewer.vue";
import LogGz from "components/preview/logGz.vue";
import { useQuasar } from "quasar";
import {
	ROOT_FOLDER,
	apiHandler,
	bytesToMegabytes,
	decode,
} from "src/appUtils";
import { getCachedFile } from "src/offlineCache";
import { parseMarkdown } from "src/parsers/markdown";

export default {
	components: {
		LogGz,
		PdfViewer,
		EmailViewer,
	},
	data: () => ({
		open: false,
		editMode: false,

		// Daftar file pada folder yang sama, untuk navigasi next/prev.
		siblings: [],
		siblingIndex: -1,

		downloadProgress: 0,
		abortControl: undefined,
		type: undefined,
		file: undefined,
		filename: undefined,
		fileData: undefined,
		fileDataEdited: undefined,

		previewConfig: [
			{
				extensions: ["png", "jpg", "jpeg", "webp", "avif"],
				type: "image",
				downloadType: "objectUrl",
			},
			{
				extensions: ["mp3"],
				type: "audio",
				downloadType: "objectUrl",
			},
			{
				extensions: ["mp4", "ogg"],
				type: "video",
				downloadType: "objectUrl",
			},
			{
				extensions: ["pdf"],
				type: "pdf",
				downloadType: "objectUrl",
			},
			{
				extensions: ["txt"],
				type: "text",
				downloadType: "text",
			},
			{
				extensions: ["md"],
				type: "markdown",
				downloadType: "text",
			},
			{
				extensions: ["csv"],
				type: "csv",
				downloadType: "text",
			},
			{
				extensions: ["json"],
				type: "json",
				downloadType: "text",
			},
			{
				extensions: ["html"],
				type: "html",
				downloadType: "text",
			},
			{
				extensions: ["log.gz"],
				type: "logs",
				downloadType: "blob",
			},
			{
				extensions: ["eml"],
				type: "email",
				downloadType: "text",
			},
		],
	}),
	methods: {
		getType(filename) {
			for (const config of this.previewConfig) {
				for (const extension of config.extensions) {
					if (filename.toLowerCase().endsWith(extension)) {
						return { type: config.type, downloadType: config.downloadType };
					}
				}
			}

			// Open unknown files as text
			return {
				type: "unknown",
				downloadType: "text",
			};
		},
		async openFile(file, siblings = null) {
			if (siblings?.length) {
				this.siblings = siblings;
				this.siblingIndex = siblings.findIndex((s) => s.key === file.key);
			}
			if (bytesToMegabytes(file.size) > 200) {
				this.q.notify({
					message: "File is too big to preview.",
					color: "orange",
				});

				return;
			}

			const previewConfig = this.getType(file.name);
			// if (previewConfig === undefined) {
			//   this.q.notify({
			//     message: "File preview is not supported.",
			//     color: "orange"
			//   });
			//
			//   return;
			// }

			this.abortControl = new AbortController();

			await this.$router.push({
				name: "files-file",
				params: {
					bucket: this.$route.params.bucket,
					folder: this.$route.params.folder || ROOT_FOLDER,
					file: file.nameHash,
				},
			});

			// This needs to be set before download to open the modal
			this.filename = file.name;
			this.file = file;
			this.open = true;

			if (previewConfig) {
				this.type = previewConfig.type;

				let response;
				try {
					response = await apiHandler.downloadFile(
						this.$route.params.bucket,
						file.key,
						previewConfig,
						(progressEvent) => {
							this.downloadProgress =
								progressEvent.loaded / progressEvent.total;
						},
						this.abortControl,
					);
				} catch (err) {
					// Offline: coba isi file yang sudah disimpan untuk offline.
					const cached = await getCachedFile(
						this.$route.params.bucket,
						file.key,
					);
					if (!cached) throw err;

					const textTypes = new Set([
						"text",
						"json",
						"html",
						"markdown",
						"csv",
						"email",
						"unknown",
					]);
					response = {
						data: textTypes.has(this.type)
							? new TextDecoder().decode(cached)
							: cached,
					};
					this.q.notify({
						message: "Loaded from offline cache",
						timeout: 2500,
						color: "info",
					});
				}

				let data;
				if (previewConfig.downloadType === "objectUrl") {
					const blob = new Blob([response.data]);
					data = URL.createObjectURL(blob);
				} else if (previewConfig.downloadType === "blob") {
					data = response.data;
				} else {
					data = response.data;
				}

				this.fileData = data;
			}
		},
		openSibling(delta) {
			const next = this.siblings[this.siblingIndex + delta];
			if (!next) return;
			// openFile memperbarui siblingIndex setelah memuat file baru.
			this.openFile(next);
		},
		onKeydown(evt) {
			if (!this.open) return;
			const tag = (evt.target?.tagName || "").toLowerCase();
			if (
				["input", "textarea", "select"].includes(tag) ||
				evt.target?.isContentEditable
			) {
				return;
			}
			if (evt.key === "ArrowRight") {
				this.openSibling(1);
			} else if (evt.key === "ArrowLeft") {
				this.openSibling(-1);
			}
		},
		close() {
			if (this.abortControl) {
				this.abortControl.abort();
			}

			this.cancelEdit();

			// console.log('call')
			if (this.$route.params.file) {
				if (this.$route.params.folder === ROOT_FOLDER) {
					// File was in root folder, mount files home
					this.$router.push({
						name: "files-home",
						params: {
							bucket: this.$route.params.bucket,
						},
					});
				} else {
					// File was in folder, mount that folder
					this.$router.push({
						name: "files-folder",
						params: {
							bucket: this.$route.params.bucket,
							folder: this.$route.params.folder,
						},
					});
				}
			}

			this.type = undefined;
			this.fileData = undefined;
			this.filename = undefined;
			this.abortControl = undefined;
			this.downloadProgress = 0;
		},
		markdownParser(text) {
			return parseMarkdown(text);
		},
		csvParser: (text) => {
			let result = "";
			const rows = text.split("\n");
			if (rows.length === 0) {
				return "<h2>Empty csv</h2>";
			}

			for (const [index, row] of rows.entries()) {
				let line = "";
				const columns = row
					.split(/(\s*"[^"]+"\s*|\s*[^,]+|,)(?=,|$)/g)
					.filter((item) => {
						return item !== "" && item !== ",";
					});

				for (const col of columns) {
					if (index === 0) {
						line += `<th>${col.replaceAll('"', "")}</th>`;
					} else {
						line += `<td>${col.replaceAll('"', "")}</td>`;
					}
				}

				result += `<tr>${line}</tr>`;
			}

			return `<table class="table">${result}</table>`;
		},

		// Edit functions
		enableEdit: function () {
			if (typeof this.fileData === "object") {
				this.fileDataEdited = JSON.stringify(this.fileData, null, 2);
			} else {
				this.fileDataEdited = this.fileData;
			}
			this.editMode = true;
		},
		cancelEdit: function () {
			this.editMode = false;
			this.fileDataEdited = undefined;
		},
		validateEdit: (type, content) => {
			if (type === "json") {
				try {
					JSON.parse(content);
					return true;
				} catch (e) {
					return false;
				}
			}

			return true;
		},
		saveEdit: async function () {
			const isValid = this.validateEdit(this.type, this.fileDataEdited);
			if (!isValid) {
				this.q.notify({
					type: "negative",
					message: `Content is not valid ${this.type}.`,
				});
				return;
			}

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: "Updating file...",
				caption: "0%",
				timeout: 0,
			});

			const blobProperties = {};
			if (this.file.httpMetadata?.contentType) {
				blobProperties["type"] = this.file.httpMetadata?.contentType;
			}
			const newFile = new Blob([this.fileDataEdited], blobProperties);

			await apiHandler.uploadObjects(
				newFile,
				this.file.key,
				this.selectedBucket,
				(progressEvent) => {
					notif({
						caption: `${Number.parseInt((progressEvent.loaded * 100) / newFile.size)}%`,
					});
				},
			);

			notif({
				icon: "done", // we add an icon
				spinner: false, // we reset the spinner setting so the icon can be displayed
				caption: "100%",
				message: "File updated!",
				timeout: 5000, // we will timeout it in 5s
			});

			this.cancelEdit();
			this.openFile(this.file);
		},
	},
	mounted() {
		document.addEventListener("keydown", this.onKeydown);
	},
	beforeUnmount() {
		document.removeEventListener("keydown", this.onKeydown);
	},
	computed: {
		hasPrev: function () {
			return this.siblingIndex > 0;
		},
		hasNext: function () {
			return (
				this.siblingIndex >= 0 && this.siblingIndex < this.siblings.length - 1
			);
		},
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
	},
	setup() {
		return {
			q: useQuasar(),
		};
	},
};
</script>

<style lang="scss">
.preview-card {
  background: var(--drive-surface);
  color: var(--drive-text);
}

.preview-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 56px;
  padding: 0 14px 0 16px;
  border-bottom: 1px solid var(--drive-border-soft);
  background: var(--drive-surface);
}

.preview-title {
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--drive-text);
}

.preview-icon-btn {
  color: var(--drive-text-secondary);
}

.preview-action {
  height: 32px;
  margin-left: 6px;
  padding: 0 12px;
  border-radius: var(--drive-radius-sm);
  color: var(--drive-text-secondary);
  font-size: 12.5px;
  font-weight: 500;
}

.preview-action:hover {
  background: var(--drive-hover);
  color: var(--drive-text);
}

.preview-action-primary {
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
}

.preview-action-primary:hover {
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
  filter: brightness(1.06);
}

.preview-body {
  padding: 20px 24px;
  background: var(--drive-surface);
}

.preview-image {
  max-width: 100%;
  height: auto;
  display: block;
  margin: auto;
}

.markdown > img {
  width: 100%;
  height: auto;
}

.file-edit {
  flex: 1;

  > .q-field {
    height: 100%;

    .q-field__control {
      height: 100%;

      textarea {
        resize: none;
      }
    }
  }
}
</style>
