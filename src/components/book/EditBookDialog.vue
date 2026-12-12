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
    >
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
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
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-form-item :label="$t('book.alias')" label-position="left" prop="alias">
          <el-input
            v-model.trim="bookForm.alias"
            clearable
            autocomplete="off"
            :placeholder="$t('book.alias_placeholder')"
          />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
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
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-form-item :label="$t('book.rate')" label-position="left" prop="rate">
          <el-rate v-model="bookForm.rate" />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
        <el-form-item :label="$t('book.category')" label-position="left" prop="source">
          <el-radio-group v-model="bookForm.category_id">
            <el-radio v-for="(item, key) in gostore.categories" :value="item.id" :key="key">{{
              item.title
            }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
        <el-form-item :label="$t('book.source')" label-position="left" prop="source">
          <el-input
            v-model="bookForm.source"
            clearable
            autocomplete="off"
            :placeholder="$t('book.source_placeholder')"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24">
        <el-form-item :label="$t('book.summary')" label-position="left" prop="summary">
          <el-input type="textarea" v-model="bookForm.summary" :rows="4" autocomplete="off" />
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
            :disabled="saving"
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
  import { newbookShortcut, splitAuthors } from '~/utils';
  import { useOptionsStore } from '~/stores';
  import { _t } from '~/locales';

  const gostore = useOptionsStore();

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
  if (!bookForm.category_id) {
    bookForm.category_id = '';
  }

  // 作者在表单里以标签形式编辑，保存时再拼回 “×” 分隔的字符串。
  const authorTags = ref<string[]>(splitAuthors(bookForm.author));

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

  const update = () => {
    if (saving.value) {
      return;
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
