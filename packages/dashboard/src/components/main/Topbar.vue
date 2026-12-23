<template>
  <q-toolbar class="drive-topbar">
    <q-btn class="drive-icon-btn q-mr-sm" round flat dense icon="menu" @click="$emit('toggle')" />

    <div class="drive-brand">
      <img src="/drive-logo.svg" alt="R2 Drive" class="drive-brand-logo" />
      <span class="drive-brand-name">Drive</span>
    </div>

    <div class="drive-search-wrap">
      <div class="drive-search">
        <q-icon name="search" size="24px" class="drive-search-icon" />
        <input
          v-model="query"
          class="drive-search-input"
          placeholder="Search in Drive"
          aria-label="Search in Drive"
          @keyup.enter="emitSearch"
          @focus="showSuggestions = true"
          @blur="hideSuggestions"
        />
        <q-btn
          v-if="query"
          class="drive-search-clear"
          round
          flat
          dense
          icon="close"
          @click="clearSearch"
        />
      </div>

      <div v-if="showSuggestions && recentSearches.length" class="drive-search-suggestions">
        <div class="drive-suggestion-label">Recent searches</div>
        <div
          v-for="term in recentSearches"
          :key="term"
          class="drive-suggestion"
          @mousedown.prevent="applySuggestion(term)"
        >
          <q-icon name="history" size="18px" />
          <span class="ellipsis">{{ term }}</span>
        </div>
      </div>
    </div>

    <q-space />

    <q-chip v-if="!online" dense class="drive-offline-chip">
      <q-icon name="cloud_off" size="16px" class="q-mr-xs" />
      Offline
    </q-chip>

    <bucket-picker v-if="mainStore.buckets.length > 1" class="q-mr-xs" />

    <q-btn class="drive-icon-btn" round flat dense icon="settings" aria-label="Settings" @click="settingsOpen = true">
      <q-tooltip>Settings</q-tooltip>
    </q-btn>

    <q-btn round flat class="drive-avatar-btn" aria-label="Account">
      <div class="drive-avatar">{{ initial }}</div>
      <q-menu anchor="bottom right" self="top right">
        <div class="drive-profile">
          <div class="drive-profile-head">
            <div class="drive-avatar drive-avatar-lg">{{ initial }}</div>
            <div class="drive-profile-meta">
              <div class="drive-profile-name">{{ username }}</div>
              <div class="drive-profile-sub">{{ mainStore.auth?.type || "Signed in" }}</div>
            </div>
          </div>
          <q-separator />
          <q-list class="drive-profile-list">
            <q-item clickable v-close-popup @click="settingsOpen = true">
              <q-item-section avatar><q-icon name="settings" size="20px" /></q-item-section>
              <q-item-section>Settings</q-item-section>
            </q-item>
            <q-item clickable v-close-popup @click="logout">
              <q-item-section avatar><q-icon name="logout" size="20px" /></q-item-section>
              <q-item-section>Sign out</q-item-section>
            </q-item>
          </q-list>
        </div>
      </q-menu>
    </q-btn>

    <settings-dialog v-model="settingsOpen" />
  </q-toolbar>
</template>

<script>
import { api } from "boot/axios";
import BucketPicker from "components/main/BucketPicker.vue";
import SettingsDialog from "components/main/SettingsDialog.vue";
import { useAuthStore } from "stores/auth-store";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "TopBar",
	emits: ["toggle"],
	components: { BucketPicker, SettingsDialog },
	data: () => ({
		query: "",
		settingsOpen: false,
		online: navigator.onLine,
		showSuggestions: false,
		recentSearches: (() => {
			try {
				const saved = JSON.parse(
					localStorage.getItem("r2drive:recent-searches") || "[]",
				);
				return Array.isArray(saved) ? saved.slice(0, 8) : [];
			} catch (e) {
				return [];
			}
		})(),
	}),
	computed: {
		username() {
			return (
				this.mainStore.auth?.username || this.mainStore.auth?.type || "R2 Drive"
			);
		},
		initial() {
			const name = this.mainStore.auth?.username;
			if (name) {
				return name.slice(0, 1).toUpperCase();
			}
			return "R";
		},
	},
	methods: {
		emitSearch() {
			const term = this.query.trim();
			this.rememberSearch(term);
			this.showSuggestions = false;
			this.$bus.emit("drive:search", term);
		},
		clearSearch() {
			this.query = "";
			this.$bus.emit("drive:search", "");
		},
		rememberSearch(term) {
			if (!term) return;
			const next = [
				term,
				...this.recentSearches.filter((t) => t !== term),
			].slice(0, 8);
			this.recentSearches = next;
			try {
				localStorage.setItem("r2drive:recent-searches", JSON.stringify(next));
			} catch (e) {
				// localStorage tidak tersedia; riwayat hanya berlaku di sesi ini.
			}
		},
		applySuggestion(term) {
			this.query = term;
			this.emitSearch();
		},
		hideSuggestions() {
			// Delay singkat agar klik item suggestion sempat diproses.
			setTimeout(() => {
				this.showSuggestions = false;
			}, 120);
		},
		updateOnline() {
			this.online = navigator.onLine;
		},
		logout: async function () {
			// Hapus header auth supaya request berikutnya benar-benar tanpa kredensial.
			delete api.defaults.headers.common.Authorization;
			await this.authStore.LogOut(this.$router);
		},
	},
	setup() {
		const mainStore = useMainStore();
		const authStore = useAuthStore();
		return { mainStore, authStore };
	},
	mounted() {
		window.addEventListener("online", this.updateOnline);
		window.addEventListener("offline", this.updateOnline);
	},
	beforeUnmount() {
		window.removeEventListener("online", this.updateOnline);
		window.removeEventListener("offline", this.updateOnline);
	},
});
</script>

