<template>
  <span
    class="rate-stars"
    :class="[
      `rate-stars--${size}`,
      `rate-stars--${tone}`,
      { 'rate-stars--outlines': outlines, 'is-compact': compact },
    ]"
    role="img"
    :aria-label="`${value} / ${max}`"
  >
    <IconStar v-if="isVoid" class="rate-stars__star is-void" />
    <template v-else>
      <component
        :is="i <= value && !outlines ? IconStarFilled : IconStar"
        v-for="i in count"
        :key="i"
        class="rate-stars__star"
        :class="{ 'is-on': i <= value }"
      />
    </template>
  </span>
</template>
<script lang="ts" setup>
  import IconStar from '~icons/tabler/star';
  import IconStarFilled from '~icons/tabler/star-filled';

  const props = withDefaults(
    defineProps<{
      value?: number;
      size?: 'sm' | 'md' | 'lg';
      tone?: 'neutral' | 'accent';
      /** 选中星也用描边渲染，只以边框颜色区分（中空样式） */
      outlines?: boolean;
      /** 评分满分；compact 时只渲染实际点亮的星星 */
      max?: 5 | 10;
      compact?: boolean;
    }>(),
    { value: 0, size: 'md', tone: 'neutral', outlines: false, max: 5, compact: false },
  );

  // 未评分时只显示一颗淡色占位星，避免整格空白、也避免和 1 分混淆
  const isVoid = computed(() => props.compact && props.value <= 0);

  const count = computed(() => {
    if (!props.compact) return props.max;
    return Math.max(0, Math.min(props.max, props.value));
  });
</script>
<style scoped>
  .rate-stars {
    display: inline-flex;
    gap: 2px;
    align-items: center;
  }

  .rate-stars__star {
    width: 15px;
    height: 15px;
    color: var(--app-ink-3);
    opacity: 0.45;
  }

  .rate-stars__star.is-on {
    color: var(--app-ink-2);
    opacity: 1;
  }

  .rate-stars--accent .rate-stars__star.is-on {
    color: var(--app-accent);
  }

  /* 中空：选中星不填充，边框用星星主色 */
  .rate-stars--outlines .rate-stars__star.is-on {
    color: var(--app-accent);
    opacity: 1;
  }

  /* 中空 · 只显示实有评分：没有未点亮的对比，星星统一用主色 */
  .rate-stars--outlines.is-compact .rate-stars__star.is-on {
    color: var(--app-accent);
    opacity: 1;
  }

  .rate-stars--outlines .rate-stars__star.is-void {
    color: var(--app-ink-3);
    opacity: 0.45;
  }

  .rate-stars--sm {
    gap: 1.5px;
  }

  .rate-stars--sm .rate-stars__star {
    width: 12px;
    height: 12px;
  }

  .rate-stars--lg .rate-stars__star {
    width: 18px;
    height: 18px;
  }
</style>
