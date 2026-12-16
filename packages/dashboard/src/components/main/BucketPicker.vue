<template>
  <q-btn class="drive-bucket-picker" flat rounded dense no-caps>
    <q-icon name="cloud" size="18px" class="q-mr-xs" />
    <span class="ellipsis drive-bucket-name">{{ selectedBucket }}</span>
    <q-icon name="arrow_drop_down" size="20px" />

    <q-menu anchor="bottom right" self="top right">
      <q-list style="min-width: 220px">
        <q-item-label header class="drive-menu-label">Buckets</q-item-label>
        <q-item
          v-for="bucket in mainStore.buckets"
          :key="bucket.name"
          clickable
          v-close-popup
          :active="bucket.name === selectedBucket"
          active-class="drive-menu-active"
          @click="changeBucket(bucket.name)"
        >
          <q-item-section avatar>
            <q-icon name="cloud" size="20px" />
          </q-item-section>
          <q-item-section>{{ bucket.name }}</q-item-section>
          <q-item-section v-if="bucket.name === selectedBucket" side>
            <q-icon name="check" size="18px" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script>
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";

export default defineComponent({
	name: "BucketPicker",
	methods: {
		changeBucket: function (bucket) {
			this.$router.push({
				name: `${this.selectedApp}-home`,
				params: { bucket: bucket },
			});
		},
	},
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		selectedApp: function () {
			return this.$route.name?.split("-")[0] || "files";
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

<style scoped>
.drive-bucket-picker {
  height: 36px;
  padding: 0 10px;
  border-radius: var(--drive-radius-pill);
  color: var(--drive-text-secondary);
  font-size: 14px;
  max-width: 220px;
}

.drive-bucket-picker:hover {
  background: var(--drive-hover);
}

.drive-bucket-name {
  max-width: 140px;
}

.drive-menu-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--drive-text-muted);
  padding: 0 16px 8px;
}

.drive-menu-active {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
}
</style>
