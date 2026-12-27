<template>
  <!--
    编辑卷对话框里的插画管理：批量上传、改标题/说明、设为封面、删除。
    只对已保存的卷开放（插画文件按卷 ID 命名）。
  -->
  <div class="illu-manager">
    <div class="illu-manager__bar">
      <p class="illu-manager__count">
        {{ $t('illustration.title') }}
        <span class="u-num">{{ items.length }}</span>
      </p>
      <div class="illu-manager__actions">
        <el-button
          size="small"
          type="primary"
          plain
          :icon="IconoirUpload"
          :loading="uploading"
          :disabled="!volumeId || uploading"
          @click="pick"
        >
          {{ uploading ? progressText : $t('illustration.upload') }}
        </el-button>
        <input
          ref="inputRef"
          class="illu-manager__input"
          type="file"
          multiple
          :accept="ACCEPT"
          @change="onPicked"
        />
      </div>
    </div>

    <p class="illu-manager__note">
      {{ $t('illustration.spec', { size: formatBytes(MAX_ORIGIN_BYTES), batch: MAX_BATCH }) }}
    </p>

    <!-- 上传进度 -->
    <el-progress
      v-if="uploading"
      class="illu-manager__progress"
      :percentage="percent"
      :stroke-width="4"
    />

    <p v-if="!volumeId" class="illu-manager__empty">{{ $t('illustration.save_volume_first') }}</p>
    <p v-else-if="!items.length" class="illu-manager__empty">
      {{ $t('illustration.empty') }}<br /><span>{{ $t('illustration.empty_hint') }}</span>
    </p>

    <ul v-else class="illu-manager__list">
      <li v-for="(item, idx) in items" :key="item.id" class="illu-row">
        <img
          class="illu-row__thumb"
          :src="item.display"
          :alt="item.title || $t('illustration.title')"
          loading="lazy"
          @click="preview(item)"
        />
        <div class="illu-row__body">
          <p class="illu-row__name">
            {{ item.title || $t('illustration.untitled', { n: idx + 1 }) }}
            <span v-if="item.is_cover" class="illu-row__cover">{{
              $t('illustration.is_cover')
            }}</span>
          </p>
          <p v-if="item.caption" class="illu-row__desc">{{ item.caption }}</p>
          <p class="illu-row__meta u-num">
            {{ item.width }}×{{ item.height }} · {{ formatBytes(item.display_size) }}
          </p>
        </div>
        <div class="illu-row__ops">
          <el-button
            v-if="!item.is_cover"
            size="small"
            text
            :icon="IconoirStar"
            :disabled="busy"
            @click="setCover(item)"
            >{{ $t('illustration.set_cover') }}</el-button
          >
          <el-button size="small" text :icon="IconoirEdit" :disabled="busy" @click="edit(item)">{{
            $t('illustration.edit_title')
          }}</el-button>
          <el-button
            size="small"
            text
            type="danger"
            :icon="IconoirTrash"
            :disabled="busy"
            @click="remove(item)"
          />
        </div>
      </li>
    </ul>

    <!-- 编辑标题与说明 -->
    <el-dialog
      v-model="editVisible"
      append-to-body
      width="420px"
      :title="$t('illustration.edit_title')"
      :close-on-press-escape="false"
    >
      <el-form label-position="top" size="default" @submit.prevent>
        <el-form-item :label="$t('illustration.title_label')">
          <el-input
            v-model="editForm.title"
            clearable
            :placeholder="$t('illustration.title_placeholder')"
            maxlength="255"
          />
        </el-form-item>
        <el-form-item :label="$t('illustration.caption_label')">
          <el-input
            v-model="editForm.caption"
            type="textarea"
            :rows="3"
            :placeholder="$t('illustration.caption_placeholder')"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button size="small" @click="editVisible = false">{{
          $t('common.btn_cancel')
        }}</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="saveEdit">
          {{ $t('common.btn_save') }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 预览（复用图集组件，带查看原图） -->
    <IllustrationGallery
      v-if="previewItems.length"
      ref="galleryRef"
      :book-id="bookId"
      :volume-id="volumeId"
      :items="previewItems"
      compact
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, ref, watch } from 'vue';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { BookService } from '~/http';
  import type { Illustration } from '~/http/api';
  import { _t } from '~/locales';
  import { formatBytes } from '~/utils';
  import IllustrationGallery from '~/components/ui/IllustrationGallery.vue';
  import IconoirUpload from '~icons/tabler/upload';
  import IconoirEdit from '~icons/tabler/pencil';
  import IconoirTrash from '~icons/tabler/trash';
  import IconoirStar from '~icons/tabler/star';

  // 与后端 [illustrations] 配置保持一致
  const MAX_ORIGIN_BYTES = 10 * 1024 * 1024;
  const MAX_BATCH = 10;
  const ACCEPT = 'image/jpeg,image/png,image/webp';

  const props = defineProps<{
    bookId: number;
    volumeId: number;
  }>();

  // 封面变动时通知父组件（设为封面 / 删掉当前封面）
  const emit = defineEmits<{ cover: [cover: string]; change: [] }>();

  const items = ref<Illustration[]>([]);
  const loading = ref(false);
  const uploading = ref(false);
  const percent = ref(0);
  const progress = ref({ done: 0, total: 0 });
  const busy = ref(false);

  const progressText = computed(() =>
    _t('illustration.uploading', { done: progress.value.done, total: progress.value.total }),
  );

  const inputRef = ref<HTMLInputElement | null>(null);
  const galleryRef = ref<InstanceType<typeof IllustrationGallery> | null>(null);
  const previewItems = ref<Illustration[]>([]);

  const load = async () => {
    if (!props.volumeId) {
      items.value = [];
      return;
    }

    loading.value = true;
    try {
      const resp = await BookService.listIllustrations(props.bookId, props.volumeId);
      items.value = resp.data.items ?? [];
    } catch (err: any) {
      ElMessage.error(_t('illustration.upload_error', { err: err?.msg || err }));
    } finally {
      loading.value = false;
    }
  };

  defineExpose({ load });
  watch(() => props.volumeId, load, { immediate: true });

  const pick = () => inputRef.value?.click();

  const onPicked = async (event: Event) => {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    // 清空，保证再次选择同一批文件也能触发
    input.value = '';

    if (!files.length) return;

    if (files.length > MAX_BATCH) {
      ElMessage.error(_t('illustration.too_many', { batch: MAX_BATCH }));
      return;
    }

    await upload(files);
  };

  const upload = async (files: File[]) => {
    uploading.value = true;
    percent.value = 15;
    progress.value = { done: 0, total: files.length };

    try {
      const resp = await BookService.uploadIllustrations(props.bookId, props.volumeId, files);
      percent.value = 100;

      const { items: created, failed, created: total } = resp.data;

      if (created.length) {
        items.value.push(...created);
      }

      if (failed?.length) {
        ElMessage.warning(
          _t('illustration.upload_partial', {
            count: total,
            failed: failed.length,
            detail: failed.map((f) => `${f.name}（${f.reason}）`).join('、'),
          }),
        );
      } else {
        ElMessage.success(_t('illustration.upload_ok', { count: created.length }));
      }

      emit('change');
    } catch (err: any) {
      ElMessage.error(_t('illustration.upload_error', { err: err?.msg || err }));
    } finally {
      uploading.value = false;
      percent.value = 0;
    }
  };

  const setCover = async (item: Illustration) => {
    busy.value = true;
    try {
      const resp = await BookService.setVolumeCoverFromIllustration(
        props.bookId,
        props.volumeId,
        item.id,
      );
      // 封面标记以接口结果为准
      items.value.forEach((it) => (it.is_cover = it.id === item.id));
      ElMessage.success(_t('illustration.set_cover_ok'));
      emit('cover', resp.data.cover);
    } catch (err: any) {
      ElMessage.error(_t('illustration.set_cover_error', { err: err?.msg || err }));
    } finally {
      busy.value = false;
    }
  };

  const editVisible = ref(false);
  const saving = ref(false);
  const editForm = ref({ id: 0, title: '', caption: '' });

  const edit = (item: Illustration) => {
    editForm.value = { id: item.id, title: item.title, caption: item.caption };
    editVisible.value = true;
  };

  const saveEdit = async () => {
    if (!editForm.value.id || saving.value) return;
    saving.value = true;

    try {
      const resp = await BookService.updateIllustration(
        props.bookId,
        props.volumeId,
        editForm.value.id,
        { title: editForm.value.title, caption: editForm.value.caption },
      );
      const idx = items.value.findIndex((it) => it.id === editForm.value.id);
      if (idx >= 0) {
        items.value[idx] = { ...items.value[idx], ...resp.data };
      }
      editVisible.value = false;
      ElMessage.success(_t('illustration.saved_ok'));
    } catch (err: any) {
      ElMessage.error(_t('illustration.save_error', { err: err?.msg || err }));
    } finally {
      saving.value = false;
    }
  };

  const remove = (item: Illustration) => {
    ElMessageBox.confirm(
      _t('illustration.confirm_delete', { title: item.title || item.file_id }),
      _t('illustration.title'),
      {
        buttonSize: 'small',
        showClose: false,
        confirmButtonText: _t('common.btn_delete'),
        confirmButtonClass: 'ep-button--danger',
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      },
    )
      .then(async () => {
        busy.value = true;
        try {
          await BookService.deleteIllustration(props.bookId, props.volumeId, item.id);
          items.value = items.value.filter((it) => it.id !== item.id);

          // 删掉的如果是封面，封面也要一起清掉
          if (item.is_cover) {
            emit('cover', '');
          }
          ElMessage.success(_t('illustration.deleted_ok'));
        } catch (err: any) {
          ElMessage.error(_t('illustration.delete_error', { err: err?.msg || err }));
        } finally {
          busy.value = false;
        }
      })
      .catch(() => {
        // 取消删除
      });
  };

  const preview = async (item: Illustration) => {
    // 图集组件不常驻，点开时才渲染，避免页面里到处都是隐藏的查看器
    previewItems.value = items.value;
    await nextTick();
    const idx = items.value.findIndex((it) => it.id === item.id);
    galleryRef.value?.open(Math.max(idx, 0));
  };
