export type BookmarkedParagraph = {
  paragraph: number;
  excerpt: string;
};

export type Bookmark = BookmarkedParagraph & {
  id: number;
  chapterId: number;
  chapterTitle: string;
};

export function bookmarkParagraphs(elements: HTMLElement[]) {
  return elements.flatMap((element, paragraph) => {
    const text = element.querySelector('.reader-paragraph__text') ?? element;
    const normalized = (text.textContent ?? '').replace(/\s+/g, ' ').trim();
    const characters = Array.from(normalized);
    const excerpt = characters.length > 96 ? characters.slice(0, 96).join('') + '…' : normalized;
    return excerpt ? [{ element, paragraph, excerpt }] : [];
  });
}

export function findBookmarkedParagraph(
  paragraphs: BookmarkedParagraph[],
  bookmark: Bookmark,
): number | undefined {
  const matching = paragraphs.filter((item) => item.excerpt === bookmark.excerpt);
  return (
    matching.find((item) => item.paragraph === bookmark.paragraph)?.paragraph ??
    (matching.length === 1 ? matching[0].paragraph : undefined)
  );
}
