import katex from 'katex';

export interface ClozeSegment {
  type: 'text' | 'cloze';
  content: string;
  clozeIndex?: number;
}

/**
 * Step 1: Brace-depth-aware scanner for {{...}} cloze markers.
 * Safely handles nested LaTeX braces ending with "}}" inside cloze blanks
 * (e.g. {{$E_{\text{右}}^\ominus > E_{\text{左}}^\ominus$}}).
 */
export function splitClozeSegments(
  input: string,
  startIndex = 0
): { segments: ClozeSegment[]; nextIndex: number } {
  const segments: ClozeSegment[] = [];
  let clozeCounter = startIndex;
  let cursor = 0;
  const len = input.length;

  while (cursor < len) {
    const openIdx = input.indexOf('{{', cursor);
    if (openIdx === -1) {
      if (cursor < len) {
        segments.push({ type: 'text', content: input.slice(cursor) });
      }
      break;
    }

    if (openIdx > cursor) {
      segments.push({ type: 'text', content: input.slice(cursor, openIdx) });
    }

    let i = openIdx + 2;
    let innerDepth = 0;
    let closeIdx = -1;

    while (i < len) {
      const ch = input[i];
      // Skip escaped LaTeX braces \{ and \}
      if (ch === '\\' && i + 1 < len && (input[i + 1] === '{' || input[i + 1] === '}')) {
        i += 2;
        continue;
      }
      if (ch === '{') {
        innerDepth++;
        i++;
      } else if (ch === '}') {
        if (innerDepth > 0) {
          innerDepth--;
          i++;
        } else if (i + 1 < len && input[i + 1] === '}') {
          closeIdx = i;
          break;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }

    if (closeIdx === -1) {
      // Unclosed {{ fallback: treat remainder as plain text
      segments.push({ type: 'text', content: input.slice(openIdx) });
      break;
    }

    segments.push({
      type: 'cloze',
      content: input.slice(openIdx + 2, closeIdx),
      clozeIndex: clozeCounter++,
    });
    cursor = closeIdx + 2;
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
 * Count total {{...}} cloze blanks across a text string using the same brace-aware parser.
 */
export function countClozeBlanks(text: string): number {
  return splitClozeSegments(text, 0).nextIndex;
}
