import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false });

// 兼容紧接正文的中文粗体字段，如 **性别：**女。
markdown.inline.ruler.before('emphasis', 'chinese_field_label', (state, silent) => {
  if (!state.src.startsWith('**', state.pos)) return false;

  const match = /^\*\*([\p{L}\p{N}][\p{L}\p{M}\p{N} \t]*：)\*\*(?=[\p{L}\p{N}])/u.exec(
    state.src.slice(state.pos, state.posMax),
  );
  if (!match) return false;

  if (!silent) {
    state.push('strong_open', 'strong', 1);
    state.push('text', '', 0).content = match[1];
    state.push('strong_close', 'strong', -1);
  }
  state.pos += match[0].length;
  return true;
});

export const renderMarkdown = (source = '') => markdown.render(source);

// 原生 title 只能显示文本。提取可见文字，保留图片说明，忽略链接地址。
export function markdownText(source: string) {
  const env = {};
  return markdown
    .parse(source, env)
    .map((token) =>
      token.children
        ? markdown.renderer.renderInlineAsText(token.children, markdown.options, env)
        : token.content,
    )
    .filter(Boolean)
    .join('\n')
    .trim();
}
