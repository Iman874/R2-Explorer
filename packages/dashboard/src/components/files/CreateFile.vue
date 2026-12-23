<template>
  <q-dialog v-model="modal" @hide="cancel">
    <q-card class="dlg-card dlg-card-sm">
      <q-form @submit="onSubmit">
        <div class="dlg-header">
          <div class="dlg-heading">
            <h3 class="dlg-title">New File Name</h3>
            <p class="dlg-desc">File kosong akan dibuat di lokasi saat ini.</p>
          </div>
          <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
        </div>

        <div class="dlg-body">
          <q-input outlined dense v-model="newFileName" autofocus
                   lazy-rules
                   placeholder="File name"
                   :rules="[ val => val && val.length > 0 || 'Please type something']" />
        </div>

        <div class="dlg-footer">
          <q-btn class="dlg-btn-ghost" flat no-caps label="Cancel" v-close-popup />
          <q-btn class="dlg-btn-primary" unelevated no-caps label="Create" type="submit" :loading="loading" />
        </div>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script>
import { ROOT_FOLDER, apiHandler, decode, encode } from "src/appUtils";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "CreateFile",
	data: () => ({
		modal: false,
		newFileName: "",
		loading: false,
	}),
	methods: {
		cancel: function () {
			this.modal = false;
			this.newFileName = "";
			this.loading = false;
		},
		onSubmit: async function () {
			this.loading = true;

			const newFile = new Blob([""], { type: "text/plain" });
			await apiHandler.uploadObjects(
				newFile,
				this.selectedFolder + this.newFileName,
				this.selectedBucket,
			);

			this.$bus.emit("fetchFiles");

			// TODO: open the new file in preview and edit mode
			// await this.$router.push({
			//   name: "files-file",
			//   params: {
			//     bucket: this.$route.params.bucket,
			//     folder: this.$route.params.folder || ROOT_FOLDER,
			//     file: encode(this.newFileName)
			//   }
			// });

			this.loading = false;
			this.modal = false;
			this.newFileName = "";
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
		const mainStore = useMainStore();

		return {
			mainStore,
		};
	},
});
</script>
