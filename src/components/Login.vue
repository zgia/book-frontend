<template>
  <div class="login">
    <section class="login__brand">
      <div class="login__brand-top">
        <img class="login__brand-mark" src="/logo.png" alt="" width="44" height="44" />
        <span class="login__wordmark">zGia! Library</span>
      </div>
      <div class="login__brand-body">
        <h1 class="login__headline">{{ $t('ui.private_library') }}</h1>
        <p class="login__tagline">{{ $t('ui.login_tagline') }}</p>
      </div>
      <div class="login__shelf" aria-hidden="true">
        <div class="login__shelf-books">
          <span
            v-for="(spine, i) in spines"
            :key="i"
            class="login__spine"
            :class="{ 'login__spine--lean': i === 3 }"
            :style="spine"
          />
          <span class="login__stack" aria-hidden="true">
            <span class="login__stack-book" />
            <span class="login__stack-book login__stack-book--top" />
          </span>
        </div>
        <div class="login__shelf-line" />
      </div>
      <p class="login__colophon">
        <span>纸墨</span>
        <span class="dot-sep" aria-hidden="true" />
        <span>卷帙</span>
        <span class="dot-sep" aria-hidden="true" />
        <span>页</span>
      </p>
    </section>
    <section class="login__panel">
      <div class="login__form-wrap">
        <h2 class="login__title">{{ $t('ui.login_title') }}</h2>
        <p class="login__hint">{{ $t('ui.login_hint') }}</p>
        <el-form
          hide-required-asterisk
          :model="loginForm"
          ref="ruleFormRef"
          :rules="rules"
          label-position="top"
          size="large"
          class="login__form"
          @keyup.enter="submitForm(ruleFormRef)"
        >
          <el-form-item :label="$t('login.mobile')" prop="mobile">
            <el-input v-model.trim="loginForm.mobile" maxlength="11" clearable autocomplete="off" />
          </el-form-item>
          <el-form-item :label="$t('login.password')" prop="password">
            <el-input
              type="password"
              v-model="loginForm.password"
              clearable
              show-password
              autocomplete="off"
            />
          </el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login__submit"
            @click="submitForm(ruleFormRef)"
            >{{ $t('login.btn_login') }}</el-button
          >
        </el-form>
        <p class="login__foot">zGia! Library · {{ year }}</p>
      </div>
    </section>
  </div>
</template>
<script lang="ts" setup>
  import { computed } from 'vue';
  import type { FormInstance, FormRules } from 'element-plus';
  import { ElMessage } from 'element-plus';
  import md5 from 'md5';
  import { useUserStore } from '~/stores';
  import { _t } from '~/locales';

  const router = useRouter();
  const year = new Date().getFullYear();

  const ruleFormRef = ref<FormInstance>();
  const loginForm = reactive({
    mobile: '',
    password: '',
  });

  // 登录页书架：七本书脊，高度与纸色在代码里排好
  const spineTones = ['#d8c9b4', '#c2b097', '#a78d70', '#b23a2b', '#8a7a66', '#cbbaa4', '#6f6254'];
  const spineHeights = [128, 146, 108, 136, 118, 152, 124];
  const spines = computed(() =>
    spineTones.map((color, i) => ({
      background: color,
      height: `${spineHeights[i]}px`,
      width: `${22 + ((i * 9) % 14)}px`,
    })),
  );

  const validateMobile = (rule: any, value: any, callback: any) => {
    if (!/^1\d{10}$/.test(value)) {
      callback(new Error(_t('login.mobile_is_empty')));
    } else {
      callback();
    }
  };

  const rules = reactive<FormRules>({
    mobile: [{ validator: validateMobile, trigger: 'blur' }],
    password: [
      {
        required: true,
        message: _t('login.password_is_empty'),
        trigger: 'blur',
      },
    ],
  });

  const submitForm = async (formEl: FormInstance | undefined) => {
    if (!formEl) return;
    await formEl.validate((valid) => {
      if (valid) {
        dologin();
      }
    });
  };

  const dologin = () => {
    useUserStore()
      .dologin({
        username: loginForm.mobile,
        password: md5(loginForm.password),
      })
      .then(() => {
        router.push({ name: 'booklist' });
      })
      .catch((err) => {
        ElMessage.error('LOGINERR: ' + _t('login.login_error', { err: err.msg || err }));
      });
  };
