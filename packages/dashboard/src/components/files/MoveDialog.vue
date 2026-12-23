<template>
  <q-dialog
    :model-value="open"
    @update:model-value="(v) => emit('update:open', v)"
    persistent
  >
    <q-card class="dlg-card drive-move-card">
      <div class="dlg-header">
        <div class="dlg-heading">
          <h3 class="dlg-title">Move to</h3>
          <p class="dlg-desc">Pilih folder tujuan untuk item terpilih.</p>
        </div>
        <q-btn class="dlg-close" round flat dense icon="close" @click="emit('update:open', false)" />
      </div>

      <div class="dlg-body drive-move-body">
        <div class="drive-move-mode-toggle" role="group" aria-label="Mode">
          <q-btn
            flat dense no-caps
            :class="{ 'drive-mode-active': mode === 'move' }"
            label="Move"
            @click="mode = 'move'"
          />
          <q-btn
            flat dense no-caps
            :class="{ 'drive-mode-active': mode === 'copy' }"
            label="Copy"
            @click="mode = 'copy'"
          />
        </div>

        <div class="drive-move-tree">
          <div
            class="drive-move-node drive-move-root"
            :class="{ 'drive-move-selected': selectedKey === '' }"
            @click="select('')"
          >
            <q-icon name="drive" size="18px" />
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
        </div>

        <div v-if="!readonly" class="drive-move-new">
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
            class="drive-move-new-btn"
            @click="creating = true"
          />
        </div>
      </div>

      <div class="dlg-footer">
        <q-btn class="dlg-btn-ghost" flat no-caps label="Cancel" @click="emit('update:open', false)" />
        <q-btn
          class="dlg-btn-primary"
          unelevated
          no-caps
          :label="mode === 'copy' ? 'Copy here' : 'Move here'"
          :disable="selectedKey === null"
          @click="confirm"
        />
      </div>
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
  width: 400px;
}

.drive-move-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 16px;
  padding-bottom: 16px;
}

.drive-move-mode-toggle {
  display: inline-flex;
  align-self: flex-start;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 9px;
  background: var(--drive-muted-bg);
}

.drive-move-mode-toggle .q-btn {
  min-width: 88px;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 6px;
  color: var(--drive-text-muted);
  font-size: 12.5px;
  font-weight: 500;
}

.drive-move-mode-toggle .drive-mode-active {
  background: var(--drive-surface);
  color: var(--drive-text);
  box-shadow: 0 1px 2px rgba(9, 9, 11, 0.12);
}

.drive-move-tree {
  max-height: 280px;
  padding: 2px 0;
  border: 1px solid var(--drive-border-soft);
  border-radius: var(--drive-radius-sm);
  overflow-y: auto;
}

.drive-move-node {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  margin: 1px 4px;
  padding: 0 10px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: var(--drive-text);
  user-select: none;
  transition: background-color var(--drive-dur) var(--drive-ease);
}

.drive-move-node:hover {
  background: var(--drive-hover);
}

.drive-move-selected {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
  font-weight: 500;
}

.drive-move-root {
  font-weight: 500;
}

.drive-move-chevron {
  color: var(--drive-text-muted);
  margin-left: -4px;
}

.drive-move-new {
  padding-top: 4px;
}

.drive-move-new-btn {
  border-radius: var(--drive-radius-sm);
  color: var(--drive-text-secondary);
  font-size: 12.5px;
}

.drive-move-new-btn:hover {
  background: var(--drive-hover);
  color: var(--drive-text);
}
</style>
