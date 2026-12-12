<template>
  <span
    class="rate-stars"
    :class="[`rate-stars--${size}`, `rate-stars--${tone}`]"
    role="img"
    :aria-label="`${value} / 5`"
  >
    <component
      :is="i <= value ? IconStarFilled : IconStar"
      v-for="i in 5"
      :key="i"
      class="rate-stars__star"
      :class="{ 'is-on': i <= value }"
    />
  </span>
</template>
<script lang="ts" setup>
  import IconStar from '~icons/tabler/star';
  import IconStarFilled from '~icons/tabler/star-filled';

  withDefaults(
    defineProps<{
      value?: number;
      size?: 'sm' | 'md' | 'lg';
      tone?: 'neutral' | 'accent';
    }>(),
    { value: 0, size: 'md', tone: 'neutral' },
  );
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
