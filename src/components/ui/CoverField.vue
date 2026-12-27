<template>
  <div class="cover-field" :class="{ 'is-busy': uploading }">
    <!-- 预览：有封面显示图片，没有就显示占位 -->
    <div class="cover-field__frame" :class="{ 'is-empty': !hasPreview }">
      <img
        v-if="hasPreview"
        class="cover-field__img"
        :key="displaySrc"
        :src="displaySrc"
        :alt="$t('cover.preview_alt')"
        @error="onImgError"
      />
      <div v-else class="cover-field__placeholder">
        <el-icon class="cover-field__placeholder-icon"><IconoirFrameImage /></el-icon>
        <span>{{ placeholder }}</span>
      </div>

      <!-- 上传中：遮罩 + 进度 -->
      <div v-if="uploading" class="cover-field__mask">
        <el-progress
          type="circle"
          :percentage="percent"
          :width="52"
          :stroke-width="4"
          color="#fff"
        />
      </div>
    </div>

    <div class="cover-field__body">
      <p class="cover-field__hint">{{ hint }}</p>

      <div class="cover-field__actions">
        <el-button
          size="small"
          type="primary"
          plain
          :icon="IconoirUpload"
          :loading="uploading"
          :disabled="!id"
          @click="pick()"
        >
          {{ current ? $t('cover.btn_replace') : $t('cover.btn_upload') }}
        </el-button>

        <el-button
          v-if="current"
          size="small"
          :icon="IconoirTrash"
          :disabled="uploading"
          @click="remove()"
        >
          {{ $t('cover.btn_remove') }}
        </el-button>
      </div>

      <p v-if="!id" class="cover-field__note">{{ saveFirstTip }}</p>
      <p v-else class="cover-field__note u-num">{{
        $t(kind === 'volume' ? 'cover.volume_spec' : 'cover.spec', {
          size: formatBytes(COVER_MAX_BYTES),
        })
      }}</p>
    </div>

    <!-- 点击按钮直接打开文件选择框，不需要拖拽区域 -->
    <input
      ref="inputRef"
      class="cover-field__input"
      type="file"
      :accept="COVER_ACCEPT"
      @change="onPicked"
    />
  </div>
