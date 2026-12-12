<template>
  <div class="app-page">
    <header class="page-head">
      <div>
        <h1 class="page-title">{{ $t('user.management') }}</h1>
        <p class="page-sub">
          {{ $t('user.total', { total }) }}
          <template v-if="searchForm.q">
            <span class="dot-sep" aria-hidden="true" />
            {{ $t('ui.contains', { q: searchForm.q }) }}
          </template>
        </p>
      </div>
      <div class="page-head__actions user-actions">
        <el-input
          v-model.trim="searchForm.q"
          class="user-search"
          clearable
          :placeholder="$t('user.search_placeholder')"
          @keyup.enter="submitSearch"
          @clear="submitSearch"
        >
          <template #prefix>
            <IconoirSearch />
          </template>
        </el-input>
        <el-button type="primary" @click="handleNewUser">
          <el-icon class="btn-icon"><IconCustomAddBook /></el-icon>
          {{ $t('user.dialog_add_user') }}
        </el-button>
      </div>
    </header>

    <el-table v-loading="fsLoading" :data="userData" :highlight-current-row="true">
      <el-table-column label="ID" width="72">
        <template #default="scope">
          <span class="user-id u-mono">{{ scope.row.id }}</span>
        </template>
      </el-table-column>

      <el-table-column :label="$t('user.username')" min-width="150">
        <template #default="scope">
          <span class="user-name">{{ scope.row.username }}</span>
          <el-tag v-if="scope.row.is_admin" class="user-badge" size="small" effect="plain">
            {{ $t('user.admin_badge') }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column :label="$t('user.realname')" width="140" v-if="showExtra">
        <template #default="scope">
          <span class="user-realname">{{ scope.row.realname || '—' }}</span>
        </template>
      </el-table-column>

      <el-table-column :label="$t('user.mobile')" width="150" v-if="showExtra">
        <template #default="scope">
          <button
            v-if="scope.row.mobile"
            type="button"
            class="user-mobile u-mono"
            :title="
              $t(revealedMobileIds.has(scope.row.id) ? 'user.hide_mobile' : 'user.show_mobile')
            "
            @click.stop="toggleMobile(scope.row.id)"
          >
            {{
              revealedMobileIds.has(scope.row.id) ? scope.row.mobile : maskMobile(scope.row.mobile)
            }}
          </button>
          <span v-else>—</span>
        </template>
      </el-table-column>

      <el-table-column :label="$t('user.permission')" min-width="220">
        <template #default="scope">
          <div class="permission-tags">
            <el-tag v-if="scope.row.is_admin" type="success" size="small" effect="plain">
              {{ $t('user.permission_admin') }}
            </el-tag>
            <template v-else-if="scope.row.permissions?.length">
              <el-tag
                v-for="code in scope.row.permissions"
                :key="code"
                :type="permissionTagType(code)"
                size="small"
                effect="plain"
              >
                {{ permissionLabel(code) }}
              </el-tag>
            </template>
            <el-tag v-else type="danger" size="small" effect="plain">
              {{ $t('user.permission_none') }}
            </el-tag>
          </div>
        </template>
      </el-table-column>

      <el-table-column :label="$t('common.operation')" width="104" align="right">
        <template #default="scope">
          <div class="row-actions">
            <button
              type="button"
              class="icon-btn"
              :aria-label="$t('user.dialog_edit_user')"
              :title="$t('common.btn_edit')"
              @click="handleEdit(scope.$index, scope.row)"
            >
              <IconoirEdit />
            </button>
            <button
              v-if="!scope.row.is_admin"
              type="button"
              class="icon-btn"
              :aria-label="$t('user.btn_delete_user')"
              :title="$t('common.btn_delete')"
              @click="handleDelete(scope.$index, scope.row)"
            >
              <IconoirTrash />
            </button>
          </div>
        </template>
      </el-table-column>

      <template #empty>
        <EmptyState :title="$t('user.empty_title')" :desc="$t('user.empty_desc')">
          <el-button @click="handleNewUser">{{ $t('user.dialog_add_user') }}</el-button>
        </EmptyState>
      </template>
    </el-table>

    <div v-if="total" class="list-foot">
      <p class="list-foot__meta u-num">
        {{ $t('ui.page_info', { page, total: totalPages }) }}
      </p>
      <el-pagination
        layout="prev, pager, next"
        :pager-count="pagerCount"
        :page-size="gostore.pagesize"
        :small="pagerSmall"
        :total="total"
        v-model:current-page="page"
        @current-change="handleChangePage"
      />
    </div>

    <el-backtop />

    <userEditDialog
      v-if="editVisible"
      :user="currentUser"
      :dgwidth="Math.min(dgWidth, 560)"
      @hide="editVisible = false"
      @update="afterUserUpdated"
      @close-loading="closeLoading"
    />
  </div>
</template>
<script lang="ts" setup>
  import { computed, onMounted } from 'vue';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { UserAdminService } from '~/http';
  import { UserRecord } from '~/models';
  import { intval, dialogWidth, defaultDialogWidth } from '~/utils';
  import { useOptionsStore } from '~/stores';
  import { _t } from '~/locales';
  import EmptyState from '~/components/ui/EmptyState.vue';

  const gostore = useOptionsStore();
  const router = useRouter();

  // 加载动画
  const fsLoading = ref(false);
  const openLoading = () => {
    fsLoading.value = true;
  };
  const closeLoading = () => {
    fsLoading.value = false;
  };

  const searchForm = reactive({
    p: 1,
    q: '',
  });
  const submitSearch = () => {
    searchForm.p = 1;
    page.value = 1;
    getUsers();
  };

  // 分页导航
  const page = ref(1);
  const total = ref(0);
  const pagerCount = ref(7);
  const pagerSmall = ref(false);

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / (gostore.pagesize || 20))));

  // 调整页面宽度
  const showExtra = ref(true);
  const dgWidth = ref(defaultDialogWidth);
  watch(
    () => gostore.clientWidth,
    (sw: number) => {
      showExtra.value = sw > 768;

      pagerCount.value = sw < 640 ? 5 : 7;
      pagerSmall.value = sw < 640;

      dgWidth.value = dialogWidth(sw);
    },
    { immediate: true, deep: true },
  );

  const revealedMobileIds = reactive(new Set<number>());

  const maskMobile = (mobile: string) => {
    if (mobile.length <= 7) return '******';
    return `${mobile.slice(0, 3)}******${mobile.slice(-2)}`;
  };

  const toggleMobile = (id: number) => {
    if (!revealedMobileIds.delete(id)) {
      revealedMobileIds.add(id);
    }
  };

  // ***************** 权限显示 ***************** //
  const permissionLabel = (code: string) => {
    switch (code) {
      case 'read':
        return _t('user.permission_read');
      case 'book_download':
        return _t('user.permission_book_download');
      case 'book_edit':
        return _t('user.permission_book_edit');
      case 'book_delete':
        return _t('user.permission_book_delete');
      case 'comment_create':
        return _t('user.permission_comment_create');
      case 'comment_delete':
        return _t('user.permission_comment_delete');
      default:
        return code;
    }
  };

  const permissionTagType = (code: string) => {
    switch (code) {
      case 'read':
        return 'info';
      case 'book_edit':
        return 'warning';
      case 'book_delete':
        return 'danger';
      case 'comment_create':
        return 'success';
      case 'comment_delete':
        return 'danger';
      default:
        return 'info';
    }
  };

  // ***************** 编辑 ***************** //
  const userEditDialog = defineAsyncComponent(() => import('./UserEditDialog.vue'));
  const editVisible = ref(false);
  const currentUserIdx = ref(-1);
  const currentUser = ref<UserRecord>({
    id: 0,
    username: '',
    realname: '',
    mobile: '',
    permissions: ['read'],
    is_admin: false,
    created_at: '',
    updated_at: '',
  });

  const handleNewUser = () => {
    currentUser.value = {
      id: 0,
      username: '',
      realname: '',
      mobile: '',
      permissions: ['read'],
      is_admin: false,
      created_at: '',
      updated_at: '',
    };
    // -1 表示新建
    currentUserIdx.value = -1;
    editVisible.value = true;
  };

  const handleEdit = (index: number, row: UserRecord) => {
    currentUser.value = { ...row };
    currentUserIdx.value = index;
    editVisible.value = true;
  };

  const afterUserUpdated = (user: UserRecord) => {
    if (currentUserIdx.value < 0) {
      userData.unshift(user);
      total.value += 1;
    } else {
      revealedMobileIds.delete(user.id);
      userData[currentUserIdx.value] = user;
    }
  };

  // ***************** 删除 ***************** //
  const handleDelete = (index: number, row: UserRecord) => {
    ElMessageBox.confirm(
      _t('user.confirm_delete_user', { name: row.username }),
      _t('common.library'),
      {
        buttonSize: 'small',
        showClose: false,
        confirmButtonText: _t('common.btn_delete'),
        confirmButtonClass: 'ep-button--danger',
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      },
    )
      .then(() => {
        UserAdminService.delete({ id: row.id })
          .then(() => {
            revealedMobileIds.delete(row.id);
            userData.splice(index, 1);
            total.value = Math.max(0, total.value - 1);

            if (userData.length === 0 && page.value > 1) {
              handleChangePage(page.value - 1);
            }

            ElMessage.success(_t('user.user_deleted_ok'));
          })
          .catch((err) => {
            ElMessage.error('USERERR: ' + _t('common.deleted_error', { err: err.msg || err }));
          });
      })
      .catch(() => {
        // 不删除
      });
  };

  // ***************** 翻页 ***************** //
  const handleChangePage = (p: number) => {
    searchForm.p = p;
    router.push({ name: 'users', query: { p } });
    getUsers();
  };

  // ***************** 列表 ***************** //
  const userData: UserRecord[] = reactive([]);
  const getUsers = () => {
    openLoading();

    UserAdminService.list(searchForm)
      .then((resp) => {
        const d = resp.data;

        total.value = d.total;

        revealedMobileIds.clear();
        userData.length = 0;
        userData.push(...d.items);
      })
      .catch((err) => {
        ElMessage.error('USERERR: ' + (err.msg || err));
      })
      .finally(() => {
        closeLoading();
      });
  };

  onMounted(() => {
    const { p, q } = router.currentRoute.value.query;
    searchForm.p = intval(p) || 1;
    searchForm.q = (q as string) || '';

    page.value = searchForm.p;

    getUsers();
  });
</script>
<style scoped>
  .user-actions {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .user-search {
    width: 220px;
  }

  .btn-icon {
    margin-right: 5px;
    font-size: 15px;
  }

  .user-name {
    font-weight: 500;
    color: var(--app-ink);
  }

  .user-badge {
    margin-left: 8px;
  }

  .user-realname {
    color: var(--app-ink-2);
  }

  .user-mobile {
    padding: 0;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    background: transparent;
    border: 0;
  }

  .permission-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .user-id {
    color: var(--app-ink-3);
  }

  .list-foot {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
    padding: 20px 0 40px;
    margin-top: 4px;
    border-top: 1px solid var(--app-line);
  }

  .list-foot__meta {
    margin: 0;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  @media (width <= 640px) {
    .user-search {
      width: 140px;
    }

    .list-foot {
      flex-direction: column;
      align-items: flex-start;
      padding-bottom: 32px;
    }
  }
</style>
