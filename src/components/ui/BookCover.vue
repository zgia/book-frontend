<template>
  <figure class="book-cover" :class="{ 'book-cover--image': hasCover }">
    <img
      v-if="hasCover"
      class="book-cover__image"
      :src="currentSrc"
      :alt="`${title} 的封面`"
      loading="lazy"
      @error="onImageError"
    />
    <div v-else class="book-cover__paper">
      <span class="book-cover__spine" aria-hidden="true" />
      <div class="book-cover__top">
        <span class="book-cover__cat">{{ category || '未分类' }}</span>
        <span class="seal">藏</span>
      </div>
      <div class="book-cover__bottom">
        <p class="book-cover__title">{{ title }}</p>
        <span class="book-cover__rule" aria-hidden="true" />
        <p class="book-cover__author">{{ author || '佚名' }}</p>
      </div>
    </div>
  </figure>
</template>
<script lang="ts" setup>
  import { computed, ref, watch } from 'vue'

  const props = defineProps<{
    title: string
    author?: string
    category?: string
    cover?: string
    alias?: string
  }>()

  const imageFailed = ref(false)
  const candidateIndex = ref(0)

  // 数据库里可能是 .jpg，但实际文件存成了 .webp / .png，逐个回退一次
  const candidates = computed(() => {
    if (!props.cover) return []
    const list = [props.cover]
    if (/\.jpe?g$/i.test(props.cover)) {
      list.push(props.cover.replace(/\.jpe?g$/i, '.webp'))
      list.push(props.cover.replace(/\.jpe?g$/i, '.png'))
    }
    return list
  })

  const currentSrc = computed(() => candidates.value[candidateIndex.value] || '')
  const hasCover = computed(() => !!currentSrc.value && !imageFailed.value)

  const onImageError = () => {
    if (candidateIndex.value < candidates.value.length - 1) {
      candidateIndex.value += 1
    } else {
      imageFailed.value = true
    }
  }

  watch(
    () => props.cover,
    () => {
      candidateIndex.value = 0
      imageFailed.value = false
    },
  )
</script>
<style scoped>
  .book-cover {
    position: relative;
    width: 100%;
    max-width: 232px;
    margin: 0;
    aspect-ratio: 3 / 4;
    border-radius: 4px 10px 10px 4px;
    background: var(--app-cover);
    box-shadow: var(--app-shadow-cover);
    overflow: hidden;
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

  .book-cover__paper {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 18px 18px 20px 26px;
    background:
      linear-gradient(165deg, rgba(255, 255, 255, 0.55), transparent 46%),
      linear-gradient(180deg, var(--app-panel), var(--app-cover));
  }

  .book-cover__spine {
    position: absolute;
    inset: 0 auto 0 0;
    width: 8px;
    background: rgba(31, 27, 22, 0.09);
    border-right: 1px solid rgba(31, 27, 22, 0.08);
  }

  html.dark .book-cover__spine {
    background: rgba(0, 0, 0, 0.35);
    border-right-color: rgba(255, 255, 255, 0.05);
  }

  .book-cover__top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .book-cover__cat {
    padding: 1px 7px;
    border: 1px solid var(--app-line-2);
    border-radius: 4px;
    color: var(--app-ink-3);
    font-size: 11px;
    letter-spacing: 0.04em;
  }

  .book-cover__bottom {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .book-cover__title {
    display: -webkit-box;
    overflow: hidden;
    margin: 0;
    color: var(--app-ink);
    font-family: var(--app-font-serif);
    font-size: 22px;
    font-weight: 500;
    line-height: 1.45;
    letter-spacing: 0.02em;
    word-break: break-word;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }

  .book-cover__rule {
    width: 24px;
    height: 1px;
    background: var(--app-accent);
    opacity: 0.65;
  }

  .book-cover__author {
    margin: 0;
    color: var(--app-ink-3);
    font-size: 12px;
    letter-spacing: 0.04em;
  }

  @media (max-width: 900px) {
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
