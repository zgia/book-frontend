<template>
  <!--
    卷的视觉素材：封面在前，插画在后，同尺寸并排，不显示名称，点击看大图。
    没有封面也没有插画时整个组件不渲染，不会留下空白占位。
  -->
  <div v-if="items.length" class="volume-media">
    <button
      v-for="(item, index) in items"
      :key="item.key"
      type="button"
      class="volume-media__thumb"
      :class="{ 'is-cover': item.isCover }"
      :title="item.isCover ? $t('illustration.view_cover') : $t('illustration.view')"
      @click="open(index)"
    >
      <img
        class="volume-media__img"
        :src="item.media.display"
        :alt="item.media.title"
        loading="lazy"
      />
      <span v-if="item.isCover" class="volume-media__badge">{{ $t('illustration.is_cover') }}</span>
    </button>

    <MediaViewer ref="viewerRef" :book-id="bookId" :volume-id="volumeId" :items="mediaItems" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import type { Illustration } from '~/http/api';
  import type { MediaItem } from '~/models';
  import MediaViewer from '~/components/ui/MediaViewer.vue';

  const props = defineProps<{
    bookId: number;
    volumeId: number;
    // 卷封面地址：可能是某张插画，也可能是单独上传的图，或为空
    cover?: string;
    illustrations?: Illustration[];
    coverTitle?: string;
  }>();

  // 封面如果就是某张插画（is_cover 或地址相同），那张插画只出现一次
  const coverIllustration = computed<Illustration | undefined>(() => {
    const illustrations = props.illustrations ?? [];
    return (
      illustrations.find((item) => item.is_cover) ??
      (props.cover ? illustrations.find((item) => item.display === props.cover) : undefined)
    );
  });

  type Thumb = { key: string; isCover: boolean; media: MediaItem };

  const items = computed<Thumb[]>(() => {
    const list: Thumb[] = [];
    const coverInList = coverIllustration.value;

    // 封面是单独上传的图（不在插画里）时，才单独排一个封面缩略图，排在最后
    const standaloneCover: Thumb | null =
      props.cover && !coverInList
        ? {
            key: 'cover',
            isCover: true,
            media: {
              display: props.cover,
              title: props.coverTitle || '',
            },
          }
        : null;

    for (const item of props.illustrations ?? []) {
      const isCover = coverInList?.id === item.id;
      list.push({
        key: `i-${item.id}`,
        isCover,
        media: {
          id: item.id,
          display: item.display,
          title: item.title,
          caption: item.caption,
          width: item.width,
          height: item.height,
        },
      });
    }

    // 单独上传的封面放最后：它不是插画，放在末尾不打断插画的顺序
    if (standaloneCover) {
      list.push(standaloneCover);
    }

    return list;
  });

  const mediaItems = computed<MediaItem[]>(() => items.value.map((item) => item.media));

  const viewerRef = ref<InstanceType<typeof MediaViewer> | null>(null);

  const open = (index: number) => {
    viewerRef.value?.open(index);
  };
</script>

<style scoped>
  .volume-media {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
    max-width: 232px;
    margin-left: auto;
  }

  .volume-media__thumb {
    position: relative;
    width: 72px;
    aspect-ratio: 3 / 4;
    padding: 0;
    overflow: hidden;
    cursor: zoom-in;
    background: var(--app-raised);
    border: 1px solid var(--app-line-2);
    border-radius: 3px;
    transition:
      border-color 0.15s var(--app-ease),
      box-shadow 0.15s var(--app-ease);
  }

  .volume-media__thumb:hover {
    border-color: var(--app-accent-line);
    box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
  }

  .volume-media__thumb:focus-visible {
    outline: 2px solid var(--app-accent-line);
    outline-offset: 2px;
  }

  .volume-media__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .volume-media__badge {
    position: absolute;
    top: 3px;
    left: 3px;
    padding: 0 4px;
    font-size: 9.5px;
    line-height: 1.5;
    color: #fff;
    background: rgb(31 27 22 / 72%);
    border-radius: 2px;
    backdrop-filter: blur(2px);
  }

  @media (width <= 640px) {
    .volume-media {
      justify-content: flex-start;
      max-width: none;
      margin: 8px 0 0;
    }

    .volume-media__thumb {
      width: 60px;
    }
  }
</style>
