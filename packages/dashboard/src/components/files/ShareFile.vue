<template>
  <!-- Share Link Create Dialog -->
  <q-dialog v-model="createShareModal" @hide="resetCreate">
    <q-card style="min-width: 500px;">
      <q-card-section class="row items-center">
        <q-avatar icon="share" color="blue" text-color="white" />
        <span class="q-ml-sm text-h6">{{ isFolder ? "Share Folder" : "Share File" }}</span>
      </q-card-section>

      <q-card-section v-if="row">
        <div class="text-subtitle2 q-mb-sm">
          {{ isFolder ? "Folder" : "File" }}: <code>{{ row.name }}</code>
        </div>
        <div v-if="isFolder" class="text-caption text-grey-7 q-mb-md">
          Anyone with the link can browse this folder and download its files individually.
        </div>

        <div class="q-mb-md">
          <div class="text-subtitle2 q-mb-sm">People with access</div>
          <div v-for="perm in permissions" :key="perm.username" class="flex items-center q-mb-xs">
            <q-icon name="person" size="18px" class="q-mr-sm" />
            <span class="col">{{ perm.username }}</span>
            <span class="drive-perm-role">{{ perm.role || "viewer" }}</span>
            <q-btn
              flat round dense size="sm" icon="close"
              :disable="savingPermission"
              @click="removePermission(perm.username)"
            >
              <q-tooltip>Remove access</q-tooltip>
            </q-btn>
          </div>
          <div v-if="!permissions.length" class="text-caption text-grey-7 q-mb-xs">
            No extra users have access yet.
          </div>
          <div class="flex items-center q-mt-sm">
            <q-input
              v-model="newPermissionUser"
              dense
              outlined
              placeholder="Username"
              class="col q-mr-sm"
              @keyup.enter="addPermission"
            />
            <q-select
              v-model="newPermissionRole"
              dense
              outlined
              :options="permissionRoles"
              class="q-mr-sm drive-perm-select"
            />
            <q-btn
              flat no-caps icon="person_add" label="Share"
              :loading="savingPermission"
              @click="addPermission"
            />
          </div>
          <div v-if="permissionError" class="text-caption text-negative q-mt-xs">
            {{ permissionError }}
          </div>
        </div>

        <q-separator class="q-mb-md" />

        <q-input
          v-model.number="expiresInHours"
          type="number"
          label="Expires in (hours, 0 = never)"
          hint="Leave as 0 for permanent link"
          min="0"
          class="q-mb-md"
        />

        <q-input
          v-model="password"
          type="password"
          label="Password (optional)"
          hint="Leave empty for no password protection"
          class="q-mb-md"
        />

        <q-input
          v-model.number="maxDownloads"
          type="number"
          label="Max Downloads (optional)"
          hint="Leave as 0 for unlimited downloads"
          min="0"
          class="q-mb-md"
        />

        <div v-if="shareUrl" class="q-mt-md q-pa-md drive-tonal-surface rounded-borders">
          <div class="text-subtitle2 q-mb-sm">Share Link Created!</div>
          <div class="flex items-center">
            <q-input
              v-model="shareUrl"
              readonly
              dense
              outlined
              class="col"
            />
            <q-btn
              flat
              round
              dense
              icon="content_copy"
              color="primary"
              class="q-ml-sm"
              @click="copyToClipboard(shareUrl)"
            >
              <q-tooltip>Copy to clipboard</q-tooltip>
            </q-btn>
          </div>
          <div v-if="expiresAt" class="text-caption q-mt-sm">
            Expires: {{ formatExpiry(expiresAt) }}
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Close" color="primary" v-close-popup />
        <q-btn
          v-if="!shareUrl"
          flat
          label="Create Link"
          color="blue"
          :loading="loading"
          @click="createShare"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Manage Shares Dialog -->
  <q-dialog v-model="manageSharesModal" @hide="resetManage">
    <q-card style="min-width: 600px;">
      <q-card-section class="row items-center">
        <q-avatar icon="link" color="blue" text-color="white" />
        <span class="q-ml-sm text-h6">Manage Share Links</span>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-table
          :rows="shares"
          :columns="shareColumns"
          row-key="shareId"
          :loading="loadingShares"
          flat
          :pagination="{ rowsPerPage: 10 }"
        >
          <template v-slot:body-cell-shareUrl="props">
            <q-td :props="props">
              <div class="flex items-center">
                <a :href="props.row.shareUrl" target="_blank" class="text-primary ellipsis" style="max-width: 200px;">
                  {{ props.row.shareUrl }}
                </a>
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  icon="content_copy"
                  color="primary"
                  class="q-ml-xs"
                  @click="copyToClipboard(props.row.shareUrl)"
                >
                  <q-tooltip>Copy</q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </template>

          <template v-slot:body-cell-status="props">
            <q-td :props="props">
              <q-chip
                :color="props.row.isExpired ? 'red' : 'green'"
                text-color="white"
                size="sm"
              >
                {{ props.row.isExpired ? 'Expired' : 'Active' }}
              </q-chip>
              <q-chip v-if="props.row.hasPassword" color="orange" text-color="white" size="sm">
                <q-icon name="lock" size="xs" />
              </q-chip>
            </q-td>
          </template>

          <template v-slot:body-cell-downloads="props">
            <q-td :props="props">
              {{ props.row.currentDownloads }}
              <span v-if="props.row.maxDownloads"> / {{ props.row.maxDownloads }}</span>
              <span v-else> / ∞</span>
            </q-td>
          </template>

          <template v-slot:body-cell-actions="props">
            <q-td :props="props">
              <q-btn
                flat
                round
                dense
                icon="delete"
                color="red"
                @click="deleteShare(props.row)"
              >
                <q-tooltip>Revoke</q-tooltip>
              </q-btn>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script>