</script>

<style scoped>
  .illu-manager {
    /* 父级是表单项的 flex 内容区，不给宽度时会被收缩成内容宽度（约 80%） */
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    margin-top: 4px;
  }

  .illu-manager__bar {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  .illu-manager__count {
    margin: 0;
    font-size: 14px;
    color: var(--app-ink);
  }

  .illu-manager__note {
    margin: 6px 0 10px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--app-ink-3);
  }

  .illu-manager__progress {
    margin-bottom: 10px;
  }

  .illu-manager__empty {
    margin: 8px 0;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--app-ink-3);
  }

  .illu-manager__input {
    display: none;
  }

  .illu-manager__list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 300px;
    padding: 0;

    /* 列表撑满内容区；预留 2px 给行边框，避免滚动条把卡片挤得半宽 */
    margin: 0 -2px 0 0;
    overflow-y: auto;
    list-style: none;
  }

  .illu-row {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 6px 8px;
    border: 1px solid var(--app-line-2);
    border-radius: 6px;
  }

  .illu-row__thumb {
    flex: none;
    width: 42px;
    height: 56px;
    cursor: zoom-in;
    object-fit: cover;
    background: var(--app-raised);
    border-radius: 3px;
  }

  .illu-row__body {
    flex: 1;
    min-width: 0;
  }

  .illu-row__name {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 13px;
    color: var(--app-ink);
    white-space: nowrap;
  }

  .illu-row__cover {
    flex: none;
    padding: 0 5px;
    font-size: 10px;
    color: #fff;
    background: rgb(31 27 22 / 70%);
    border-radius: 3px;
  }

  .illu-row__desc,
  .illu-row__meta {
    margin: 2px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 11.5px;
    color: var(--app-ink-3);
    white-space: nowrap;
  }

  .illu-row__ops {
    display: flex;
    flex: none;
    gap: 2px;
    align-items: center;
  }

  .illu-row__ops :deep(.el-button) {
    padding: 4px 6px;
    margin-left: 0;
  }
</style>
