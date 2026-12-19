import { ref, type Ref } from 'vue';
import { request } from '~/http/request';
import { useUserStore } from '~/stores';
import { getToken } from '~/utils';
import type { Bookmark, BookmarkedParagraph } from './bookmarks';
import type { ReadingPosition } from './readingPosition';

type PendingPosition = ReadingPosition & { observedAt: number };
type BookReading = {
  bookmarks: Bookmark[];
  position: PendingPosition | null;
};

const path = (bookId: number) => `/book/${bookId}/reading`;
const pendingKey = (userId: number, bookId: number) => `book-reading-pending:${userId}:${bookId}`;

function readLocal(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function clearLocal(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // 同步记录已经保存在服务器。
  }
}

function isPosition(value: unknown): value is ReadingPosition {
  if (!value || typeof value !== 'object') return false;
  const { kind, id, paragraph } = value as ReadingPosition;
  return (
    (kind === 'chapter' || kind === 'volume') &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    (paragraph === null || (Number.isSafeInteger(paragraph) && paragraph >= 0))
  );
}

function readPending(key: string): PendingPosition | undefined {
  const value = readLocal(key);
  if (isPosition(value) && 'observedAt' in value && Number.isSafeInteger(value.observedAt)) {
    return value as PendingPosition;
  }
}

async function sendPosition(bookId: number, position: PendingPosition, importing = false) {
  const token = getToken();
  if (!token) throw new Error('Missing session');

  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  const body = new URLSearchParams({
    kind: position.kind,
    id: String(position.id),
    paragraph: String(position.paragraph ?? -1),
    observedAt: String(position.observedAt),
    importing: importing ? '1' : '0',
  });
  // keepalive 让切换应用或关闭页面时，最后一次滚动仍有机会发到后端。
  const response = await fetch(`${base}${path(bookId)}/position`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
    keepalive: true,
    signal: AbortSignal.timeout?.(8000),
  });
  if (!response.ok) {
    if (response.status === 404) {
      const { msg } = await response.json();
      if (msg === 'Chapter not found' || msg === 'Volume not found') return;
    }
    throw new Error('Could not save reading position');
  }
}

const saving = new Map<string, { observedAt: number; result: Promise<void> }>();

function flushPosition(userId: number, bookId: number, position?: PendingPosition) {
  const key = pendingKey(userId, bookId);
  const pending = position ?? readPending(key);
  if (!pending) return;
  const inFlight = saving.get(key);
  if (inFlight?.observedAt === pending.observedAt) return inFlight.result;

  const result = sendPosition(bookId, pending)
    .then(() => {
      if (readPending(key)?.observedAt === pending.observedAt) clearLocal(key);
    })
    .finally(() => {
      if (saving.get(key)?.result === result) saving.delete(key);
    });
  saving.set(key, { observedAt: pending.observedAt, result });
  return result;
}

export function saveBookPosition(userId: number, bookId: number, position: ReadingPosition) {
  const key = pendingKey(userId, bookId);
  const observedAt = Math.max(Date.now(), (readPending(key)?.observedAt ?? 0) + 1);
  const pending = { ...position, observedAt };
  try {
    localStorage.setItem(key, JSON.stringify(pending));
  } catch {
    // 本地存储不可用时仍尝试发给服务器。
  }
  void flushPosition(userId, bookId, pending)?.catch(() => {
    // 下次访问这本书时重试还未发送的位置。
  });
}

const migrations = new Map<string, Promise<void>>();

function migrateReading(userId: number, bookId: number) {
  const user = useUserStore();
  const positionKey = `book-reading-position:${userId}:${bookId}`;
  const bookmarksKey = `book-bookmarks:${userId}:${bookId}`;
  const legacyPosition = readLocal(positionKey);
  const legacyBookmarks = readLocal(bookmarksKey);
  if (!isPosition(legacyPosition) && !Array.isArray(legacyBookmarks)) return;

  const inFlight = migrations.get(positionKey);
  if (inFlight) return inFlight;
  const migrate = async () => {
    if (isPosition(legacyPosition)) {
      await sendPosition(bookId, { ...legacyPosition, observedAt: 0 }, true);
      clearLocal(positionKey);
    }
    if (Array.isArray(legacyBookmarks)) {
      for (const item of legacyBookmarks) {
        if (user.user?.id !== userId) return;
        if (
          !item ||
          !Number.isSafeInteger(item.chapterId) ||
          item.chapterId <= 0 ||
          !Number.isSafeInteger(item.paragraph) ||
          item.paragraph < 0 ||
          typeof item.excerpt !== 'string' ||
          !item.excerpt.trim() ||
          Array.from(item.excerpt).length > 100
        )
          continue;
        try {
          await request(
            `${path(bookId)}/bookmarks`,
            {
              chapterId: item.chapterId,
              paragraph: item.paragraph,
              excerpt: item.excerpt,
              importing: 1,
            },
            'post',
          );
        } catch (error) {
          if ((error as { msg?: string }).msg !== 'Chapter not found') throw error;
        }
      }
      clearLocal(bookmarksKey);
    }
  };

  const result = migrate().finally(() => migrations.delete(positionKey));
  migrations.set(positionKey, result);
  return result;
}

export async function loadBookReading(userId: number, bookId: number) {
  const user = useUserStore();
  if (!userId || !bookId || user.user?.id !== userId) return;
  await flushPosition(userId, bookId)?.catch(() => {});
  if (user.user?.id !== userId) return;
  await migrateReading(userId, bookId)?.catch(() => {});
  if (user.user?.id !== userId) return;

  const { data } = await request<BookReading>(path(bookId));
  if (user.user?.id !== userId) return;
  const pending = readPending(pendingKey(userId, bookId));
  const position =
    pending && pending.observedAt > (data.position?.observedAt ?? -1) ? pending : data.position;
  return {
    bookmarks: data.bookmarks,
    position: position
      ? { ...position, paragraph: position.paragraph === -1 ? null : position.paragraph }
      : undefined,
  };
}

export function useBookReading(bookId: Ref<number>) {
  const user = useUserStore();
  const bookmarks = ref<Bookmark[]>([]);
  const position = ref<ReadingPosition>();
  const unavailable = ref(false);
  let lastRequest = 0;

  async function refresh() {
    const id = bookId.value;
    const userId = user.user?.id ?? 0;
    const currentRequest = ++lastRequest;
    try {
      const reading = await loadBookReading(userId, id);
      if (currentRequest === lastRequest && id === bookId.value && userId === user.user?.id) {
        bookmarks.value = reading?.bookmarks ?? [];
        position.value = reading?.position;
        unavailable.value = false;
      }
      return reading;
    } catch {
      if (currentRequest === lastRequest && id === bookId.value && userId === user.user?.id) {
        unavailable.value = true;
        position.value = readPending(pendingKey(userId, id));
      }
    }
  }

  function reset() {
    lastRequest++;
    bookmarks.value = [];
    position.value = undefined;
    unavailable.value = false;
  }

  async function add(chapterId: number, paragraph: BookmarkedParagraph) {
    const id = bookId.value;
    const userId = user.user?.id;
    await request(`${path(id)}/bookmarks`, { chapterId, ...paragraph }, 'post');
    if (id === bookId.value && userId === user.user?.id) await refresh();
  }

  async function remove(bookmarkId: number) {
    const id = bookId.value;
    const userId = user.user?.id;
    await request(`${path(id)}/bookmarks/${bookmarkId}`, {}, 'delete');
    if (id === bookId.value && userId === user.user?.id) await refresh();
  }

  return { bookmarks, position, unavailable, refresh, reset, add, remove };
}
