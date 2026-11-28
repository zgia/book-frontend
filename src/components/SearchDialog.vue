<template>
  <el-dialog
    :model-value="true"
    append-to-body
    top="8vh"
    close-icon="IconoirXmarkCircle"
    :close-on-press-escape="false"
    :before-close="handleClose"
    @opened="closeLoading"
    :title="$t('search.search')"
    :width="props.dgwidth"
  >
    <el-form
      :model="searchForm"
      size="large"
      class="search-form"
      @submit.prevent
      @keyup.enter="submitForm()"
    >
      <el-form-item prop="q">
        <el-input
          clearable
          v-model.trim="searchForm.q"
          ref="queryRef"
          :placeholder="$t('search.dialog_input_placeholder')"
        >
          <template #append>
            <el-button
              icon="IconoirSearch"
              @click="submitForm()"
              class="btn-search"
            />
          </template>
        </el-input>
      </el-form-item>
      <el-form-item prop="sm" class="dialog-modes">
        <div class="dialog-modes__row">
          <el-segmented
            v-model="searchForm.sm"
            :options="modeOptions"
            size="large"
            block
            class="mode-switch"
            @change="changeSearchMode"
          />
        </div>
      </el-form-item>
      <el-form-item prop="inbook" style="margin-bottom: 0">
        <el-checkbox
          v-if="showSearchInBook"
          v-model="searchForm.inbook"
          :label="$t('search.search_in_book', { title: gostore.book?.title })"
          size="large"
        />
      </el-form-item>
    </el-form>
  </el-dialog>
</template>
<script lang="ts" setup>
  import { nextTick } from 'vue'
  import { ElMessage } from 'element-plus'
  import { useOptionsStore } from '~/stores'
  import { searchModeList } from '~/models'
  import { _t } from '~/locales'

  const gostore = useOptionsStore()
  const router = useRouter()

  // 搜索类别，移除categ
  const searchModes = searchModeList.slice(0, -1)
  const modeOptions = computed(() =>
    searchModes.map((sml) => ({
      label: _t('search.dialog_select_' + sml),
      value: sml,
    })),
  )

  // 对话框宽度
  const props = defineProps(['dgwidth'])

  // 关闭窗口
  const handleClose = (done: () => void) => {
    hideme()
    done()
  }

  const queryRef = ref<HTMLInputElement | null>(null)
  const searchForm = reactive({ q: '', sm: 'title', inbook: true })

  // 不在切换模式/失焦时弹表单校验；空关键字只在实际提交时提示
  const submitForm = () => {
    if (!searchForm.q) {
      ElMessage.warning(_t('search.query_is_empty'))
      return
    }

    search()
    hideme()
  }

  // 是否显示“在xxx中搜索”
  const showSearchInBook = ref(false)
  const changeSearchMode = () => {
    showSearchInBook.value =
      searchForm.sm === 'content' && (gostore.book?.id ? true : false)
  }

  const search = () => {
    const routeName = searchForm.sm === 'content' ? 'search' : 'booklist'
    const query = { q: searchForm.q, sm: searchForm.sm }
    if (searchForm.sm === 'content' && searchForm.inbook) {
      query['book_id'] = gostore.book?.id
    }

    gostore.query = searchForm.sm === 'title' ? searchForm.q : ''

    router.push({ name: routeName, query: query })
  }

  const emit = defineEmits(['hide', 'closeLoading'])
  const closeLoading = () => {
    emit('closeLoading')

    // 自动焦点
    nextTick(() => {
      ;(queryRef.value as HTMLInputElement).focus()
    })
  }

  const hideme = () => {
    gostore.dialogPopup = false
    emit('hide')
  }
</script>
<style scoped>
  .search-form :deep(.ep-form-item) {
    margin-bottom: 16px;
  }

  .dialog-modes__row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
  }

  .mode-switch {
    flex: 1 1 auto;
    padding: 2px;
    border-radius: 9px;
    background: var(--app-raised);
    --ep-segmented-item-selected-bg-color: var(--app-panel);
    --ep-segmented-item-selected-color: var(--app-ink);
    --ep-segmented-item-hover-bg-color: rgba(255, 255, 255, 0.5);
  }

  .mode-switch :deep(.ep-segmented__item-selected) {
    border-radius: 7px;
    box-shadow: 0 1px 2px rgba(31, 27, 22, 0.08);
  }

  .mode-switch :deep(.ep-segmented__item) {
    padding: 0 12px;
    font-size: 13px;
    color: var(--app-ink-3);
  }

  .mode-switch :deep(.ep-segmented__item.is-selected) {
    color: var(--app-ink);
    font-weight: 500;
  }

</style>
