<template>
  <q-page class="drive-auth-page">
    <div class="drive-auth-card">
      <div class="drive-auth-brand">
        <img src="/drive-logo.svg" alt="R2 Drive" class="drive-auth-logo" />
        <span>R2 Drive</span>
      </div>

      <h1 class="drive-auth-title">Sign in</h1>
      <p class="drive-auth-subtitle">to continue to R2 Drive</p>

      <q-banner v-if="showError" class="drive-auth-error">
        {{ showError }}
      </q-banner>

      <div class="drive-auth-fields">
        <div class="drive-auth-field">
          <q-input
            v-model="form.username"
            outlined
            label="Username"
            lazy-rules
            type="text"
            autocomplete="username"
          />
        </div>
        <div class="drive-auth-field">
          <q-input
            v-model="form.password"
            outlined
            label="Password"
            lazy-rules
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
          >
            <template v-slot:append>
              <q-icon
                :name="showPassword ? 'visibility' : 'visibility_off'"
                class="cursor-pointer"
                @click="showPassword = !showPassword"
              />
            </template>
          </q-input>
        </div>
      </div>

      <div class="drive-auth-row">
        <q-checkbox v-model="form.remind" label="Remember me" color="primary" />
        <q-btn
          class="drive-auth-submit"
          :loading="loading"
          label="Sign in"
          type="submit"
          unelevated
          no-caps
          @click="onSubmit"
        />
      </div>
    </div>
  </q-page>
</template>

<script>
import { useAuthStore } from "stores/auth-store";
import { defineComponent } from "vue";
const authStore = useAuthStore();

export default defineComponent({
	name: "login-page",
	components: {},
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
		async onSubmit() {
			this.loading = true;
			try {
				await authStore.LogIn(this.$router, this.form);
				this.showError = "";
			} catch (error) {
				// Tanpa rethrow: pesan cukup tampil di form, bukan unhandled rejection.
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
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background: var(--drive-surface);
}

.drive-auth-card {
  width: 100%;
  max-width: 448px;
  padding: 48px 40px 32px;
  border: 1px solid var(--drive-border);
  border-radius: 28px;
  background: var(--drive-surface);
  box-shadow: none;
}

.drive-auth-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
  color: var(--drive-text-secondary);
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.2px;
}

.drive-auth-logo {
  width: 44px;
  height: 44px;
}

.drive-auth-title {
  margin: 0 0 4px;
  font-size: 24px;
  font-weight: 400;
  line-height: 1.333;
  color: var(--drive-text);
}

.drive-auth-subtitle {
  margin: 0 0 32px;
  font-size: 16px;
  line-height: 1.5;
  color: var(--drive-text-secondary);
}

.drive-auth-error {
  margin-bottom: 16px;
  border-radius: 8px;
  background: var(--drive-danger-bg);
  color: var(--drive-danger-text);
  font-size: 14px;
}

.drive-auth-fields {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.drive-auth-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 32px;
}

.drive-auth-submit {
  height: 40px;
  padding: 0 24px;
  border-radius: var(--drive-radius-pill);
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
  font-weight: 500;
}
</style>