<style scoped>
.drive-topbar {
  height: 60px;
  padding: 0 16px;
}

.drive-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 18px;
  min-width: 0;
}

.drive-brand-logo {
  width: 32px;
  height: 32px;
}

.drive-brand-name {
  font-size: 19px;
  line-height: 24px;
  font-weight: 600;
  color: var(--drive-text);
  letter-spacing: -0.3px;
  white-space: nowrap;
}

.drive-search-wrap {
  position: relative;
  flex: 1 1 auto;
  max-width: 640px;
  display: flex;
}

.drive-search-suggestions {
  position: absolute;
  top: 46px;
  left: 0;
  right: 0;
  z-index: 30;
  padding: 6px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 12px;
  background: var(--drive-surface);
  box-shadow: var(--drive-dialog-shadow);
}

.drive-suggestion-label {
  padding: 6px 10px 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--drive-text-muted);
}

.drive-suggestion {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 13px;
  color: var(--drive-text);
  cursor: pointer;
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.drive-suggestion .q-icon {
  font-size: 17px;
  color: var(--drive-text-muted);
}

.drive-suggestion:hover {
  background: var(--drive-hover);
}

.drive-search {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  max-width: 640px;
  height: 38px;
  padding: 0 4px 0 12px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 10px;
  background: var(--drive-surface);
  transition:
    border-color var(--drive-dur) var(--drive-ease),
    box-shadow var(--drive-dur) var(--drive-ease),
    background-color var(--drive-dur) var(--drive-ease);
}

.drive-search:hover {
  background: var(--drive-muted-bg);
}

.drive-search:focus-within {
  background: var(--drive-surface);
  border-color: var(--drive-accent);
  box-shadow: 0 0 0 3px var(--drive-ring);
}

.drive-search-icon {
  font-size: 19px !important;
  color: var(--drive-text-muted);
}

.drive-search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 10px;
  border: 0;
  outline: none;
  background: transparent;
  font-family: var(--drive-font);
  font-size: 13.5px;
  color: var(--drive-text);
}

.drive-search-input::placeholder {
  color: var(--drive-text-muted);
}

.drive-search-clear {
  color: var(--drive-text-muted);
  margin-right: 2px;
}

.drive-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: 8px;
  border-radius: 50%;
  background: var(--drive-accent-soft);
  color: var(--drive-avatar-text);
  font-size: 13px;
  font-weight: 600;
  cursor: default;
  user-select: none;
}

.drive-avatar-btn {
  margin-left: 6px;
  padding: 0;
}

.drive-avatar-btn .drive-avatar {
  margin-left: 0;
}

.drive-avatar-lg {
  width: 42px;
  height: 42px;
  margin-left: 8px;
  font-size: 16px;
}

.drive-profile {
  min-width: 256px;
  padding: 6px;
  background: var(--drive-surface);
}

.drive-profile-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 10px 12px;
}

.drive-profile-meta {
  min-width: 0;
}

.drive-profile-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--drive-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drive-profile-sub {
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-profile-list .q-item {
  min-height: 34px;
}

.drive-offline-chip {
  background: var(--drive-warning-bg);
  color: var(--drive-warning-text);
  font-size: 12px;
}

@media (max-width: 599px) {
  .drive-brand-name {
    display: none;
  }

  .drive-search {
    margin-right: 4px;
  }
}
</style>
