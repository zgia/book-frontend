<template>
  <div class="app-page editchapter-page">
    <header class="page-head">
      <div class="page-head__main">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-sub">
          <router-link :to="{ name: 'bookindex', params: { book_id: bookid } }" class="link-quiet"
            >《{{ currentBook.title }}》</router-link
          >
        </p>
      </div>
      <div class="page-head__actions">
        <el-button
          icon="IconoirList"
          @click="$router.push({ name: 'bookindex', params: { book_id: bookid } })"
          >{{ $t('common.bookindex') }}</el-button
        >
        <el-button
          icon="IconoirCheck"
          type="primary"
          :loading="saving"
          :disabled="saving"
          @click="submitForm(ruleFormRef)"
          >{{ $t('common.btn_save') }}</el-button
        >
      </div>
    </header>

    <el-form
      class="editchapter"
      :model="opForm"
      ref="ruleFormRef"
      :label-position="lblPos"
      label-width="auto"
      :rules="rules"
      size="large"
    >
      <div class="edit-grid">
        <el-form-item :label="$t('volume.volume')">
          <el-select
            v-model="opForm.volume_id"
            clearable
            :placeholder="$t('chapter.edit_select_volume_placeholder')"
          >
            <el-option
              v-for="item in volumeData"
              :key="item.id"
              :label="item.title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('chapter.edit_content_format_label')" class="edit-format">
          <el-segmented
            v-model="opForm.content_format"
            class="mode-switch"
            size="default"
            :options="[
              { label: $t('chapter.edit_content_format_text'), value: 'text' },
              { label: 'Markdown', value: 'markdown' },
            ]"
          />
        </el-form-item>
      </div>

      <el-form-item :label="$t('chapter.edit_title_label')" prop="title">
        <el-input
          ref="titleRef"
          v-model.trim="opForm.title"
          clearable
          :autofocus="true"
          autocomplete="off"
        />
      </el-form-item>

      <el-form-item :label="$t('chapter.edit_content_label')" prop="content" class="edit-content">
        <el-input type="textarea" v-model="opForm.content" :rows="18" autocomplete="off" />
      </el-form-item>

      <el-form-item :label="$t('chapter.edit_ext_label')" class="edit-ext">
        <div class="ext-fields">
          <div class="ext-field">
            <span class="ext-field__label">{{ $t('common.btn_search') }}</span>
            <el-select
              v-model="selectsv"
              clearable
              class="ext-preset"
              :placeholder="$t('chapter.edit_ext_search_input_placeholder')"
              @change="selectSv()"
            >
              <el-option
                v-for="(key, item) in searchValues"
                :key="key"
                :label="key"
                :value="item"
              />
            </el-select>
            <el-input
              v-model="repla.searchValue"
              clearable
              class="ext-text"
              :placeholder="$t('chapter.edit_ext_search_select_placeholder')"
              autocomplete="off"
            />
          </div>
          <div class="ext-field">
            <span class="ext-field__label">{{ $t('chapter.btn_replace') }}</span>
            <el-select
              v-model="selectrv"
              clearable
              class="ext-preset"
              :placeholder="$t('chapter.edit_ext_replace_input_placeholder')"
              @change="selectRv()"
            >
              <el-option
                v-for="(key, item) in replaceValues"
                :key="key"
                :label="key"
                :value="item"
              />
            </el-select>
            <el-input
              v-model="repla.replaceValue"
              clearable
              class="ext-text"
              :placeholder="$t('chapter.edit_ext_replace_select_placeholder')"
              autocomplete="off"
            />
          </div>
        </div>
      </el-form-item>
    </el-form>

    <div class="edit-actions">
      <el-button-group>
        <el-button icon="IconoirPageSearch" @click="replaceText()">{{
          $t('chapter.btn_replace')
        }}</el-button>
        <el-button
          icon="IconoirInfinite"
          :disabled="opForm.content_format === 'markdown'"
          @click="formatContent()"
          >{{ $t('chapter.btn_format') }}</el-button
        >
        <el-button icon="IconoirRefreshDouble" @click="restoreText()">{{
          $t('chapter.btn_restore')
        }}</el-button>
      </el-button-group>
      <el-button
        icon="IconoirCheck"
        type="primary"
        :loading="saving"
        :disabled="saving"
        @click="submitForm(ruleFormRef)"
        >{{ $t('common.btn_save') }}</el-button
      >
    </div>
  </div>