</script>
<style scoped>
  .login {
    display: grid;
    grid-template-columns: minmax(0, 1.06fr) minmax(0, 1fr);
    min-height: 100vh;
    background: var(--app-page);
  }

  .login__brand {
    display: flex;
    flex-direction: column;
    gap: 32px;
    justify-content: space-between;
    min-height: 100vh;
    padding: 40px 48px 36px;
    background: linear-gradient(180deg, rgb(255 255 255 / 50%), transparent 42%), var(--app-cover);
    border-right: 1px solid var(--app-line);
  }

  .login__brand-top {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .login__brand-mark {
    display: block;
    flex: 0 0 auto;
    width: 44px;
    height: 44px;

    /* background: var(--app-cover); */
    border-radius: 12px;
  }

  html.dark .login__brand-mark {
    /* background: #fbf4e2; */

    /* box-shadow: inset 0 0 0 1px rgb(88 49 27 / 10%); */
  }

  .login__wordmark {
    font-family: var(--app-font-serif);
    font-size: 17px;
    font-weight: 500;
    color: var(--app-ink);
    letter-spacing: 0.01em;
  }

  .login__brand-body {
    max-width: 24em;
    margin: auto 0;
  }

  .login__headline {
    margin: 0;
    font-family: var(--app-font-serif);
    font-size: 56px;
    font-weight: 500;
    line-height: 1.1;
    color: var(--app-ink);
    letter-spacing: 0.02em;
  }

  .login__tagline {
    margin: 18px 0 0;
    font-size: 15px;
    line-height: 1.8;
    color: var(--app-ink-2);
  }

  .login__shelf {
    width: min(460px, 100%);
    margin-top: auto;
  }

  .login__shelf-books {
    display: flex;
    gap: 7px;
    align-items: flex-end;
    height: 176px;
    padding-left: 4px;
  }

  .login__spine {
    position: relative;
    display: block;
    border-radius: 2px 2px 0 0;
    box-shadow:
      inset -1px 0 0 rgb(31 27 22 / 20%),
      inset 1px 0 0 rgb(255 255 255 / 20%);
  }

  .login__spine::before,
  .login__spine::after {
    position: absolute;
    right: 3px;
    left: 3px;
    height: 1px;
    content: '';
    background: rgb(31 27 22 / 18%);
  }

  .login__spine::before {
    top: 10px;
  }

  .login__spine::after {
    top: 16px;
  }

  .login__spine--lean {
    margin-right: 6px;
    transform: rotate(-8deg);
    transform-origin: 50% 100%;
  }

  .login__stack {
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    width: 92px;
    margin-left: 6px;
  }

  .login__stack-book {
    display: block;
    height: 15px;
    background: #c9b7a0;
    border-radius: 2px;
    box-shadow:
      inset 0 0 0 1px rgb(31 27 22 / 14%),
      2px 0 4px rgb(31 27 22 / 8%);
  }

  .login__stack-book--top {
    width: 78px;
    margin-left: 7px;
    background: #a8977f;
  }

  .login__shelf-line {
    height: 8px;
    background: linear-gradient(180deg, rgb(31 27 22 / 16%), rgb(31 27 22 / 5%));
    border-top: 1px solid rgb(31 27 22 / 14%);
    border-radius: 0 0 3px 3px;
    box-shadow: 0 3px 8px rgb(31 27 22 / 6%);
  }

  .login__colophon {
    display: flex;
    align-items: center;
    margin: 18px 0 0;
    font-family: var(--app-font-mono);
    font-size: 11px;
    color: var(--app-ink-3);
    letter-spacing: 0.12em;
  }

  .login__panel {
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 40px 24px;
  }

  .login__form-wrap {
    width: 100%;
    max-width: 348px;
  }

  .login__title {
    margin: 0;
    font-family: var(--app-font-serif);
    font-size: 28px;
    font-weight: 500;
    line-height: 1.25;
    color: var(--app-ink);
  }

  .login__hint {
    margin: 8px 0 28px;
    font-size: 13px;
    color: var(--app-ink-3);
  }

  .login__form :deep(.ep-form-item__label) {
    padding-bottom: 4px;
  }

  .login__submit {
    width: 100%;
    height: 44px;
    margin-top: 4px;
  }

  .login__foot {
    margin: 28px 0 0;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--app-ink-3);
  }

  @media (width <=900px) {
    .login {
      grid-template-columns: minmax(0, 1fr);
    }

    .login__brand {
      min-height: 0;
      padding: 24px 24px 0;
      background: var(--app-page);
      border-right: 0;
    }

    .login__brand-body,
    .login__shelf,
    .login__colophon {
      display: none;
    }

    .login__panel {
      place-items: start center;
      min-height: 0;
      padding: 48px 24px 40px;
    }

    .login__form-wrap {
      max-width: 360px;
    }
  }
</style>
