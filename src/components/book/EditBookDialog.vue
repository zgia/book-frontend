<template>
  <el-dialog
    :model-value="true"
    append-to-body
    top="4vh"
    close-icon="IconoirXmarkCircle"
    :width="props.dgwidth"
    :close-on-press-escape="false"
    :before-close="handleClose"
    @opened="closeLoading"
    :title="pageTitle"
  >
    <el-form
      :inline="true"
      :model="bookForm"
      ref="ruleFormRef"
      label-position="top"
      label-width="auto"
      :rules="rules"
      size="large"
      class="book-form"
    >
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="book-form__row">
        <el-form-item :label="$t('book.title')" label-position="left" prop="title">
          <el-input
            v-model.trim="bookForm.title"
            ref="titleRef"
            clearable
            autocomplete="off"
            :placeholder="$t('book.title_placeholder')"
          />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="book-form__row">
        <el-form-item :label="$t('book.alias')" label-position="left" prop="alias">
          <el-input
            v-model.trim="bookForm.alias"
            clearable
            autocomplete="off"
            :placeholder="$t('book.alias_placeholder')"
          />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="book-form__row">
        <el-form-item :label="$t('book.author')" label-position="left" prop="author">
          <el-input-tag
            v-model="authorTags"
            class="author-tags"
            clearable
            :placeholder="$t('book.author_placeholder')"
          />
          <p class="author-multi-tip">{{ $t('book.author_multi_tip') }}</p>
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="book-form__row">
        <el-form-item :label="$t('book.category')" label-position="left" prop="category_id">
          <el-select
            v-model="bookForm.category_id"
            class="category-select"
            clearable
            :placeholder="$t('book.select_category_placeholder')"
          >
            <el-option
              v-for="item in gostore.categories"
              :key="item.id"
              :label="item.title"
              :value="String(item.id)"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="book-form__row">
        <el-form-item :label="$t('book.source')" label-position="left" prop="source">
          <el-input
            v-model="bookForm.source"
            clearable
            autocomplete="off"
            :placeholder="$t('book.source_placeholder')"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="book-form__row">
        <el-form-item :label="$t('book.summary')" label-position="left" prop="summary">
          <div class="summary-toolbar">
            <ContentFormatSwitch
              v-model="bookForm.summary_format"
              :aria-label="$t('book.summary_format')"
              @update:model-value="previewSummary = false"
            />
            <el-button
              v-if="bookForm.summary_format === 'markdown'"
              link
              type="primary"
              :disabled="!bookForm.summary"
              @click="previewSummary = !previewSummary"
            >
              {{ previewSummary ? $t('common.btn_edit') : $t('common.btn_preview') }}
            </el-button>
            <template v-if="canGenerate">
              <el-button v-if="generating" size="small" @click="stopGeneration">
                {{ $t('assistant.stop') }}
              </el-button>
              <el-button
                v-else-if="!draft"
                type="primary"
                plain
                size="small"
                :disabled="saving"
                @click="generate"
              >
                <i-tabler-sparkles aria-hidden="true" />{{ $t('book.generate_summary') }}
              </el-button>
            </template>
          </div>
          <MarkdownContent
            v-if="previewSummary"
            class="summary-preview"
            :source="bookForm.summary"
          />
          <el-input
            v-else
            type="textarea"
            v-model="bookForm.summary"
            :rows="4"
            autocomplete="off"
          />
          <div v-if="generating" class="summary-status" role="status">
            <span class="comment-thread__spinner" aria-hidden="true" />
            {{ $t('book.generating_summary') }}
          </div>
          <p v-if="generationError" class="summary-error" role="alert">{{ generationError }}</p>
          <section v-if="draft && canGenerate" class="summary-review" aria-live="polite">
            <strong>{{ $t('book.summary_draft') }}</strong>
            <p class="summary-review__text">{{ draft }}</p>
            <p class="summary-review__hint">{{ $t('book.review_hint') }}</p>
            <div class="summary-review__actions">
              <el-button size="small" :disabled="generating" @click="discardDraft">{{
                $t('book.discard_draft')
              }}</el-button>
              <el-button size="small" :disabled="generating" @click="generate">{{
                $t('book.regenerate_summary')
              }}</el-button>
              <el-button size="small" :disabled="generating" type="primary" @click="adoptDraft">{{
                $t('book.adopt_draft')
              }}</el-button>
            </div>
          </section>
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="book-form__row">
        <el-form-item :label="$t('book.cover')" label-position="left" class="cover-item">
          <CoverField
            kind="book"
            :book-id="bookForm.id"
            :id="bookForm.id"
            :cover="cover"
            :title="bookForm.title"
            @change="onCoverChanged"
          />
        </el-form-item>
      </el-col>
    </el-form>
    <template #footer>
      <el-divider class="dialog-divider" />
      <span class="dialog-footer cp-footer">
        <span class="keycap">{{ newbookShortcut() }}</span>
        <span>
          <el-button size="small" icon="IconoirXmark" @click="hideme()">{{
            $t('common.btn_cancel')
          }}</el-button>
          <el-button
            size="small"
            icon="IconoirCheck"
            type="primary"
            :loading="saving"
            :disabled="saveDisabled"
            @click="submitForm(ruleFormRef)"
            >{{ $t('common.btn_save') }}</el-button
          >
        </span>
      </span>
    </template>
  </el-dialog>
