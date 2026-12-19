<template>
  <figure
    class="book-cover"
    :class="{ 'book-cover--image': hasCover, 'book-cover--zoomable': hasCover }"
  >
    <img
      v-if="hasCover"
      class="book-cover__image"
      :src="currentSrc"
      :alt="`${title} 的封面`"
      loading="lazy"
      :title="$t('cover.view_larger')"
      @error="onImageError"
      @click="openPreview"
    />
    <!-- 点击封面弹出大图；缩略图隐藏，只借用它的查看器 -->
    <CoverPreview
      v-if="hasCover"
      ref="previewRef"
      class="book-cover__preview"
      size="large"
      :src="currentSrc"
      :alt="`${title} 的封面`"
      :gallery="[{ src: currentSrc, alt: `${title} 的封面`, caption: title }]"
    />
    <div v-else class="book-cover__paper">
      <span class="book-cover__spine" aria-hidden="true" />
      <div class="book-cover__top">
        <span class="book-cover__cat">{{ category || '未分类' }}</span>
        <BrandMark class="book-cover__seal" :size="26" />
      </div>
      <div class="book-cover__bottom">
        <p class="book-cover__title">{{ title }}</p>
        <span class="book-cover__rule" aria-hidden="true" />
        <p class="book-cover__author">
          <template v-if="authorNames.length">
            <template v-for="(name, i) in authorNames" :key="`${name}-${i}`">
              <span v-if="i" class="author-sep" aria-hidden="true">×</span>
              <span>{{ name }}</span>
            </template>
          </template>
          <span v-else>佚名</span>
        </p>
      </div>
    </div>
  </figure>
</template>
<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { splitAuthors } from '~/utils';
  import BrandMark from '~/components/ui/BrandMark.vue';
  import CoverPreview from '~/components/ui/CoverPreview.vue';

  const props = defineProps<{
    title: string;
    author?: string;
    category?: string;
    cover?: string;
    alias?: string;
  }>();

  const imageFailed = ref(false);
  const candidateIndex = ref(0);

  // 数据库里可能是 .jpg，但实际文件存成了 .webp / .png，逐个回退一次
  const candidates = computed(() => {
    if (!props.cover) return [];
    const list = [props.cover];
    if (/\.jpe?g$/i.test(props.cover)) {
      list.push(props.cover.replace(/\.jpe?g$/i, '.webp'));
      list.push(props.cover.replace(/\.jpe?g$/i, '.png'));
    }
    return list;
  });

  const currentSrc = computed(() => candidates.value[candidateIndex.value] || '');
  const hasCover = computed(() => !!currentSrc.value && !imageFailed.value);
  // 合著作者在封面上也按圆点分隔，与详情页、列表保持一致
  const authorNames = computed(() => splitAuthors(props.author));

  const onImageError = () => {
    if (candidateIndex.value < candidates.value.length - 1) {
      candidateIndex.value += 1;
    } else {
      imageFailed.value = true;
    }
  };

  const previewRef = ref<InstanceType<typeof CoverPreview> | null>(null);

  // 点封面图片 = 打开大图预览
  const openPreview = () => {
    previewRef.value?.open();
  };

  watch(
    () => props.cover,
    () => {
      candidateIndex.value = 0;
      imageFailed.value = false;
    },
  );
</script>
<style scoped>
  .book-cover {
    position: relative;
    width: 100%;
    max-width: 232px;
    aspect-ratio: 3 / 4;
    margin: 0;
    overflow: hidden;
    background: var(--app-cover);
    border-radius: 4px 10px 10px 4px;
    box-shadow: var(--app-shadow-cover);
  }

  .book-cover--image {
    background: var(--app-raised);
  }

  .book-cover__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .book-cover--zoomable .book-cover__image {
    cursor: zoom-in;
  }

  .book-cover--zoomable:hover .book-cover__image {
    filter: brightness(1.04);
  }

  /* 只借用 CoverPreview 的查看器做触发，缩略图本身不显示 */
  .book-cover__preview {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .book-cover__paper {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 18px 18px 20px 26px;
    background:
      linear-gradient(165deg, rgb(255 255 255 / 55%), transparent 46%),
      linear-gradient(180deg, var(--app-panel), var(--app-cover));
  }

  .book-cover__spine {
    position: absolute;
    inset: 0 auto 0 0;
    width: 8px;
    background: rgb(31 27 22 / 9%);
    border-right: 1px solid rgb(31 27 22 / 8%);
  }

  html.dark .book-cover__spine {
    background: rgb(0 0 0 / 35%);
    border-right-color: rgb(255 255 255 / 5%);
  }

  .book-cover__top {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    justify-content: space-between;
  }

  .book-cover__cat {
    padding: 1px 7px;
    font-size: 11px;
    color: var(--app-ink-3);
    letter-spacing: 0.04em;
    border: 1px solid var(--app-line-2);
    border-radius: 4px;
  }

  .book-cover__bottom {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .book-cover__title {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    -webkit-line-clamp: 3;
    font-family: var(--app-font-serif);
    font-size: 22px;
    font-weight: 500;
    line-height: 1.45;
    color: var(--app-ink);
    letter-spacing: 0.02em;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
  }

  .book-cover__rule {
    width: 24px;
    height: 1px;
    background: var(--app-accent);
    opacity: 0.65;
  }

  .book-cover__author {
    margin: 0;
    font-size: 12px;
    color: var(--app-ink-3);
    letter-spacing: 0.04em;
  }

  @media (width <= 900px) {
    .book-cover {
      max-width: 156px;
    }

    .book-cover__paper {
      padding: 14px 14px 16px 20px;
    }

    .book-cover__title {
      font-size: 18px;
    }
  }
</style>