</template>
<script lang="ts" setup>
  import { onBeforeUnmount, onMounted, nextTick } from 'vue';
  import type { Ref } from 'vue';
  import type { ElInput, FormInstance, FormRules } from 'element-plus';
  import { ElMessage } from 'element-plus';
  import { BookService } from '~/http';
  import { intval } from '~/utils';
  import { Book, Volume, setBookInfo } from '~/models';
  import type { ChapterContentFormat } from '~/models';
  import { useOptionsStore } from '~/stores';
  import { _t } from '~/locales';

  const gostore = useOptionsStore();
  gostore.headerIndex = 'editchapter';

  const router = useRouter();
  const route = useRoute();
  const bookid = ref(intval(route.params.book_id));
  const chapterid = ref(intval(route.params.chapter_id));

  const pageTitle = computed(() =>
    chapterid.value ? _t('chapter.pagetitle_edit_chapter') : _t('chapter.pagetitle_add_chapter'),
  );

  const indent = '　　';

  // 小屏幕时表单标签放到上方
  const lblPos: Ref<'top' | 'left'> = ref('left');
  watch(
    () => gostore.clientWidth,
    (sw) => {
      lblPos.value = sw < 640 ? 'top' : 'left';
    },
    { immediate: true, deep: true },
  );

  const currentBook: Book = reactive({
    id: 0,
    title: '',
  });

  const searchValues = { '/^/': '/^/' };
  const replaceValues = { indent: indent };
  const repla = reactive({ searchValue: '/^/', replaceValue: indent });

  const selectsv = ref('');
  const selectrv = ref('');
  const selectSv = () => {
    repla.searchValue = selectsv.value;
  };
  const selectRv = () => {
    repla.replaceValue = selectrv.value;
  };

  const replaceText = () => {
    const p = repla.searchValue;
    if (p.length < 1) {
      return;
    }

    // 用函数作为替换值，避免替换文本里的 $&、$1 被当成特殊模式
    const replacer = () => repla.replaceValue;

    if (p[0] === '/' && p[p.length - 1] === '/') {
      try {
        const re = new RegExp(p.substring(1, p.length - 1), 'gm');
        opForm.content = opForm.content.replaceAll(re, replacer);
      } catch {
        ElMessage.error(_t('chapter.regex_invalid'));
      }
    } else {
      opForm.content = opForm.content.replaceAll(p, replacer);
    }
  };

  const restoreText = () => {
    opForm.content = originContent.value;
  };

  const titleRef = ref<InstanceType<typeof ElInput>>();
  // 自动焦点
  onMounted(() => {
    nextTick(() => {
      titleRef.value!.input!.focus();
    });
  });

  const ruleFormRef = ref<FormInstance>();
  const opForm = reactive({
    id: chapterid.value,
    title: '',
    content: '',
    content_format: 'text' as ChapterContentFormat,
    volume_id: 0,
    book_id: bookid.value,
  });
  const originContent = ref('');

  const rules = reactive<FormRules>({
    title: [
      {
        required: true,
        message: _t('chapter.edit_title_is_empty'),
        trigger: 'blur',
      },
    ],
    content: [
      {
        required: true,
        message: _t('chapter.edit_content_is_empty'),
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

  const saving = ref(false);

  const update = () => {
    if (saving.value) {
      return;
    }

    saving.value = true;

    BookService.updateChapter(opForm)
      .then(() => {
        ElMessage.success(_t('chapter.saved_ok', { title: opForm.title }));

        if (chapterid.value) {
          router.push({
            name: 'bookchapters',
            params: { book_id: bookid.value, chapter_id: chapterid.value },
          });
        } else {
          router.push({
            name: 'bookindex',
            params: { book_id: bookid.value },
          });
        }
      })
      .catch((err) => {
        ElMessage.error('CHAPERR: ' + _t('chapter.saved_error', { err: err.msg || err }));
      })
      .finally(() => {
        saving.value = false;
      });
  };

  const formatContent = () => {
    // 方法1
    // const reg = /([~|～|"|”|。|！｜」|？|…])\n/ug
    // opForm.content = opForm.content.replaceAll(reg, '$1' + '<br>').replaceAll(/\n/g, '').replaceAll('<br>', '\n')
    // 方法2
    // let txt = ''
    // opForm.content.split('\n').forEach((line) => {
    //   txt = txt + line
    //   if (line.length < 35) {
    //     txt = txt + '\n'
    //   }
    // })
    // 方法3
    opForm.content = opForm.content
      .replaceAll(/\n/g, '')
      .replaceAll(indent, '\n' + indent)
      .replace(/^\n/, '');
  };

  const getChapter = () => {
    if (chapterid.value === 0) {
      return;
    }

    BookService.getChapter({ book_id: bookid.value, id: chapterid.value })
      .then((resp) => {
        const d = resp.data;

        if (d.current) {
          opForm.title = d.current.title;
          opForm.content = d.current.content as string;
          opForm.content_format = d.current.content_format ?? 'text';
          opForm.volume_id = d.current.volume_id as number;
          gostore.chapterTitle = d.current.title || '';

          originContent.value = d.current.content as string;
        }

        setBookInfo(currentBook, d.book);
      })
      .catch((err) => {
        ElMessage.error('CHAPERR: ' + (err.msg || err));
      });
  };
  getChapter();

  onBeforeUnmount(() => {
    gostore.chapterTitle = '';
  });

  const volumeData: Volume[] = reactive([]);
  const getVolumes = () => {
    BookService.getVolumes({ book_id: bookid.value })
      .then((resp) => {
        const d = resp.data;

        if (d.items.length === 0) {
          ElMessage.error('CHAPERR: ' + _t('chapter.add_volume_first'));

          router.push({
            name: 'bookvolumes',
            params: { book_id: bookid.value },
          });

          return;
        }

        volumeData.length = 0;
        volumeData.push(...d.items);

        if (chapterid.value === 0) {
          opForm.volume_id = d.items[d.items.length - 1].id;

          setBookInfo(currentBook, d.book);
        }
      })
      .catch((err) => {
        ElMessage.error('CHAPERR: ' + (err.msg || err));
      });
  };

  getVolumes();

  // 同一组件内切换书/章节时重新加载
  watch(
    () => `${route.params.book_id}/${route.params.chapter_id}`,
    () => {
      bookid.value = intval(route.params.book_id);
      chapterid.value = intval(route.params.chapter_id);

      opForm.id = chapterid.value;
      opForm.book_id = bookid.value;
      opForm.title = '';
      opForm.content = '';
      opForm.volume_id = 0;
      originContent.value = '';

      currentBook.id = 0;
      currentBook.title = '';

      getChapter();
      getVolumes();
    },
  );
</script>
<style scoped>
  .editchapter-page {
    max-width: 1040px;
  }

  .edit-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 0 16px;
  }

  @media (width > 768px) {
    .edit-format {
      justify-self: end;
    }
  }

  .editchapter :deep(.ep-select),
  .editchapter :deep(.ep-input),
  .editchapter :deep(.ep-textarea) {
    width: 100% !important;
  }

  .editchapter :deep(textarea) {
    font-family: var(--app-font-serif);
    font-size: 16px;
    line-height: 1.9;
  }

  .editchapter :deep(.ep-textarea__inner) {
    padding: 14px 16px;
  }

  .edit-ext :deep(.ep-form-item__content) {
    align-items: stretch;
    min-width: 0;
  }

  .ext-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    min-width: 0;
  }

  .ext-field {
    display: flex;
    gap: 8px;
    align-items: center;
    width: 100%;
    min-width: 0;
  }

  .ext-field__label {
    flex: 0 0 36px;
    font-size: 12.5px;
    color: var(--app-ink-3);
  }

  .ext-preset {
    flex: 0 0 132px;
    width: 132px;
  }

  .ext-preset :deep(.ep-select) {
    width: 132px !important;
  }

  .ext-text {
    flex: 1 1 auto;
    min-width: 0;
  }

  .edit-actions {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
    padding: 4px 0 48px;
  }

  .edit-actions .ep-button-group .ep-button {
    font-size: 13px;
  }

  @media (width <= 768px) {
    .edit-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .edit-actions {
      flex-direction: column;
      align-items: stretch;
    }
  }

  @media (width <= 640px) {
    .ext-field {
      flex-wrap: wrap;
    }

    .ext-field__label {
      flex-basis: 100%;
    }

    .ext-preset {
      flex: 1 1 120px;
      width: auto;
    }

    .ext-preset :deep(.ep-select) {
      width: 100% !important;
    }

    .ext-text {
      flex: 1 1 100%;
    }
  }
</style>
