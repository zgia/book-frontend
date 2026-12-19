<template>
  <!--
    大图查看器：遮罩 + 居中图片，可左右切换、Esc/点空白关闭。
    默认显示展示版（WebP），有原图接口的项可以点「查看原图」加载原图。
    只负责「看图」这一件事，缩略图带与标题栏由调用方自己渲染。
  -->
  <Teleport v-if="visible" to="body">
    <div
      ref="viewerRef"
      class="media-viewer"
      role="dialog"
      aria-modal="true"
      :aria-label="$t('illustration.title')"
      tabindex="-1"
      @click.self="close"
    >
      <button
        type="button"
        class="media-viewer__close"
        :aria-label="$t('cover.close_preview')"
        :title="$t('cover.close_preview')"
        @click="close"
      >
        <IconoirXmark />
      </button>

      <button
        v-if="items.length > 1"
        type="button"
        class="media-viewer__nav media-viewer__nav--prev"
        :aria-label="$t('cover.prev')"
        :title="$t('cover.prev')"
        @click.stop="step(-1)"
      >
        <IconoirNavArrowLeft />
      </button>

      <figure class="media-viewer__figure" @click.self="close">
        <div ref="stage" class="media-viewer__stage" @click.self="close">
          <img
            v-if="shownSrc"
            class="media-viewer__img"
            :class="{ 'is-actual': actualSize, 'can-zoom': canLoadOrigin }"
            :src="shownSrc"
            :alt="current?.title || $t('illustration.title')"
            :draggable="!actualSize"
            @pointerdown="startPan"
            @pointermove="pan"
            @click="onImageClick"
            @load="onImageLoad"
          />
        </div>

        <figcaption class="media-viewer__caption">
          <span class="media-viewer__name">{{ currentName }}</span>
          <span v-if="current?.caption" class="media-viewer__desc">{{ current.caption }}</span>
        </figcaption>

        <div class="media-viewer__actions">
          <!-- 只有绑定了插画的项才有原图接口 -->
          <button
            v-if="canLoadOrigin"
            type="button"
            class="media-viewer__btn"
            :disabled="loadingOrigin"
            @click.stop="toggleSize()"
          >
            <IconoirZoomIn v-if="!actualSize" />
            <IconoirZoomOut v-else />
            {{
              actualSize
                ? $t('illustration.fit_window')
                : loadingOrigin
                  ? $t('illustration.loading_origin')
                  : $t('illustration.view_origin')
            }}
          </button>
          <span class="media-viewer__meta u-num">
            {{ index + 1 }} / {{ items.length }}
            <template v-if="sizeText"> · {{ sizeText }} </template>
          </span>
        </div>
      </figure>

      <button
        v-if="items.length > 1"
        type="button"
        class="media-viewer__nav media-viewer__nav--next"
        :aria-label="$t('cover.next')"
        :title="$t('cover.next')"
        @click.stop="step(1)"
      >
        <IconoirNavArrowRight />
      </button>
    </div>
  </Teleport>
</template>

