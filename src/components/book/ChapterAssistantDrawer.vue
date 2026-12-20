<template>
  <el-drawer
    v-model="visible"
    class="comment-drawer"
    append-to-body
    :with-header="false"
    :title="$t('assistant.title')"
    size="min(480px, 100%)"
    @close="stop"
  >
    <header class="comment-drawer__head">
      <div>
        <span class="comment-drawer__eyebrow">{{ $t('assistant.title') }}</span>
        <h2 class="comment-drawer__title">{{ title }}</h2>
      </div>
      <button
        class="comment-drawer__close"
        type="button"
        :aria-label="$t('comment.close')"
        @click="visible = false"
      >
        <IconoirXmark />
      </button>
    </header>

    <div class="assistant-form">
      <el-input
        v-model="prompt"
        type="textarea"
        resize="none"
        :rows="3"
        maxlength="2000"
        :readonly="running"
        :aria-label="$t('assistant.placeholder')"
        :placeholder="$t('assistant.placeholder')"
        @keydown.enter="onEnter"
      />
      <div class="assistant-actions">
        <el-select
          v-if="options.ollamaModels.length > 1"
          v-model="options.ollamaModel"
          class="assistant-model"
          :aria-label="$t('assistant.model')"
          :disabled="running"
          @change="clearReply"
        >
          <template #prefix><i-tabler-sparkles /></template>
          <el-option v-for="name in options.ollamaModels" :key="name" :value="name" :label="name" />
        </el-select>
        <span v-else class="assistant-model">
          <i-tabler-sparkles /> {{ $t('assistant.local') }} · {{ options.ollamaModel }}
        </span>
        <el-button v-if="running" @click="stop">{{ $t('assistant.stop') }}</el-button>
        <el-button v-else type="primary" :disabled="!prompt.trim()" @click="send">
          {{ $t('assistant.send') }}
        </el-button>
      </div>
    </div>

    <div ref="body" class="comment-drawer__body assistant-body">
      <p v-if="!running && !answer && !status && !error" class="assistant-hint">
        {{ $t('assistant.hint') }}
      </p>
      <div v-if="answer" class="assistant-answer" v-html="html" />
      <p v-if="status" class="comment-thread__loading" role="status">
        <span v-if="running" class="comment-thread__spinner" aria-hidden="true" />
        {{ status }}
      </p>
      <p v-if="error" class="assistant-error" role="alert">{{ error }}</p>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
  import MarkdownIt from 'markdown-it';
  import { askChapter } from '~/http/chapterAssistant';
  import { _t } from '~/locales';
  import { useOptionsStore } from '~/stores';

  const props = defineProps<{ bookId: number; chapterId: number; title: string }>();
  const visible = defineModel<boolean>({ required: true });
  const options = useOptionsStore();
  const prompt = ref(_t('assistant.prompt'));
  const answer = ref('');
  const status = ref('');
  const error = ref('');
  const body = ref<HTMLElement>();
  const request = shallowRef<AbortController>();
  const running = computed(() => !!request.value);

  // 模型输出只排版，不加载外部图片或生成链接。
  const markdown = new MarkdownIt({ html: false, breaks: true }).disable([
    'image',
    'link',
    'autolink',
  ]);
  const html = computed(() => markdown.render(answer.value));

  function stop() {
    if (!request.value) return;
    request.value.abort();
    request.value = undefined;
    status.value = _t('assistant.stopped');
  }
  onBeforeUnmount(stop);

  function onEnter(event: Event | KeyboardEvent) {
    if (!(event instanceof KeyboardEvent)) return;
    if (!event.isComposing && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      send();
    }
  }

  function clearReply() {
    error.value = '';
    answer.value = '';
    status.value = '';
  }

  async function send() {
    if (running.value || !prompt.value.trim()) return;
    const controller = new AbortController();
    request.value = controller;
    clearReply();
    status.value = _t('assistant.reading');
    try {
      await askChapter(
        props.bookId,
        props.chapterId,
        prompt.value.trim(),
        options.ollamaModel,
        controller.signal,
        (reply) => {
          if (controller.signal.aborted) return;
          if (reply.part) {
            status.value = _t('assistant.part', { part: reply.part, total: reply.total });
          }
          if (reply.content) {
            const el = body.value;
            const follow = el && el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            answer.value += reply.content;
            status.value = _t('assistant.writing');
            if (follow) nextTick(() => (el.scrollTop = el.scrollHeight));
          }
        },
      );
    } catch (err) {
      if (!controller.signal.aborted) {
        error.value =
          err instanceof TypeError || err instanceof SyntaxError
            ? _t('assistant.interrupted')
            : (err as Error).message;
      }
    } finally {
      if (request.value === controller) {
        request.value = undefined;
        status.value = '';
      }
    }
  }
</script>

<style scoped lang="scss">
  .assistant-form {
    padding: 18px 24px;
    border-bottom: 1px solid var(--app-line);
  }

  .assistant-actions {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-top: 12px;
    font-size: 12px;
    color: var(--app-ink-3);

    .assistant-model {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    span.assistant-model {
      display: inline-flex;
      gap: 6px;
      align-items: center;
    }

    svg {
      color: var(--app-accent-ink);
    }
  }

  .assistant-body {
    overscroll-behavior: contain;
    font-size: 15px;
    line-height: 1.85;
    color: var(--app-ink);
    overflow-wrap: anywhere;

    :deep(:first-child) {
      margin-top: 0;
    }

    :deep(pre),
    :deep(table) {
      display: block;
      overflow-x: auto;
    }

    :deep(ul),
    :deep(ol) {
      padding-inline-start: 1.5em;
    }
  }

  .assistant-hint,
  .assistant-error {
    font-size: 13px;
    color: var(--app-ink-3);
  }

  .assistant-error {
    color: var(--ep-color-danger);
  }
</style>
