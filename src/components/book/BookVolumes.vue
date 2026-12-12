<template>
  <div class="app-page">
    <header class="page-head">
      <div>
        <h1 class="page-title">{{ $t('volume.volume_management') }}</h1>
        <p class="page-sub">
          <template v-if="currentBook.title">《{{ currentBook.title }}》</template>
          <span class="dot-sep" aria-hidden="true" />
          {{ $t('ui.volumes_count', { total: tableData.length }) }}
        </p>
      </div>
      <div v-if="ustore.canEdit" class="page-head__actions">
        <el-button type="primary" @click="handleNewVolDialog">
          <el-icon class="btn-icon"><IconCustomAddBook /></el-icon>
          {{ $t('volume.pagetitle_add_volume') }}
        </el-button>
      </div>
    </header>

    <el-table v-loading="fsLoading" :data="tableData" :highlight-current-row="true">
      <el-table-column prop="id" label="ID" width="72">
        <template #default="scope">
          <span class="volume-id u-mono">{{ scope.row.id }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="title" :label="$t('volume.title')" width="240">
        <template #default="scope">
          <span class="volume-title">{{ scope.row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('volume.cover')" width="84">
        <template #default="scope">
          <el-image
            v-if="scope.row.cover"
            class="volume-thumb"
            :preview-src-list="coverPreviewList"
            :initial-index="coverPreviewIndex(scope.row.cover)"
            :src="scope.row.cover"
            fit="cover"
            loading="lazy"
            :preview-teleported="true"
            @error="scope.row.cover = ''"
          />
          <span v-else class="volume-empty">—</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('volume.summary')">
        <template #default="scope">
          <p v-if="scope.row.summary" class="volume-summary">
            {{ scope.row.summary }}
          </p>
          <span v-else class="volume-empty">—</span>
        </template>
      </el-table-column>
      <el-table-column
        v-if="ustore.canEdit || ustore.canDelete"
        :label="$t('common.operation')"
        width="92"
        align="right"
      >
        <template #default="scope">
          <div class="row-actions">
            <button
              v-if="ustore.canEdit"
              type="button"
              class="icon-btn"
              aria-label="编辑卷"
              :title="$t('common.btn_edit')"
              @click="handleEdit(scope.$index, scope.row)"
            >
              <IconoirEdit />
            </button>
            <button
              v-if="ustore.canDelete"
              type="button"
              class="icon-btn"
              aria-label="删除卷"
              :title="$t('common.btn_delete')"
              @click="handleDelete(scope.$index, scope.row)"
            >
              <IconoirTrash />
            </button>
          </div>
        </template>
      </el-table-column>

      <template #empty>
        <EmptyState :title="$t('ui.volumes_empty_title')" :desc="$t('ui.volumes_empty_desc')">
          <el-button v-if="ustore.canEdit" @click="handleNewVolDialog">{{
            $t('volume.pagetitle_add_volume')
          }}</el-button>
        </EmptyState>
      </template>
    </el-table>

    <newVolumeDialog
      v-if="newVolumeVisible"
      :volume="currentVol"
      @hide="newVolumeVisible = false"
      @update="afterVolUpdated"
      @close-loading="closeLoading"
    />
  </div>
</template>
<script lang="ts" setup>
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { BookService } from '~/http';
  import { Book, Volume, setBookInfo } from '~/models';
  import { intval } from '~/utils';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';
  import EmptyState from '~/components/ui/EmptyState.vue';

  const gostore = useOptionsStore();
  const ustore = useUserStore();
  gostore.headerIndex = 'bookvolumes';

  const route = useRoute();
  const bookid = ref(intval(route.params.book_id));

  // 加载动画
  const fsLoading = ref(false);
  const openLoading = () => {
    fsLoading.value = true;
  };
  const closeLoading = () => {
    fsLoading.value = false;
  };

  // 当前操作的
  const currentBook: Book = reactive({ id: 0, title: '' });
  const currentVol: Volume = reactive({ id: 0, title: '' });
  const currentVolIdx = ref(0);

  // ***************** 新建 ***************** //
  const newVolumeDialog = defineAsyncComponent(() => import('./EditVolumeDialog.vue'));
  const newVolumeVisible = ref(false);

  // 打开新建对话框
  const handleNewVolDialog = () => {
    const row: Volume = {
      id: 0,
      book_id: bookid.value,
      title: '',
      summary: '',
    };

    showNewVolumeDialog(0, row);
  };

  const afterVolUpdated = (vol: Volume) => {
    if (currentVol.id === 0) {
      tableData.push(vol);
    } else {
      tableData[currentVolIdx.value] = vol;
    }
  };

  const handleEdit = (index: number, row: Volume) => {
    showNewVolumeDialog(index, row);
  };

  const showNewVolumeDialog = (index: number, row: Volume) => {
    openLoading();

    row.book_id = bookid.value;
    for (var i in row) {
      currentVol[i] = row[i];
    }

    currentVolIdx.value = index;
    newVolumeVisible.value = true;
  };
  // ***************** 编辑 ***************** //

  // ***************** 删除 ***************** //
  const handleDelete = (index: number, row) => {
    ElMessageBox.confirm(
      _t('volume.confirm_delete_volume', { title: row.title }),
      currentBook.title,
      {
        buttonSize: 'small',
        showClose: false,
        confirmButtonText: _t('common.btn_delete'),
        confirmButtonClass: 'ep-button--danger',
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      },
    )
      .then(() => {
        BookService.deleteVolume({ book_id: bookid.value, id: row.id })
          .then(() => {
            tableData.splice(index, 1);
            ElMessage.success(_t('volume.volume_deleted_ok'));
          })
          .catch((err) => {
            ElMessage.error('VOLDERR: ' + _t('common.deleted_error', { err: err.msg }));
          });
      })
      .catch(() => {
        // 不删除
      });
  };
  // ***************** 删除 ***************** //

  const coverPreviewList: string[] = reactive([]);
  const tableData: Volume[] = reactive([]);

  const coverPreviewIndex = (cover: string) => {
    const idx = coverPreviewList.indexOf(cover);
    return idx < 0 ? 0 : idx;
  };

  const getVolumes = () => {
    BookService.getVolumes({ book_id: bookid.value })
      .then((resp) => {
        const d = resp.data;

        tableData.length = 0;
        tableData.push(...d.items);

        coverPreviewList.length = 0;
        d.items.forEach((item) => {
          if (item.cover) {
            coverPreviewList.push(item.cover);
          }
        });

        setBookInfo(currentBook, d.book);
      })
      .catch((err) => {
        ElMessage.error('VOLSERR: ' + (err.msg || err));
      });
  };

  getVolumes();

  // 同一组件内切换图书时重新加载
  watch(
    () => route.params.book_id,
    () => {
      bookid.value = intval(route.params.book_id);
      getVolumes();
    },
  );
</script>
<style scoped>
  .btn-icon {
    margin-right: 5px;
    font-size: 15px;
  }

  .volume-id {
    font-size: 11.5px;
    color: var(--app-ink-3);
  }

  .volume-title {
    font-family: var(--app-font-serif);
    font-size: 15px;
    font-weight: 500;
    color: var(--app-ink);
  }

  .volume-thumb {
    width: 34px;
    height: 46px;
    overflow: hidden;
    background: var(--app-raised);
    border-radius: 3px;
  }

  .volume-summary {
    display: -webkit-box;
    max-width: 74ch;
    margin: 0;
    overflow: hidden;
    -webkit-line-clamp: 2;
    font-size: 13px;
    line-height: 1.7;
    color: var(--app-ink-2);
    white-space: pre-wrap;
    -webkit-box-orient: vertical;
  }

  .volume-empty {
    font-size: 12px;
    color: var(--app-ink-3);
  }

  .row-actions {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    justify-content: flex-end;
    opacity: 0.55;
    transition: opacity 0.15s var(--app-ease);
  }

  .row-actions:focus-within {
    opacity: 1;
  }

  .ep-table__row:hover .row-actions {
    opacity: 1;
  }
</style>
