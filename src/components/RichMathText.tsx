import React, { useMemo } from 'react';
import { renderMathToHtml, splitClozeSegments } from '../utils/mathCloze';

interface RichMathTextProps {
  text: string;
  clozeMode?: boolean;
  revealedIndices?: Set<number>;
  clozeOffset?: number;
  onToggleCloze?: (index: number) => void;
  className?: string;
}

export const RichMathText: React.FC<RichMathTextProps> = ({
  text,
  clozeMode = false,
  revealedIndices,
  clozeOffset = 0,
  onToggleCloze,
  className = '',
}) => {
  const segments = useMemo(() => {
    return splitClozeSegments(text, clozeOffset).segments;
  }, [text, clozeOffset]);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        const html = renderMathToHtml(seg.content);
        if (seg.type === 'text') {
          return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
        }

        const idx = seg.clozeIndex ?? i;
        if (!clozeMode) {
          return (
            <span
              key={i}
              className="cloze-highlight"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const isRevealed = revealedIndices?.has(idx) ?? false;
        return (
          <span
            key={i}
            role="button"
            tabIndex={0}
            title={isRevealed ? '点击重新隐藏' : '点击揭晓（或按空格逐个揭晓）'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCloze?.(idx);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onToggleCloze?.(idx);
              }
            }}
            className={`cloze-pill ${isRevealed ? 'cloze-revealed' : 'cloze-hidden'}`}
          >
            <span dangerouslySetInnerHTML={{ __html: html }} />
          </span>
        );
      })}
    </span>
  );
};
