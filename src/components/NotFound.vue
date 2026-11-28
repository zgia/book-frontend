<template>
  <div class="app-page">
    <EmptyState
      :title="$t('ui.notfound_title')"
      :desc="$t('ui.notfound_desc')"
    >
      <el-button type="primary" @click="goHome">{{ $t('ui.back_to_shelf') }}</el-button>
    </EmptyState>
  </div>
</template>
<script lang="ts" setup>
  import EmptyState from '~/components/ui/EmptyState.vue'

  const router = useRouter()
  const goHome = () => router.push({ name: 'booklist' })
</script>
