<template>
  <q-layout view="hHh LpR lFr">

    <q-header class="drive-header">
      <top-bar @toggle="toggleLeftDrawer"/>
    </q-header>

    <q-drawer :width="240" show-if-above v-model="leftDrawerOpen" side="left" class="drive-drawer">
      <left-sidebar/>
    </q-drawer>

    <q-page-container class="drive-page-container">
      <router-view />
    </q-page-container>

  </q-layout>
</template>

<script>
import LeftSidebar from "components/main/LeftSidebar.vue";
import TopBar from "components/main/Topbar.vue";
import { useQuasar } from "quasar";
import { ref, watch } from "vue";
import { useRoute } from "vue-router";

export default {
	name: "MainLayout",
	components: { TopBar, LeftSidebar },
	setup() {
		const leftDrawerOpen = ref(false);
		const q = useQuasar();
		const route = useRoute();

		// Di layar kecil drawer menutupi konten, jadi tutup setelah pindah halaman.
		watch(
			() => route.fullPath,
			() => {
				if (q.screen?.lt?.md) {
					leftDrawerOpen.value = false;
				}
			},
		);

		return {
			leftDrawerOpen,
			toggleLeftDrawer() {
				leftDrawerOpen.value = !leftDrawerOpen.value;
			},
		};
	},
};
</script>

<style scoped>
.drive-header {
  background: var(--drive-surface-translucent);
  color: var(--drive-text);
  box-shadow: none;
  border-bottom: 1px solid var(--drive-border-soft);
  backdrop-filter: saturate(180%) blur(12px);
}

.drive-drawer {
  background: var(--drive-surface-nav);
  border-right: 1px solid var(--drive-border-soft);
}

.drive-drawer :deep(.q-drawer__content) {
  border-right: 1px solid var(--drive-border-soft);
}

.drive-page-container {
  background: var(--drive-surface);
}
</style>
