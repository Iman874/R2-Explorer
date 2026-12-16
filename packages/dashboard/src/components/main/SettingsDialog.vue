<template>
  <q-dialog v-model="open">
    <q-card class="drive-settings-card">
      <q-card-section class="row items-center">
        <div class="drive-settings-title">Settings</div>
        <q-space />
        <q-btn round flat dense icon="close" v-close-popup />
      </q-card-section>

      <q-card-section class="drive-settings-body">
        <div class="drive-settings-section">
          <div class="drive-settings-label">Appearance</div>
          <div class="drive-settings-row">
            <span>Theme</span>
            <div class="drive-choice-group">
              <div
                v-for="option in themeOptions"
                :key="option.value"
                class="drive-choice"
                :class="{ 'drive-choice-active': themePref === option.value }"
                @click="setTheme(option.value)"
              >
                <q-icon :name="option.icon" size="16px" />
                {{ option.label }}
              </div>
            </div>
          </div>
          <div class="drive-settings-row">
            <span>Default view</span>
            <div class="drive-choice-group">
              <div
                v-for="option in viewOptions"
                :key="option.value"
                class="drive-choice"
                :class="{ 'drive-choice-active': defaultView === option.value }"
                @click="setDefaultView(option.value)"
              >
                <q-icon :name="option.icon" size="16px" />
                {{ option.label }}
              </div>
            </div>
          </div>
          <div class="drive-settings-row">
            <span>Show hidden files</span>
            <q-toggle
              :model-value="mainStore.showHiddenFiles"
              color="primary"
              @update:model-value="setHiddenFiles"
            />
          </div>
          <div class="drive-settings-row">
            <span>Storage quota (GB)</span>
            <q-input
              :model-value="mainStore.quotaGb"
              dense
              outlined
              type="number"
              min="0"
              class="drive-quota-input"
              hint="0 = hide quota"
              @update:model-value="mainStore.setQuotaGb"
            />
          </div>
        </div>

        <div class="drive-settings-section">
          <div class="drive-settings-label">Account</div>
          <div class="drive-settings-row">
            <span class="drive-settings-account">
              <q-icon name="account_circle" size="20px" class="q-mr-sm" />
              {{ username }}
            </span>
            <span class="drive-settings-muted">{{ mainStore.auth?.type || "signed in" }}</span>
          </div>
          <div class="drive-settings-row">
            <span>Sign out of this browser</span>
            <q-btn flat no-caps dense color="negative" icon="logout" label="Sign out" @click="logout" />
          </div>
        </div>

        <div class="drive-settings-section">
          <div class="drive-settings-label">Users</div>
          <div class="drive-settings-hint">
            Extra accounts stored in this app. The deploy config account always stays admin.
          </div>

          <div v-if="usersError" class="drive-settings-error">{{ usersError }}</div>

          <div v-for="user in users" :key="user.username" class="drive-settings-row">
            <span class="drive-settings-account">
              <q-icon name="person" size="20px" class="q-mr-sm" />
              {{ user.username }}
            </span>
            <span class="drive-user-actions">
              <span class="drive-user-role">{{ user.role }}</span>
              <q-btn
                round flat dense
                size="sm"
                icon="delete"
                color="negative"
                :disable="loadingUsers"
                @click="removeUser(user)"
              >
                <q-tooltip>Delete user</q-tooltip>
              </q-btn>
            </span>
          </div>

          <div v-if="!users.length && !loadingUsers" class="drive-settings-muted q-mb-sm">
            No extra users yet.
          </div>

          <div class="drive-user-form">
            <q-input v-model="newUser.username" dense outlined placeholder="Username" />
            <q-input
              v-model="newUser.password"
              dense
              outlined
              :type="showNewPassword ? 'text' : 'password'"
              placeholder="Password (min 6 chars)"
            >
              <template v-slot:append>
                <q-icon
                  :name="showNewPassword ? 'visibility' : 'visibility_off'"
                  class="cursor-pointer"
                  @click="showNewPassword = !showNewPassword"
                />
              </template>
            </q-input>
            <q-select
              v-model="newUser.role"
              dense
              outlined
              :options="roleOptions"
              option-label="label"
              option-value="value"
              emit-value
              map-options
            />
            <q-btn
              no-caps
              unelevated
              color="primary"
              label="Add user"
              :loading="savingUser"
              @click="addUser"
            />
          </div>
        </div>

        <div class="drive-settings-section">
          <div class="drive-settings-label">About</div>
          <div class="drive-settings-row">
            <span>R2 Drive</span>
            <span class="drive-settings-muted">v{{ mainStore.version }}</span>
          </div>
          <div class="drive-settings-row">
            <span>Built on R2-Explorer</span>
            <a href="https://r2explorer.com" target="_blank" rel="noopener">r2explorer.com</a>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script>
import { api } from "boot/axios";
import { applyThemePref, getSavedThemePref } from "boot/theme";
import { useQuasar } from "quasar";
import { apiHandler } from "src/appUtils";
import { useAuthStore } from "stores/auth-store";
import { useMainStore } from "stores/main-store";

