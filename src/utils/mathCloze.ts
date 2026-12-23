import katex from 'katex';

export interface ClozeSegment {
  type: 'text' | 'cloze';
  content: string;
  clozeIndex?: number;
}

/**
 * Step 1: Split raw text by {{...}} cloze markers first so math inside
 * cloze blanks (e.g. {{$n + 0.7l$}}) never collides with outer parsing.
 */
export function splitClozeSegments(
  input: string,
  startIndex = 0
): { segments: ClozeSegment[]; nextIndex: number } {
  const segments: ClozeSegment[] = [];
  const regex = /\{\{([\s\S]*?)\}\}/g;
  let lastIndex = 0;
  let clozeCounter = startIndex;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: input.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'cloze',
      content: match[1],
      clozeIndex: clozeCounter++,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      content: input.slice(lastIndex),
    });
  }

  return { segments, nextIndex: clozeCounter };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMarkdown(plain: string): string {
  let html = escapeHtml(plain);
  // Bold **...**
  html = html.replace(/\*\*([\s\S]+?)\*\*/g, '<strong class="text-slate-100 font-semibold">$1</strong>');
  // Inline code `...`
  html = html.replace(
    /`([^`]+?)`/g,
    '<code class="px-1.5 py-0.5 rounded bg-slate-800/90 text-cyan-300 font-mono text-[0.88em]">$1</code>'
  );
  return html;
}

/**
 * Step 2: Safely render $$...$$ and $...$ math expressions with local KaTeX
 * (throwOnError: false) while keeping surrounding plain text escaped and styled.
 */
export function renderMathToHtml(text: string): string {
  if (!text) return '';
  // Match $$...$$ (display) or $...$ (inline, non-greedy, not starting/ending with space-only)
  const mathRegex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mathRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result += renderInlineMarkdown(text.slice(lastIndex, match.index));
    }
    const isDisplay = match[1] !== undefined;
    const expr = (isDisplay ? match[1] : match[2]).trim();
    try {
      result += katex.renderToString(expr, {
        displayMode: isDisplay,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      result += `<span class="text-amber-300 font-mono text-xs">${escapeHtml(expr)}</span>`;
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    result += renderInlineMarkdown(text.slice(lastIndex));
  }

  return result;
}

/**
 * Count total {{...}} cloze blanks across a text string.
 */
export function countClozeBlanks(text: string): number {
  const matches = text.match(/\{\{[\s\S]*?\}\}/g);
  return matches ? matches.length : 0;
}
