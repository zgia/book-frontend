import { computed, ref } from 'vue';
import { useColorMode } from '@vueuse/core';

export type ColorMode = 'light' | 'dark' | 'auto';

const storageKey = 'vueuse-color-scheme';

export const colorMode = useColorMode();

// 用户选择的模式。colorMode 在 auto 时会解析成实际亮暗，这里保留原始选择
export const selectedMode = ref<ColorMode>(
  (localStorage.getItem(storageKey) as ColorMode) || 'light',
);

// 默认浅色
if (!localStorage.getItem(storageKey)) {
  colorMode.value = 'light';
}

// 实际是否处于深色（colorMode 在 auto 时已解析为实际值）
export const isDark = computed(() => colorMode.value === 'dark');

export const setColorMode = (mode: ColorMode) => {
  selectedMode.value = mode;
  colorMode.value = mode;
};

export const toggleDark = () => {
  setColorMode(isDark.value ? 'light' : 'dark');
};
