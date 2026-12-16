<template>
  <q-dialog
    :model-value="open"
    @update:model-value="(v) => emit('update:open', v)"
    persistent
  >
    <q-card class="drive-move-card">
      <q-card-section class="row items-center">
        <div class="text-h6">Move to</div>
        <q-space />
        <q-btn round flat dense icon="close" @click="emit('update:open', false)" />
      </q-card-section>

      <q-card-section class="drive-move-body">
        <div class="drive-move-mode-toggle">
          <q-btn
            no-caps unelevated dense
            :class="{ 'drive-mode-active': mode === 'move' }"
            label="Move"
            @click="mode = 'move'"
          />
          <q-btn
            no-caps unelevated dense
            :class="{ 'drive-mode-active': mode === 'copy' }"
            label="Copy"
            @click="mode = 'copy'"
          />
        </div>

        <div
          class="drive-move-node drive-move-root"
          :class="{ 'drive-move-selected': selectedKey === '' }"
          @click="select('')"
        >
          <q-icon name="drive" size="20px" />
          <span>Drive root</span>
        </div>

        <move-tree-node
          v-for="node in childrenMap[''] || []"
          :key="node.key"
          :node="node"
          :depth="0"
          :selected-key="selectedKey"
          :children-map="childrenMap"
          :loaded-map="loadedMap"
          :expanded="expanded"
          @select="select"
          @toggle="toggleNode"
        />
      </q-card-section>

      <q-card-section v-if="!readonly" class="drive-move-new">
        <q-input
          v-if="creating"
          v-model="newFolderName"
          dense
          outlined
          autofocus
          placeholder="Folder name"
          @keyup.enter="createFolder"
          @keyup.esc="creating = false"
        />
        <q-btn
          v-else
          flat
          no-caps
          dense
          icon="create_new_folder"
          label="New folder"
          @click="creating = true"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat no-caps label="Cancel" @click="emit('update:open', false)" />
        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="mode === 'copy' ? 'Copy here' : 'Move here'"
          :disable="selectedKey === null"
          @click="confirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script>
import MoveTreeNode from "components/files/MoveTreeNode.vue";
import { apiHandler } from "src/appUtils";
import { isHiddenDriveKey } from "src/driveState";

// Nama folder dihilangkan suffix "/" dan prefix induknya.
function folderLabel(key, parentPrefix) {
	const clean = key.replace(/\/$/, "");
	return parentPrefix ? clean.replace(parentPrefix, "") : clean;
}

export default {
	name: "MoveDialog",
	components: { MoveTreeNode },
	props: {
		open: { type: Boolean, default: false },
		bucket: { type: String, required: true },
		currentPrefix: { type: String, default: "" },
		readonly: { type: Boolean, default: false },
	},
	emits: ["update:open", "moved"],
	data: () => ({
		mode: "move",
		selectedKey: null,
		creating: false,
		newFolderName: "",
		childrenMap: {},
		loadedMap: {},
		expanded: {},
	}),
	methods: {
		async loadChildren(prefix) {
			if (this.loadedMap[prefix]) return;
			try {
				const response = await apiHandler.listObjects(
					this.bucket,
					prefix || "",
					"/",
				);
				const nodes = (response?.data?.delimitedPrefixes || [])
					.filter((key) => !isHiddenDriveKey(key))
					.map((key) => ({
						key,
						name: folderLabel(key, prefix || ""),
					}));
				this.childrenMap = { ...this.childrenMap, [prefix || ""]: nodes };
				this.loadedMap = { ...this.loadedMap, [prefix || ""]: true };
			} catch (err) {
				// Gagal memuat satu cabang tidak boleh menghentikan dialog.
				console.warn("Move tree gagal dimuat:", prefix, err);
				this.loadedMap = { ...this.loadedMap, [prefix || ""]: true };
			}
		},
		async toggleNode(node) {
			await this.loadChildren(node.key);
			this.expanded = {
				...this.expanded,
				[node.key]: !this.expanded[node.key],
			};
		},
		select(key) {
			this.selectedKey = key;
		},
		async createFolder() {
			const name = this.newFolderName.trim();
			if (!name) return;
			const dest = this.selectedKey || "";
			const newKey = `${dest}${name}/`;
			try {
				await apiHandler.createFolder(newKey, this.bucket);
				await this.loadChildren(dest);
				this.creating = false;
				this.newFolderName = "";
				this.selectedKey = newKey;
			} catch (err) {
				console.warn("Gagal membuat folder:", err);
			}
		},
		confirm() {
			if (this.selectedKey === null) return;
			this.emit("moved", this.selectedKey, this.mode);
			this.emit("update:open", false);
		},
	},
	async mounted() {
		this.selectedKey = this.currentPrefix || "";
		await this.loadChildren("");
	},
};
</script>

<style scoped>
.drive-move-card {
  width: 360px;
  max-width: 90vw;
}

.drive-move-body {
  max-height: 320px;
  overflow-y: auto;
  padding: 4px 0;
}

.drive-move-mode-toggle {
  display: flex;
  gap: 4px;
  padding: 0 16px 8px;
}

.drive-move-mode-toggle .q-btn {
  flex: 1;
  border-radius: 8px;
  color: var(--drive-text-secondary);
  background: var(--drive-hover);
}

.drive-move-mode-toggle .drive-mode-active {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
  font-weight: 600;
}

.drive-move-node {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--drive-text);
  user-select: none;
}

.drive-move-node:hover {
  background: var(--drive-hover);
}

.drive-move-selected {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
}

.drive-move-root {
  font-weight: 500;
}

.drive-move-chevron {
  color: var(--drive-text-muted);
  margin-left: -6px;
}

.drive-move-new {
  padding: 8px 16px 0;
  border-top: 1px solid var(--drive-border);
}
</style>
