<template>
  <q-dialog v-model="open">
    <q-card class="set-card">
      <header class="set-header">
        <div>
          <h2 class="set-title">Settings</h2>
          <p class="set-subtitle">Kelola tampilan, akun, dan akses pengguna.</p>
        </div>
        <q-btn round flat dense icon="close" aria-label="Close settings" v-close-popup />
      </header>

      <div class="set-tabs" role="tablist" aria-label="Settings sections">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          role="tab"
          class="set-tab"
          :id="`set-tab-${tab.value}`"
          :class="{ 'is-active': activeTab === tab.value }"
          :aria-selected="activeTab === tab.value ? 'true' : 'false'"
          :aria-controls="`set-panel-${tab.value}`"
          @click="activeTab = tab.value"
        >
          <q-icon :name="tab.icon" size="16px" />
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <div class="set-body">
        <section
          v-show="activeTab === 'general'"
          id="set-panel-general"
          class="set-section"
          role="tabpanel"
          aria-labelledby="set-tab-general"
        >
          <div class="set-section-head">
            <h3 class="set-section-title">Appearance</h3>
            <p class="set-section-desc">Tema, tampilan default, dan preferensi daftar file.</p>
          </div>

          <div class="set-row">
            <div class="set-row-text">
              <span class="set-label">Theme</span>
              <span class="set-desc">Ikuti sistem atau pilih manual.</span>
            </div>
            <div class="set-segmented" role="radiogroup" aria-label="Theme">
              <button
                v-for="option in themeOptions"
                :key="option.value"
                type="button"
                role="radio"
                class="set-segment"
                :class="{ 'is-active': themePref === option.value }"
                :aria-checked="themePref === option.value ? 'true' : 'false'"
                @click="setTheme(option.value)"
              >
                <q-icon :name="option.icon" size="15px" />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </div>

          <div class="set-row">
            <div class="set-row-text">
              <span class="set-label">Default view</span>
              <span class="set-desc">Tampilan saat membuka folder.</span>
            </div>
            <div class="set-segmented" role="radiogroup" aria-label="Default view">
              <button
                v-for="option in viewOptions"
                :key="option.value"
                type="button"
                role="radio"
                class="set-segment"
                :class="{ 'is-active': defaultView === option.value }"
                :aria-checked="defaultView === option.value ? 'true' : 'false'"
                @click="setDefaultView(option.value)"
              >
                <q-icon :name="option.icon" size="15px" />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </div>

          <div class="set-row">
            <div class="set-row-text">
              <span class="set-label">Show hidden files</span>
              <span class="set-desc">Tampilkan object berawalan titik.</span>
            </div>
            <button
              type="button"
              class="set-switch"
              :class="{ 'is-on': mainStore.showHiddenFiles }"
              role="switch"
              :aria-checked="mainStore.showHiddenFiles ? 'true' : 'false'"
              aria-label="Show hidden files"
              @click="setHiddenFiles(!mainStore.showHiddenFiles)"
            >
              <span class="set-switch-thumb" />
            </button>
          </div>

          <div class="set-row">
            <div class="set-row-text">
              <span class="set-label">Storage quota</span>
              <span class="set-desc">Batas tampilan progress. 0 = sembunyikan.</span>
            </div>
            <div class="set-quota">
              <q-input
                :model-value="mainStore.quotaGb"
                type="number"
                min="0"
                dense
                outlined
                hide-bottom-space
                input-class="set-quota-input"
                @update:model-value="mainStore.setQuotaGb"
              />
              <span class="set-quota-unit">GB</span>
            </div>
          </div>
        </section>

        <section
          v-show="activeTab === 'account'"
          id="set-panel-account"
          class="set-section"
          role="tabpanel"
          aria-labelledby="set-tab-account"
        >
          <div class="set-section-head">
            <h3 class="set-section-title">Account</h3>
            <p class="set-section-desc">Sesi dashboard yang sedang aktif di browser ini.</p>
          </div>

          <div class="set-row">
            <div class="set-account">
              <span class="set-avatar">{{ initials(username) }}</span>
              <div class="set-row-text">
                <span class="set-label">{{ username }}</span>
                <span class="set-desc">{{ mainStore.auth?.type || "signed in" }}</span>
              </div>
            </div>
            <button type="button" class="set-button set-button--danger" @click="logout">
              <q-icon name="logout" size="16px" />
              <span>Sign out</span>
            </button>
          </div>
        </section>

        <section
          v-show="activeTab === 'users'"
          id="set-panel-users"
          class="set-section"
          role="tabpanel"
          aria-labelledby="set-tab-users"
        >
          <div class="set-section-head">
            <h3 class="set-section-title">Users</h3>
            <p class="set-section-desc">
              Akun tambahan di aplikasi ini. Akun dari config deploy selalu admin.
            </p>
          </div>

          <div v-if="usersError" class="set-alert" role="alert">{{ usersError }}</div>

          <ul class="set-user-list">
            <li v-for="user in users" :key="user.username" class="set-user">
              <span class="set-avatar set-avatar--sm">{{ initials(user.username) }}</span>
              <span class="set-user-name">{{ user.username }}</span>
              <span class="set-badge">{{ user.role }}</span>
              <button
                type="button"
                class="set-icon-button"
                :disabled="loadingUsers"
                :aria-label="`Delete user ${user.username}`"
                @click="removeUser(user)"
              >
                <q-icon name="delete" size="18px" />
              </button>
            </li>
            <li v-if="!users.length && !loadingUsers" class="set-empty">
              Belum ada akun tambahan.
            </li>
          </ul>

          <div class="set-form">
            <q-input v-model="newUser.username" dense outlined hide-bottom-space placeholder="Username" />
            <q-input
              v-model="newUser.password"
              dense
              outlined
              hide-bottom-space
              :type="showNewPassword ? 'text' : 'password'"
              placeholder="Password (min 6 karakter)"
            >
              <template v-slot:append>
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  :icon="showNewPassword ? 'visibility' : 'visibility_off'"
                  :aria-label="showNewPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                  @click="showNewPassword = !showNewPassword"
                />
              </template>
            </q-input>
            <div class="set-segmented set-segmented--sm" role="radiogroup" aria-label="Role">
              <button
                v-for="option in roleOptions"
                :key="option.value"
                type="button"
                role="radio"
                class="set-segment"
                :class="{ 'is-active': newUser.role === option.value }"
                :aria-checked="newUser.role === option.value ? 'true' : 'false'"
                @click="newUser.role = option.value"
              >
                {{ option.label }}
              </button>
            </div>
            <button
              type="button"
              class="set-button set-button--primary"
              :disabled="savingUser"
              @click="addUser"
            >
              <q-icon v-if="savingUser" name="hourglass_top" size="16px" />
              <span>{{ savingUser ? "Adding..." : "Add user" }}</span>
            </button>
          </div>
        </section>

        <section
          v-show="activeTab === 'about'"
          id="set-panel-about"
          class="set-section set-section--last"
          role="tabpanel"
          aria-labelledby="set-tab-about"
        >
          <div class="set-section-head">
            <h3 class="set-section-title">About</h3>
          </div>
          <div class="set-row">
            <span class="set-label">R2 Drive</span>
            <span class="set-desc">v{{ mainStore.version }}</span>
          </div>
          <div class="set-row">
            <span class="set-label">Built on R2-Explorer</span>
            <a href="https://r2explorer.com" target="_blank" rel="noopener">r2explorer.com</a>
          </div>
        </section>
      </div>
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
		activeTab: "general",
		tabs: [
			{ value: "general", label: "General", icon: "tune" },
			{ value: "account", label: "Account", icon: "person" },
			{ value: "users", label: "Users", icon: "group" },
			{ value: "about", label: "About", icon: "info" },
		],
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
		/** Inisial untuk avatar bulat; jatuh ke "?" bila nama kosong. */
		initials: function (name) {
			const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
			if (!parts.length) return "?";
			return parts
				.slice(0, 2)
				.map((part) => part[0].toUpperCase())
				.join("");
		},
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
/* Kartu dialog mengikuti proporsi shadcn: header tenang, konten bergaris tipis. */
.set-card {
  width: 640px;
  max-width: 94vw;
  background: var(--drive-surface);
  color: var(--drive-text);
  border: 1px solid var(--drive-border-soft);
  border-radius: var(--drive-radius-lg);
  overflow: hidden;
}

