<template>
  <!--
    封面预览：缩略图 + 点击放大。
    用原生 <img> 而不是 el-image，保持页面里现有的封面样式（圆角、阴影、占位）。
    gallery 传入同一页上的所有封面时，大图里可以左右切换。
    根节点是一个 div，外层传入的 class/style 会落在它上面。
  -->
  <div v-if="src" class="cover-preview">
    <button
      type="button"
      class="cover-zoom"
      :class="`cover-zoom--${size}`"
      :title="$t('cover.view_larger')"
      :aria-label="alt || $t('cover.view_larger')"
      @click.stop="open"
    >
      <img
        class="cover-zoom__img"
        :src="thumbSrc"
        :alt="alt || $t('cover.preview_alt')"
        loading="lazy"
      />
    </button>

    <!-- 大图：遮罩 + 居中图片，点击空白、Esc、切换箭头收起/翻页 -->
    <Teleport v-if="visible" to="body">
      <div
        class="cover-viewer"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('cover.preview_alt')"
        tabindex="-1"
        @click.self="close"
      >
        <button
          type="button"
          class="cover-viewer__close"
          :aria-label="$t('cover.close_preview')"
          :title="$t('cover.close_preview')"
          @click="close"
        >
          <IconoirXmark />
        </button>

        <button
          v-if="items.length > 1"
          type="button"
          class="cover-viewer__nav cover-viewer__nav--prev"
          :aria-label="$t('cover.prev')"
          :title="$t('cover.prev')"
          @click.stop="step(-1)"
        >
          <IconoirNavArrowLeft />
        </button>

        <figure class="cover-viewer__figure" @click.stop>
          <img
            class="cover-viewer__img"
            :src="items[index].src"
            :alt="items[index].alt || $t('cover.preview_alt')"
            @error="bigFailed = true"
          />
          <figcaption v-if="items[index].caption" class="cover-viewer__caption">
            {{ items[index].caption }}
          </figcaption>
        </figure>

        <button
          v-if="items.length > 1"
          type="button"
          class="cover-viewer__nav cover-viewer__nav--next"
          :aria-label="$t('cover.next')"
          :title="$t('cover.next')"
          @click.stop="step(1)"
        >
          <IconoirNavArrowRight />
        </button>

        <p v-if="items.length > 1" class="cover-viewer__counter u-num">
          {{ index + 1 }} / {{ items.length }}
        </p>
      </div>
    </Teleport>
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
  import { usePreviewKeys } from '~/composables/previewKeys';
  import IconoirXmark from '~icons/tabler/x';
  import IconoirNavArrowLeft from '~icons/tabler/chevron-left';
  import IconoirNavArrowRight from '~icons/tabler/chevron-right';
  import type { PreviewItem } from '~/models';
  import { coverSrc } from '~/utils';

  const props = withDefaults(
    defineProps<{
      // 缩略图地址，为空时不渲染任何东西
      src?: string;
      alt?: string;
      // small 用于列表里的小图，large 用于目录页左侧的整块封面
      size?: 'small' | 'large';
      // 可切换的封面集合；不传时只预览 src 这一张
      gallery?: PreviewItem[];
      // 当前这张在 gallery 里的下标
      index?: number;
      // 内容版本：封面是同名覆盖，地址不变时靠它触发浏览器重新加载
      version?: number;
    }>(),
    { size: 'small', index: 0 },
  );

  const visible = ref(false);
  const failed = ref(false);
  const bigFailed = ref(false);
  const bigRef = ref<HTMLImageElement | null>(null);
  const current = ref(0);

  // 实际用于显示的缩略图地址：带上版本号才能绕过同名文件的缓存
  const thumbSrc = computed(() => coverSrc(props.src, props.version));

  const items = computed<PreviewItem[]>(() => {
    if (props.gallery && props.gallery.length) {
      return props.gallery;
    }
    return props.src ? [{ src: props.src, alt: props.alt }] : [];
  });

  const index = computed(() => {
    const total = items.value.length;
    if (!total) return 0;
    // 有 gallery 时用外部下标，越界时夹到范围内
    if (props.gallery && props.gallery.length) {
      return Math.min(Math.max(current.value, 0), total - 1);
    }
    return 0;
  });

  watch(
    () => props.src,
    () => {
      failed.value = false;
    },
  );

  // 打开前把当前项定位到这张图
  const open = async () => {
    const start = props.gallery?.length ? props.index : 0;
    current.value = Math.min(Math.max(start, 0), Math.max(items.value.length - 1, 0));
    bigFailed.value = false;
    visible.value = true;

    // 打开后锁住背景滚动，并把焦点交给遮罩以便响应键盘
    document.body.style.overflow = 'hidden';
    await nextTick();
    const el = document.querySelector<HTMLElement>('.cover-viewer');
    el?.focus();

    // 大图加载失败：退回缩略图同款地址由浏览器缓存兜底，这里只做标记
    if (bigRef.value?.complete && bigRef.value.naturalWidth === 0) {
      bigFailed.value = true;
    }
  };

  const close = () => {
    visible.value = false;
    document.body.style.overflow = '';
  };

  const step = (delta: number) => {
    const total = items.value.length;
    if (total < 2) return;
    current.value = (index.value + delta + total) % total;
    bigFailed.value = false;
  };

  // 供外部（例如整块封面卡片）触发展开
  defineExpose({ open, close });

  usePreviewKeys(visible, step, close);
  onBeforeUnmount(() => {
    if (visible.value) close();
  });