import { useQuasar } from "quasar";
import { apiHandler, encode } from "src/appUtils";
import { recordActivity } from "src/driveActivity";
import { defineComponent } from "vue";

export default defineComponent({
	name: "ShareFile",
	data: () => ({
		row: null,
		createShareModal: false,
		manageSharesModal: false,
		loading: false,
		loadingShares: false,
		expiresInHours: 0,
		password: "",
		maxDownloads: 0,
		shareUrl: "",
		shareId: "",
		expiresAt: null,
		permissions: [],
		newPermissionUser: "",
		newPermissionRole: "viewer",
		permissionRoles: ["viewer", "editor"],
		savingPermission: false,
		permissionError: "",
		shares: [],
		shareColumns: [
			{
				name: "key",
				label: "File",
				field: "key",
				align: "left",
				sortable: true,
			},
			{
				name: "shareUrl",
				label: "Link",
				field: "shareUrl",
				align: "left",
			},
			{
				name: "status",
				label: "Status",
				field: "isExpired",
				align: "center",
				sortable: true,
			},
			{
				name: "downloads",
				label: "Downloads",
				align: "center",
				sortable: true,
			},
			{
				name: "created",
				label: "Created",
				field: "createdAt",
				align: "left",
				sortable: true,
				format: (val) => new Date(val).toLocaleString(),
			},
			{
				name: "actions",
				label: "Actions",
				align: "center",
			},
		],
	}),
	methods: {
		openCreateShare: function (row) {
			this.createShareModal = true;
			this.row = row;
			this.loadPermissions();
		},
		loadPermissions: async function () {
			if (!this.row) return;
			this.permissionError = "";
			try {
				const response = await apiHandler.listPermissions(
					this.selectedBucket,
					this.row.key,
				);
				this.permissions = response?.data?.permissions || [];
			} catch (err) {
				this.permissions = [];
				this.permissionError =
					err.response?.data?.message ||
					"Failed to load permissions (admin access required)";
			}
		},
		addPermission: async function () {
			const username = this.newPermissionUser.trim();
			if (!username || !this.row) return;

			this.savingPermission = true;
			this.permissionError = "";
			try {
				await apiHandler.createPermission(
					this.selectedBucket,
					this.row.key,
					username,
					this.newPermissionRole,
				);
				this.newPermissionUser = "";
				await this.loadPermissions();
			} catch (err) {
				this.permissionError = err.response?.data?.message || "Failed to share";
			} finally {
				this.savingPermission = false;
			}
		},
		removePermission: async function (username) {
			if (!this.row) return;
			this.savingPermission = true;
			this.permissionError = "";
			try {
				await apiHandler.deletePermission(
					this.selectedBucket,
					this.row.key,
					username,
				);
				await this.loadPermissions();
			} catch (err) {
				this.permissionError =
					err.response?.data?.message || "Failed to remove access";
			} finally {
				this.savingPermission = false;
			}
		},
		openManageShares: async function () {
			this.manageSharesModal = true;
			await this.loadShares();
		},
		loadShares: async function () {
			this.loadingShares = true;
			try {
				const response = await apiHandler.listShares(this.selectedBucket);
				this.shares = response.data.shares;
			} catch (error) {
				this.q.notify({
					type: "negative",
					message: "Failed to load shares",
					caption: error.message,
				});
			} finally {
				this.loadingShares = false;
			}
		},
		createShare: async function () {
			this.loading = true;
			try {
				const options = {};

				if (this.expiresInHours > 0) {
					options.expiresIn = this.expiresInHours * 3600; // Convert hours to seconds
				}

				if (this.password) {
					options.password = this.password;
				}

				if (this.maxDownloads > 0) {
					options.maxDownloads = this.maxDownloads;
				}

				const response = await apiHandler.createShareLink(
					this.selectedBucket,
					this.row.key,
					options,
				);

				this.shareUrl = response.data.shareUrl;
				this.shareId = response.data.shareId;
				this.expiresAt = response.data.expiresAt;

				recordActivity({
					bucket: this.selectedBucket,
					key: this.row.key,
					name: this.row.name,
					action: "share",
				});
				// Simpan juga di server agar muncul di halaman Activity.
				apiHandler
					.postActivity(this.selectedBucket, {
						key: encode(this.row.key),
						name: this.row.name,
						action: "share",
					})
					.catch(() => null);
				this.$bus.emit("r2drive:activity");

				this.q.notify({
					type: "positive",
					message: "Share link created!",
					icon: "share",
				});
			} catch (error) {
				this.q.notify({
					type: "negative",
					message: "Failed to create share link",
					caption: error.response?.data?.message || error.message,
				});
			} finally {
				this.loading = false;
			}
		},
		deleteShare: async function (share) {
			this.q
				.dialog({
					title: "Revoke Share Link",
					message: `Are you sure you want to revoke this share link for "${share.key}"?`,
					cancel: true,
					persistent: true,
				})
				.onOk(async () => {
					try {
						await apiHandler.deleteShareLink(
							this.selectedBucket,
							share.shareId,
						);
						this.q.notify({
							type: "positive",
							message: "Share link revoked",
						});
						await this.loadShares();
					} catch (error) {
						this.q.notify({
							type: "negative",
							message: "Failed to revoke share link",
							caption: error.message,
						});
					}
				});
		},
		copyToClipboard: function (text) {
			navigator.clipboard.writeText(text);
			this.q.notify({
				type: "positive",
				message: "Copied to clipboard!",
				icon: "content_copy",
				timeout: 1000,
			});
		},
		formatExpiry: (timestamp) => new Date(timestamp).toLocaleString(),
		resetCreate: function () {
			this.createShareModal = false;
			this.loading = false;
			this.expiresInHours = 0;
			this.password = "";
			this.maxDownloads = 0;
			this.shareUrl = "";
			this.shareId = "";
			this.expiresAt = null;
			this.permissions = [];
			this.newPermissionUser = "";
			this.savingPermission = false;
			this.permissionError = "";
			this.row = null;
		},
		resetManage: function () {
			this.manageSharesModal = false;
			this.loadingShares = false;
			this.shares = [];
		},
	},
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		// Folder dapat dibagikan sebagai daftar file publik, bukan sebagai object tunggal.
		isFolder: function () {
			return this.row?.type === "folder";
		},
	},
	setup() {
		return {
			q: useQuasar(),
		};
	},
});
</script>

<style scoped>
.drive-perm-role {
  margin-right: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--drive-hover);
  color: var(--drive-text-secondary);
  font-size: 11px;
  text-transform: capitalize;
}

.drive-perm-select {
  width: 90px;
}

code {
  background-color: var(--drive-code-bg);
  padding: 0.25em;
}

.ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