</template>
<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { BookService } from '~/http';
  import type { CoverInfo } from '~/http/api';
  import { _t } from '~/locales';
  import {
    COVER_ACCEPT,
    COVER_MAX_BYTES,
    coverSrc,
    formatBytes,
    isCoverFile,
    prepareCoverFile,
  } from '~/utils';
  import IconoirFrameImage from '~icons/tabler/photo';
  import IconoirUpload from '~icons/tabler/upload';
  import IconoirTrash from '~icons/tabler/trash';

  // kind=book   → POST /book/:id/cover
  // kind=volume → POST /book/:bookId/volume/:id/cover
  const props = defineProps<{
    kind: 'book' | 'volume';
    // 图书 ID（卷封面时是所属图书）
    bookId: number;
    // 封面对应的图书/卷 ID；新建（未保存）时为 0
    id: number;
    cover?: string;
    title?: string;
  }>();

  const emit = defineEmits(['change']);

  const uploading = ref(false);
  const percent = ref(0);
  // 本地预览（上传后新地址），优先于 props.cover
  const local = ref('');
  const version = ref(0);

  const current = computed(() => local.value || props.cover || '');
  const preview = computed(() => coverSrc(current.value, version.value));

  // 带版本参数的地址加载失败时，退回不带参数的原始地址再试一次：
  // 版本参数只是绕过缓存的手段，个别代理/CDN 对带 query 的静态文件处理不一致，
  // 不能因为它失败就认为封面不存在。
  const rawRetry = ref(false);
  const displaySrc = computed(() => (rawRetry.value ? current.value : preview.value));

  // 记录加载失败的地址，而不是一个布尔值：
  // 封面换过之后（地址变了）旧的失败状态自动作废，不必等外部再推一次数据。
  const brokenSrc = ref('');
  const hasPreview = computed(() => !!current.value && brokenSrc.value !== displaySrc.value);

  // 地址一变（换图、删除、外部刷新）就重新开始一次"带版本 → 原始地址"的尝试
  watch(current, () => {
    rawRetry.value = false;
    brokenSrc.value = '';
  });

  const onImgError = () => {
    if (!rawRetry.value && preview.value !== current.value) {
      rawRetry.value = true;
      return;
    }
    brokenSrc.value = displaySrc.value;
  };

  const placeholder = computed(() =>
    props.kind === 'book' ? _t('cover.book_placeholder') : _t('cover.volume_placeholder'),
  );
  const hint = computed(() =>
    props.kind === 'book' ? _t('cover.book_hint') : _t('cover.volume_hint'),
  );
  // 新建的图书/卷还没有 ID，封面文件按 ID 命名，必须先保存
  const saveFirstTip = computed(() =>
    props.kind === 'book' ? _t('cover.save_book_first') : _t('cover.save_volume_first'),
  );

  watch(
    () => props.cover,
    (value) => {
      // 外部确实换了另一张封面时才丢弃本地预览；
      // 上传后父组件会把同一个地址回写回来，这时必须保留 local，
      // 否则预览失去本地来源，只能依赖 props 的加载结果。
      if (local.value && value !== local.value) {
        local.value = '';
      }
      brokenSrc.value = '';
    },
  );

  const inputRef = ref<HTMLInputElement | null>(null);

  const pick = () => {
    inputRef.value?.click();
  };

  const onPicked = async (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // 清空，保证再次选择同一个文件也能触发 change
    input.value = '';

    if (!file) {
      return;
    }

    if (!isCoverFile(file)) {
      ElMessage.error(_t('cover.err_type'));
      return;
    }

    if (file.size > (props.kind === 'volume' ? COVER_MAX_BYTES : COVER_MAX_BYTES * 4)) {
      ElMessage.error(_t('cover.err_too_large', { size: formatBytes(COVER_MAX_BYTES) }));
      return;
    }

    await upload(file);
  };

  const upload = async (file: File) => {
    uploading.value = true;
    percent.value = 12;

    // 卷封面的原始文件也供原图查看，避免在浏览器重编码。
    const pending = props.kind === 'volume' ? file : prepareCoverFile(file);
    percent.value = 35;

    try {
      const prepared = await pending;
      percent.value = 45;

      const resp =
        props.kind === 'book'
          ? await BookService.uploadBookCover(props.id, prepared)
          : await BookService.uploadVolumeCover(props.bookId, props.id, prepared);

      percent.value = 100;
      local.value = resp.data.cover || '';
      version.value = Date.now();
      brokenSrc.value = '';

      ElMessage.success(_t('cover.uploaded_ok'));
      emit('change', resp.data);
    } catch (err: any) {
      ElMessage.error(_t('cover.upload_error', { err: err?.msg || err?.message || err }));
    } finally {
      uploading.value = false;
      percent.value = 0;
    }
  };

  const remove = () => {
    ElMessageBox.confirm(
      _t('cover.confirm_remove', { title: props.title || current.value }),
      _t('cover.btn_remove'),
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
        uploading.value = true;

        let info: CoverInfo;
        try {
          info =
            props.kind === 'book'
              ? (await BookService.deleteBookCover(props.id)).data
              : (await BookService.deleteVolumeCover(props.bookId, props.id)).data;
        } catch (err: any) {
          ElMessage.error(_t('cover.remove_error', { err: err?.msg || err }));
          return;
        } finally {
          uploading.value = false;
        }

        local.value = '';
        version.value = Date.now();
        brokenSrc.value = '';
        ElMessage.success(_t('cover.removed_ok'));

        emit(
          'change',
          props.kind === 'book' ? { ...info, id: props.id } : { id: props.id, cover: '' },
        );
      })
      .catch(() => {
        // 取消删除
      });
  };
</script>
<style scoped>
  .cover-field {
    display: flex;
    gap: 16px;
    align-items: flex-start;
  }

  .cover-field__frame {
    position: relative;
    flex: none;
    width: 96px;
    aspect-ratio: 3 / 4;
    overflow: hidden;
    background: var(--app-raised);
    border: 1px solid var(--app-line-2);
    border-radius: 4px 8px 8px 4px;
  }

  .cover-field__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .cover-field__placeholder {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 8px;
    font-size: 11px;
    line-height: 1.35;
    color: var(--app-ink-3);
    text-align: center;
    overflow-wrap: anywhere;
    border: 1px dashed var(--app-line-2);
    border-radius: inherit;
  }

  .cover-field__placeholder-icon {
    font-size: 20px;
    opacity: 0.7;
  }

  .cover-field__mask {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(0 0 0 / 35%);
  }

  .cover-field__mask :deep(.ep-progress__text) {
    color: #fff;
  }

  .cover-field__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .cover-field__hint {
    margin: 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--app-ink-2);
  }

  .cover-field__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .cover-field__note {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--app-ink-3);
  }

  /* 文件选择框完全隐藏，由按钮触发 */
  .cover-field__input {
    display: none;
  }

  @media (width <= 560px) {
    .cover-field {
      gap: 12px;
    }

    .cover-field__frame {
      /* 留够宽度，占位文案「暂无图书封面」才不会折行 */
      width: 92px;
    }
  }
</style>
