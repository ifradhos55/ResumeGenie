function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderLatexToHtml(source) {
  if (!source || !source.trim()) {
    return '<p class="text-zinc-500 italic">No content to preview yet. Paste LaTeX or plain text in the Source tab.</p>';
  }

  let text = source;

  // Extract document body if present
  const bodyMatch = text.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (bodyMatch) {
    text = bodyMatch[1];
  }

  // Strip LaTeX comments (unescaped %)
  text = text.replace(/(^|[^\\])%.*$/gm, '$1');

  // Escape HTML first so dangerouslySetInnerHTML is XSS-safe
  let html = escapeHtml(text);

  // Normalize common LaTeX escapes & dashes
  html = html
    .replace(/\\%/g, '%')
    .replace(/\\&amp;/g, '&amp;')
    .replace(/\\_/g, '_')
    .replace(/\\\$/g, '$')
    .replace(/\\#/g, '#')
    .replace(/---/g, '&mdash;')
    .replace(/--/g, '&ndash;')
    .replace(/\\vspace\*?\{[^}]*\}/g, '')
    .replace(/\\hspace\*?\{[^}]*\}/g, ' ')
    .replace(/\\noindent\b/g, '')
    .replace(/\\hfill\b/g, '<span class="inline-block w-4"></span>')
    .replace(/\\small\b|\\large\b|\\Large\b|\\LARGE\b|\\huge\b|\\normalsize\b/g, '')
    .replace(/\\centering\b/g, '')
    .replace(/\\begin\{center\}|\\end\{center\}/g, '');

  // Jake's Resume / common ATS LaTeX macros
  html = html.replace(
    /\\resumeSubheading\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/g,
    '<div class="mt-4 mb-1.5 flex flex-wrap justify-between gap-2"><span class="font-semibold text-zinc-100">$1</span><span class="text-xs text-zinc-400">$2</span></div><div class="mb-2 flex flex-wrap justify-between gap-2 text-xs text-zinc-400 italic"><span>$3</span><span>$4</span></div>'
  );
  html = html.replace(
    /\\resumeProjectHeading\s*\{([^}]*)\}\s*\{([^}]*)\}/g,
    '<div class="mt-3 mb-1.5 flex flex-wrap justify-between gap-2"><span class="font-semibold text-zinc-100">$1</span><span class="text-xs text-zinc-400">$2</span></div>'
  );
  html = html.replace(/\\resumeItem\{([^}]*)\}/g, '<li>$1</li>');
  html = html.replace(/\\resumeItemListStart|\\resumeSubHeadingListStart/g, '<ul class="list-disc pl-5 mb-3 space-y-1.5 text-zinc-300">');
  html = html.replace(/\\resumeItemListEnd|\\resumeSubHeadingListEnd/g, '</ul>');

  // Links
  html = html.replace(
    /\\href\{([^}]+)\}\{([^}]+)\}/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-indigo-400 underline decoration-indigo-400/40 hover:text-indigo-300">$2</a>'
  );

  // Typography
  html = html.replace(/\\textbf\{([^}]+)\}/g, '<strong class="font-semibold text-zinc-100">$1</strong>');
  html = html.replace(/\\(?:textit|emph)\{([^}]+)\}/g, '<em class="italic text-zinc-200">$1</em>');
  html = html.replace(/\\underline\{([^}]+)\}/g, '<span class="underline">$1</span>');
  html = html.replace(/\\textsc\{([^}]+)\}/g, '<span class="uppercase tracking-wider text-xs font-semibold">$1</span>');

  // Sections
  html = html.replace(
    /\\section\*?\{([^}]+)\}/g,
    '<h2 class="text-xl font-bold tracking-tight mt-6 mb-2.5 pb-1.5 border-b border-zinc-800 text-zinc-100">$1</h2>'
  );
  html = html.replace(
    /\\subsection\*?\{([^}]+)\}/g,
    '<h3 class="text-sm font-bold uppercase tracking-wider mt-5 mb-2 text-indigo-300">$1</h3>'
  );

  // Standard lists
  html = html.replace(/\\begin\{itemize\}(?:\[[^\]]*\])?/g, '<ul class="list-disc pl-5 mb-3 space-y-1.5 text-zinc-300">');
  html = html.replace(/\\end\{itemize\}/g, '</ul>');
  html = html.replace(/\\item\s*(.*)/g, '<li>$1</li>');

  // Line breaks
  html = html.replace(/\\\\/g, '<br/>');

  // Remove remaining unknown bare commands gently
  html = html.replace(/\\[a-zA-Z]+\*?/g, '');

  // Wrap floating blocks in paragraphs
  const blocks = html.split(/\n\s*\n/);
  return blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (/^<(h[1-6]|ul|\/ul|li|div|p)/i.test(trimmed)) {
        return trimmed;
      }
      return `<p class="mb-3 text-sm text-zinc-300 leading-relaxed">${trimmed.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');
}

export function openPrintableResume(source) {
  const rendered = renderLatexToHtml(source)
    .replace(/text-zinc-100/g, 'text-slate-900')
    .replace(/text-zinc-200/g, 'text-slate-800')
    .replace(/text-zinc-300/g, 'text-slate-700')
    .replace(/text-zinc-400/g, 'text-slate-500')
    .replace(/text-indigo-300/g, 'text-slate-900')
    .replace(/border-zinc-800/g, 'border-slate-300');

  const win = window.open('', '_blank', 'width=850,height=1000');
  if (!win) return false;

  win.document.write(`<!doctype html>
<html>
<head>
  <title>ResumeGenie Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; max-width: 780px; margin: 36px auto; padding: 0 24px; color: #111827; line-height: 1.5; font-size: 13.5px; }
    h2 { font-size: 22px; font-weight: 700; margin: 0 0 8px; padding-bottom: 6px; border-bottom: 1.5px solid #e5e7eb; }
    h3 { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; margin: 18px 0 6px; color: #1f2937; border-bottom: 1px solid #f3f4f6; padding-bottom: 3px; }
    ul { margin: 4px 0 12px; padding-left: 20px; }
    li { margin-bottom: 4px; }
    p { margin: 0 0 8px; }
    @media print { body { margin: 12px auto; } }
  </style>
</head>
<body>${rendered}</body>
</html>`);
  win.document.close();
  setTimeout(() => win.print(), 250);
  return true;
}

export function computeLineDiff(oldText, newText) {
  const oldLines = (oldText || '').split('\n');
  const newLines = (newText || '').split('\n');
  const oldSet = new Set(oldLines.map((l) => l.trim()).filter(Boolean));
  const newSet = new Set(newLines.map((l) => l.trim()).filter(Boolean));

  const diff = [];
  const maxLen = Math.max(oldLines.length, newLines.length);

  for (let i = 0; i < maxLen; i++) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n && o !== undefined) {
      diff.push({ type: 'same', text: o });
    } else {
      if (o !== undefined && !newSet.has(o.trim())) {
        diff.push({ type: 'removed', text: o });
      } else if (o !== undefined && n === undefined) {
        diff.push({ type: 'removed', text: o });
      }
      if (n !== undefined && !oldSet.has(n.trim())) {
        diff.push({ type: 'added', text: n });
      } else if (n !== undefined && o !== n) {
        diff.push({ type: 'same', text: n });
      }
    }
  }

  return diff;
}