</template>
<script lang="ts" setup>
  import { nextTick } from 'vue';
  import type { FormInstance, FormRules } from 'element-plus';
  import { ElMessage } from 'element-plus';
  import { BookService } from '~/http';
  import { Book } from '~/models';
  import { intval, newbookShortcut, splitAuthors } from '~/utils';
  import { generateBookSummary } from '~/http/chapterAssistant';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';
  import CoverField from '~/components/ui/CoverField.vue';

  import ContentFormatSwitch from './ContentFormatSwitch.vue';
  import MarkdownContent from './MarkdownContent.vue';

  const gostore = useOptionsStore();
  const previewSummary = ref(false);

  // 关闭窗口
  const handleClose = (done: () => void) => {
    hideme();
    done();
  };

  const titleRef = ref<HTMLInputElement | null>(null);
  const ruleFormRef = ref<FormInstance>();
  const bookForm: Book = reactive({
    id: 0,
    title: '',
  });

  const props = defineProps(['book', 'dgwidth']);
  const pageTitle = props.book.id ? _t('book.dialog_edit_book') : _t('book.dialog_add_book');
  for (var i in props.book) {
    bookForm[i] = props.book[i];
  }
  bookForm.summary_format ??= 'text';
  if (!bookForm.category_id) {
    bookForm.category_id = '';
  } else {
    // 下拉选项统一用字符串值，避免数字/字符串不一致导致回显不上
    bookForm.category_id = String(bookForm.category_id);
  }

  // 评分不再在表单里编辑（改到列表页/目录页的更多菜单），
  // 这里记下原值，提交时带上，避免同一接口的“单独评分”分支误判。
  const originRate = intval(bookForm.rate);

  // 作者在表单里以标签形式编辑，保存时再拼回 “×” 分隔的字符串。
  const authorTags = ref<string[]>(splitAuthors(bookForm.author));

  // 封面单独走接口，保存表单时不再提交 cover 字段
  const cover = ref(bookForm.cover || '');

  // 封面上传/删除后立即回写当前图书，返回列表时封面已是最新
  const onCoverChanged = (book: Book) => {
    cover.value = book?.cover || '';
    bookForm.cover = cover.value;

    // 详情页正在看的同一本书，同步封面，无需重新加载
    if (gostore.book && gostore.book.id === bookForm.id) {
      gostore.book.cover = cover.value;
    }
  };

  const rules = reactive<FormRules>({
    title: [
      {
        required: true,
        message: _t('book.dialog_book_title_is_empty'),
        trigger: 'blur',
      },
    ],
  });

  const submitForm = async (formEl: FormInstance | undefined) => {
    if (!formEl) return;
    await formEl.validate((valid) => {
      if (valid) {
        update();
      }
    });
  };

  const emit = defineEmits(['hide', 'closeLoading', 'update']);
  const saving = ref(false);

  const user = useUserStore();
  const canGenerate = computed(
    () => bookForm.id > 0 && user.canEdit && gostore.ollamaModels.length > 0,
  );
  const draft = ref('');
  const generationError = ref('');
  const request = shallowRef<AbortController>();
  const generating = computed(() => !!request.value);
  const saveDisabled = computed(
    () => saving.value || generating.value || !!draft.value || !user.canEdit,
  );

  function stopGeneration() {
    request.value?.abort();
    request.value = undefined;
  }

  function discardDraft() {
    draft.value = '';
    generationError.value = '';
  }

  async function generate() {
    if (!canGenerate.value || generating.value || saving.value) return;
    const controller = new AbortController();
    request.value = controller;
    generationError.value = '';
    try {
      const text = await generateBookSummary(bookForm.id, controller.signal);
      if (!controller.signal.aborted) draft.value = text;
    } catch (err) {
      if (!controller.signal.aborted) {
        generationError.value =
          err instanceof TypeError || err instanceof SyntaxError
            ? _t('assistant.interrupted')
            : (err as Error).message;
      }
    } finally {
      if (request.value === controller) request.value = undefined;
    }
  }

  // 采用只修改本地表单，保留用户选择的纯文本或 Markdown 格式。
  function adoptDraft() {
    if (!canGenerate.value || generating.value || !draft.value) return;
    bookForm.summary = draft.value;
    previewSummary.value = false;
    discardDraft();
  }

  onBeforeUnmount(stopGeneration);
  watch(canGenerate, (enabled) => {
    if (!enabled) {
      stopGeneration();
      discardDraft();
    }
  });

  const update = () => {
    if (saveDisabled.value) {
      return;
    }

    // 分类没选时传 0（未分类），空字符串传给后端会被当成 0，这里显式写清楚
    if (!bookForm.category_id) {
      bookForm.category_id = 0;
    }

    // 后端只要 rate 非 0 且 title 为空，就把请求当成“单独评分”；
    // 所以编辑表单必须带上原有评分，否则会顺带把评分清成 0，
    // 或者在没有书名时被误判为评分请求。
    if (!bookForm.rate) {
      bookForm.rate = originRate;
    }

    // 标签 → “×” 连接的作者串；后端仍按单个字符串保存。
    // 标签本身若残留 ×（比如整串被当成一个标签），这里再拆一次。
    bookForm.author = authorTags.value.flatMap((tag) => splitAuthors(tag)).join('×');

    saving.value = true;

    BookService.updateBook(bookForm)
      .then((resp) => {
        void gostore.getOptions().catch(() => undefined);
        ElMessage.success(_t('book.saved_ok', { title: bookForm.title }));
        bookForm.id = resp.data.id;

        emit('update', bookForm);
        hideme();
      })
      .catch((err) => {
        ElMessage.error('BOOKCERR: ' + _t('book.saved_error', { err: err.msg || err }));
      })
      .finally(() => {
        saving.value = false;
      });
  };

  const closeLoading = () => {
    emit('closeLoading');

    // 自动焦点
    nextTick(() => {
      (titleRef.value as HTMLInputElement).focus();
    });
  };

  const hideme = () => {
    stopGeneration();
    gostore.dialogPopup = false;
    emit('hide');
  };
