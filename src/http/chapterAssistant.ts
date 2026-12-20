import { getToken } from '~/utils';
import { _t } from '~/locales';

interface ChapterReply {
  content?: string;
  part?: number;
  total?: number;
  error?: 'unavailable' | 'interrupted' | 'length';
  done?: boolean;
}

// 普通请求拦截器会等待完整的 JSON，流式回复需要逐行读取。
export async function askChapter(
  bookId: number,
  chapterId: number,
  prompt: string,
  model: string,
  signal: AbortSignal,
  onReply: (reply: ChapterReply) => void,
) {
  const base = import.meta.env.VITE_API_URL.replace(/\/$/, '');
  const response = await fetch(`${base}/book/${bookId}/chapter/${chapterId}/ask`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: new URLSearchParams({ prompt, model }),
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
        const reply: ChapterReply = JSON.parse(line);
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
