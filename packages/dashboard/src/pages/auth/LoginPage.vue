<template>
  <q-page class="drive-auth-page">
    <main class="drive-auth-card">
      <header class="drive-auth-brand">
        <svg
          class="drive-auth-logo"
          viewBox="0 0 48 48"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="R2 Drive"
          focusable="false"
        >
          <path fill="#0b57d0" d="M24 4 44 38H34L24 21 14 38H4z" />
          <path fill="#8ab4f8" d="M28 38h16l-6 10H22z" />
        </svg>
        <span>R2 Drive</span>
      </header>

      <h1 class="drive-auth-title">Sign in</h1>
      <p class="drive-auth-subtitle">to continue to R2 Drive</p>

      <div
        v-if="showError"
        class="drive-auth-error"
        role="alert"
        aria-live="assertive"
      >
        <q-icon name="error_outline" size="18px" class="drive-auth-error-icon" />
        <span>{{ showError }}</span>
      </div>

      <form class="drive-auth-form" novalidate @submit.prevent="onSubmit">
        <div class="drive-auth-field">
          <label class="drive-auth-label" for="login-username">Username</label>
          <q-input
            id="login-username"
            v-model.trim="form.username"
            outlined
            dense
            hide-bottom-space
            type="text"
            autocomplete="username"
            autocapitalize="none"
            autofocus
            :disable="loading"
            @update:model-value="showError = ''"
          />
        </div>

        <div class="drive-auth-field">
          <label class="drive-auth-label" for="login-password">Password</label>
          <q-input
            id="login-password"
            v-model="form.password"
            outlined
            dense
            hide-bottom-space
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            :disable="loading"
            @update:model-value="showError = ''"
          >
            <template v-slot:append>
              <q-btn
                flat
                dense
                round
                size="sm"
                :icon="showPassword ? 'visibility' : 'visibility_off'"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                :aria-pressed="showPassword ? 'true' : 'false'"
                tabindex="-1"
                @click="showPassword = !showPassword"
              />
            </template>
          </q-input>
        </div>

        <div class="drive-auth-row">
          <q-checkbox
            v-model="form.remind"
            label="Remember me"
            color="primary"
            dense
            :disable="loading"
          />
          <q-btn
            class="drive-auth-submit"
            :loading="loading"
            label="Sign in"
            type="submit"
            unelevated
            no-caps
          />
        </div>
      </form>
    </main>

    <footer class="drive-auth-footer">
      <span>R2 Drive</span>
      <span aria-hidden="true">·</span>
      <span>Didukung Cloudflare R2</span>
    </footer>
  </q-page>
</template>

<script>
import { useAuthStore } from "stores/auth-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "login-page",
	setup() {
		// Store dipanggil di setup agar binding Pinia aktif; authStore global
		// di tingkat modul bisa kosong saat modul dimuat lebih awal.
		return { authStore: useAuthStore() };
	},
	data() {
		return {
			loading: false,
			showError: "",
			showPassword: false,
			form: {
				username: "",
				password: "",
				remind: true,
			},
		};
	},
	methods: {
		/**
		 * Mengirim kredensial ke store auth. Kegagalan tidak dilempar ulang:
		 * pesan cukup tampil di form agar tidak ada unhandled rejection.
		 */
		async onSubmit() {
			if (this.loading) return;

			if (!this.form.username || !this.form.password) {
				this.showError = "Isi username dan password";
				return;
			}

			this.loading = true;
			try {
				await this.authStore.LogIn(this.$router, this.form);
				this.showError = "";
			} catch (error) {
				this.showError =
					error.message || "Periksa kembali username dan password";
			} finally {
				this.loading = false;
			}
		},
	},
});
</script>

<style scoped>
.drive-auth-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background: var(--drive-surface);
}

.drive-auth-card {
  width: 100%;
  max-width: 448px;
  padding: 40px;
  border: 1px solid var(--drive-border);
  border-radius: 28px;
  background: var(--drive-surface);
}

.drive-auth-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  color: var(--drive-text);
  font-size: 22px;
  font-weight: 500;
  letter-spacing: -0.2px;
}

.drive-auth-logo {
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
}

.drive-auth-title {
  margin: 0 0 4px;
  font-size: 24px;
  font-weight: 400;
  line-height: 1.333;
  color: var(--drive-text);
}

.drive-auth-subtitle {
  margin: 0 0 28px;
  font-size: 16px;
  line-height: 1.5;
  color: var(--drive-text-secondary);
}

.drive-auth-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 20px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
  font-size: 13px;
  line-height: 1.4;
}

.drive-auth-error-icon {
  flex: 0 0 auto;
  margin-top: 1px;
}

.drive-auth-form {
  display: flex;
  flex-direction: column;
}

.drive-auth-field + .drive-auth-field {
  margin-top: 20px;
}

.drive-auth-label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--drive-text-secondary);
}

.drive-auth-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 28px;
}

.drive-auth-submit {
  height: 40px;
  padding: 0 28px;
  border-radius: var(--drive-radius-pill);
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
  font-size: 14px;
  font-weight: 500;
}

.drive-auth-footer {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 32px;
  color: var(--drive-text-muted);
  font-size: 12px;
}

/* Fokus keyboard jelas pada input outlined Quasar. */
.drive-auth-card :deep(.q-field--outlined .q-field__control) {
  border-radius: 8px;
}

.drive-auth-card :deep(.q-field--focused .q-field__control:before) {
  border-color: var(--drive-accent);
  border-width: 2px;
}

@media (max-width: 599px) {
  .drive-auth-card {
    padding: 28px 20px;
    border: 0;
  }

  .drive-auth-row {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .drive-auth-submit {
    width: 100%;
  }
}
</style>
