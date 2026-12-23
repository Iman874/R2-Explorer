<template>
  <q-page class="drive-files-page">
    <div class="drive-body">
      <div ref="pageContainer" class="drive-scroll drive-scroll-area" @scroll="handleScroll">
        <div class="drive-content">

          <div class="drive-page-header">
            <q-breadcrumbs
              v-if="driveView === 'files'"
              class="drive-breadcrumbs"
              active-color="grey-9"
            >
              <template v-slot:separator>
                <q-icon name="chevron_right" size="20px" color="grey-6" />
              </template>
              <q-breadcrumbs-el
                v-for="(obj, i) in breadcrumbs"
                :key="obj.path"
                class="drive-crumb"
                :class="{ 'drive-crumb-current': i === breadcrumbs.length - 1 }"
                :label="obj.name"
                @click="breadcrumbsClick(obj)"
              />
            </q-breadcrumbs>
            <div v-else class="drive-current-folder">
              <span class="ellipsis">{{ currentFolderName }}</span>
            </div>

            <q-space />

            <div v-if="selectedKeys.length === 0" class="drive-toolbar">
              <q-btn flat round dense class="drive-icon-btn" icon="link" aria-label="Manage shares" @click="$refs.shareFile.openManageShares()">
                <q-tooltip>Manage shares</q-tooltip>
              </q-btn>
              <q-btn flat round dense class="drive-icon-btn" icon="refresh" aria-label="Refresh" :loading="loading" @click="resetAndFetchFiles">
                <q-tooltip>Refresh</q-tooltip>
              </q-btn>
              <div class="drive-view-toggle" role="group" aria-label="Tampilan">
                <q-btn
                  flat round dense
                  class="drive-icon-btn drive-view-btn"
                  :class="{ 'drive-toolbar-active': viewMode === 'list' }"
                  icon="view_list"
                  aria-label="List view"
                  @click="setView('list')"
                >
                  <q-tooltip>List view</q-tooltip>
                </q-btn>
                <q-btn
                  flat round dense
                  class="drive-icon-btn drive-view-btn"
                  :class="{ 'drive-toolbar-active': viewMode === 'grid' }"
                  icon="grid_view"
                  aria-label="Grid view"
                  @click="setView('grid')"
                >
                  <q-tooltip>Grid view</q-tooltip>
                </q-btn>
              </div>
              <q-btn flat round dense class="drive-icon-btn" icon="info_outline" aria-label="Details" @click="detailsOpen = !detailsOpen">
                <q-tooltip>Details</q-tooltip>
              </q-btn>
            </div>

            <div v-else class="drive-toolbar drive-toolbar-selection">
              <span class="drive-selected-count">{{ selectedKeys.length }}</span>
              <q-btn flat round dense class="drive-icon-btn" icon="close" @click="clearSelection">
                <q-tooltip>Clear selection</q-tooltip>
              </q-btn>
              <q-btn v-if="selectedFileCount > 0" flat round dense class="drive-icon-btn" icon="download" @click="bulkDownload">
                <q-tooltip>Download</q-tooltip>
              </q-btn>
              <q-btn
                v-if="selectedFileCount > 0"
                flat round dense
                class="drive-icon-btn"
                icon="offline_pin"
                aria-label="Save offline"
                @click="saveSelectedOffline"
              >
                <q-tooltip>Make available offline</q-tooltip>
              </q-btn>
              <q-btn
                v-if="selectedFolderCount > 0 && !isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="folder_zip"
                @click="downloadFolderZip(selectedRows.find((r) => r.type === 'folder'))"
              >
                <q-tooltip>Download folder as ZIP</q-tooltip>
              </q-btn>
              <q-btn
                v-if="!mainStore.apiReadonly && !isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="star"
                @click="setStarred(selectedRows, true)"
              >
                <q-tooltip>Star</q-tooltip>
              </q-btn>
              <q-btn
                v-if="!mainStore.apiReadonly && !isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="drive_file_move"
                @click="moveToFolder(selectedRows)"
              >
                <q-tooltip>Move to folder</q-tooltip>
              </q-btn>
              <q-btn
                v-if="!mainStore.apiReadonly && !isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="delete"
                @click="moveToTrash(selectedRows)"
              >
                <q-tooltip>Move to Trash</q-tooltip>
              </q-btn>
              <q-btn
                v-if="isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="restore"
                aria-label="Restore"
                @click="restoreFromTrash(selectedRows)"
              >
                <q-tooltip>Restore</q-tooltip>
              </q-btn>
              <q-btn
                v-if="isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="delete_sweep"
                @click="emptyTrash"
              >
                <q-tooltip>Empty Trash</q-tooltip>
              </q-btn>
              <q-btn
                v-if="isTrashView"
                flat round dense
                class="drive-icon-btn"
                icon="delete_forever"
                @click="deletePermanent(selectedRows)"
              >
                <q-tooltip>Delete forever</q-tooltip>
              </q-btn>
            </div>
          </div>

          <div v-if="searchQuery" class="drive-search-chip">
            <q-icon name="search" size="16px" />
            <span class="ellipsis">{{ searchQuery }}</span>
            <q-btn round flat dense icon="close" size="sm" @click="clearSearch" />
          </div>

          <q-dialog v-model="shortcutsOpen">
            <q-card class="dlg-card drive-shortcuts-card">
              <div class="dlg-header">
                <div class="dlg-heading">
                  <h3 class="dlg-title">Keyboard shortcuts</h3>
                  <p class="dlg-desc">Navigasi cepat di daftar file.</p>
                </div>
                <q-btn class="dlg-close" round flat dense icon="close" v-close-popup />
              </div>
              <div class="dlg-body drive-shortcuts-body">
                <div v-for="item in shortcuts" :key="item.keys" class="drive-shortcut-row">
                  <kbd class="drive-kbd">{{ item.keys }}</kbd>
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </q-card>
          </q-dialog>

          <move-dialog
            v-model:open="moveDialogOpen"
            :bucket="selectedBucket"
            :current-prefix="selectedFolder || ''"
            :readonly="mainStore.apiReadonly"
            @moved="onMoveConfirmed"
          />

          <drag-and-drop ref="uploader" :move-mode="dragMoveActive" @move-drop="onMoveDrop">

            <template v-if="viewMode === 'list'">
              <div class="drive-list-head">
                <template v-for="col in columns" :key="col.name">
                  <div
                    v-if="col.name === 'name'"
                    class="drive-col drive-col-name drive-head-name"
                  >
                    <q-checkbox
                      dense
                      size="sm"
                      color="primary"
                      :model-value="allSelected"
                      :indeterminate="someSelected && !allSelected"
                      @update:model-value="toggleSelectAll"
                    />
                    <span class="drive-sortable" @click="toggleSort('name')">
                      {{ col.label }}
                      <q-icon
                        v-if="sortBy === 'name'"
                        :name="sortDir === 1 ? 'arrow_upward' : 'arrow_downward'"
                        size="14px"
                      />
                    </span>
                  </div>
                  <div
                    v-else
                    class="drive-col"
                    :class="[`drive-col-${col.name}`, { 'drive-sortable': col.sortable }]"
                    @click="col.sortable && toggleSort(col.name)"
                  >
                    {{ col.label }}
                    <q-icon
                      v-if="col.sortable && sortBy === col.name"
                      :name="sortDir === 1 ? 'arrow_upward' : 'arrow_downward'"
                      size="14px"
                      class="q-ml-xs"
                    />
                  </div>
                </template>
              </div>

              <template v-if="loading && rows.length === 0">
                <div v-for="n in 8" :key="`skeleton-${n}`" class="drive-row drive-row-skeleton">
                  <div class="drive-col drive-col-name">
                    <q-skeleton type="circle" size="24px" class="q-mr-md" />
                    <q-skeleton width="180px" />
                  </div>
                  <div class="drive-col drive-col-owner"><q-skeleton width="100px" /></div>
                  <div class="drive-col drive-col-lastModified"><q-skeleton width="90px" /></div>
                  <div class="drive-col drive-col-size"><q-skeleton width="60px" /></div>
                  <div class="drive-col drive-col-options"></div>
                </div>
              </template>

              <template v-else>
                <div
                  v-for="row in sortedRows"
                  :key="row.key"
                  class="drive-row"
                  :data-key="row.key"
                  :class="{ 'drive-row-selected': isSelected(row) }"
                  @click="handleRowClick(row, $event)"
                  @dblclick="openObject(row)"
                >
                  <div class="drive-col drive-col-name">
                    <div class="drive-check-wrap" @click.stop="toggleSelect(row)">
                      <q-checkbox dense size="sm" color="primary" :model-value="isSelected(row)" />
                    </div>
                    <file-thumb :row="row" class="drive-row-thumb" />
                    <template v-if="renamingKey === row.key">
                      <input
                        v-model="renameInput"
                        class="drive-rename-input"
                        ref="renameInputEl"
                        @keyup.enter="commitRename"
                        @keyup.esc="cancelRename"
                        @blur="commitRename"
                      />
                    </template>
                    <template v-else>
                      <span class="ellipsis drive-row-name">{{ row.name }}</span>
                      <q-icon
                        v-if="isCached(row)"
                        name="offline_pin"
                        size="16px"
                        class="drive-offline-pin"
                        @click.stop="removeOffline(row)"
                      >
                        <q-tooltip>Available offline - click to remove</q-tooltip>
                      </q-icon>
                      <q-btn
                        v-if="!isTrashView && !mainStore.apiReadonly"
                        round flat dense size="sm"
                        class="drive-row-star"
                        :class="{ 'drive-row-star-active': isStarredRow(row) }"
                        :icon="isStarredRow(row) ? 'star' : 'star_outline'"
                        @click.stop="toggleStar(row)"
                      >
                        <q-tooltip>{{ isStarredRow(row) ? "Remove from Starred" : "Add to Starred" }}</q-tooltip>
                      </q-btn>
                    </template>
                  </div>
                  <div class="drive-col drive-col-owner">{{ row.owner || mainStore.auth?.username || "—" }}</div>
                  <div class="drive-col drive-col-lastModified">{{ row.lastModified }}</div>
                  <div class="drive-col drive-col-size">{{ row.size }}</div>
                  <div class="drive-col drive-col-options">
                    <q-btn round flat dense size="sm" icon="more_vert" class="drive-row-kebab" @click.stop>
                      <q-menu>
                        <file-context-menu
                          :prop="{ row }"
                          @openObject="openObject"
                          @deleteObject="$refs.options.deleteObject"
                          @renameObject="$refs.options.renameObject"
                          @duplicateObject="$refs.options.duplicateObject"
                          @updateMetadataObject="$refs.options.updateMetadataObject"
                          @createShareLink="$refs.shareFile.openCreateShare"
                          @starObject="toggleStar"
                          @moveObject="moveToFolder"
                          @trashObject="moveToTrash"
                          @restoreObject="restoreFromTrash"
                          @deletePermanent="deletePermanent"
                          @downloadFolderZip="downloadFolderZip"
                        />
                      </q-menu>
                    </q-btn>
                  </div>
                  <q-menu touch-position context-menu>
                    <file-context-menu
                      :prop="{ row }"
                      @openObject="openObject"
                      @deleteObject="$refs.options.deleteObject"
                      @renameObject="$refs.options.renameObject"
                      @duplicateObject="$refs.options.duplicateObject"
                      @updateMetadataObject="$refs.options.updateMetadataObject"
                      @createShareLink="$refs.shareFile.openCreateShare"
                      @starObject="toggleStar"
                      @moveObject="moveToFolder"
                      @trashObject="moveToTrash"
                      @restoreObject="restoreFromTrash"
                      @deletePermanent="deletePermanent"
                      @downloadFolderZip="downloadFolderZip"
                    />
                  </q-menu>
                </div>
              </template>
            </template>

            <template v-else>
              <div class="drive-grid">
                <template v-if="loading && rows.length === 0">
                  <div v-for="n in 6" :key="`grid-skeleton-${n}`" class="drive-grid-card">
                    <q-skeleton height="40px" width="40px" />
                    <q-skeleton width="70%" />
                  </div>
                </template>
                <template v-else>
                  <div
                    v-for="row in sortedRows"
                    :key="row.key"
                    class="drive-grid-card"
                    :class="{ 'drive-grid-card-selected': isSelected(row) }"
                    @click="handleRowClick(row, $event)"
                    @dblclick="openObject(row)"
                  >
                    <div class="drive-grid-thumb">
                      <file-thumb :row="row" icon-size="40px" class="drive-grid-thumb-inner" />
                      <div class="drive-grid-check" @click.stop="toggleSelect(row)">
                        <q-checkbox dense size="sm" color="primary" :model-value="isSelected(row)" />
                      </div>
                      <q-btn
                        v-if="!isTrashView && !mainStore.apiReadonly"
                        round flat dense size="sm"
                        class="drive-grid-star"
                        :class="{ 'drive-grid-star-active': isStarredRow(row) }"
                        :icon="isStarredRow(row) ? 'star' : 'star_outline'"
                        @click.stop="toggleStar(row)"
                      >
                        <q-tooltip>{{ isStarredRow(row) ? "Remove from Starred" : "Add to Starred" }}</q-tooltip>
                      </q-btn>
                      <q-btn round flat dense size="sm" icon="more_vert" class="drive-grid-kebab" @click.stop>
                        <q-menu>
                          <file-context-menu
                            :prop="{ row }"
                            @openObject="openObject"
                            @deleteObject="$refs.options.deleteObject"
                            @renameObject="$refs.options.renameObject"
                            @duplicateObject="$refs.options.duplicateObject"
                            @updateMetadataObject="$refs.options.updateMetadataObject"
                            @createShareLink="$refs.shareFile.openCreateShare"
                            @starObject="toggleStar"
                            @moveObject="moveToFolder"
                            @trashObject="moveToTrash"
                            @restoreObject="restoreFromTrash"
                            @deletePermanent="deletePermanent"
                            @downloadFolderZip="downloadFolderZip"
                          />
                        </q-menu>
                      </q-btn>
                    </div>
                    <div class="drive-grid-meta">
                      <file-thumb :row="row" icon-size="16px" class="drive-grid-meta-icon" />
                      <span class="drive-grid-name">{{ row.name }}</span>
                    </div>
                    <q-menu touch-position context-menu>
                      <file-context-menu
                        :prop="{ row }"
                        @openObject="openObject"
                        @deleteObject="$refs.options.deleteObject"
                        @renameObject="$refs.options.renameObject"
                        @duplicateObject="$refs.options.duplicateObject"
                        @updateMetadataObject="$refs.options.updateMetadataObject"
                        @createShareLink="$refs.shareFile.openCreateShare"
                        @starObject="toggleStar"
                        @moveObject="moveToFolder"
                        @trashObject="moveToTrash"
                        @restoreObject="restoreFromTrash"
                        @deletePermanent="deletePermanent"
                        @downloadFolderZip="downloadFolderZip"
                      />
                    </q-menu>
                  </div>
                </template>
              </div>
            </template>

            <div v-if="!loading && rows.length === 0" class="drive-empty">
              <q-icon :name="emptyIcon" size="64px" class="drive-empty-icon" />
              <div class="drive-empty-title">{{ emptyTitle }}</div>
              <div class="drive-empty-sub">{{ emptySub }}</div>
              <q-btn
                v-if="!mainStore.apiReadonly && !isTrashView"
                class="drive-empty-btn"
                no-caps
                unelevated
                label="Upload files"
                @click="$bus.emit('openFilesUploader')"
              />
            </div>

            <div v-if="loadingMore" class="drive-loading-more">
              <q-spinner color="primary" size="md" />
            </div>

            <div v-if="!hasMore && rows.length > 0 && !loading" class="drive-end">
              No more files to load
            </div>

          </drag-and-drop>
        </div>
      </div>

      <aside v-if="detailsOpen" class="drive-details">
        <div class="drive-details-head">
          <span>Details</span>
          <q-space />
          <q-btn round flat dense icon="close" @click="detailsOpen = false" />
        </div>

        <template v-if="detailsRow">
          <div class="drive-details-tabs">
            <div
              class="drive-details-tab"
              :class="{ 'drive-details-tab-active': detailsTab === 'details' }"
              @click="detailsTab = 'details'"
            >Details</div>
            <div
              class="drive-details-tab"
              :class="{ 'drive-details-tab-active': detailsTab === 'activity' }"
              @click="detailsTab = 'activity'"
            >Activity</div>
          </div>

          <template v-if="detailsTab === 'details'">
            <div class="drive-details-hero">
              <file-thumb :row="detailsRow" icon-size="56px" class="drive-details-thumb" />
              <div class="drive-details-name">{{ detailsRow.name }}</div>
              <div class="drive-details-type">{{ detailsRow.type === "folder" ? "Folder" : "File" }}</div>
            </div>

            <div class="drive-details-section">
              <div class="drive-details-label">Details</div>
              <div class="drive-details-row"><span>Size</span><span>{{ detailsRow.size }}</span></div>
              <div class="drive-details-row"><span>Modified</span><span>{{ detailsRow.lastModified }}</span></div>
              <div class="drive-details-row"><span>Bucket</span><span class="ellipsis">{{ selectedBucket }}</span></div>
              <div class="drive-details-row drive-details-path"><span>Path</span><span>{{ detailsRow.key }}</span></div>
            </div>

            <div class="drive-details-section">
              <div class="drive-details-label">Actions</div>
              <div class="drive-details-actions">
                <q-btn flat no-caps icon="open_in_new" label="Open" @click="openObject(detailsRow)" />
                <q-btn
                  v-if="detailsRow.type === 'file'"
                  flat no-caps icon="download"
                  label="Download"
                  @click="downloadRows([detailsRow])"
                />
                <q-btn
                  flat no-caps icon="share"
                  :label="detailsRow.type === 'folder' ? 'Share folder' : 'Share'"
                  @click="$refs.shareFile.openCreateShare(detailsRow)"
                />
                <q-btn
                  v-if="!mainStore.apiReadonly"
                  flat no-caps icon="delete"
                  label="Delete"
                  class="drive-details-danger"
                  @click="$refs.options.deleteObject(detailsRow)"
                />
              </div>
            </div>
          </template>

          <template v-else>
            <div v-if="detailsActivity.length" class="drive-activity-list">
              <div v-for="entry in detailsActivity" :key="entry.id" class="drive-activity-item">
                <q-icon :name="entry.meta.icon" size="18px" class="drive-activity-icon" />
                <div class="drive-activity-body">
                  <div class="drive-activity-label">{{ entry.meta.label }}</div>
                  <div class="drive-activity-time">{{ entry.when }}</div>
                </div>
              </div>
            </div>
            <div v-else class="drive-details-empty">
              <q-icon name="history" size="40px" />
              <div>No activity recorded for this item on this device</div>
            </div>
          </template>
        </template>

        <div v-else class="drive-details-empty">
          <q-icon name="info_outline" size="40px" />
          <div>Select a file to see its details</div>
        </div>
      </aside>
    </div>
  </q-page>

  <file-preview ref="preview"/>
  <file-options ref="options" />
  <share-file ref="shareFile" />

  <!-- Panel transfer ala Drive, muncul di kanan bawah saat ZIP berjalan. -->
  <div v-if="zipTask" class="drive-transfer-panel" role="status" aria-live="polite">
    <div class="drive-transfer-icon">
      <q-icon :name="zipTask.state === 'error' ? 'error_outline' : 'folder_zip'" size="22px" />
    </div>
    <div class="drive-transfer-body">
      <div class="drive-transfer-title" :title="zipTask.label">{{ zipTask.label }}</div>
      <div class="drive-transfer-sub">
        <template v-if="zipTask.state === 'error'">{{ zipTask.error }}</template>
        <template v-else-if="zipTask.state === 'done'">{{ zipTask.filesDone }} item selesai</template>
        <template v-else>{{ zipTask.filesDone }} / {{ zipTask.filesTotal }} item</template>
      </div>
      <q-linear-progress
        class="drive-transfer-progress"
        :value="zipTask.percent / 100"
        :color="zipTask.state === 'error' ? 'negative' : 'primary'"
        track-color="grey-4"
        size="4px"
        rounded
      />
    </div>
    <div class="drive-transfer-side">
      <span class="drive-transfer-pct">{{ zipTask.state === 'error' ? 'Gagal' : zipTask.percent + '%' }}</span>
      <q-btn
        v-if="zipTask.state !== 'running'"
        flat
        dense
        round
        size="sm"
        icon="close"
        aria-label="Tutup panel transfer"
        @click="zipTask = null"
      />
      <q-btn
        v-else
        flat
        dense
        round
        size="sm"
        icon="cancel"
        aria-label="Batalkan pembuatan zip"
        @click="cancelZip()"
      />
    </div>
  </div>
