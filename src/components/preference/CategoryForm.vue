<template>
  <div class="flex gap-2" style="flex-wrap: wrap">
    <el-tag
      v-for="(cat, id) in gostore.categories"
      :key="id"
      type="info"
      effect="plain"
      :closable="ustore.canDelete"
      :disable-transitions="false"
      @close="handleDelete(cat, id)"
      @click="ustore.canEdit && handleEditCategory(cat)"
      :style="{ cursor: ustore.canEdit ? 'pointer' : 'default' }"
    >
      {{ cat.title }} ({{ cat.book_count }})
    </el-tag>
    <el-input
      v-if="newCatVisible"
      ref="newCatRef"
      v-model="newCatVal"
      class="w-20"
      size="small"
      @keyup.enter="saveNewCategory"
      @blur="saveNewCategory"
    />
    <el-button
      v-else-if="ustore.canEdit"
      size="small"
      icon="IconoirGridAdd"
      @click="handleNewCategoryInput"
      >{{ $t('config.btn_new_category') }}
    </el-button>
  </div>
  <div style="margin-top: 20px; text-align: left">
    <el-text class="mx-1" size="small"
      ><el-icon>
        <i-tabler-info-circle />
      </el-icon>
      {{ $t('config.category_edition_click_to_edit') }}</el-text
    >
  </div>
</template>
<script lang="ts" setup>
  import { nextTick } from 'vue';
  import { ElInput, ElMessage, ElMessageBox } from 'element-plus';
  import { ConfigService } from '~/http';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { Category } from '~/models';
  import { _t } from '~/locales';

  const gostore = useOptionsStore();
  const ustore = useUserStore();

  const newCatVal = ref('');
  const newCatVisible = ref(false);
  const newCatRef = ref<InstanceType<typeof ElInput>>();

  const handleDelete = (cat: Category, idx: number) => {
    ElMessageBox.confirm(_t('config.confirm_delete_category', { title: cat.title }), {
      buttonSize: 'small',
      showClose: false,
      confirmButtonText: _t('common.btn_delete'),
      cancelButtonText: _t('common.btn_cancel'),
      type: 'warning',
    })
      .then(() => {
        deleteCategory(cat, idx);
      })
      .catch(() => {
        // 放弃
      });
  };

  const deleteCategory = (cat: Category, idx: number) => {
    ConfigService.deleteCategory({ id: cat.id })
      .then(() => {
        gostore.categories.splice(idx, 1);

        ElMessage.success(_t('config.category_deleted_ok'));
      })
      .catch((err) => {
        ElMessage.error('CNFERR: ' + (err.msg || err));
      });
  };

  const handleEditCategory = (cat: Category) => {
    ElMessageBox.prompt(_t('config.category_edition'), {
      buttonSize: 'small',
      showClose: false,
      confirmButtonText: _t('common.btn_save'),
      cancelButtonText: _t('common.btn_cancel'),
      inputValue: cat.title,
      inputValidator: (val) => {
        return val ? true : _t('config.category_edition_title_is_empy');
      },
    })
      .then(async ({ value }) => {
        if (value && value !== cat.title) {
          try {
            await updateCategory({
              id: cat.id,
              parent_id: cat.parent_id,
              title: value,
            });

            // 以服务端数据为准，避免本地 id/计数与实际不一致
            await gostore.getOptions();
          } catch {
            // updateCategory 已经提示错误
          }
        }
      })
      .catch(() => {
        // 放弃编辑
      });
  };

  const saveNewCategory = async () => {
    if (!newCatVisible.value) {
      return;
    }

    const title = newCatVal.value.trim();

    // 先关闭输入框，避免 blur 事件再次触发保存
    newCatVisible.value = false;
    newCatVal.value = '';

    if (!title) {
      return;
    }

    try {
      await updateCategory({ id: 0, parent_id: 0, title });

      // 重新拉取分类，拿到服务端生成的真实 id 和 bookcount
      await gostore.getOptions();
    } catch {
      // updateCategory 已经提示错误
    }
  };

  const handleNewCategoryInput = () => {
    newCatVisible.value = true;
    nextTick(() => {
      newCatRef.value!.input!.focus();
    });
  };

  const updateCategory = (cat: Category) => {
    return ConfigService.updateCategory(cat)
      .then(() => {
        const msg = cat.id ? 'config.category_edited_ok' : 'config.category_added_ok';
        ElMessage.success(_t(msg));
      })
      .catch((err) => {
        ElMessage.error('CNFERR: ' + (err.msg || err));
        throw err;
      });
  };

  // 进入时重新加载
  useOptionsStore()
    .getOptions()
    .catch((err) => {
      console.error('CategoryForm getOptions', err);
    });
</script>
