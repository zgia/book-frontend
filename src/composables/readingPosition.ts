import { onBeforeUnmount, type Ref } from 'vue';
import { useEventListener } from '@vueuse/core';
import { useUserStore } from '~/stores';
import { saveBookPosition } from './bookReading';

type ReadingTarget = {
  kind: 'chapter' | 'volume';
  id: number;
};

export type ReadingPosition = ReadingTarget & { paragraph: number | null };

const readingLine = () =>
  (document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0) + 16;

export const readerParagraphs = (body: HTMLElement | null) =>
  Array.from(
    body?.querySelectorAll<HTMLElement>(
      '.reader-paragraph:not(.is-blank), .reader-markdown :is(p, h1, h2, h3, h4, h5, h6, pre, hr, li:not(:has(> p)))',
    ) ?? [],
  );

export function paragraphAtReadingLine(paragraphs: HTMLElement[]) {
  const line = readingLine() + 1;
  let first = 0;
  let end = paragraphs.length;
  while (first < end) {
    const middle = Math.floor((first + end) / 2);
    if (paragraphs[middle].getBoundingClientRect().top <= line) {
      first = middle + 1;
    } else {
      end = middle;
    }
  }
  return first - 1;
}

export function useReadingPosition(body: Ref<HTMLElement | null>) {
  const user = useUserStore();
  let session:
    | {
        userId: number;
        bookId: number;
        position: ReadingPosition;
        paragraphs: HTMLElement[];
        y: number;
      }
    | undefined;
  let timer: number | undefined;

  function write() {
    if (!session) return;

    if (user.user?.id === session.userId) {
      saveBookPosition(session.userId, session.bookId, session.position);
    }
  }

  function flush() {
    window.clearTimeout(timer);
    timer = undefined;
    if (!session || session.y === window.scrollY) return;
    session.y = window.scrollY;

    // 跟踪贴近顶栏的正文段落。向下滚入页尾后保留最后一段。
    const index = paragraphAtReadingLine(session.paragraphs);
    const paragraph = index === -1 ? null : index;
    if (paragraph !== session.position.paragraph) {
      session.position.paragraph = paragraph;
      write();
    }
  }

  function stop() {
    flush();
    session = undefined;
  }

  function start(
    bookId: number,
    target: ReadingTarget,
    saved?: ReadingPosition,
    bookmarkParagraph?: number,
  ) {
    const userId = user.user?.id;
    const paragraphs = readerParagraphs(body.value);
    const paragraph =
      bookmarkParagraph ??
      (saved?.kind === target.kind && saved.id === target.id ? saved.paragraph : null);
    const anchor = paragraph === null ? undefined : paragraphs[paragraph];

    window.scrollTo({
      top: anchor ? window.scrollY + anchor.getBoundingClientRect().top - readingLine() : 0,
    });
    if (!userId || !target.id) return;
    session = {
      userId,
      bookId,
      position: { ...target, paragraph: anchor ? paragraph : null },
      paragraphs,
      y: window.scrollY,
    };
    if (bookmarkParagraph !== undefined || !anchor) write();
  }

  useEventListener(
    window,
    'scroll',
    () => {
      if (session && timer === undefined) {
        timer = window.setTimeout(flush, 650);
      }
    },
    { passive: true },
  );
  useEventListener(window, 'pagehide', flush);
  useEventListener(document, 'visibilitychange', () => {
    if (document.hidden) flush();
  });
  onBeforeUnmount(stop);

  return { start, stop };
}
