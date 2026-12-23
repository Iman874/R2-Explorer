<template>
  <div>
    <div
      class="drive-move-node"
      :class="{ 'drive-move-selected': selectedKey === node.key }"
      :style="{ paddingLeft: `${12 + depth * 16}px` }"
      @click="$emit('select', node.key)"
    >
      <q-icon
        :name="expanded[node.key] ? 'expand_more' : 'chevron_right'"
        size="18px"
        class="drive-move-chevron"
        @click.stop="$emit('toggle', node)"
      />
      <q-icon name="folder" size="20px" style="color: var(--drive-text-muted)" />
      <span class="ellipsis">{{ node.name }}</span>
    </div>

    <template v-if="expanded[node.key]">
      <move-tree-node
        v-for="child in childrenMap[node.key] || []"
        :key="child.key"
        :node="child"
        :depth="depth + 1"
        :selected-key="selectedKey"
        :children-map="childrenMap"
        :loaded-map="loadedMap"
        :expanded="expanded"
        @select="$emit('select', $event)"
        @toggle="$emit('toggle', $event)"
      />
    </template>
  </div>
</template>

<script>
export default {
	name: "MoveTreeNode",
	props: {
		node: { type: Object, required: true },
		depth: { type: Number, required: true },
		selectedKey: { type: String, default: null },
		childrenMap: { type: Object, required: true },
		loadedMap: { type: Object, required: true },
		expanded: { type: Object, required: true },
	},
	emits: ["select", "toggle"],
};
</script>

<style scoped>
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

.drive-move-chevron {
  color: var(--drive-text-muted);
  margin-left: -4px;
}
</style>