</script>

<style scoped>
  .cover-zoom {
    display: block;
    flex: none;
    padding: 0;
    overflow: hidden;
    cursor: zoom-in;
    background: var(--app-raised);
    border: 0;
    border-radius: 3px;
  }

  .cover-zoom--small {
    width: 34px;
    height: 46px;
  }

  .cover-zoom__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.18s var(--app-ease);
  }

  .cover-zoom:hover .cover-zoom__img {
    transform: scale(1.06);
  }

  .cover-zoom:focus-visible {
    outline: 2px solid var(--app-accent-line);
    outline-offset: 2px;
  }

  .cover-viewer {
    position: fixed;
    inset: 0;
    z-index: 3000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 72px;
    background: rgb(12 10 8 / 88%);
    backdrop-filter: blur(3px);
  }

  .cover-viewer:focus {
    outline: none;
  }

  .cover-viewer__figure {
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: center;
    justify-content: center;
    max-width: 100%;
    max-height: 100%;
    margin: 0;
  }

  .cover-viewer__img {
    display: block;
    max-width: min(84vw, 900px);
    max-height: calc(100vh - 150px);
    object-fit: contain;
    background: var(--app-raised);
    border-radius: 4px;
    box-shadow: 0 24px 60px rgb(0 0 0 / 45%);
  }

  .cover-viewer__caption {
    max-width: min(84vw, 900px);
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--app-font-serif);
    font-size: 14px;
    color: #e8e2d8;
    text-align: center;
    white-space: nowrap;
  }

  .cover-viewer__close,
  .cover-viewer__nav {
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
    transition:
      background-color 0.15s var(--app-ease),
      color 0.15s var(--app-ease);
  }

  .cover-viewer__close:hover,
  .cover-viewer__nav:hover {
    color: #fff;
    background: rgb(255 255 255 / 18%);
  }

  .cover-viewer__close {
    top: 20px;
    right: 20px;
  }

  .cover-viewer__nav--prev {
    left: 20px;
  }

  .cover-viewer__nav--next {
    right: 20px;
  }

  .cover-viewer__counter {
    position: absolute;
    bottom: 18px;
    left: 50%;
    font-size: 12.5px;
    color: rgb(242 237 229 / 72%);
    letter-spacing: 0.06em;
    transform: translateX(-50%);
  }

  @media (width <= 700px) {
    .cover-viewer {
      padding: 56px 16px 64px;
    }

    .cover-viewer__img {
      max-width: 92vw;
      max-height: calc(100vh - 190px);
    }

    .cover-viewer__nav {
      top: auto;
      bottom: 16px;
    }

    .cover-viewer__nav--prev {
      left: 16px;
    }

    .cover-viewer__nav--next {
      right: 16px;
    }
  }
</style>
