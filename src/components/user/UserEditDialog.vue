<template>
  <el-dialog
    :model-value="true"
    append-to-body
    top="8vh"
    close-icon="IconoirXmarkCircle"
    :width="props.dgwidth"
    :close-on-press-escape="false"
    :before-close="handleClose"
    @opened="closeLoading"
    :title="pageTitle"
  >
    <el-form
      :model="userForm"
      ref="ruleFormRef"
      label-position="top"
      label-width="auto"
      :rules="rules"
      size="large"
      class="user-form"
    >
      <el-form-item :label="$t('user.username')" prop="username">
        <el-input
          v-model.trim="userForm.username"
          clearable
          autocomplete="off"
          :placeholder="$t('user.username_placeholder')"
        />
      </el-form-item>

      <el-form-item :label="$t('user.realname')" prop="realname">
        <el-input
          v-model.trim="userForm.realname"
          clearable
          autocomplete="off"
          :placeholder="$t('user.realname_placeholder')"
        />
      </el-form-item>

      <el-form-item :label="$t('user.mobile')" prop="mobile">
        <el-input
          v-model.trim="userForm.mobile"
          clearable
          maxlength="11"
          autocomplete="off"
          :placeholder="$t('user.mobile_placeholder')"
        />
      </el-form-item>

      <el-form-item :label="$t('user.permission')" prop="permissions">
        <el-checkbox-group
          v-model="userForm.permissions"
          class="permission-group"
          :disabled="userForm.is_admin"
        >
          <el-checkbox v-for="opt in permissionOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </el-checkbox>
        </el-checkbox-group>
        <p class="form-hint">{{ $t('user.permission_hint') }}</p>
        <p v-if="userForm.is_admin" class="form-hint">
          {{ $t('user.admin_permission_hint') }}
        </p>
      </el-form-item>

      <el-form-item :label="$t('user.password')" prop="password">
        <el-input
          v-model="userForm.password"
          type="password"
          show-password
          clearable
          autocomplete="new-password"
          :placeholder="isEdit ? $t('user.password_keep_hint') : $t('user.password_placeholder')"
        />
      </el-form-item>

      <el-form-item :label="$t('user.password_confirm')" prop="password2">
        <el-input
          v-model="userForm.password2"
          type="password"
          show-password
          clearable
          autocomplete="new-password"
          :placeholder="$t('user.password_confirm_placeholder')"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-divider class="dialog-divider" />
      <span class="dialog-footer">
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
  import type { FormInstance, FormRules } from 'element-plus';
  import { ElMessage } from 'element-plus';
  import md5 from 'md5';
  import { UserAdminService } from '~/http';
  import { UserRecord } from '~/models';
  import { useOptionsStore } from '~/stores';
  import { _t } from '~/locales';

  const props = defineProps<{ user: UserRecord; dgwidth: number }>();

  const gostore = useOptionsStore();

  const isEdit = props.user.id > 0;
  const pageTitle = isEdit ? _t('user.dialog_edit_user') : _t('user.dialog_add_user');

  const allPermissions = [
    'read',
    'book_download',
    'book_edit',
    'book_delete',
    'comment_create',
    'comment_delete',
  ];

  const ruleFormRef = ref<FormInstance>();
  const userForm = reactive({
    username: props.user.username,
    realname: props.user.realname,
    mobile: props.user.mobile,
    permissions: props.user.is_admin ? [...allPermissions] : [...(props.user.permissions ?? [])],
    is_admin: props.user.is_admin,
    password: '',
    password2: '',
  });

  const permissionOptions = computed(() => [
    { value: 'read', label: _t('user.permission_read') },
    { value: 'book_download', label: _t('user.permission_book_download') },
    { value: 'book_edit', label: _t('user.permission_book_edit') },
    { value: 'book_delete', label: _t('user.permission_book_delete') },
    { value: 'comment_create', label: _t('user.permission_comment_create') },
    { value: 'comment_delete', label: _t('user.permission_comment_delete') },
  ]);

  // 只读是其他权限的基础：勾选任一其他权限时自动补上只读。
  watch(
    () => [...userForm.permissions],
    (list) => {
      if (userForm.is_admin) {
        return;
      }

      const hasOther = list.some((code) => code !== 'read');
      if (hasOther && !list.includes('read')) {
        userForm.permissions = ['read', ...list];
      }
    },
  );

  const pwdminlen = 6;

  type validatorCallbackFunc = (error?: string | Error) => void;

  const validateMobile = (_rule: unknown, value: string, callback: validatorCallbackFunc) => {
    if (!value) {
      callback(new Error(_t('user.mobile_is_empty')));
    } else if (!/^1\d{10}$/.test(value)) {
      callback(new Error(_t('user.mobile_is_invalid')));
    } else {
      callback();
    }
  };

  const validatePassword = (_rule: unknown, value: string, callback: validatorCallbackFunc) => {
    if (!isEdit && !value) {
      callback(new Error(_t('user.password_is_empty')));
    } else if (value && value.length < pwdminlen) {
      callback(new Error(_t('user.password_too_short', { len: pwdminlen })));
    } else {
      if (value && userForm.password2 !== '') {
        ruleFormRef.value?.validateField('password2', () => {});
      }
      callback();
    }
  };

  const validatePassword2 = (_rule: unknown, value: string, callback: validatorCallbackFunc) => {
    if (!userForm.password && !value) {
      if (!isEdit) {
        callback(new Error(_t('user.password_is_empty')));
      } else {
        callback();
      }
      return;
    }

    if (!value) {
      callback(new Error(_t('user.password_confirm_is_empty')));
    } else if (value !== userForm.password) {
      callback(new Error(_t('user.password_is_not_match')));
    } else {
      callback();
    }
  };

  const rules = reactive<FormRules>({
    username: [
      {
        required: true,
        message: _t('user.username_is_empty'),
        trigger: 'blur',
      },
    ],
    mobile: [{ validator: validateMobile, trigger: 'blur' }],
    password: [{ validator: validatePassword, trigger: 'blur' }],
    password2: [{ validator: validatePassword2, trigger: 'blur' }],
  });

  const submitForm = async (formEl: FormInstance | undefined) => {
    if (!formEl) return;
    await formEl.validate((valid) => {
      if (valid) {
        save();
      }
    });
  };

  const saving = ref(false);

  const save = () => {
    if (saving.value) {
      return;
    }

    saving.value = true;

    const payload = {
      id: props.user.id,
      username: userForm.username,
      realname: userForm.realname,
      mobile: userForm.mobile,
      permissions: userForm.permissions.join(','),
      // 留空表示不修改密码；与登录一致，提交前先做 md5
      password: userForm.password ? md5(userForm.password) : '',
    };

    UserAdminService.update(payload)
      .then((resp) => {
        ElMessage.success(isEdit ? _t('user.user_saved_ok') : _t('user.user_added_ok'));
        emit('update', resp.data);
        hideme();
      })
      .catch((err) => {
        ElMessage.error('USERERR: ' + (err.msg || err));
      })
      .finally(() => {
        saving.value = false;
      });
  };

  const emit = defineEmits(['hide', 'closeLoading', 'update']);
  const closeLoading = () => {
    emit('closeLoading');
  };

  const handleClose = (done: () => void) => {
    hideme();
    done();
  };

  const hideme = () => {
    gostore.dialogPopup = false;
    emit('hide');
  };
</script>
<style scoped>
  .permission-group {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
  }

  .form-hint {
    margin: 6px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--app-ink-3);
  }
</style>
