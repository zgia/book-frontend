<template>
  <!--
    卷插画图集：标题栏 + 缩略图带 + 大图查看器。
    缩略图用后端生成的 WebP 展示版，点开后默认也是展示版；
    「查看原图」通过鉴权接口取原图，由 MediaViewer 负责。
  -->
  <section v-if="items.length" class="illu-gallery" :class="{ 'is-compact': compact }">
    <header class="illu-gallery__head">
      <h3 class="illu-gallery__title">
        {{ $t('illustration.title') }}
        <span class="illu-gallery__count u-num">{{ items.length }}</span>
      </h3>
      <p class="illu-gallery__hint">{{ $t('illustration.hint') }}</p>
    </header>

    <ul class="illu-gallery__strip">
      <li v-for="(item, idx) in items" :key="item.id" class="illu-card">
        <button
          type="button"
          class="illu-card__thumb"
          :title="item.title || $t('illustration.view')"
          @click="open(idx)"
        >
          <img
            class="illu-card__img"
            :src="item.display"
            :alt="item.title || $t('illustration.title')"
            loading="lazy"
          />
          <span v-if="item.is_cover" class="illu-card__badge">{{
            $t('illustration.is_cover')
          }}</span>
        </button>
        <p class="illu-card__title" :title="item.title">
          {{ item.title || $t('illustration.untitled', { n: idx + 1 }) }}
        </p>
      </li>
    </ul>

    <MediaViewer ref="viewerRef" :book-id="bookId" :volume-id="volumeId" :items="mediaItems" />
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import type { Illustration } from '~/http/api';
  import type { MediaItem } from '~/models';
  import { _t } from '~/locales';
  import MediaViewer from '~/components/ui/MediaViewer.vue';

  const props = withDefaults(
    defineProps<{
      bookId: number;
      volumeId: number;
      items: Illustration[];
      // 紧凑模式用于编辑卷对话框
      compact?: boolean;
    }>(),
    { compact: false },
  );

  const { bookId, volumeId } = props;

  const mediaItems = computed<MediaItem[]>(() =>
    props.items.map((item, idx) => ({
      id: item.id,
      display: item.display,
      title: item.title || _t('illustration.untitled', { n: idx + 1 }),
      caption: item.caption,
      width: item.width,
      height: item.height,
    })),
  );

  const viewerRef = ref<InstanceType<typeof MediaViewer> | null>(null);

  const open = (idx: number) => {
    viewerRef.value?.open(idx);
  };

  // 供外部直接打开展示
  defineExpose({ open });
</script>

<style scoped>
  .illu-gallery {
    margin-top: 16px;
  }

  .illu-gallery__head {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: baseline;
    margin-bottom: 10px;
  }

  .illu-gallery__title {
    display: inline-flex;
    gap: 6px;
    align-items: baseline;
    margin: 0;
    font-family: var(--app-font-serif);
    font-size: 14.5px;
    font-weight: 500;
    color: var(--app-ink);
  }

  .illu-gallery__count {
    font-size: 11.5px;
    color: var(--app-ink-3);
    letter-spacing: 0.04em;
  }

  .illu-gallery__hint {
    margin: 0;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  .illu-gallery__strip {
    display: flex;
    gap: 12px;
    padding: 2px 2px 6px;
    margin: 0;
    overflow-x: auto;
    list-style: none;
    scrollbar-color: var(--app-line-2) transparent;
    scrollbar-width: thin;
  }

  .illu-card {
    flex: none;
    width: 104px;
    margin: 0;
  }

  .illu-gallery.is-compact .illu-card {
    width: 84px;
  }

  .illu-card__thumb {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 3 / 4;
    padding: 0;
    overflow: hidden;
    cursor: zoom-in;
    background: var(--app-raised);
    border: 1px solid var(--app-line-2);
    border-radius: 4px;
    transition:
      border-color 0.15s var(--app-ease),
      box-shadow 0.15s var(--app-ease);
  }

  .illu-card__thumb:hover {
    border-color: var(--app-accent-line);
    box-shadow: 0 6px 16px rgb(0 0 0 / 18%);
  }

  .illu-card__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .illu-card__badge {
    position: absolute;
    top: 4px;
    left: 4px;
    padding: 1px 5px;
    font-size: 10px;
    color: #fff;
    background: rgb(31 27 22 / 72%);
    border-radius: 3px;
    backdrop-filter: blur(2px);
  }

  .illu-card__title {
    margin: 5px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--app-ink-2);
    white-space: nowrap;
  }

  @media (width <= 700px) {
    .illu-card {
      width: 88px;
    }
  }
</style>
