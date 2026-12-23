<template>
  <!-- Share Link Create Dialog -->
  <q-dialog v-model="createShareModal" @hide="resetCreate">
    <q-card class="dlg-card drive-share-card">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">{{ isFolder ? "Share Folder" : "Share File" }}</h3>
          <p class="dlg-desc">Atur akses, masa berlaku, dan proteksi tautan berbagi.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
      </div>

      <div v-if="row" class="dlg-body drive-share-body">
        <div class="drive-share-target">
          <q-icon :name="isFolder ? 'folder' : 'insert_drive_file'" size="18px" />
          <span class="ellipsis">{{ row.name }}</span>
        </div>
        <div v-if="isFolder" class="dlg-desc drive-share-note">
          Anyone with the link can browse this folder and download its files individually.
        </div>

        <div class="drive-share-section">
          <div class="dlg-label">People with access</div>
          <div
            v-for="perm in permissions"
            :key="perm.username"
            class="drive-perm-row"
          >
            <q-icon name="person" size="16px" class="drive-perm-icon" />
            <span class="col ellipsis">{{ perm.username }}</span>
            <span class="drive-perm-role">{{ perm.role || "viewer" }}</span>
            <q-btn
              flat round dense size="sm" icon="close"
              class="drive-icon-btn"
              :disable="savingPermission"
              @click="removePermission(perm.username)"
            >
              <q-tooltip>Remove access</q-tooltip>
            </q-btn>
          </div>
          <div v-if="!permissions.length" class="drive-perm-empty">
            No extra users have access yet.
          </div>
          <div class="drive-perm-add">
            <q-input
              v-model="newPermissionUser"
              dense
              outlined
              placeholder="Username"
              class="col"
              @keyup.enter="addPermission"
            />
            <q-select
              v-model="newPermissionRole"
              dense
              outlined
              :options="permissionRoles"
              class="drive-perm-select"
            />
            <q-btn
              outline no-caps icon="person_add" label="Share"
              class="drive-perm-btn"
              :loading="savingPermission"
              @click="addPermission"
            />
          </div>
          <div v-if="permissionError" class="text-caption text-negative q-mt-xs">
            {{ permissionError }}
          </div>
        </div>

        <div class="drive-share-section">
          <div class="dlg-label">Link settings</div>
          <q-input
            v-model.number="expiresInHours"
            type="number"
            outlined
            dense
            label="Expires in (hours, 0 = never)"
            hint="Leave as 0 for permanent link"
            min="0"
            class="q-mb-md"
          />

          <q-input
            v-model="password"
            type="password"
            outlined
            dense
            label="Password (optional)"
            hint="Leave empty for no password protection"
            class="q-mb-md"
          />

          <q-input
            v-model.number="maxDownloads"
            type="number"
            outlined
            dense
            label="Max Downloads (optional)"
            hint="Leave as 0 for unlimited downloads"
            min="0"
          />
        </div>

        <div v-if="shareUrl" class="drive-share-created">
          <div class="drive-share-created-title">Share Link Created!</div>
          <div class="flex items-center q-mt-xs">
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
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="Close" v-close-popup />
        <q-btn
          v-if="!shareUrl"
          class="dlg-btn-primary"
          unelevated no-caps
          label="Create Link"
          :loading="loading"
          @click="createShare"
        />
      </div>
    </q-card>
  </q-dialog>

  <!-- Manage Shares Dialog -->
  <q-dialog v-model="manageSharesModal" @hide="resetManage">
    <q-card class="dlg-card drive-shares-manage-card">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Manage Share Links</h3>
          <p class="dlg-desc">Daftar tautan aktif, status, dan jumlah unduhan.</p>
        </div>
        <q-btn class="dlg-close" flat round dense icon="close" v-close-popup />
      </div>

      <div class="dlg-body drive-shares-manage-body">
        <q-table
          :rows="shares"
          :columns="shareColumns"
          row-key="shareId"
          :loading="loadingShares"
          flat
          dense
          :pagination="{ rowsPerPage: 10 }"
        >
          <template v-slot:no-data>
            <div class="dlg-empty drive-shares-empty">
              <span class="dlg-empty-icon">
                <q-icon name="link_off" size="20px" />
              </span>
              <div class="dlg-empty-title">No share links yet</div>
              <div class="dlg-empty-desc">
                Create a share link from a file or folder context menu.
              </div>
            </div>
          </template>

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
      </div>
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
.drive-share-card {
  width: 520px;
}

.drive-share-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.drive-share-target {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--drive-border-soft);
  border-radius: var(--drive-radius-sm);
  background: var(--drive-muted-bg);
  color: var(--drive-text);
  font-size: 13px;
  font-weight: 500;
}

.drive-share-target .q-icon {
  color: var(--drive-text-muted);
}

.drive-share-note {
  margin-top: -8px;
}

.drive-share-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.drive-share-section .dlg-label {
  margin-bottom: 0;
}

.drive-perm-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 2px 4px 2px 8px;
  border-radius: var(--drive-radius-sm);
  font-size: 13px;
  color: var(--drive-text);
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.drive-perm-row:hover {
  background: var(--drive-hover);
}

.drive-perm-icon {
  color: var(--drive-text-muted);
}

.drive-perm-empty {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-perm-add {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 2px;
}

.drive-perm-add .col {
  min-width: 0;
}

.drive-perm-btn {
  height: 40px;
  border-radius: var(--drive-radius-sm);
  color: var(--drive-text-secondary);
}

.drive-perm-role {
  margin-right: 4px;
  padding: 1px 8px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 999px;
  background: var(--drive-surface);
  color: var(--drive-text-secondary);
  font-size: 11px;
  font-weight: 500;
  text-transform: capitalize;
}

.drive-perm-select {
  width: 92px;
  flex: 0 0 auto;
}

.drive-share-created {
  padding: 12px;
  border: 1px solid var(--drive-border-soft);
  border-radius: var(--drive-radius-md);
  background: var(--drive-muted-bg);
}

.drive-share-created-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--drive-text);
}

.drive-shares-manage-card {
  width: 720px;
}

.drive-shares-manage-body {
  padding-top: 12px;
}

.drive-shares-empty {
  width: 100%;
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
