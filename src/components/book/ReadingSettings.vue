<template>
  <div ref="root" @keydown.esc="onEscape">
    <button
      ref="trigger"
      class="icon-btn reading-settings__trigger"
      :class="{ 'is-active': open }"
      type="button"
      :aria-label="$t('reader.settings')"
      :title="$t('reader.settings')"
      :aria-controls="panelId"
      :aria-expanded="open"
      @click="open = !open"
    >
      <IconTypography aria-hidden="true" />
      <span>{{ $t('reader.settings') }}</span>
    </button>

    <section
      v-show="open"
      :id="panelId"
      class="reading-settings__panel"
      :aria-label="$t('reader.settings')"
      @keydown.left.stop
      @keydown.right.stop
    >
      <div class="reading-settings__head">
        <p>{{ $t('reader.settings_scope') }}</p>
        <button
          class="icon-btn"
          type="button"
          :aria-label="$t('reader.close')"
          @click="close(true)"
        >
          <IconClose aria-hidden="true" />
        </button>
      </div>

      <div v-for="(control, key) in readingControls" :key="key" class="reading-settings__range">
        <div class="reading-settings__row">
          <label :for="`${panelId}-${key}`">{{ $t(`reader.${key}`) }}</label>
          <span aria-hidden="true">{{ reader.settings[key] }} {{ control.unit }}</span>
        </div>
        <input
          :id="`${panelId}-${key}`"
          type="range"
          :value="reader.settings[key]"
          :min="control.min"
          :max="control.max"
          :step="control.step"
          :aria-valuetext="`${reader.settings[key]} ${control.unit}`"
          @input="reader.update(key, ($event.target as HTMLInputElement).valueAsNumber)"
        />
      </div>

      <div class="reading-settings__palettes">
        <div class="reading-settings__row">
          <span :id="`${panelId}-palette-label`">{{ $t('reader.palette') }}</span>
          <button
            class="reading-settings__theme"
            type="button"
            :aria-pressed="reader.followsTheme"
            @click="reader.setPalette()"
          >
            <IconCheck v-if="reader.followsTheme" aria-hidden="true" />
            {{ $t('reader.follow_theme') }}
          </button>
        </div>
        <div
          class="reading-settings__swatches"
          role="radiogroup"
          :aria-labelledby="`${panelId}-palette-label`"
        >
          <label
            v-for="(colors, name) in readingPalettes"
            :key="name"
            class="reading-settings__swatch"
          >
            <input
              type="radio"
              :name="`${panelId}-palette`"
              :value="name"
              :checked="reader.isPaletteSelected(name)"
              @change="reader.setPalette(name)"
            />
            <span
              class="reading-settings__sample"
              :style="{ backgroundColor: colors.background, color: colors.textColor }"
              aria-hidden="true"
            >
              Aa
              <IconCheck class="reading-settings__check" />
            </span>
            <span>{{ $t(`reader.palettes.${name}`) }}</span>
          </label>
        </div>
      </div>

      <div class="reading-settings__colors">
        <label v-for="key in colorSettings" :key="key" class="reading-settings__color">
          {{ $t(`reader.${key}`) }}
          <input
            type="color"
            :value="reader.settings[key]"
            @input="reader.update(key, ($event.target as HTMLInputElement).value)"
          />
        </label>
      </div>
      <p v-if="reader.lowContrast" class="reading-settings__contrast" role="status">
        {{ $t('reader.low_contrast') }}
      </p>
      <button class="reading-settings__reset" type="button" @click="reader.reset()">
        {{ $t('reader.reset') }}
      </button>
    </section>
  </div>
</template>

<script lang="ts" setup>
  import { ref, useId, watch } from 'vue';
  import { onClickOutside } from '@vueuse/core';
  import { useRoute } from 'vue-router';
  import IconTypography from '~icons/tabler/typography';
  import IconClose from '~icons/tabler/x';
  import IconCheck from '~icons/tabler/check';
  import { readingControls, readingPalettes, useReaderStore } from '~/stores/reader';

  const reader = useReaderStore();
  const route = useRoute();
  const root = ref<HTMLElement | null>(null);
  const trigger = ref<HTMLButtonElement | null>(null);
  const open = ref(false);
  const panelId = useId();
  const colorSettings = ['background', 'textColor'] as const;

  function close(restoreFocus = false) {
    open.value = false;
    if (restoreFocus) trigger.value?.focus();
  }

  function onEscape(event: KeyboardEvent) {
    if (!open.value) return;
    event.stopPropagation();
    close(true);
  }

  onClickOutside(root, () => close());
  watch(
    () => route.fullPath,
    () => close(),
  );
