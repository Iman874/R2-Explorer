<template>
  <span ref="root" class="drive-thumb">
    <img
      v-if="objectUrl"
      :src="objectUrl"
      alt=""
      class="drive-thumb-img"
      loading="lazy"
    />
    <q-icon
      v-else
      :name="typeInfo.icon"
      :size="iconSize"
      :style="{ color: typeInfo.color }"
    />
  </span>
</template>

<script>
import { apiHandler } from "src/appUtils";
import { getFileType } from "src/fileTypes";

// Cache object URL per bucket+key selama sesi, agar pindah view tidak
// memicu download ulang. URL sengaja tidak di-revoke selama aplikasi hidup.
const thumbCache = new Map();

const MAX_THUMBNAIL_BYTES = 10 * 1024 * 1024;

export default {
	name: "FileThumb",
	props: {
		row: { type: Object, required: true },
		iconSize: { type: String, default: "24px" },
	},
	data: () => ({
		objectUrl: null,
	}),
	computed: {
		typeInfo() {
			return getFileType(this.row);
		},
		isImage() {
			return this.typeInfo.icon === "image";
		},
	},
	methods: {
		async loadThumbnail() {
			if (!this.isImage || this.objectUrl) {
				return;
			}
			if ((this.row.sizeRaw || 0) > MAX_THUMBNAIL_BYTES) {
				return;
			}

			const bucket = this.$route.params.bucket;
			const cacheKey = `${bucket}::${this.row.key}`;
			if (thumbCache.has(cacheKey)) {
				this.objectUrl = thumbCache.get(cacheKey);
				return;
			}

			try {
				const resp = await apiHandler.downloadFile(bucket, this.row.key, {
					downloadType: "objectUrl",
				});
				const url = URL.createObjectURL(new Blob([resp.data]));
				thumbCache.set(cacheKey, url);
				this.objectUrl = url;
			} catch (err) {
				// Thumbnail hanya dekorasi; kegagalan tidak boleh mengganggu listing.
				console.warn("Thumbnail gagal dimuat:", this.row.key, err);
			}
		},
	},
	mounted() {
		if (!this.isImage) {
			return;
		}
		if (typeof IntersectionObserver === "undefined") {
			this.loadThumbnail();
			return;
		}
		this.observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				this.observer.disconnect();
				this.loadThumbnail();
			}
		});
		this.observer.observe(this.$refs.root);
	},
	beforeUnmount() {
		this.observer?.disconnect();
	},
};
</script>

<style scoped>
.drive-thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.drive-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