<script lang="ts" setup>
  import { computed, onBeforeUnmount, nextTick, ref } from 'vue';
  import { ElMessage } from 'element-plus';
  import { BookService } from '~/http';
  import type { MediaItem } from '~/models';
  import { _t } from '~/locales';
  import { usePreviewKeys } from '~/composables/previewKeys';
  import IconoirXmark from '~icons/tabler/x';
  import IconoirNavArrowLeft from '~icons/tabler/chevron-left';
  import IconoirNavArrowRight from '~icons/tabler/chevron-right';
  import IconoirZoomIn from '~icons/tabler/zoom-in';
  import IconoirZoomOut from '~icons/tabler/zoom-out';

  const props = defineProps<{
    bookId: number;
    volumeId: number;
    items: MediaItem[];
  }>();

  const visible = ref(false);
  const index = ref(0);
  const actualSize = ref(false);
  const loadingOrigin = ref(false);
  const viewerRef = ref<HTMLElement | null>(null);

  // 原图 blob 的地址必须是响应式的，否则拿到原图后模板不会刷新
  const originURL = ref('');

  const current = computed<MediaItem | undefined>(() => props.items[index.value]);

  // 只有绑定了插画 ID 的项才有原图接口
  const canLoadOrigin = computed(() => !!current.value?.id && current.value.id > 0);

  const currentName = computed(() => current.value?.title || _t('illustration.title'));

  const sizeText = ref('');
  const onImageLoad = (event: Event) => {
    const image = event.currentTarget as HTMLImageElement;
    sizeText.value = `${image.naturalWidth}×${image.naturalHeight}`;
    centerImage();
  };

  const shownSrc = computed(() => originURL.value || current.value?.display || '');
  const stage = ref<HTMLElement | null>(null);
  let generation = 0;
  let anchor = { x: 0.5, y: 0.5 };
  let drag: { x: number; y: number; left: number; top: number } | undefined;
  let dragged = false;

  const centerImage = () => {
    const el = stage.value;
    if (!el || !actualSize.value) return;
    el.scrollLeft = el.scrollWidth * anchor.x - el.clientWidth / 2;
    el.scrollTop = el.scrollHeight * anchor.y - el.clientHeight / 2;
  };

  // 触屏沿用浏览器的滚动手势，鼠标拖动时避免松开后误触缩放。
  const startPan = (event: PointerEvent) => {
    dragged = false;
    drag = undefined;
    const el = stage.value;
    if (!el || !actualSize.value || event.pointerType !== 'mouse' || event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop };
  };

  const pan = (event: PointerEvent) => {
    const el = stage.value;
    if (!el || !drag || !(event.buttons & 1)) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    el.scrollLeft = drag.left - dx;
    el.scrollTop = drag.top - dy;
  };

  const onImageClick = (event: MouseEvent) => {
    if (dragged) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    toggleSize((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };

  const releaseOrigin = () => {
    generation++;
    sizeText.value = '';
    loadingOrigin.value = false;
    actualSize.value = false;
    drag = undefined;
    if (originURL.value) {
      URL.revokeObjectURL(originURL.value);
      originURL.value = '';
    }
  };

  const open = async (idx = 0) => {
    index.value = Math.max(0, Math.min(idx, props.items.length - 1));
    releaseOrigin();
    visible.value = true;
    document.body.style.overflow = 'hidden';

    await nextTick();
    viewerRef.value?.focus();
  };

  const close = () => {
    visible.value = false;
    releaseOrigin();
    document.body.style.overflow = '';
  };

  const step = (delta: number) => {
    if (props.items.length < 2) return;
    // 切换时退回展示版，避免连续加载多张原图
    releaseOrigin();
    index.value = (index.value + delta + props.items.length) % props.items.length;
  };

  const toggleSize = async (x = 0.5, y = 0.5) => {
    const id = current.value?.id;
    if (!id || !canLoadOrigin.value || loadingOrigin.value) return;
    anchor = { x, y };
    // 同一张图只取一次原图，适应窗口时也保留原图清晰度。
    if (originURL.value) {
      actualSize.value = !actualSize.value;
      await nextTick();
      centerImage();
      return;
    }

    loadingOrigin.value = true;
    const request = generation;
    try {
      const blob = await BookService.fetchIllustrationOrigin(props.bookId, props.volumeId, id);
      if (request !== generation) return;
      originURL.value = URL.createObjectURL(blob);
      actualSize.value = true;
    } catch (err: any) {
      if (request === generation) {
        ElMessage.error(_t('illustration.origin_error', { err: err?.msg || err }));
      }
    } finally {
      if (request === generation) loadingOrigin.value = false;
    }
  };

  usePreviewKeys(visible, step, close);
  onBeforeUnmount(() => {
    if (visible.value) close();
  });

  defineExpose({ open, close });
</script>

<style scoped>
  .media-viewer {
    position: fixed;
    inset: 0;
    z-index: 3000;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 72px;
    background: rgb(12 10 8 / 90%);
    backdrop-filter: blur(3px);
  }

  .media-viewer:focus {
    outline: none;
  }

  .media-viewer__figure {
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: center;
    width: 100%;
    min-width: 0;
    height: 100%;
    margin: 0;
  }

  .media-viewer__stage {
    display: flex;
    flex: 1;
    width: 100%;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }

  .media-viewer__img {
    display: block;
    flex: none;
    max-width: 100%;
    max-height: 100%;
    margin: auto;
    object-fit: contain;
    background: var(--app-raised);
    border-radius: 3px;
  }

  .media-viewer__img.can-zoom {
    cursor: zoom-in;
  }

  .media-viewer__img.is-actual {
    max-width: none;
    max-height: none;
    cursor: zoom-out;
    user-select: none;
  }

  .media-viewer__img.is-actual:active {
    cursor: grabbing;
  }

  .media-viewer__caption {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    justify-content: center;
    max-width: min(86vw, 1200px);
    font-size: 13.5px;
    color: #ece7de;
  }

  .media-viewer__name {
    font-family: var(--app-font-serif);
  }

  .media-viewer__desc {
    color: rgb(236 231 222 / 68%);
  }

  .media-viewer__actions {
    display: flex;
    gap: 16px;
    align-items: center;
  }

  .media-viewer__btn {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 5px 12px;
    font-size: 12.5px;
    color: #f2ede5;
    cursor: pointer;
    background: rgb(255 255 255 / 8%);
    border: 1px solid rgb(255 255 255 / 16%);
    border-radius: 999px;
    transition: background-color 0.15s var(--app-ease);
  }

  .media-viewer__btn:hover:not(:disabled) {
    background: rgb(255 255 255 / 18%);
  }

  .media-viewer__btn:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .media-viewer__meta {
    font-size: 12px;
    color: rgb(242 237 229 / 62%);
    letter-spacing: 0.04em;
  }

  .media-viewer__close,
  .media-viewer__nav {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    color: #f2ede5;
    cursor: pointer;
    background: rgb(255 255 255 / 8%);
    border: 1px solid rgb(255 255 255 / 14%);
    border-radius: 50%;
    transition: background-color 0.15s var(--app-ease);
  }

  .media-viewer__close:hover,
  .media-viewer__nav:hover {
    background: rgb(255 255 255 / 18%);
  }

  .media-viewer__close {
    top: 18px;
    right: 18px;
  }

  .media-viewer__nav--prev {
    left: 18px;
  }

  .media-viewer__nav--next {
    right: 18px;
  }

  @media (width <= 700px) {
    .media-viewer {
      padding: 52px 12px 56px;
    }

    .media-viewer__actions {
      flex-wrap: wrap;
      gap: 6px 12px;
      justify-content: center;
    }

    .media-viewer__nav {
      top: auto;
      bottom: 12px;
    }

    .media-viewer__nav--prev {
      left: 12px;
    }

    .media-viewer__nav--next {
      right: 12px;
    }
  }
</style>