</script>

<style scoped>
  .reading-settings__trigger {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 36px;
    padding: 0 8px;
    font: inherit;
    font-size: 13px;
    white-space: nowrap;
  }

  .reading-settings__panel {
    position: absolute;
    inset: calc(100% + 8px) 0 auto auto;
    z-index: 1;
    width: min(320px, calc(100vw - 32px));
    max-height: calc(100vh - 68px);
    max-height: calc(100dvh - 68px);
    padding: 12px 16px 16px;
    overflow: auto;
    color: var(--app-ink);
    background: var(--app-panel);
    border-radius: 12px;
    box-shadow:
      var(--app-shadow-sm),
      0 0 0 1px var(--app-line-2);
  }

  .reading-settings__head,
  .reading-settings__row,
  .reading-settings__color {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  .reading-settings__head p {
    margin: 0;
    font-size: 12px;
    color: var(--app-ink-2);
  }

  .reading-settings__range {
    margin-top: 8px;
    font-size: 13px;
  }

  .reading-settings__range .reading-settings__row span {
    font-variant-numeric: tabular-nums;
    color: var(--app-ink-2);
  }

  .reading-settings__range input {
    display: block;
    width: 100%;
    height: 26px;
    margin: 0;
    accent-color: var(--app-accent);
    cursor: pointer;
  }

  .reading-settings__palettes {
    padding-top: 8px;
    margin-top: 10px;
    font-size: 13px;
    border-top: 1px solid var(--app-line);
  }

  .reading-settings__theme {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    min-height: 28px;
    padding: 0 4px;
    font: inherit;
    font-size: 12px;
    color: var(--app-ink-2);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 4px;
  }

  .reading-settings__theme:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .reading-settings__swatches {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin-top: 6px;
  }

  .reading-settings__swatch {
    position: relative;
    display: grid;
    gap: 4px;
    font-size: 12px;
    text-align: center;
    cursor: pointer;
  }

  .reading-settings__swatch input {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    cursor: pointer;
    opacity: 0;
  }

  .reading-settings__sample {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 40px;
    font: 19px var(--app-font-serif);
    forced-color-adjust: none;
    border: 1px solid var(--app-line-2);
    border-radius: 6px;
  }

  .reading-settings__check {
    position: absolute;
    inset: 3px 3px auto auto;
    visibility: hidden;
    width: 13px;
    height: 13px;
  }

  .reading-settings__swatch input:hover + .reading-settings__sample {
    border-color: currentColor;
  }

  .reading-settings__swatch input:focus-visible + .reading-settings__sample,
  .reading-settings__swatch input:checked + .reading-settings__sample {
    outline: 2px solid var(--app-accent-ink);
    outline-offset: 1px;
  }

  .reading-settings__swatch input:focus-visible + .reading-settings__sample {
    outline-style: dashed;
  }

  .reading-settings__swatch input:checked + .reading-settings__sample .reading-settings__check {
    visibility: visible;
  }

  @media (forced-colors: active) {
    .reading-settings__swatch input:checked + .reading-settings__sample,
    .reading-settings__swatch input:focus-visible + .reading-settings__sample {
      outline-color: Highlight;
    }
  }

  .reading-settings__colors {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    padding-top: 12px;
    margin-top: 12px;
    border-top: 1px solid var(--app-line);
  }

  .reading-settings__color {
    font-size: 13px;
  }

  .reading-settings__color input {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 3px;
    cursor: pointer;
    background: var(--app-panel);
    border: 1px solid var(--app-line-2);
    border-radius: 6px;
  }

  .reading-settings__contrast {
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--app-accent-ink);
  }

  .reading-settings__reset {
    display: block;
    min-height: 32px;
    padding: 0 10px;
    margin: 12px 0 0 auto;
    font: inherit;
    font-size: 13px;
    color: var(--app-ink);
    cursor: pointer;
    background: var(--app-panel);
    border: 1px solid var(--app-line-2);
    border-radius: 6px;
  }

  .reading-settings__reset:hover,
  .reading-settings__color input:hover {
    background: var(--app-raised);
  }

  @media (width <= 640px) {
    .reading-settings__trigger span {
      display: none;
    }
  }
</style>
