import { getToken } from '~/utils';
import { _t } from '~/locales';

interface AssistantReply {
  content?: string;
  part?: number;
  total?: number;
  error?: 'unavailable' | 'interrupted' | 'length' | 'invalid_summary';
  done?: boolean;
}

// 普通请求拦截器会等待完整的 JSON，流式回复需要逐行读取。
export async function askChapter(
  bookId: number,
  chapterId: number,
  prompt: string,
  model: string,
  signal: AbortSignal,
  onReply: (reply: AssistantReply) => void,
) {
  return readAssistantStream(
    `/book/${bookId}/chapter/${chapterId}/ask`,
    new URLSearchParams({ prompt, model }),
    signal,
    onReply,
  );
}

// 只在收到 done 后交付完整草稿，断流时不能把部分内容当作简介。
export async function generateBookSummary(bookId: number, signal: AbortSignal) {
  let text = '';
  await readAssistantStream(`/book/${bookId}/summary/generate`, undefined, signal, (reply) => {
    text += reply.content ?? '';
  });
  if (!text.trim()) throw new Error(_t('assistant.invalid_summary'));
  return text.trim();
}

async function readAssistantStream(
  path: string,
  body: URLSearchParams | undefined,
  signal: AbortSignal,
  onReply: (reply: AssistantReply) => void,
) {
  const base = import.meta.env.VITE_API_URL.replace(/\/$/, '');
  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body,
    signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.msg || data?.message || _t('assistant.interrupted'));
  }
  if (!response.body) throw new Error(_t('assistant.interrupted'));

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split('\n');
      pending = done ? '' : lines.pop()!;
      for (const line of lines) {
        if (!line.trim()) continue;
        const reply: AssistantReply = JSON.parse(line);
        if (reply.error) throw new Error(_t(`assistant.${reply.error}`));
        if (reply.content || reply.part) onReply(reply);
        if (reply.done) return;
      }
      if (done) throw new Error(_t('assistant.interrupted'));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
