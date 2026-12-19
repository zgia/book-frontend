import { watch, type Ref } from 'vue';

export function usePreviewKeys(
  visible: Ref<boolean>,
  step: (delta: number) => void,
  close: () => void,
) {
  const onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Escape') close();
    else step(event.key === 'ArrowLeft' ? -1 : 1);
  };

  // 一页可有多个预览组件，只让打开的预览响应按键。
  watch(visible, (open, _, onCleanup) => {
    if (!open) return;
    window.addEventListener('keydown', onKeydown);
    onCleanup(() => window.removeEventListener('keydown', onKeydown));
  });
}
