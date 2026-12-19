<template>
  <img
    class="brand-mark"
    src="/logo.png"
    alt=""
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: `${radius}px`,
    }"
  />
</template>
<script lang="ts" setup>
  withDefaults(defineProps<{ size?: number; radius?: number }>(), {
    size: 22,
    radius: 2,
  });
</script>
<style scoped>
  .brand-mark {
    display: block;
    flex: 0 0 auto;
  }

  /* 浅色纸面直接透明；深色下补一层纸色底，避免深棕图案融进背景 */
  html.dark .brand-mark {
    background: #fbf4e2;
    box-shadow: inset 0 0 0 1px rgb(88 49 27 / 10%);
  }
</style>