.set-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-bottom: 1px solid var(--drive-border-soft);
}

.set-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.set-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--drive-text-muted);
}

.set-body {
  max-height: min(66vh, 560px);
  overflow-y: auto;
  padding: 0 24px 8px;
}

/* Tab gaya shadcn: underline tipis, label tenang, aksen saat aktif. */
.set-tabs {
  display: flex;
  gap: 4px;
  padding: 0 16px;
  border-bottom: 1px solid var(--drive-border-soft);
}

.set-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--drive-text-muted);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--drive-dur) var(--drive-ease),
    background-color var(--drive-dur) var(--drive-ease),
    border-color var(--drive-dur) var(--drive-ease);
}

.set-tab:hover {
  color: var(--drive-text);
  background: var(--drive-hover);
}

.set-tab.is-active {
  color: var(--drive-accent);
  border-bottom-color: var(--drive-accent);
}

.set-section {
  padding: 20px 0 8px;
  border-bottom: 0;
}

.set-section--last {
  border-bottom: 0;
}

.set-section-head {
  margin-bottom: 8px;
}

.set-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.set-section-desc {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--drive-text-muted);
}

.set-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 0;
}

.set-row-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.set-label {
  font-size: 14px;
  color: var(--drive-text);
}

.set-desc {
  font-size: 12px;
  color: var(--drive-text-muted);
}

