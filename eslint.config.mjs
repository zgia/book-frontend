import { defineConfig, globalIgnores } from 'eslint/config';
import vue from 'eslint-plugin-vue';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import globals from 'globals';
import parser from 'vue-eslint-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

export default defineConfig([
  globalIgnores(['**/dist', '**/node_modules', '**/target', '**/.git']),
  {
    files: ['**/*.{js,mjs,cjs,ts,jsx,tsx,vue}'],
    extends: compat.extends(
      'eslint:recommended',
      'plugin:vue/vue3-essential',
      'plugin:@typescript-eslint/recommended',
    ),

    plugins: {
      vue,
      '@typescript-eslint': typescriptEslint,
    },

    languageOptions: {
      globals: {
        ...globals.browser,
        // 以下为 unplugin-auto-import 自动注入的 API（见 src/auto-imports.d.ts），
        // 这里只补充少量常用项；no-undef 已在下方对 TS/Vue 关闭，无需逐个罗列。
        module: true,
        ref: true,
        shallowRef: true,
        markRaw: true,
        reactive: true,
        defineAsyncComponent: true,
        useRouter: true,
        useRoute: true,
        computed: true,
        watch: true,
      },

      parser: parser,
      ecmaVersion: 'latest',
      sourceType: 'module',

      parserOptions: {
        parser: '@typescript-eslint/parser',
      },
    },

    rules: {
      'quotes': ['error', 'single'],
      // TypeScript 已由 tsc 做未定义变量检查；且 onMounted、ElMessage 等由 unplugin-auto-import
      // 自动注入并不会被 import，开启 no-undef 只会误报。
      'no-undef': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/no-v-text-v-html-on-component': 'off',
      'vue/no-setup-props-destructure': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },

    ignores: ['dist', 'node_modules', 'target', '.git'],
  },
]);
