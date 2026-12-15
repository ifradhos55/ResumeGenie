function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderMarkdownToHtml(md) {
  if (!md) return '';
  let html = escapeHtml(md);

  // Code blocks
  html = html.replace(
    /```[\w-]*\n([\s\S]*?)```/g,
    '<pre class="my-2 p-3 rounded-lg bg-zinc-950 border border-zinc-800 overflow-x-auto text-xs font-mono text-zinc-200"><code>$1</code></pre>'
  );

  // Inline code
  html = html.replace(
    /`([^`]+)`/g,
    '<code class="px-1.5 py-0.5 rounded bg-zinc-950/80 border border-zinc-800 text-indigo-300 font-mono text-xs">$1</code>'
  );

  // Bold & italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-zinc-100">$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em class="italic text-zinc-200">$1</em>');

  // Headings
  html = html.replace(/^###\s+(.+)$/gm, '<h4 class="font-semibold text-zinc-100 mt-3 mb-1">$1</h4>');
  html = html.replace(/^##\s+(.+)$/gm, '<h3 class="font-semibold text-zinc-100 text-base mt-3 mb-1">$1</h3>');

  // Bullet lists
  html = html.replace(/(?:^|\n)((?:[-*]\s+.+(?:\n|$))+)/g, (_, listBlock) => {
    const items = listBlock
      .trim()
      .split('\n')
      .map((line) => `<li>${line.replace(/^[-*]\s+/, '')}</li>`)
      .join('');
    return `<ul class="list-disc pl-5 my-2 space-y-1">${items}</ul>`;
  });

  // Numbered lists
  html = html.replace(/(?:^|\n)((?:\d+\.\s+.+(?:\n|$))+)/g, (_, listBlock) => {
    const items = listBlock
      .trim()
      .split('\n')
      .map((line) => `<li>${line.replace(/^\d+\.\s+/, '')}</li>`)
      .join('');
    return `<ol class="list-decimal pl-5 my-2 space-y-1">${items}</ol>`;
  });

  // Line breaks
  html = html.replace(/\n{2,}/g, '</p><p class="mt-2">');
  html = html.replace(/\n/g, '<br/>');

  return `<p>${html}</p>`;
}
