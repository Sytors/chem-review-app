import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Circle,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  Link2,
  X,
} from 'lucide-react';
import { CROSS_LINKS, NODE_MAP, type ReviewNode } from '../data';
import { countClozeBlanks } from '../utils/mathCloze';
import { BRANCH_PALETTES } from '../utils/starLayout';
import type { MasteryStatus } from '../utils/storage';
import { RichMathText } from './RichMathText';

interface ReviewDrawerProps {
  node: ReviewNode | null;
  mastery: MasteryStatus;
  showLearningPath: boolean;
  onChangeMastery: (nodeId: string, status: MasteryStatus) => void;
  onSelectNode: (nodeId: string) => void;
  onClose: () => void;
}

const ORDER_BADGE: Record<number, string> = {
  1: '① 一阶·物化',
  2: '② 二阶·结构',
  3: '③ 三阶·平衡',
  4: '④ 四阶·元素',
};

function getPartId(order: number): string {
  switch (order) {
    case 1:
      return 'part1_thermo_kinetics';
    case 2:
      return 'part2_structure';
    case 3:
      return 'part3_equilibria';
    default:
      return 'part4_elements';
  }
}

export const ReviewDrawer: React.FC<ReviewDrawerProps> = ({
  node,
  mastery,
  showLearningPath,
  onChangeMastery,
  onSelectNode,
  onClose,
}) => {
  const [clozeMode, setClozeMode] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const bodyRef = useRef<HTMLDivElement>(null);

  // Reset revealed cloze blanks and scroll position when switching nodes
  useEffect(() => {
    setRevealed(new Set());
    bodyRef.current?.scrollTo({ top: 0 });
  }, [node?.id]);

  // Compute total cloze count in current node
  const totalBlanks = useMemo(() => {
    if (!node) return 0;
    return countClozeBlanks(node.summary);
  }, [node]);

  // Spacebar reveals next unrevealed cloze blank one by one
  useEffect(() => {
    if (!node || !clozeMode || totalBlanks === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((prev) => {
          for (let i = 0; i < totalBlanks; i++) {
            if (!prev.has(i)) {
              const next = new Set(prev);
              next.add(i);
              return next;
            }
          }
          return prev;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [node, clozeMode, totalBlanks]);

  const relatedLinks = useMemo(() => {
    if (!node) return [];
    return CROSS_LINKS.filter((l) => l.from === node.id || l.to === node.id).map((link) => {
      const targetId = link.from === node.id ? link.to : link.from;
      return {
        link,
        targetNode: NODE_MAP[targetId],
      };
    });
  }, [node]);

  if (!node) return null;

  const palette = BRANCH_PALETTES[getPartId(node.studyOrder)];

  const toggleClozeIndex = (idx: number) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const revealAll = () => {
    const all = new Set<number>();
    for (let i = 0; i < totalBlanks; i++) all.add(i);
    setRevealed(all);
  };

  return (
    <aside
      className="fixed top-14 right-0 bottom-0 w-full sm:w-[480px] z-30 flex flex-col bg-[#091124]/92 backdrop-blur-2xl border-l border-slate-700/60 shadow-2xl shadow-black/70"
      aria-label="考点复习抽屉"
    >
      {/* Slim Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-800/90 shrink-0 bg-[#0b152c]/80">
        {/* Top Row: max 3 compact pill tags + close button */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {showLearningPath && (
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                style={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.border,
                  color: palette.badgeText,
                }}
              >
                {ORDER_BADGE[node.studyOrder]}
              </span>
            )}
            {node.tags.slice(0, 3).map((tag) => {
              const isSpecial = tag === '选看拓展';
              const isTrap = tag === '易错排雷' || tag === '反常特例';
              return (
                <span
                  key={tag}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    isSpecial
                      ? 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-200'
                      : isTrap
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                      : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200'
                  }`}
                >
                  {tag}
                </span>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition shrink-0 cursor-pointer"
            aria-label="关闭抽屉"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Title + 12px muted chapter source */}
        <h2 className="text-base font-bold text-slate-50 leading-snug">{node.title}</h2>
        <div className="text-[12px] text-slate-400/85 mt-0.5 truncate">
          {node.branch} · {node.chapter}
        </div>

        {/* Mastery Switcher + Cloze Toggle (tight below title) */}
        <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex rounded-lg bg-slate-900/90 p-0.5 border border-slate-700/70">
            {(
              [
                { key: 'unreviewed', label: '未复习', icon: Circle, activeCls: 'bg-slate-700 text-slate-100' },
                { key: 'fuzzy', label: '模糊', icon: HelpCircle, activeCls: 'bg-orange-500/30 text-orange-200 border border-orange-400/40' },
                { key: 'mastered', label: '已掌握', icon: CheckCircle2, activeCls: 'bg-amber-400/25 text-amber-200 border border-amber-400/50' },
              ] as const
            ).map(({ key, label, icon: Icon, activeCls }) => {
              const active = mastery === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeMastery(node.id, key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
                    active ? activeCls : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setClozeMode((v) => !v);
                setRevealed(new Set());
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition cursor-pointer ${
                clozeMode
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {clozeMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>挖空背诵</span>
            </button>
            {clozeMode && totalBlanks > 0 && (
              <button
                type="button"
                onClick={revealed.size >= totalBlanks ? () => setRevealed(new Set()) : revealAll}
                className="px-2 py-1 rounded-lg text-[11px] bg-slate-800/90 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                {revealed.size >= totalBlanks ? '全隐' : `${revealed.size}/${totalBlanks}`}
              </button>
            )}
          </div>
        </div>

        {clozeMode && totalBlanks > 0 && (
          <div className="mt-1.5 text-[11px] text-cyan-300/80">
            提示：点击蓝色挖空块单独揭晓，或按 <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px]">Space</kbd> 逐个揭晓
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* 1. 📌 核心速记 + Optional Comparison Table */}
        <section className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>📌 核心速记</span>
          </h3>
          <div className="text-[13.5px] leading-relaxed text-slate-200">
            <RichMathText
              text={node.summary}
              clozeMode={clozeMode}
              revealedIndices={revealed}
              onToggleCloze={toggleClozeIndex}
            />
          </div>

          {node.table && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-700/70">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-800/90 text-slate-200 border-b border-slate-700/80">
                    {node.table.headers.map((h, idx) => (
                      <th key={idx} className="px-2.5 py-2 font-semibold whitespace-nowrap">
                        <RichMathText text={h} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {node.table.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx % 2 === 0 ? 'bg-slate-900/40' : 'bg-slate-900/75'}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-2.5 py-2 align-top leading-relaxed ${
                            cIdx === 0 ? 'font-medium text-cyan-200' : 'text-slate-300'
                          }`}
                        >
                          <RichMathText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 2. 📐 必背公式与单位坑 */}
        {node.formulas && node.formulas.length > 0 && (
          <section className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5 mb-2.5">
              <Calculator className="w-3.5 h-3.5" />
              <span>📐 必背公式与单位坑</span>
            </h3>
            <div className="space-y-2.5">
              {node.formulas.map((f, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-[#060c1a] border border-indigo-500/30 p-3 shadow-inner shadow-indigo-950/40"
                >
                  <div className="text-sm text-cyan-100 overflow-x-auto pb-1">
                    <RichMathText text={f.expr} />
                  </div>
                  <div className="text-xs text-slate-400 leading-relaxed mt-1.5 pt-1.5 border-t border-slate-800/90">
                    <RichMathText text={f.note} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. 🧭 傻瓜式解题步骤 */}
        {node.steps && node.steps.length > 0 && (
          <section className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 mb-2.5">
              <Compass className="w-3.5 h-3.5" />
              <span>🧭 傻瓜式解题步骤</span>
            </h3>
            <ol className="space-y-2">
              {node.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <RichMathText text={step} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* 4. ⚠️ 易错排雷 */}
        {node.pitfalls && node.pitfalls.length > 0 && (
          <section className="rounded-xl bg-rose-950/25 border border-rose-500/35 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 mb-2.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>⚠️ 易错排雷</span>
            </h3>
            <ul className="space-y-2">
              {node.pitfalls.map((pitfall, idx) => (
                <li
                  key={idx}
                  className="rounded-lg bg-rose-950/35 border border-rose-500/25 px-3 py-2 text-[13px] leading-relaxed text-rose-100/95"
                >
                  <RichMathText text={pitfall} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Footer: Cross-chapter links */}
        {relatedLinks.length > 0 && (
          <section className="rounded-xl bg-slate-900/55 border border-slate-800/90 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-2.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>🔗 跨章关联节点（点击飞跃定位）</span>
            </h3>
            <div className="space-y-2">
              {relatedLinks.map(({ link, targetNode }) => {
                if (!targetNode) return null;
                const tPalette = BRANCH_PALETTES[getPartId(targetNode.studyOrder)];
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => onSelectNode(targetNode.id)}
                    className="w-full text-left rounded-lg bg-slate-900/90 hover:bg-slate-800/95 border border-slate-700/70 hover:border-amber-400/50 p-2.5 transition group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-200 group-hover:text-amber-100">
                        <RichMathText text={link.label} />
                      </span>
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full border shrink-0"
                        style={{
                          backgroundColor: tPalette.softBg,
                          borderColor: tPalette.border,
                          color: tPalette.badgeText,
                        }}
                      >
                        {tPalette.shortName} →
                      </span>
                    </div>
                    <div className="text-[11.5px] text-slate-300 mt-1 leading-relaxed">
                      <RichMathText text={link.reason} />
                    </div>
                    <div className="text-[11px] text-cyan-300/90 mt-1 truncate">
                      直达：{targetNode.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
};
