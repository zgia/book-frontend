import { computed } from 'vue';
import { useMediaQuery, useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { isDark } from '~/composables/dark';

export const readingControls = {
  fontSize: { min: 14, max: 32, step: 0.5, unit: 'px' },
  lineHeight: { min: 1.2, max: 3, step: 0.05, unit: '×' },
  paragraphSpacing: { min: 0, max: 32, step: 2, unit: 'px' },
};

export const readingPalettes = {
  light: { background: '#fbfaf7', textColor: '#25231f' },
  sepia: { background: '#f2e6cf', textColor: '#382a1e' },
  sage: { background: '#e7efe4', textColor: '#27392d' },
  night: { background: '#1b1e23', textColor: '#e0e3e8' },
} as const;

type ReadingPalette = keyof typeof readingPalettes;
type ColorSetting = 'background' | 'textColor';
type ReadingPreferences = Partial<
  Record<keyof typeof readingControls, number> & Record<ColorSetting, string>
>;

const light = { background: '#f7f4ee', textColor: '#1f1b16' };
const dark = { background: '#161513', textColor: '#efe9de' };

function luminance(color: string) {
  const channels = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(color.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const useReaderStore = defineStore('reader', () => {
  // One preference for this library, regardless of book or chapter.
  const preferences = useStorage<ReadingPreferences>('book-reading-settings', {}, undefined, {
    writeDefaults: false,
  });
  const narrow = useMediaQuery('(max-width: 1023px)');
  const palette = computed(() => (isDark.value ? dark : light));

  function numberSetting(key: keyof typeof readingControls, fallback: number) {
    const saved = preferences.value?.[key];
    const { min, max } = readingControls[key];
    return typeof saved === 'number' && saved >= min && saved <= max ? saved : fallback;
  }

  function colorSetting(key: ColorSetting) {
    const saved = preferences.value?.[key];
    return typeof saved === 'string' && /^#[\da-f]{6}$/i.test(saved)
      ? saved.toLowerCase()
      : undefined;
  }

  const customBackground = computed(() => colorSetting('background'));
  const customText = computed(() => colorSetting('textColor'));
  const followsTheme = computed(() => !customBackground.value && !customText.value);
  const background = computed(() => customBackground.value ?? palette.value.background);
  const textColor = computed(() => {
    if (customText.value) return customText.value;
    const themeText = palette.value.textColor;
    if (contrast(background.value, themeText) >= 4.5) return themeText;
    return contrast(background.value, '#000000') >= 4.5 ? '#000000' : '#ffffff';
  });
  const settings = computed(() => ({
    fontSize: numberSetting('fontSize', narrow.value ? 17.5 : 19),
    lineHeight: numberSetting('lineHeight', narrow.value ? 1.95 : 2.05),
    paragraphSpacing: numberSetting('paragraphSpacing', 0),
    background: background.value,
    textColor: textColor.value,
  }));
  const lowContrast = computed(() => contrast(background.value, textColor.value) < 4.5);
  const styles = computed(() => ({
    '--reader-font-size': `${settings.value.fontSize}px`,
    '--reader-line-height': settings.value.lineHeight,
    '--reader-paragraph-spacing': `${settings.value.paragraphSpacing}px`,
    '--reader-background': customBackground.value,
    '--reader-text': customBackground.value || customText.value ? textColor.value : undefined,
  }));

  function update<K extends keyof ReadingPreferences>(key: K, value: ReadingPreferences[K]) {
    preferences.value = { ...preferences.value, [key]: value };
  }

  function setPalette(preset?: ReadingPalette) {
    const colors = preset ? readingPalettes[preset] : undefined;
    preferences.value = {
      ...preferences.value,
      background: colors?.background,
      textColor: colors?.textColor,
    };
  }

  function isPaletteSelected(preset: ReadingPalette) {
    const colors = readingPalettes[preset];
    return customBackground.value === colors.background && customText.value === colors.textColor;
  }

  function reset() {
    preferences.value = {};
  }

  return {
    settings,
    customBackground,
    followsTheme,
    lowContrast,
    styles,
    update,
    setPalette,
    isPaletteSelected,
    reset,
  };
});