</script>
<style scoped>
  .dialog-footer.cp-footer {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
  }

  /*
   * 表单是 inline 模式，Element Plus 会给每个表单项加 32px 右外边距；
   * 而这里的列直接放在 form 里（没有 el-row 提供 gutter），
   * 于是两个半宽列之间既没有空隙、又因为外边距被挤出容器。
   * 统一改成：列内边距提供列间距，表单项自身不再带外边距。
   */

  .book-form .book-form__row {
    padding-right: 16px;
    padding-left: 16px;
    margin-bottom: 0;
  }

  .book-form .book-form__row:first-child {
    padding-top: 0;
  }

  .book-form :deep(.el-form-item) {
    margin-right: 0;
    margin-bottom: 20px;
  }

  .summary-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 8px;
  }

  .summary-toolbar .ep-button {
    margin-left: 0;
  }

  .summary-toolbar svg {
    margin-right: 4px;
  }

  .summary-status,
  .summary-error,
  .summary-review {
    box-sizing: border-box;
    width: 100%;
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 1.6;
  }

  .summary-status {
    display: flex;
    gap: 8px;
    align-items: center;
    color: var(--app-ink-3);
  }

  .summary-error {
    color: var(--app-negative);
  }

  .summary-review {
    padding: 12px;
    background: var(--app-sunken);
    border: 1px solid var(--app-line-2);
    border-radius: 8px;
  }

  .summary-review__text {
    margin: 6px 0;
    font-size: 14px;
    line-height: 1.8;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .summary-review__hint {
    margin: 0 0 10px;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  .summary-review__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }

  .summary-review__actions .ep-button {
    margin-left: 0;
  }

  .summary-preview {
    box-sizing: border-box;
    width: 100%;
    min-height: 7em;
    max-height: 36vh;
    padding: 8px 12px;
    overflow: auto;
    line-height: 1.85;
    overflow-wrap: anywhere;
    border: 1px solid var(--app-line-2);
    border-radius: 6px;
  }

  .category-select {
    width: 100%;
  }

  .author-tags {
    width: 100%;
  }

  .author-multi-tip {
    width: 100%;
    margin: 4px 0 0;
    font-size: 12px;
    line-height: 1.4;
    color: var(--app-ink-3);
  }
</style>