/* Segmented control: wadah abu, item aktif seperti kartu kecil. */
.set-segmented {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--drive-radius-sm);
  background: var(--drive-hover);
}

.set-segmented--sm {
  justify-self: start;
}

.set-segment {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--drive-text-secondary);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition:
    background-color var(--drive-dur) var(--drive-ease),
    color var(--drive-dur) var(--drive-ease),
    box-shadow var(--drive-dur) var(--drive-ease);
}

.set-segment:hover {
  color: var(--drive-text);
}

.set-segment.is-active {
  background: var(--drive-surface);
  color: var(--drive-text);
  box-shadow: var(--drive-elev-1);
}

/* Switch kustom 36x20 dengan thumb 16. */
.set-switch {
  position: relative;
  flex: 0 0 auto;
  width: 38px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--drive-border);
  cursor: pointer;
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.set-switch.is-on {
  background: var(--drive-accent-fill);
}

.set-switch-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: var(--drive-elev-1);
  transition: transform var(--drive-dur) var(--drive-ease);
}

.set-switch.is-on .set-switch-thumb {
  transform: translateX(16px);
}

.set-quota {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.set-quota :deep(.q-field) {
  width: 92px;
}

.set-quota :deep(.q-field__control) {
  height: 34px;
  min-height: 34px;
}

.set-quota-input {
  text-align: right;
}

.set-quota-unit {
  font-size: 12px;
  color: var(--drive-text-muted);
}

.set-account {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.set-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
  font-size: 12px;
  font-weight: 600;
  flex: 0 0 auto;
}

.set-avatar--sm {
  width: 28px;
  height: 28px;
  font-size: 11px;
}

.set-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: var(--drive-radius-sm);
  border: 1px solid var(--drive-border-soft);
  background: var(--drive-surface);
  color: var(--drive-text);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition:
    background-color var(--drive-dur) var(--drive-ease),
    border-color var(--drive-dur) var(--drive-ease),
    transform var(--drive-dur) var(--drive-ease);
}

.set-button:hover {
  background: var(--drive-hover);
}

.set-button:active {
  transform: translateY(1px);
}

.set-button--primary {
  border-color: transparent;
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
}

.set-button--primary:hover {
  background: var(--drive-accent-fill);
  filter: brightness(1.05);
}

.set-button--danger {
  border-color: transparent;
  background: transparent;
  color: var(--drive-danger);
}

.set-button--danger:hover {
  background: var(--drive-danger-bg);
}

.set-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.set-user-list {
  list-style: none;
  margin: 4px 0 12px;
  padding: 0;
}

.set-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid var(--drive-border-soft);
}

.set-user:last-child {
  border-bottom: 0;
}

.set-user-name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.set-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--drive-hover);
  color: var(--drive-text-secondary);
  font-size: 11px;
  text-transform: capitalize;
}

.set-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: var(--drive-radius-sm);
  background: transparent;
  color: var(--drive-text-muted);
  cursor: pointer;
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.set-icon-button:hover {
  background: var(--drive-danger-bg);
  color: var(--drive-danger);
}

.set-empty {
  padding: 12px 0;
  font-size: 13px;
  color: var(--drive-text-muted);
}

.set-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding-top: 4px;
}

.set-form :deep(.q-field__control) {
  height: 34px;
  min-height: 34px;
}

.set-alert {
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: var(--drive-radius-sm);
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
  font-size: 12px;
}

@media (max-width: 599px) {
  .set-row {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .set-segmented {
    align-self: flex-start;
  }

  .set-form {
    grid-template-columns: 1fr;
  }
}
</style>
