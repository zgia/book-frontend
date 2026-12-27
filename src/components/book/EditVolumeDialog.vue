<template>
  <el-dialog
    :model-value="true"
    append-to-body
    top="6vh"
    close-icon="IconoirXmarkCircle"
    :close-on-press-escape="false"
    :before-close="handleClose"
    @opened="onOpened"
    width="560px"
    :title="pageTitle"
  >
    <el-form
      :model="volForm"
      ref="volFormRef"
      label-position="top"
      label-width="auto"
      :rules="rules"
      size="large"
      @submit.prevent
      @keyup.enter="submitForm(volFormRef)"
    >
      <el-form-item :label="$t('volume.title')" prop="title">
        <el-input v-model="volForm.title" clearable ref="titleRef" autocomplete="off" />
      </el-form-item>
      <el-form-item :label="$t('volume.position')">
        <el-input-number
          v-model="position"
          :min="1"
          :max="maxPosition"
          :value-on-clear="props.position"
          :precision="0"
          step-strictly
        />
        <span class="position-hint">{{ $t('volume.position_hint', { max: maxPosition }) }}</span>
      </el-form-item>
      <el-form-item :label="$t('volume.summary')" prop="summary">
        <el-input type="textarea" v-model="volForm.summary" :rows="4" autocomplete="off" />
      </el-form-item>
      <el-form-item :label="$t('volume.cover')" class="cover-item">
        <CoverField
          kind="volume"
          :book-id="volForm.book_id ?? 0"
          :id="volForm.id"
          :cover="volForm.cover"
          :title="volForm.title"
          @change="onCoverChanged"
        />
      </el-form-item>
      <el-form-item label="" class="illu-item">
        <IllustrationManager
          ref="manager"
          :book-id="volForm.book_id ?? 0"
          :volume-id="volForm.id"
          @cover="onIllustrationCover"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-divider class="dialog-divider" />
      <span class="dialog-footer">
        <el-button size="small" icon="IconoirXmark" @click="hideme()">{{
          $t('common.btn_cancel')
        }}</el-button>
        <el-button
          size="small"
          icon="IconoirCheck"
          type="primary"
          :loading="saving"
          :disabled="saving"
          @click="submitForm(volFormRef)"
          >{{ $t('common.btn_ok') }}</el-button
        >
      </span>
    </template>
  </el-dialog>
</template>
<script lang="ts" setup>
  import type { FormInstance, FormRules } from 'element-plus';
  import { ElMessage } from 'element-plus';
  import { BookService } from '~/http';
  import { Volume } from '~/models';
  import { _t } from '~/locales';
  import CoverField from '~/components/ui/CoverField.vue';
  import IllustrationManager from '~/components/book/IllustrationManager.vue';

  // 关闭窗口
  const handleClose = (done: () => void) => {
    hideme();
    done();
  };

  const volFormRef = ref<FormInstance>();
  const volForm: Volume = reactive({
    id: 0,
    book_id: 0,
    title: '',
    summary: '',
  });

  const props = defineProps<{ volume: Volume; position: number; maxPosition: number }>();
  const position = ref(props.position);
  const pageTitle = props.volume.id
    ? _t('volume.pagetitle_edit_volume')
    : _t('volume.pagetitle_add_volume');
  Object.assign(volForm, props.volume);

  // 封面是否改动过：关闭对话框时只在改过的情况下回写列表页
  const coverTouched = ref(false);

  // 插画里选了封面 / 删掉了封面：同步封面预览，并让列表页跟着更新
  const onIllustrationCover = (cover: string) => {
    volForm.cover = cover;
    coverTouched.value = true;
  };

  // 上传卷封面会新增插画，取消封面会清除选中标记。
  const manager = ref<InstanceType<typeof IllustrationManager>>();
  const onCoverChanged = (vol: any) => {
    volForm.cover = vol?.cover || '';
    void manager.value?.load();
    coverTouched.value = true;
  };

  const rules = reactive<FormRules>({
    title: [
      {
        required: true,
        message: _t('volume.dialog_volume_title_is_empty'),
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

    saving.value = true;

    BookService.updateVolume({
      ...volForm,
      position: position.value === props.position ? undefined : position.value,
    })
      .then((resp) => {
        ElMessage.success(_t('volume.saved_ok', { title: volForm.title }));
        volForm.id = resp.data.id;

        emit('update', volForm);
        emit('hide');
      })
      .catch((err) => {
        ElMessage.error('VOLCERR: ' + _t('volume.saved_error', { err: err.msg || err }));
      })
      .finally(() => {
        saving.value = false;
      });
  };

  const titleRef = ref<HTMLInputElement | null>(null);
  const onOpened = () => {
    emit('closeLoading');
    titleRef.value?.focus();
  };

  const hideme = () => {
    // 只替换封面、没点保存时，也要让列表页上的缩略图立刻更新
    if (coverTouched.value && volForm.id) {
      emit('update', volForm);
    }
    emit('hide');
  };
</script>
<style scoped>
  .position-hint {
    margin-inline-start: 12px;
    font-size: 13px;
    color: var(--app-ink-3);
  }

  /* 插画区没有 label；Element Plus 在表单项带 label 时会按标签宽度
     给内容区预留 33%（本对话框正好侧边缩进约 20%），这里让内容区吃满。 */

  .illu-item :deep(.ep-form-item__content),
  .illu-item :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
</style>
