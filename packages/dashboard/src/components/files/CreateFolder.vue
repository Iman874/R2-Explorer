<template>
  <q-dialog v-model="modal" @hide="cancel">
    <q-card class="dlg-card dlg-card-sm">
      <q-form @submit="onSubmit">
        <div class="dlg-header">
          <div class="dlg-heading">
            <h3 class="dlg-title">New Folder Name</h3>
            <p class="dlg-desc">Folder akan dibuat di lokasi saat ini.</p>
          </div>
          <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
        </div>

        <div class="dlg-body">
          <q-input outlined dense v-model="newFolderName" autofocus
                   lazy-rules
                   placeholder="Folder name"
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
import { ROOT_FOLDER, apiHandler, decode } from "src/appUtils";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "CreateFolder",
	data: () => ({
		modal: false,
		newFolderName: "",
		loading: false,
	}),
	methods: {
		cancel: function () {
			this.modal = false;
			this.newFolderName = "";
			this.loading = false;
		},
		onSubmit: async function () {
			this.loading = true;
			await apiHandler.createFolder(
				`${this.selectedFolder + this.newFolderName}/`,
				this.selectedBucket,
			);
			this.$bus.emit("fetchFiles");
			this.loading = false;
			this.modal = false;
			this.newFolderName = "";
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