</template>

<script>
import FileOptions from "components/files/FileOptions.vue";
import FileThumb from "components/files/FileThumb.vue";
import MoveDialog from "components/files/MoveDialog.vue";
import ShareFile from "components/files/ShareFile.vue";
import FilePreview from "components/preview/FilePreview.vue";
import DragAndDrop from "components/utils/DragAndDrop.vue";
import { zipSync } from "fflate";
import FileContextMenu from "pages/files/FileContextMenu.vue";
import { useQuasar } from "quasar";
import { useMainStore } from "stores/main-store";
import { defineComponent } from "vue";
import {
	ROOT_FOLDER,
	apiHandler,
	bytesToSize,
	decode,
	encode,
	timeSince,
} from "../../appUtils";
import {
	ACTIVITY_META,
	activityFor,
	recordActivity,
} from "../../driveActivity";
import {
	DRIVE_META_KEY,
	TRASH_PREFIX,
	encodeDriveMeta,
	isHiddenDriveKey,
	isStarred,
	isTrashed,
	parseDriveMeta,
} from "../../driveState";
import {
	cacheFile,
	listCachedFiles,
	removeCachedFile,
} from "../../offlineCache";

export default defineComponent({
	name: "FilesIndexPage",
	components: {
		FileContextMenu,
		FileOptions,
		FileThumb,
		MoveDialog,
		DragAndDrop,
		FilePreview,
		ShareFile,
	},
	data: () => ({
		loading: false,
		loadingMore: false,
		rows: [],
		cursor: null,
		hasMore: true,
		searchQuery: "",
		selectedKeys: [],
		lastClickedKey: null,
		detailsOpen: false,
		detailsTab: "details",
		activityTick: 0,
		serverActivity: [],
		// Progres pembuatan ZIP; null berarti panel transfer tidak tampil.
		zipTask: null,
		zipCancelRequested: false,
		moveDialogOpen: false,
		moveTargetRows: [],
		dragMoveActive: false,
		clipboard: null,
		renamingKey: null,
		renameInput: "",
		cachedKeys: [],
		shortcutsOpen: false,
		shortcuts: [
			{ keys: "Ctrl+A", label: "Select all" },
			{ keys: "Ctrl+C", label: "Copy selected items" },
			{ keys: "Ctrl+X", label: "Cut selected items" },
			{ keys: "Ctrl+V", label: "Paste into current folder" },
			{ keys: "F2", label: "Rename selected file" },
			{ keys: "Delete", label: "Move to Trash" },
			{ keys: "Enter / Space", label: "Open selected item" },
			{ keys: "Arrow Up/Down", label: "Move selection" },
			{ keys: "Esc", label: "Clear selection" },
			{ keys: "?", label: "Show this help" },
		],
		viewMode: "list",
		sortBy: "name",
		sortDir: 1,
		columns: [
			{
				name: "name",
				required: true,
				label: "Name",
				align: "left",
				field: "name",
				sortable: true,
			},
			{
				name: "owner",
				required: true,
				label: "Owner",
				align: "left",
				field: "owner",
				sortable: false,
			},
			{
				name: "lastModified",
				required: true,
				label: "Last modified",
				align: "left",
				field: "lastModified",
				sortable: true,
			},
			{
				name: "size",
				required: true,
				label: "File size",
				align: "left",
				field: "size",
				sortable: true,
			},
			{
				name: "options",
				label: "",
				sortable: false,
			},
		],
	}),
	computed: {
		selectedBucket: function () {
			return this.$route.params.bucket;
		},
		driveView: function () {
			const name = this.$route.name || "";
			if (name === "files-starred") return "starred";
			if (name === "files-recent") return "recent";
			if (name === "files-trash") return "trash";
			return "files";
		},
		isTrashView: function () {
			return this.driveView === "trash";
		},
		selectedFolder: function () {
			if (
				this.$route.params.folder &&
				this.$route.params.folder !== ROOT_FOLDER
			) {
				return decode(this.$route.params.folder);
			}
			return "";
		},
		currentFolderName: function () {
			if (this.driveView === "starred") return "Starred";
			if (this.driveView === "recent") return "Recent";
			if (this.driveView === "trash") return "Trash";
			const crumbs = this.breadcrumbs;
			if (!crumbs.length) return this.selectedBucket;
			return crumbs[crumbs.length - 1].name;
		},
		searchPrefix: function () {
			return this.selectedFolder + this.searchQuery;
		},
		sortableColumns: function () {
			return this.columns.filter((col) => col.sortable);
		},
		sortedRows: function () {
			const dir = this.sortDir;
			const sortBy = this.sortBy;
			return [...this.rows].sort((a, b) => {
				// Folder selalu di atas, seperti Google Drive.
				if (a.type === "folder" && b.type !== "folder") return -1;
				if (b.type === "folder" && a.type !== "folder") return 1;

				switch (sortBy) {
					case "lastModified":
						return (a.timestamp - b.timestamp) * dir;
					case "size":
						return (a.sizeRaw - b.sizeRaw) * dir;
					default:
						return a.name.localeCompare(b.name) * dir;
				}
			});
		},
		selectedRows: function () {
			return this.rows.filter((row) => this.selectedKeys.includes(row.key));
		},
		selectedFileCount: function () {
			return this.selectedRows.filter((row) => row.type === "file").length;
		},
		selectedFolderCount: function () {
			return this.selectedRows.filter((row) => row.type === "folder").length;
		},
		allSelected: function () {
			return (
				this.rows.length > 0 && this.selectedKeys.length === this.rows.length
			);
		},
		someSelected: function () {
			return this.selectedKeys.length > 0;
		},
		detailsRow: function () {
			return this.selectedRows[0] || null;
		},
		detailsActivity: function () {
			// activityTick memaksa perhitungan ulang setiap ada aksi baru.
			this.activityTick;
			if (!this.detailsRow) return [];

			const key = this.detailsRow.key;
			const local = activityFor(this.selectedBucket, key).map((entry) => ({
				...entry,
				source: "local",
			}));
			const server = this.serverActivity
				.filter((entry) => entry.key === key)
				.map((entry) => ({ ...entry, source: "server" }));

			// Aksi yang tercatat di dua tempat (lokal + server) digabung sekali:
			// action yang sama dalam menit yang sama dianggap entri yang sama.
			const seen = new Set();
			const merged = [...local, ...server].filter((entry) => {
				const stamp = `${entry.action}:${(entry.at || "").slice(0, 16)}`;
				if (seen.has(stamp)) return false;
				seen.add(stamp);
				return true;
			});

			return merged
				.sort((a, b) => new Date(b.at) - new Date(a.at))
				.slice(0, 50)
				.map((entry) => ({
					...entry,
					meta: ACTIVITY_META[entry.action] || {
						icon: "history",
						label: entry.action,
					},
					when: timeSince(new Date(entry.at)),
				}));
		},
		isStarredRow: () => (row) => isStarred(row),
		emptyIcon: function () {
			if (this.driveView === "starred") return "star_outline";
			if (this.driveView === "recent") return "schedule";
			if (this.driveView === "trash") return "delete_outline";
			return "cloud_upload";
		},
		emptyTitle: function () {
			if (this.driveView === "starred") return "No starred files";
			if (this.driveView === "recent") return "No recent files";
			if (this.driveView === "trash") return "Trash is empty";
			return "Drop files here";
		},
		emptySub: function () {
			if (this.driveView === "starred") return "Star files to find them faster";
			if (this.driveView === "recent")
				return "Files you open or upload will show up here";
			if (this.driveView === "trash")
				return "Files you delete will stay here for a while";
			return "or use the New button to upload files and folders";
		},
		breadcrumbs: function () {
			if (this.selectedFolder) {
				return [
					{
						name: this.selectedBucket,
						path: "/",
					},
					...this.selectedFolder
						.split("/")
						.filter((obj) => obj !== "")
						.map((item, index, arr) => {
							return {
								name: item,
								path: `${arr
									.slice(0, index + 1)
									.join("/")
									.replace("Home/", "")}/`,
							};
						}),
				];
			}
			return [
				{
					name: this.selectedBucket,
					path: "/",
				},
			];
		},
	},
	watch: {
		selectedBucket(newVal) {
			this.searchQuery = "";
			this.resetAndFetchFiles();
		},
		selectedFolder(newVal) {
			this.searchQuery = "";
			this.resetAndFetchFiles();
		},
		driveView(newVal) {
			this.searchQuery = "";
			this.resetAndFetchFiles();
		},
		detailsOpen: function (isOpen) {
			if (isOpen) {
				this.loadServerActivity();
			}
		},
	},
	methods: {
		isSelected: function (row) {
			return this.selectedKeys.includes(row.key);
		},
		logActivity: function (row, action) {
			recordActivity({
				bucket: this.selectedBucket,
				key: row.key,
				name: row.name,
				action,
			});
			this.activityTick++;
			// Simpan juga di server agar riwayat tidak hanya per-browser (best effort).
			apiHandler
				.postActivity(this.selectedBucket, {
					key: encode(row.key),
					name: row.name,
					action,
				})
				.catch(() => null);
		},
		refreshActivity: function () {
			// Aksi dari komponen lain (mis. share) tetap memperbarui tab Activity.
			this.activityTick++;
			this.loadServerActivity();
		},
		loadServerActivity: async function () {
			try {
				const response = await apiHandler.listActivity(this.selectedBucket);
				this.serverActivity = response?.data?.activity || [];
			} catch (err) {
				// Offline atau non-admin: tab Activity memakai riwayat lokal.
				this.serverActivity = [];
			}
		},
		handleRowClick: function (row, evt) {
			if (evt.shiftKey && this.lastClickedKey) {
				const keys = this.sortedRows.map((r) => r.key);
				const from = keys.indexOf(this.lastClickedKey);
				const to = keys.indexOf(row.key);
				if (from >= 0 && to >= 0) {
					const [start, end] = from < to ? [from, to] : [to, from];
					const range = keys.slice(start, end + 1);
					this.selectedKeys = [...new Set([...this.selectedKeys, ...range])];
					return;
				}
			}
			if (evt.ctrlKey || evt.metaKey) {
				this.toggleSelect(row);
			} else {
				this.selectedKeys = [row.key];
			}
			this.lastClickedKey = row.key;
		},
		toggleSelect: function (row) {
			if (this.isSelected(row)) {
				this.selectedKeys = this.selectedKeys.filter((key) => key !== row.key);
			} else {
				this.selectedKeys = [...this.selectedKeys, row.key];
			}
			this.lastClickedKey = row.key;
		},
		toggleSelectAll: function () {
			if (this.allSelected) {
				this.selectedKeys = [];
			} else {
				this.selectedKeys = this.rows.map((row) => row.key);
			}
		},
		clearSelection: function () {
			this.selectedKeys = [];
			this.lastClickedKey = null;
		},
		setView: function (mode) {
			this.viewMode = mode;
			try {
				localStorage.setItem("r2drive:view", mode);
			} catch (e) {
				// localStorage bisa diblokir di mode privasi; pilihan tetap jalan di sesi ini.
			}
		},
		applyViewMode: function (mode) {
			if (mode === "list" || mode === "grid") {
				this.viewMode = mode;
			}
		},
		toggleSort: function (field) {
			if (this.sortBy === field) {
				this.sortDir = this.sortDir === 1 ? -1 : 1;
			} else {
				this.sortBy = field;
				this.sortDir = 1;
			}
		},
		saveBlob: (blob, filename) => {
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.download = filename;
			link.href = url;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);
		},
		// State panel transfer; dipanggil berkali-kali selama ZIP berjalan.
		startZipTask: function (label, filesTotal, totalBytes) {
			this.zipCancelRequested = false;
			this.zipTask = {
				label,
				state: "running",
				percent: 0,
				filesDone: 0,
				filesTotal,
				bytesDone: 0,
				bytesTotal: Math.max(totalBytes, 1),
				error: "",
			};
		},
		updateZipTask: function (filesDone, bytesDone) {
			if (!this.zipTask) return;
			// Gabungkan progres byte (akurat) dengan progres file (agar tetap bergerak
			// saat ukuran file tidak diketahui), lalu sisakan 8% terakhir untuk
			// kompresi zipSync yang berjalan sinkron tanpa progress.
			const byteRatio = Math.min(bytesDone / this.zipTask.bytesTotal, 1);
			const fileRatio =
				this.zipTask.filesTotal > 0
					? Math.min(filesDone / this.zipTask.filesTotal, 1)
					: 0;
			const ratio = Math.max(byteRatio, fileRatio * 0.9);
			this.zipTask.filesDone = filesDone;
			this.zipTask.bytesDone = bytesDone;
			this.zipTask.percent = Math.min(Math.round(ratio * 92), 92);
		},
		cancelZip: function () {
			// Loop download memeriksa flag ini di antara file, jadi pembatalan
			// terjadi secepat file yang sedang berjalan selesai.
			this.zipCancelRequested = true;
			if (this.zipTask) {
				this.zipTask.state = "error";
				this.zipTask.error = "Dibatalkan";
			}
		},
		downloadRows: async function (rows) {
			const files = rows.filter((row) => row.type === "file");
			if (!files.length) return;

			// Satu file: unduh langsung tanpa zip, tanpa panel transfer.
			if (files.length === 1) {
				try {
					const resp = await apiHandler.downloadFile(
						this.selectedBucket,
						files[0].key,
						{ downloadType: "objectUrl" },
					);
					this.saveBlob(new Blob([resp.data]), files[0].name);
					this.logActivity(files[0], "download");
				} catch (err) {
					this.q.notify({
						message: `Download failed: ${err.message || err}`,
						timeout: 4000,
						type: "negative",
					});
				}
				return;
			}

			this.startZipTask(
				"r2-drive-download.zip",
				files.length,
				files.reduce((sum, file) => sum + (file.sizeRaw || 0), 0),
			);

			try {
				const entries = {};
				let bytesDone = 0;
				for (const [i, file] of files.entries()) {
					if (this.zipCancelRequested) return;
					const resp = await apiHandler.downloadFile(
						this.selectedBucket,
						file.key,
						{ downloadType: "objectUrl" },
					);
					let name = file.name;
					// Hindari nama ganda di dalam zip.
					if (entries[name]) {
						name = `${i}-${name}`;
					}
					entries[name] = new Uint8Array(resp.data);
					bytesDone += file.sizeRaw || resp.data.byteLength || 0;
					this.updateZipTask(i + 1, bytesDone);
					this.logActivity(file, "download");
				}

				if (this.zipCancelRequested) return;
				const zipped = zipSync(entries);
				this.saveBlob(
					new Blob([zipped], { type: "application/zip" }),
					"r2-drive-download.zip",
				);

				this.updateZipTask(files.length, this.zipTask.bytesTotal);
				this.zipTask.percent = 100;
				this.zipTask.state = "done";
			} catch (err) {
				if (this.zipTask) {
					this.zipTask.state = "error";
					this.zipTask.error = err.message || String(err);
				}
			}
		},
		bulkDownload: function () {
			this.downloadRows(this.selectedRows);
		},
		downloadFolderZip: async function (row) {
			if (row.type !== "folder") return;

			try {
				const contents = await apiHandler.fetchFile(
					this.selectedBucket,
					row.key,
					"",
				);
				const files = contents.filter((f) => f.key && !f.key.endsWith("/"));
				if (!files.length) {
					this.q.notify({ message: "Folder is empty", timeout: 2500 });
					return;
				}

				this.startZipTask(
					`${row.name.replace(/\/$/, "")}.zip`,
					files.length,
					files.reduce((sum, file) => sum + (file.sizeRaw || 0), 0),
				);

				const entries = {};
				let bytesDone = 0;
				for (const [i, file] of files.entries()) {
					if (this.zipCancelRequested) return;
					const resp = await apiHandler.downloadFile(
						this.selectedBucket,
						file.key,
						{ downloadType: "objectUrl" },
					);
					// Simpan nama relatif terhadap folder.
					entries[file.key.replace(row.key, "")] = new Uint8Array(resp.data);
					bytesDone += file.sizeRaw || resp.data.byteLength || 0;
					this.updateZipTask(i + 1, bytesDone);
				}

				if (this.zipCancelRequested) return;
				const zipped = zipSync(entries);
				this.saveBlob(
					new Blob([zipped], { type: "application/zip" }),
					`${row.name.replace(/\/$/, "")}.zip`,
				);

				this.updateZipTask(files.length, this.zipTask.bytesTotal);
				this.zipTask.percent = 100;
				this.zipTask.state = "done";
				this.logActivity(row, "download");
			} catch (err) {
				if (this.zipTask) {
					this.zipTask.state = "error";
					this.zipTask.error = err.message || String(err);
				}
			}
		},
		bulkDelete: function () {
			// Alias untuk deletePermanent; dipakai dari toolbar lama.
			this.deletePermanent(this.selectedRows);
		},
		onKeydown: function (evt) {
			const tag = (evt.target?.tagName || "").toLowerCase();
			if (
				["input", "textarea", "select"].includes(tag) ||
				evt.target?.isContentEditable
			) {
				return;
			}

			if (evt.key === "Escape") {
				this.clearSelection();
				this.detailsOpen = false;
			} else if (evt.key === "?") {
				evt.preventDefault();
				this.shortcutsOpen = true;
			} else if (
				(evt.ctrlKey || evt.metaKey) &&
				evt.key.toLowerCase() === "a"
			) {
				evt.preventDefault();
				this.toggleSelectAll();
			} else if (
				(evt.ctrlKey || evt.metaKey) &&
				evt.key.toLowerCase() === "c" &&
				this.selectedRows.length
			) {
				evt.preventDefault();
				this.clipboard = { mode: "copy", rows: [...this.selectedRows] };
				this.q.notify({
					message: `${this.selectedRows.length} item(s) copied`,
					timeout: 1500,
				});
			} else if (
				(evt.ctrlKey || evt.metaKey) &&
				evt.key.toLowerCase() === "x" &&
				this.selectedRows.length &&
				!this.mainStore.apiReadonly
			) {
				evt.preventDefault();
				this.clipboard = { mode: "move", rows: [...this.selectedRows] };
				this.q.notify({
					message: `${this.selectedRows.length} item(s) cut`,
					timeout: 1500,
				});
			} else if (
				(evt.ctrlKey || evt.metaKey) &&
				evt.key.toLowerCase() === "v" &&
				this.clipboard &&
				!this.mainStore.apiReadonly
			) {
				evt.preventDefault();
				this.pasteClipboard();
			} else if (
				evt.key === "Delete" &&
				this.selectedKeys.length &&
				!this.mainStore.apiReadonly
			) {
				evt.preventDefault();
				if (this.isTrashView) {
					this.deletePermanent(this.selectedRows);
				} else {
					this.moveToTrash(this.selectedRows);
				}
			} else if (evt.key === "Enter" && this.selectedRows.length === 1) {
				this.openObject(this.selectedRows[0]);
			} else if (evt.key === " " && this.selectedRows.length === 1) {
				evt.preventDefault();
				this.openObject(this.selectedRows[0]);
			} else if (
				evt.key === "F2" &&
				this.selectedRows.length === 1 &&
				!this.isTrashView
			) {
				evt.preventDefault();
				this.startRename(this.selectedRows[0]);
			} else if (
				["ArrowDown", "ArrowUp"].includes(evt.key) &&
				this.rows.length
			) {
				evt.preventDefault();
				this.moveSelection(evt.key === "ArrowDown" ? 1 : -1);
			}
		},
		moveSelection: function (delta) {
			const keys = this.sortedRows.map((r) => r.key);
			if (!keys.length) return;
			let idx = this.selectedKeys.length
				? keys.indexOf(this.selectedKeys[0])
				: -1;
			idx = (idx + delta + keys.length) % keys.length;
			const row = this.sortedRows[idx];
			if (row) {
				this.selectedKeys = [row.key];
				this.lastClickedKey = row.key;
				this.scrollToRow(row.key);
			}
		},
		scrollToRow: function (key) {
			this.$nextTick(() => {
				const el = this.$el.querySelector(`[data-key="${key}"]`);
				el?.scrollIntoView?.({ block: "nearest" });
			});
		},
		startRename: function (row) {
			if (this.isTrashView || this.mainStore.apiReadonly) return;
			if (row.type === "folder") {
				// Rename folder inline hanya memindah objek penanda, bukan isinya.
				this.q.notify({
					message: "Inline rename hanya untuk file; folder lewat menu Rename.",
					timeout: 3000,
					type: "warning",
				});
				return;
			}
			this.renamingKey = row.key;
			this.renameInput = row.name;
			this.$nextTick(() => {
				const el = this.$refs.renameInputEl?.[0];
				if (el) {
					el.focus();
					el.select();
				}
			});
		},
		cancelRename: function () {
			this.renamingKey = null;
			this.renameInput = "";
		},
		commitRename: async function () {
			const key = this.renamingKey;
			const newName = this.renameInput.trim();
			this.renamingKey = null;
			this.renameInput = "";
			if (!key || !newName) return;

			const row = this.rows.find((r) => r.key === key);
			if (!row || newName === row.name) return;

			try {
				const newKey = row.key
					.split("/")
					.slice(0, -1)
					.concat(newName)
					.join("/");
				await apiHandler.renameObject(this.selectedBucket, row.key, newKey);
				const obj = await apiHandler
					.headFile(this.selectedBucket, row.key)
					.catch(() => null);
				await apiHandler.updateMetadata(
					this.selectedBucket,
					newKey,
					obj?.customMetadata || {},
					obj?.httpMetadata || {},
				);
				this.logActivity({ ...row, key: newKey, name: newName }, "rename");
				this.q.notify({ message: "Renamed", timeout: 2000, type: "positive" });
				this.$bus.emit("fetchFiles");
			} catch (err) {
				this.q.notify({
					message: `Rename failed: ${err.message || err}`,
					timeout: 4000,
					type: "negative",
				});
			}
		},
		emptyTrash: function () {
			if (!this.rows.length) return;
			this.q
				.dialog({
					title: "Empty Trash?",
					message: "This will permanently delete everything in Trash.",
					cancel: true,
					persistent: true,
					ok: { label: "Empty Trash", color: "negative", flat: false },
				})
				.onOk(async () => {
					const notif = this.q.notify({
						group: false,
						spinner: true,
						message: "Emptying Trash...",
						caption: "0%",
						timeout: 0,
					});
					try {
						for (const [i, row] of this.rows.entries()) {
							await apiHandler.deleteObject(row.key, this.selectedBucket);
							notif({
								caption: `${Math.round(((i + 1) * 100) / this.rows.length)}%`,
							});
						}
						notif({
							icon: "done",
							spinner: false,
							caption: "100%",
							message: "Trash emptied",
							timeout: 2500,
						});
						this.$bus.emit("fetchFiles");
						this.clearSelection();
					} catch (err) {
						notif({
							icon: "error",
							spinner: false,
							message: `Failed: ${err.message || err}`,
							timeout: 4000,
						});
					}
				});
		},
		breadcrumbsClick: function (obj) {
			this.$router.push({
				name: "files-folder",
				params: { bucket: this.selectedBucket, folder: encode(obj.path) },
			});
		},
		openObject: function (row) {
			if (row.type === "folder") {
				this.$router.push({
					name: "files-folder",
					params: { bucket: this.selectedBucket, folder: encode(row.key) },
				});
			} else {
				this.$refs.preview.openFile(row, this.sortedRows);
			}
		},
		// --- Fitur ala Drive: star, trash, restore, move ---
		setStarred: async function (rows, starred) {
			const list = Array.isArray(rows) ? rows : [rows];
			if (!list.length) return;

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: starred ? "Adding to Starred..." : "Removing from Starred...",
				timeout: 0,
			});

			try {
				for (const row of list) {
					const obj = await apiHandler.headFile(this.selectedBucket, row.key);
					if (!obj) continue;
					const meta = parseDriveMeta(obj);
					meta.star = Boolean(starred);
					await apiHandler.updateMetadata(
						this.selectedBucket,
						row.key,
						{
							...(obj.customMetadata || {}),
							[DRIVE_META_KEY]: encodeDriveMeta(meta),
						},
						obj.httpMetadata || {},
					);
					this.logActivity(row, starred ? "star" : "unstar");
				}
				notif({
					icon: "done",
					spinner: false,
					message: starred ? "Starred" : "Removed from Starred",
					timeout: 2500,
				});
				this.$bus.emit("fetchFiles");
				if (this.driveView === "starred" && !starred) {
					this.clearSelection();
				}
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Failed to update star: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		toggleStar: function (row) {
			this.setStarred(row, !isStarred(row));
		},
		moveToTrash: async function (rows) {
			const list = Array.isArray(rows) ? rows : [rows];
			if (!list.length || this.mainStore.apiReadonly) return;

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: "Moving to Trash...",
				caption: "0%",
				timeout: 0,
			});

			try {
				const stamp = Date.now();
				const undoEntries = [];
				for (const [i, row] of list.entries()) {
					// Simpan metadata trash lalu pindahkan key ke prefix trash.
					const obj = await apiHandler.headFile(this.selectedBucket, row.key);
					if (!obj) continue;
					const meta = parseDriveMeta(obj);
					meta.trash = { name: row.name, at: new Date(stamp).toISOString() };
					const trashedKey = `${TRASH_PREFIX}${stamp}/${row.key}`;

					// tulis objek baru dengan metadata, lalu hapus yang lama
					await apiHandler.renameObject(
						this.selectedBucket,
						row.key,
						trashedKey,
					);
					// renameObject memakai put tanpa customMetadata; set metadata sesudahnya.
					await apiHandler.updateMetadata(
						this.selectedBucket,
						trashedKey,
						{
							...(obj.customMetadata || {}),
							[DRIVE_META_KEY]: encodeDriveMeta(meta),
						},
						obj.httpMetadata || {},
					);
					undoEntries.push({ oldKey: row.key, trashedKey });
					this.logActivity(row, "trash");
					notif({ caption: `${Math.round(((i + 1) * 100) / list.length)}%` });
				}

				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: "Moved to Trash",
					timeout: 2500,
				});
				this.offerUndo("trash", undoEntries);
				this.$bus.emit("fetchFiles");
				this.clearSelection();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Failed to move to Trash: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		restoreFromTrash: async function (rows) {
			const list = Array.isArray(rows) ? rows : [rows];
			if (!list.length) return;

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: "Restoring...",
				caption: "0%",
				timeout: 0,
			});

			try {
				for (const [i, row] of list.entries()) {
					const obj = await apiHandler.headFile(this.selectedBucket, row.key);
					if (!obj) continue;
					const meta = parseDriveMeta(obj);
					const originalKey =
						meta.trash?.key ||
						row.key.replace(TRASH_PREFIX, "").replace(/^\d+\//, "");
					meta.trash = null;
					await apiHandler.renameObject(
						this.selectedBucket,
						row.key,
						originalKey,
					);
					await apiHandler.updateMetadata(
						this.selectedBucket,
						originalKey,
						{
							...(obj.customMetadata || {}),
							[DRIVE_META_KEY]: encodeDriveMeta(meta),
						},
						obj.httpMetadata || {},
					);
					this.logActivity({ ...row, key: originalKey }, "restore");
					notif({ caption: `${Math.round(((i + 1) * 100) / list.length)}%` });
				}

				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: "Restored",
					timeout: 2500,
				});
				this.$bus.emit("fetchFiles");
				this.clearSelection();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Failed to restore: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		deletePermanent: function (rows) {
			const list = Array.isArray(rows) ? rows : [rows];
			if (!list.length) return;

			this.q
				.dialog({
					title: "Delete forever?",
					message: `Permanently delete ${list.length} item(s) from Trash? This cannot be undone.`,
					cancel: true,
					persistent: true,
					ok: { label: "Delete forever", color: "negative", flat: false },
				})
				.onOk(async () => {
					const notif = this.q.notify({
						group: false,
						spinner: true,
						message: "Deleting...",
						caption: "0%",
						timeout: 0,
					});
					try {
						for (const [i, row] of list.entries()) {
							await apiHandler.deleteObject(row.key, this.selectedBucket);
							notif({
								caption: `${Math.round(((i + 1) * 100) / list.length)}%`,
							});
						}
						notif({
							icon: "done",
							spinner: false,
							caption: "100%",
							message: "Deleted",
							timeout: 2500,
						});
						this.$bus.emit("fetchFiles");
						this.clearSelection();
					} catch (err) {
						notif({
							icon: "error",
							spinner: false,
							message: `Delete failed: ${err.message || err}`,
							timeout: 4000,
						});
					}
				});
		},
		moveToFolder: function (rows) {
			const list = Array.isArray(rows) ? rows : [rows];
			if (!list.length) return;
			this.moveTargetRows = list;
			this.moveDialogOpen = true;
		},
		onMoveConfirmed: async function (destPrefix, mode) {
			const rows = [...this.moveTargetRows];
			this.moveTargetRows = [];
			if (destPrefix === null || !rows.length) return;

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: mode === "copy" ? "Copying..." : "Moving...",
				caption: "0%",
				timeout: 0,
			});

			try {
				// Catat pasangan key lama->baru untuk undo move.
				const undoEntries = [];
				for (const [i, row] of rows.entries()) {
					if (mode === "copy") {
						await this.copyItemRecursive(row, destPrefix);
					} else {
						const newKey = await this.moveItemRecursive(row, destPrefix);
						if (newKey) {
							this.logActivity(row, "move");
							if (row.type === "file") {
								undoEntries.push({ oldKey: row.key, newKey });
							}
						}
					}
					notif({ caption: `${Math.round(((i + 1) * 100) / rows.length)}%` });
				}

				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: mode === "copy" ? "Copied" : "Moved",
					timeout: 2500,
				});

				if (mode === "move" && undoEntries.length) {
					this.offerUndo("move", undoEntries);
				}

				this.$bus.emit("fetchFiles");
				this.clearSelection();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `${mode === "copy" ? "Copy" : "Move"} failed: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		// Pindahkan item (file atau folder) ke prefix tujuan. Folder dipindah
		// rekursif: seluruh isi dipindah dulu, penanda folder lama dihapus terakhir.
		moveItemRecursive: async function (row, destPrefix) {
			if (row.type === "file") {
				const newKey = `${destPrefix}${row.name}`;
				if (newKey === row.key) return newKey;
				const obj = await apiHandler.headFile(this.selectedBucket, row.key);
				await apiHandler.renameObject(this.selectedBucket, row.key, newKey);
				if (obj) {
					await apiHandler.updateMetadata(
						this.selectedBucket,
						newKey,
						obj.customMetadata || {},
						obj.httpMetadata || {},
					);
				}
				return newKey;
			}

			const folderKey = row.key.endsWith("/") ? row.key : `${row.key}/`;
			const baseName = folderKey.replace(/\/$/, "").split("/").pop();
			const destFolderKey = `${destPrefix}${baseName}/`;

			if (destFolderKey === folderKey) return destFolderKey;
			// Jangan izinkan folder dipindah ke dalam dirinya sendiri.
			if (destFolderKey.startsWith(folderKey)) {
				this.q.notify({
					message: "Cannot move a folder into itself",
					timeout: 3000,
					type: "warning",
				});
				return null;
			}

			await apiHandler.createFolder(destFolderKey, this.selectedBucket);
			const contents = await apiHandler.fetchFile(
				this.selectedBucket,
				folderKey,
				"",
			);
			for (const inner of contents) {
				if (!inner.key || inner.key.endsWith("/")) continue;
				const rel = inner.key.slice(folderKey.length);
				await apiHandler.renameObject(
					this.selectedBucket,
					inner.key,
					`${destFolderKey}${rel}`,
				);
			}
			// Hapus penanda folder lama setelah semua isi pindah.
			await apiHandler
				.deleteObject(folderKey, this.selectedBucket)
				.catch(() => null);
			return destFolderKey;
		},
		// Nama unik untuk hasil copy ("(copy)", "(copy 2)", ...), mirip Drive.
		uniqueCopyName: (baseName, isFolder, existing) => {
			const has = (name) => existing.has(isFolder ? `${name}/` : name);
			if (!has(baseName)) {
				existing.add(isFolder ? `${baseName}/` : baseName);
				return baseName;
			}

			const dot = isFolder ? -1 : baseName.lastIndexOf(".");
			const stem = dot > 0 ? baseName.slice(0, dot) : baseName;
			const ext = dot > 0 ? baseName.slice(dot) : "";

			let i = 1;
			while (i < 1000) {
				const suffix = i === 1 ? " (copy)" : ` (copy ${i})`;
				const candidate = `${stem}${suffix}${ext}`;
				if (!has(candidate)) {
					existing.add(isFolder ? `${candidate}/` : candidate);
					return candidate;
				}
				i++;
			}
			return `${stem} (copy)${ext}`;
		},
		pasteClipboard: async function () {
			const clip = this.clipboard;
			if (!clip || !clip.rows.length) return;
			const dest = this.selectedFolder || "";

			// Daftar nama di folder tujuan supaya copy tidak menimpa file.
			let existing = new Set();
			if (clip.mode === "copy") {
				try {
					const listed = await apiHandler.fetchFile(
						this.selectedBucket,
						dest,
						"/",
					);
					existing = new Set(listed.map((row) => row.name));
				} catch (err) {
					console.warn("Paste: gagal membaca folder tujuan:", err);
				}
			}

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: clip.mode === "copy" ? "Copying..." : "Moving...",
				caption: "0%",
				timeout: 0,
			});

			const undoEntries = [];
			try {
				for (const [i, row] of clip.rows.entries()) {
					if (clip.mode === "copy") {
						const isFolder = row.type === "folder";
						const base = isFolder
							? row.key.replace(/\/$/, "").split("/").pop()
							: row.name;
						const name = this.uniqueCopyName(base, isFolder, existing);
						await this.copyItemRecursive(row, dest, name);
					} else {
						const newKey = await this.moveItemRecursive(row, dest);
						if (newKey && row.type === "file") {
							undoEntries.push({ oldKey: row.key, newKey });
						}
					}
					notif({
						caption: `${Math.round(((i + 1) * 100) / clip.rows.length)}%`,
					});
				}

				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: clip.mode === "copy" ? "Copied" : "Moved",
					timeout: 2500,
				});
				if (clip.mode === "move" && undoEntries.length) {
					this.offerUndo("move", undoEntries);
				}
				this.clipboard = null;
				this.$bus.emit("fetchFiles");
				this.clearSelection();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Paste failed: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		// Copy item (file atau folder) ke prefix tujuan; folder disalin rekursif.
		// nameOverride dipakai saat paste agar tidak menimpa item bernama sama.
		copyItemRecursive: async function (row, destPrefix, nameOverride = null) {
			if (row.type === "file") {
				const newKey = `${destPrefix}${nameOverride || row.name}`;
				await apiHandler.copyObject(this.selectedBucket, row.key, newKey);
				return newKey;
			}

			const folderKey = row.key.replace(/\/$/, "");
			const baseName = nameOverride || folderKey.split("/").pop();
			const destFolderKey = `${destPrefix}${baseName}/`;
			await apiHandler.createFolder(destFolderKey, this.selectedBucket);

			const contents = await apiHandler.fetchFile(
				this.selectedBucket,
				row.key,
				"",
			);
			for (const inner of contents) {
				if (!inner.key || inner.key.endsWith("/")) continue;
				const rel = inner.key.replace(row.key, "");
				await apiHandler.copyObject(
					this.selectedBucket,
					inner.key,
					`${destFolderKey}${rel}`,
				);
			}
			return destFolderKey;
		},
		// Undo untuk move/trash: kembalikan key lama.
		async undoEntries(entries) {
			for (const entry of entries) {
				if (entry.trashedKey) {
					// Kembalikan ke key asal, lalu bersihkan metadata trash.
					const obj = await apiHandler
						.headFile(this.selectedBucket, entry.trashedKey)
						.catch(() => null);
					await apiHandler.renameObject(
						this.selectedBucket,
						entry.trashedKey,
						entry.oldKey,
					);
					if (obj) {
						const meta = parseDriveMeta(obj);
						delete meta.trash;
						await apiHandler.updateMetadata(
							this.selectedBucket,
							entry.oldKey,
							{
								...(obj.customMetadata || {}),
								[DRIVE_META_KEY]: encodeDriveMeta(meta),
							},
							obj.httpMetadata || {},
						);
					}
				} else if (entry.newKey) {
					await apiHandler.renameObject(
						this.selectedBucket,
						entry.newKey,
						entry.oldKey,
					);
				}
			}
		},
		offerUndo: function (kind, entries) {
			this.q.notify({
				group: false,
				message: kind === "trash" ? "Moved to Trash" : "Moved",
				timeout: 6000,
				type: "positive",
				actions: [
					{
						label: "Undo",
						color: "primary",
						handler: async () => {
							await this.undoEntries(entries);
							this.$bus.emit("fetchFiles");
						},
					},
				],
			});
		},
		onMoveDrop: async function (evt) {
			// Drag & drop pindah file: pakai seleksi aktif, atau baris yang di-drag.
			const targetPrefix = this.selectedFolder || "";
			const rows = this.selectedRows.length ? [...this.selectedRows] : [];
			if (!rows.length) {
				this.q.notify({
					message: "Select items first, then drop to move them",
					timeout: 3000,
					type: "warning",
				});
				return;
			}

			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: "Moving...",
				caption: "0%",
				timeout: 0,
			});

			try {
				for (const [i, row] of rows.entries()) {
					const newKey = await this.moveItemRecursive(row, targetPrefix);
					if (newKey) {
						this.logActivity(row, "move");
					}
					notif({ caption: `${Math.round(((i + 1) * 100) / rows.length)}%` });
				}
				notif({
					icon: "done",
					spinner: false,
					caption: "100%",
					message: "Moved",
					timeout: 2500,
				});
				this.$bus.emit("fetchFiles");
				this.clearSelection();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Move failed: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		applySearch: function (query) {
			this.searchQuery = query || "";
			this.resetAndFetchFiles();
		},
		resetAndFetchFiles: async function () {
			this.rows = [];
			this.cursor = null;
			this.hasMore = true;
			await this.fetchFiles();
		},
		handleSearch: function () {
			this.resetAndFetchFiles();
		},
		clearSearch: function () {
			this.searchQuery = "";
			this.resetAndFetchFiles();
		},
		fetchFiles: async function () {
			if (this.loading || this.loadingMore || !this.hasMore) {
				return;
			}

			// Saat benar-benar offline, langsung pakai listing tersimpan tanpa
			// menunggu request jaringan gagal.
			if (
				!navigator.onLine &&
				this.driveView === "files" &&
				!this.searchQuery
			) {
				const cached = this.readCachedListing();
				if (cached) {
					this.rows = cached;
					this.hasMore = false;
					this.refreshCachedKeys();
					this.q.notify({
						message: "Offline - showing the last saved listing",
						timeout: 3000,
						color: "warning",
					});
					return;
				}
			}

			this.loading = true;

			try {
				let result;
				if (this.driveView === "starred") {
					// List semua object lalu saring yang ber-metadata star.
					result = await this.fetchStarred();
				} else if (this.driveView === "recent") {
					result = await this.fetchRecent();
				} else if (this.driveView === "trash") {
					result = await this.fetchTrash();
				} else if (this.searchQuery) {
					// Drive mencari di seluruh drive, bukan hanya folder aktif.
					result = await this.fetchSearchResults();
				} else {
					result = await apiHandler.fetchFilePage(
						this.selectedBucket,
						this.searchPrefix,
						"/",
						this.cursor,
						this.selectedFolder,
					);
					// Key internal (.r2-explorer, __trash__) tidak ditampilkan di drive.
					result = {
						...result,
						files: result.files.filter((row) => !isHiddenDriveKey(row.key)),
					};
					// Hitung total storage bucket (semua object, tanpa delimiter).
					this.computeStorage();
				}

				this.rows = result.files;
				this.cursor = result.cursor;
				this.hasMore = result.truncated;
				this.cacheListing(this.rows);
			} catch (err) {
				// Offline atau server mati: tampilkan daftar terakhir yang tersimpan.
				const cached = this.readCachedListing();
				if (cached) {
					this.rows = cached;
					this.hasMore = false;
					this.q.notify({
						message: "Offline - showing the last saved listing",
						timeout: 3000,
						color: "warning",
					});
				} else {
					this.q.notify({
						message: `Failed to load files: ${err.message || err}`,
						timeout: 4000,
						type: "negative",
					});
				}
			} finally {
				// Seleksi dipertahankan selama item masih ada (mis. setelah star).
				this.selectedKeys = this.selectedKeys.filter((key) =>
					this.rows.some((row) => row.key === key),
				);
				this.refreshCachedKeys();
				this.loading = false;
			}
		},
		listingCacheKey: function () {
			return `r2drive:last-listing:${this.selectedBucket}:${this.selectedFolder}`;
		},
		cacheListing: function (rows) {
			if (this.searchQuery || this.driveView !== "files") return;
			try {
				localStorage.setItem(
					this.listingCacheKey(),
					JSON.stringify(rows.slice(0, 200)),
				);
			} catch (e) {
				// localStorage penuh/diblokir; offline listing tidak tersedia.
			}
		},
		readCachedListing: function () {
			try {
				const raw = localStorage.getItem(this.listingCacheKey());
				return raw ? JSON.parse(raw) : null;
			} catch (e) {
				return null;
			}
		},
		refreshCachedKeys: async function () {
			try {
				this.cachedKeys = await listCachedFiles(this.selectedBucket);
			} catch (err) {
				this.cachedKeys = [];
			}
		},
		isCached: function (row) {
			return this.cachedKeys.includes(row.key);
		},
		makeAvailableOffline: async function (row) {
			const notif = this.q.notify({
				group: false,
				spinner: true,
				message: "Saving for offline...",
				timeout: 0,
			});
			try {
				const resp = await apiHandler.downloadFile(
					this.selectedBucket,
					row.key,
					{ downloadType: "objectUrl" },
				);
				const saved = await cacheFile(this.selectedBucket, row.key, resp.data);
				notif({
					icon: saved ? "done" : "error",
					spinner: false,
					message: saved
						? "Available offline"
						: "Offline storage not supported",
					timeout: 2500,
				});
				await this.refreshCachedKeys();
			} catch (err) {
				notif({
					icon: "error",
					spinner: false,
					message: `Offline save failed: ${err.message || err}`,
					timeout: 4000,
				});
			}
		},
		removeOffline: async function (row) {
			await removeCachedFile(this.selectedBucket, row.key);
			await this.refreshCachedKeys();
			this.q.notify({ message: "Removed from offline", timeout: 2000 });
		},
		saveSelectedOffline: async function () {
			const files = this.selectedRows.filter((row) => row.type === "file");
			for (const file of files) {
				await this.makeAvailableOffline(file);
			}
		},
		computeStorage: async function () {
			if (this.mainStore.storageLoaded || !this.selectedBucket) return;
			try {
				let cursor = null;
				let truncated = true;
				let total = 0;
				while (truncated) {
					const response = await apiHandler.listObjects(
						this.selectedBucket,
						"",
						"",
						cursor,
					);
					const objects = response?.data?.objects || [];
					total += objects.reduce((sum, obj) => sum + (obj.size || 0), 0);
					truncated = Boolean(response?.data?.truncated);
					cursor = response?.data?.cursor ?? null;
					if (truncated && !cursor) break;
				}
				this.mainStore.setStorageInfo(total, true);
			} catch (err) {
				// Gagal menghitung storage tidak boleh menghentikan listing.
				console.warn("Storage computation failed:", err);
			}
		},
		fetchSearchResults: async function () {
			const all = await apiHandler.fetchFile(this.selectedBucket, "", "");
			const q = this.searchQuery.toLowerCase();
			const files = all
				.filter((row) => !isHiddenDriveKey(row.key))
				.filter((row) => row.name.toLowerCase().includes(q))
				.slice(0, 500);
			return { files, truncated: false, cursor: null };
		},
		fetchStarred: async function () {
			const all = await apiHandler.fetchFile(
				this.selectedBucket,
				this.searchPrefix,
				"",
			);
			const files = all
				.filter((row) => isStarred(row) && !isTrashed(row))
				.filter((row) => !isHiddenDriveKey(row.key))
				.filter(
					(row) =>
						!this.searchQuery ||
						row.name.toLowerCase().includes(this.searchQuery.toLowerCase()),
				)
				.map((row) => ({
					...row,
					lastModified: row.lastModified || "--",
				}));
			return { files, truncated: false, cursor: null };
		},
		fetchRecent: async function () {
			const all = await apiHandler.fetchFile(
				this.selectedBucket,
				this.searchPrefix,
				"",
			);
			const files = all
				.filter((row) => !isTrashed(row))
				.filter((row) => !isHiddenDriveKey(row.key))
				.filter(
					(row) =>
						!this.searchQuery ||
						row.name.toLowerCase().includes(this.searchQuery.toLowerCase()),
				)
				.sort((a, b) => b.timestamp - a.timestamp)
				.slice(0, 200);
			return { files, truncated: false, cursor: null };
		},
		fetchTrash: async function () {
			// Object di trash disimpan di prefix khusus, jadi cukup list prefix itu.
			const response = await apiHandler.listObjects(
				this.selectedBucket,
				TRASH_PREFIX,
				"",
				this.cursor,
			);
			const files = (response.data.objects || [])
				.filter((obj) => !obj.key.endsWith("/"))
				.map((obj) => {
					const meta = parseDriveMeta(obj);
					return {
						...obj,
						name:
							meta.trash?.name ||
							obj.key.replace(TRASH_PREFIX, "").split("/").pop(),
						hash: encode(obj.key),
						nameHash: encode(obj.key.replace(TRASH_PREFIX, "")),
						lastModified: meta.trash?.at
							? new Date(meta.trash.at).toLocaleDateString()
							: "--",
						timestamp: meta.trash?.at ? new Date(meta.trash.at).getTime() : 0,
						size: obj.size ? bytesToSize(obj.size) : "--",
						sizeRaw: obj.size || 0,
						type: "file",
					};
				});
			const filtered = files.filter(
				(row) =>
					!this.searchQuery ||
					row.name.toLowerCase().includes(this.searchQuery.toLowerCase()),
			);
			return {
				files: filtered,
				truncated: response.data.truncated,
				cursor: response.data.cursor,
			};
		},
		loadMoreFiles: async function () {
			if (this.loadingMore || !this.hasMore || this.loading) {
				return;
			}

			this.loadingMore = true;

			let result;
			if (this.driveView !== "files") {
				// View Starred/Recent/Trash sudah memuat semua item (non-paginated);
				// panggil ulang fetcher view dengan cursor null untuk halaman penuh.
				result = await this.fetchViewFiles();
			} else {
				result = await apiHandler.fetchFilePage(
					this.selectedBucket,
					this.searchPrefix,
					"/",
					this.cursor,
					this.selectedFolder,
				);
				result = {
					...result,
					files: result.files.filter((row) => !isHiddenDriveKey(row.key)),
				};
			}

			this.rows = [...this.rows, ...result.files];
			this.cursor = result.cursor;
			this.hasMore = result.truncated;
			this.loadingMore = false;
		},
		fetchViewFiles: async function () {
			if (this.driveView === "starred") {
				return this.fetchStarred();
			}
			if (this.driveView === "recent") {
				return this.fetchRecent();
			}
			return this.fetchTrash();
		},
		handleScroll: function (event) {
			const container = this.$refs.pageContainer;
			if (!container || this.loadingMore || !this.hasMore) {
				return;
			}

			const scrollTop = container.scrollTop;
			const scrollHeight = container.scrollHeight;
			const clientHeight = container.clientHeight;

			// Load more when user is within 200px of the bottom
			if (scrollTop + clientHeight >= scrollHeight - 200) {
				this.loadMoreFiles();
			}
		},
		openPreviewFromKey: async function () {
			let key = `${decode(this.$route.params.file)}`;
			if (this.selectedFolder && this.selectedFolder !== ROOT_FOLDER) {
				key = `${this.selectedFolder}${decode(this.$route.params.file)}`;
			}

			const file = await apiHandler.headFile(this.selectedBucket, key);
			this.$refs.preview.openFile(file);
		},
	},
	created() {
		try {
			const savedView = localStorage.getItem("r2drive:view");
			if (savedView === "list" || savedView === "grid") {
				this.viewMode = savedView;
			}
		} catch (e) {
			// localStorage tidak tersedia; pakai default list.
		}
		this.resetAndFetchFiles();
	},
	mounted() {
		this.$bus.on("fetchFiles", this.resetAndFetchFiles);
		this.$bus.on("drive:search", this.applySearch);
		this.$bus.on("r2drive:view", this.applyViewMode);
		this.$bus.on("r2drive:activity", this.refreshActivity);
		document.addEventListener("keydown", this.onKeydown);

		if (this.$route.params.file) {
			this.openPreviewFromKey();
		}
	},
	beforeUnmount() {
		this.$bus.off("fetchFiles");
		this.$bus.off("drive:search");
		this.$bus.off("r2drive:view");
		this.$bus.off("r2drive:activity");
		document.removeEventListener("keydown", this.onKeydown);
	},
	setup() {
		return {
			mainStore: useMainStore(),
			q: useQuasar(),
		};
	},
});
</script>

<style scoped>
.drive-files-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 64px);
}

.drive-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.drive-scroll {
  flex: 1;
  overflow-y: auto;
}

.drive-content {
  padding: 0 0 40px;
}

.drive-page-header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 12px 0 16px;
}

.drive-current-folder {
  font-size: 19px;
  line-height: 26px;
  font-weight: 600;
  color: var(--drive-text);
  letter-spacing: -0.3px;
  min-width: 0;
}

.drive-toolbar {
  display: flex;
  align-items: center;
  gap: 2px;
}

/* Toggle list/grid berbentuk segmented control ala shadcn. */
.drive-view-toggle {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  margin: 0 2px;
  padding: 2px;
  border: 1px solid var(--drive-border-soft);
  border-radius: 9px;
  background: var(--drive-muted-bg);
}

.drive-view-toggle .drive-view-btn {
  width: 28px;
  height: 26px;
  min-height: 26px;
  border-radius: 6px;
  color: var(--drive-text-muted);
}

.drive-toolbar-active {
  background: var(--drive-surface);
  color: var(--drive-text);
  box-shadow: 0 1px 2px rgba(9, 9, 11, 0.12);
}

.drive-toolbar-selection {
  padding: 0 4px;
  border-radius: var(--drive-radius-sm);
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
}

.drive-selected-count {
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.drive-search-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 320px;
  margin: 0 16px 8px;
  padding: 4px 4px 4px 12px;
  border-radius: var(--drive-radius-pill);
  background: var(--drive-hover);
  color: var(--drive-text-secondary);
  font-size: 13px;
}

.drive-list-head {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  height: 34px;
  margin: 0 8px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--drive-border-soft);
  background: var(--drive-surface);
  color: var(--drive-text-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.drive-head-name {
  gap: 4px;
}

.drive-sortable {
  cursor: pointer;
  user-select: none;
}

.drive-sortable:hover {
  color: var(--drive-text);
}

.drive-row {
  position: relative;
  display: flex;
  align-items: center;
  height: 44px;
  margin: 1px 8px;
  padding: 0 8px 0 12px;
  border-radius: var(--drive-radius-sm);
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--drive-dur) var(--drive-ease),
    box-shadow var(--drive-dur) var(--drive-ease);
}

.drive-row:hover {
  background: var(--drive-hover);
}

.drive-row-selected,
.drive-row-selected:hover {
  background: var(--drive-accent-weak);
}

.drive-row-skeleton {
  cursor: default;
}

.drive-row-skeleton:hover {
  background: transparent;
}

.drive-col {
  display: flex;
  align-items: center;
  padding: 0 8px;
  min-width: 0;
}

.drive-col-name {
  flex: 1 1 auto;
  font-size: 14px;
  color: var(--drive-text);
}

.drive-col-lastModified {
  width: 160px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--drive-text-secondary);
}

.drive-col-owner {
  width: 120px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--drive-text-secondary);
}

.drive-col-size {
  width: 100px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--drive-text-secondary);
}

.drive-col-options {
  width: 48px;
  flex-shrink: 0;
  justify-content: center;
}

/* Checkbox memesan ruang tetap (visibility) supaya ikon/thumbnail tidak hilang
   dan nama file tidak bergeser saat kursor masuk. */
.drive-check-wrap {
  display: flex;
  align-items: center;
  margin-right: 4px;
  visibility: hidden;
}

.drive-row:hover .drive-check-wrap,
.drive-row-selected .drive-check-wrap {
  visibility: visible;
}

.drive-row-thumb {
  width: 24px;
  height: 24px;
  margin-right: 12px;
  border-radius: 4px;
}

.drive-offline-pin {
  margin-left: 6px;
  color: var(--drive-accent);
  cursor: pointer;
}

.drive-row-name {
  flex: 1;
  min-width: 0;
}

.drive-row-star {
  color: var(--drive-text-secondary);
  opacity: 0;
  transition: opacity 100ms ease;
}

.drive-row-star-active {
  color: #f4b400;
  opacity: 1;
}

.drive-row:hover .drive-row-star,
.drive-row-selected .drive-row-star {
  opacity: 1;
}

.drive-rename-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--drive-accent);
  border-radius: 6px;
  outline: none;
  background: var(--drive-surface);
  box-shadow: 0 0 0 3px var(--drive-ring);
  font-family: var(--drive-font);
  font-size: 13.5px;
  color: var(--drive-text);
}

.drive-row-kebab {
  color: var(--drive-text-secondary);
  opacity: 0;
  transition:
    opacity var(--drive-dur) var(--drive-ease),
    background-color var(--drive-dur) var(--drive-ease);
}

.drive-row:hover .drive-row-kebab,
.drive-row-selected .drive-row-kebab,
.drive-row-kebab:focus {
  opacity: 1;
}

.drive-menu-active {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
}

.drive-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
  padding: 8px 24px;
  align-items: start;
}

.drive-grid-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  border-radius: var(--drive-radius-card);
  cursor: pointer;
  user-select: none;
}

.drive-grid-thumb {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  border-radius: var(--drive-radius-card);
  border: 1px solid var(--drive-border-soft);
  background: var(--drive-grid-thumb);
  overflow: hidden;
  transition:
    background-color var(--drive-dur) var(--drive-ease),
    border-color var(--drive-dur) var(--drive-ease),
    box-shadow var(--drive-dur) var(--drive-ease),
    transform var(--drive-dur) var(--drive-ease);
}

.drive-grid-card:hover .drive-grid-thumb {
  background: var(--drive-grid-thumb-hover);
  border-color: var(--drive-border-strong);
  box-shadow: var(--drive-elev-2);
  transform: translateY(-1px);
}

.drive-grid-card-selected .drive-grid-thumb {
  background: var(--drive-accent-weak);
}

.drive-grid-thumb-inner {
  width: 100%;
  height: 100%;
}

.drive-grid-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
  min-width: 0;
}

.drive-grid-meta-icon {
  flex-shrink: 0;
}

.drive-grid-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  color: var(--drive-text);
}

.drive-grid-star {
  position: absolute;
  top: 6px;
  right: 34px;
  color: var(--drive-text-secondary);
  background: var(--drive-kebab-bg);
  opacity: 0;
}

.drive-grid-star-active {
  color: #f4b400;
  opacity: 1;
}

.drive-grid-card:hover .drive-grid-star,
.drive-grid-card-selected .drive-grid-star {
  opacity: 1;
}

.drive-grid-kebab {
  position: absolute;
  top: 6px;
  right: 6px;
  color: var(--drive-text-secondary);
  background: var(--drive-kebab-bg);
  opacity: 0;
}

.drive-grid-check {
  position: absolute;
  top: 6px;
  left: 6px;
  opacity: 0;
}

.drive-grid-card:hover .drive-grid-kebab,
.drive-grid-card:hover .drive-grid-check,
.drive-grid-card-selected .drive-grid-check {
  opacity: 1;
}

.drive-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 64px 24px;
  color: var(--drive-text-muted);
  text-align: center;
}

.drive-empty-title {
  font-size: 18px;
  font-weight: 500;
  color: var(--drive-text-secondary);
}

.drive-empty-sub {
  font-size: 14px;
}

.drive-empty-btn {
  margin-top: 12px;
  padding: 0 16px;
  height: 36px;
  border-radius: var(--drive-radius-sm);
  background: var(--drive-accent-fill);
  color: var(--drive-on-accent-fill);
  font-size: 13px;
  font-weight: 500;
}

.drive-loading-more {
  display: flex;
  justify-content: center;
  padding: 16px;
}

.drive-end {
  padding: 16px;
  text-align: center;
  font-size: 13px;
  color: var(--drive-text-muted);
}

.drive-shortcuts-card {
  width: 420px;
}

.drive-shortcuts-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.drive-shortcut-row {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 14px;
  color: var(--drive-text);
}

.drive-kbd {
  min-width: 110px;
  padding: 3px 8px;
  border: 1px solid var(--drive-border);
  border-radius: 6px;
  background: var(--drive-hover);
  color: var(--drive-text-secondary);
  font-family: var(--drive-font);
  font-size: 12px;
  text-align: center;
}

.drive-details {
  width: 320px;
  flex-shrink: 0;
  border-left: 1px solid var(--drive-border);
  overflow-y: auto;
  animation: drive-details-in 140ms ease;
}

@keyframes drive-details-in {
  from {
    opacity: 0;
    transform: translateX(8px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.drive-details-head {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 8px 0 16px;
  font-size: 16px;
  font-weight: 500;
  color: var(--drive-text);
}

.drive-details-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 16px 24px 8px;
  text-align: center;
}

.drive-details-thumb {
  width: 56px;
  height: 56px;
  border-radius: 8px;
}

.drive-details-name {
  font-size: 16px;
  font-weight: 500;
  color: var(--drive-text);
  word-break: break-word;
}

.drive-details-type {
  font-size: 13px;
  color: var(--drive-text-muted);
}

.drive-details-tabs {
  display: flex;
  gap: 4px;
  padding: 0 16px 8px;
}

.drive-details-tab {
  padding: 6px 12px;
  border-radius: var(--drive-radius-pill);
  font-size: 13px;
  font-weight: 500;
  color: var(--drive-text-secondary);
  cursor: pointer;
  user-select: none;
}

.drive-details-tab:hover {
  background: var(--drive-hover);
}

.drive-details-tab-active {
  background: var(--drive-accent-weak);
  color: var(--drive-on-accent-weak);
}

.drive-activity-list {
  padding: 8px 0;
}

.drive-activity-item {
  display: flex;
  gap: 12px;
  padding: 10px 24px;
  font-size: 13px;
  color: var(--drive-text);
}

.drive-activity-icon {
  margin-top: 2px;
  color: var(--drive-text-muted);
}

.drive-activity-label {
  font-weight: 500;
}

.drive-activity-time {
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-details-section {
  padding: 16px 24px 0;
}

.drive-details-label {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--drive-text);
}

.drive-details-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 0;
  font-size: 13px;
  color: var(--drive-text-secondary);
}

.drive-details-row > span:first-child {
  flex-shrink: 0;
  color: var(--drive-text-muted);
}

.drive-details-path > span:last-child {
  word-break: break-all;
  text-align: right;
}

.drive-details-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.drive-details-actions .q-btn {
  justify-content: flex-start;
  min-width: 0;
}

.drive-details-danger {
  color: var(--drive-danger);
}

.drive-details-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px 24px;
  color: var(--drive-text-muted);
  font-size: 14px;
  text-align: center;
}

@media (max-width: 768px) {
  .drive-col-lastModified,
  .drive-col-owner,
  .drive-col-size {
    display: none;
  }

  .drive-page-header {
    padding: 0 12px;
  }

  .drive-row {
    margin: 0;
  }

  .drive-details {
    position: fixed;
    top: 64px;
    right: 0;
    bottom: 0;
    width: min(320px, 90vw);
    background: var(--drive-surface);
    box-shadow: -4px 0 16px rgba(60, 64, 67, 0.16);
    z-index: 100;
  }
}

/* Panel transfer ZIP, meniru kartu transfer Google Drive di kanan bawah. */
.drive-transfer-panel {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 2600;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 360px;
  max-width: calc(100vw - 32px);
  padding: 14px 12px 14px 16px;
  background: var(--drive-surface);
  color: var(--drive-text);
  border-radius: 12px;
  border: 1px solid var(--drive-border);
  box-shadow: 0 8px 24px rgba(60, 64, 67, 0.28);
}

.drive-transfer-icon {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--drive-accent);
}

.drive-transfer-body {
  flex: 1 1 auto;
  min-width: 0;
}

.drive-transfer-title {
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.drive-transfer-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--drive-text-muted);
}

.drive-transfer-progress {
  margin-top: 8px;
  height: 4px;
  border-radius: 4px;
  overflow: hidden;
}

.drive-transfer-side {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 4px;
}

.drive-transfer-pct {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--drive-text-secondary);
}

/* Layar sempit: panel melebar penuh tanpa menutupi konten. */
@media (max-width: 599px) {
  .drive-transfer-panel {
    right: 12px;
    left: 12px;
    bottom: 12px;
    width: auto;
    max-width: none;
  }
}
</style>