export default {
	name: "SettingsDialog",
	props: {
		modelValue: { type: Boolean, default: false },
	},
	emits: ["update:modelValue"],
	data: () => ({
		themePref: getSavedThemePref(),
		defaultView: "list",
		users: [],
		usersError: "",
		loadingUsers: false,
		savingUser: false,
		showNewPassword: false,
		newUser: { username: "", password: "", role: "viewer" },
		roleOptions: [
			{ label: "Viewer", value: "viewer" },
			{ label: "Admin", value: "admin" },
		],
		themeOptions: [
			{ value: "light", label: "Light", icon: "light_mode" },
			{ value: "dark", label: "Dark", icon: "dark_mode" },
			{ value: "system", label: "System", icon: "contrast" },
		],
		viewOptions: [
			{ value: "list", label: "List", icon: "view_list" },
			{ value: "grid", label: "Grid", icon: "grid_view" },
		],
	}),
	computed: {
		open: {
			get() {
				return this.modelValue;
			},
			set(value) {
				this.$emit("update:modelValue", value);
			},
		},
		username: function () {
			return this.mainStore.auth?.username || "R2 Drive user";
		},
	},
	methods: {
		setTheme: function (pref) {
			this.themePref = pref;
			applyThemePref(pref, this.q);
		},
		setDefaultView: function (mode) {
			this.defaultView = mode;
			try {
				localStorage.setItem("r2drive:view", mode);
			} catch (e) {
				// localStorage tidak tersedia; abaikan.
			}
			this.$bus.emit("r2drive:view", mode);
		},
		setHiddenFiles: function (value) {
			this.mainStore.showHiddenFiles = value;
			try {
				localStorage.setItem("r2drive:showHidden", String(value));
			} catch (e) {
				// localStorage tidak tersedia; abaikan.
			}
			this.$bus.emit("fetchFiles");
		},
		logout: async function () {
			delete api.defaults.headers.common.Authorization;
			await this.authStore.LogOut(this.$router);
		},
		loadUsers: async function () {
			this.loadingUsers = true;
			this.usersError = "";
			try {
				const response = await apiHandler.listUsers();
				this.users = response?.data?.users || [];
			} catch (err) {
				this.usersError =
					err.response?.data?.message ||
					err.response?.data ||
					"Failed to load users (admin access required)";
			} finally {
				this.loadingUsers = false;
			}
		},
		addUser: async function () {
			const username = this.newUser.username.trim();
			if (!username || this.newUser.password.length < 6) {
				this.usersError =
					"Username is required and password must be at least 6 characters";
				return;
			}

			this.savingUser = true;
			this.usersError = "";
			try {
				await apiHandler.createUser({
					username,
					password: this.newUser.password,
					role: this.newUser.role,
				});
				this.newUser = { username: "", password: "", role: "viewer" };
				await this.loadUsers();
			} catch (err) {
				this.usersError =
					err.response?.data?.message ||
					err.response?.data ||
					"Failed to create user";
			} finally {
				this.savingUser = false;
			}
		},
		removeUser: function (user) {
			this.q
				.dialog({
					title: "Delete user?",
					message: `Delete user "${user.username}"?`,
					cancel: true,
					persistent: true,
					ok: { label: "Delete", color: "negative", flat: false },
				})
				.onOk(async () => {
					this.loadingUsers = true;
					this.usersError = "";
					try {
						await apiHandler.deleteUser(user.username);
						await this.loadUsers();
					} catch (err) {
						this.usersError =
							err.response?.data?.message ||
							err.response?.data ||
							"Failed to delete user";
						this.loadingUsers = false;
					}
				});
		},
	},
	created() {
		try {
			const savedView = localStorage.getItem("r2drive:view");
			if (savedView === "list" || savedView === "grid") {
				this.defaultView = savedView;
			}
		} catch (e) {
			// localStorage tidak tersedia; pakai default list.
		}
	},
	watch: {
		modelValue: function (isOpen) {
			// Muat daftar user hanya saat dialog dibuka.
			if (isOpen) {
				this.loadUsers();
			}
		},
	},
	setup() {
		return {
			mainStore: useMainStore(),
			authStore: useAuthStore(),
			q: useQuasar(),
		};
	},
};
</script>

<style scoped>
.drive-settings-card {
  width: 560px;
  max-width: 92vw;
}

.drive-settings-title {
  font-size: 20px;
  font-weight: 500;
  color: var(--drive-text);
}

.drive-settings-body {
  padding-top: 0;
}

.drive-settings-section {
  padding: 8px 0 16px;
  border-bottom: 1px solid var(--drive-border);
}

.drive-settings-section:last-child {
  border-bottom: 0;
}

.drive-settings-label {
  margin: 8px 0 12px;
  font-size: 13px;
  font-weight: 500;
  color: var(--drive-text-muted);
}

.drive-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
  font-size: 14px;
  color: var(--drive-text);
}

.drive-settings-muted {
  font-size: 13px;
  color: var(--drive-text-muted);
}

.drive-settings-hint {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-settings-error {
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
  font-size: 13px;
}

.drive-user-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.drive-user-role {
  padding: 2px 10px;
  border-radius: var(--drive-radius-pill);
  background: var(--drive-hover);
  font-size: 12px;
  color: var(--drive-text-secondary);
  text-transform: capitalize;
}

.drive-user-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 8px;
}

.drive-quota-input {
  width: 110px;
}

.drive-settings-account {
  display: inline-flex;
  align-items: center;
}

.drive-choice-group {
  display: flex;
  gap: 4px;
}

.drive-choice {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--drive-border);
  border-radius: var(--drive-radius-pill);
  color: var(--drive-text-secondary);
  font-size: 13px;
  cursor: pointer;
  user-select: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}

.drive-choice:hover {
  background: var(--drive-hover);
}

.drive-choice-active {
  background: var(--drive-accent-weak);
  border-color: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
  font-weight: 500;
}
</style>
