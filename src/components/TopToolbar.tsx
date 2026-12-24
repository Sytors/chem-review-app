import React, { useMemo, useRef, useState } from 'react';
import {
  Atom,
  Compass,
  Download,
  Filter,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Upload,
  X,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { ALL_NODES, type ReviewNode } from '../data';
import { BRANCH_PALETTES } from '../utils/starLayout';
import type { MasteryMap } from '../utils/storage';

interface TopToolbarProps {
  masteryMap: MasteryMap;
  wrongCount: number;
  onlyUnmastered: boolean;
  onToggleOnlyUnmastered: () => void;
  allExpanded: boolean;
  onToggleExpandAll: () => void;
  showLearningPath: boolean;
  onToggleLearningPath: () => void;
  onJumpNextUnmastered: () => void;
  onSelectNode: (nodeId: string) => void;
  onExportProgress: () => void;
  onImportProgress: (raw: string) => void;
  onResetProgress: () => void;
  onOpenQuiz: () => void;
}

const ORDER_CIRCLES: Record<number, string> = {
  1: '①',
  2: '②',
  3: '③',
  4: '④',
};

function getPartIdForNode(node: ReviewNode): string {
  switch (node.studyOrder) {
    case 1:
      return 'part1_thermo_kinetics';
    case 2:
      return 'part2_structure';
    case 3:
      return 'part3_equilibria';
    case 4:
      return 'part4_elements';
  }
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  masteryMap,
  wrongCount,
  onlyUnmastered,
  onToggleOnlyUnmastered,
  allExpanded,
  onToggleExpandAll,
  showLearningPath,
  onToggleLearningPath,
  onJumpNextUnmastered,
  onSelectNode,
  onExportProgress,
  onImportProgress,
  onResetProgress,
  onOpenQuiz,
}) => {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [progressMenuOpen, setProgressMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    let mastered = 0;
    let fuzzy = 0;
    for (const n of ALL_NODES) {
      const s = masteryMap[n.id];
      if (s === 'mastered') mastered++;
      else if (s === 'fuzzy') fuzzy++;
    }
    const total = ALL_NODES.length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { mastered, fuzzy, total, pct };
  }, [masteryMap]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches: { node: ReviewNode; matchHint: string }[] = [];
    for (const node of ALL_NODES) {
      if (node.title.toLowerCase().includes(q)) {
        matches.push({ node, matchHint: '标题命中' });
      } else if (node.tags.some((t) => t.toLowerCase().includes(q))) {
        matches.push({ node, matchHint: '标签命中' });
      } else if (node.chapter.toLowerCase().includes(q)) {
        matches.push({ node, matchHint: '章节命中' });
      } else if (node.summary.toLowerCase().includes(q)) {
        matches.push({ node, matchHint: '核心速记命中' });
      } else if (
        node.formulas?.some(
          (f) => f.expr.toLowerCase().includes(q) || f.note.toLowerCase().includes(q)
        )
      ) {
        matches.push({ node, matchHint: '公式命中' });
      } else if (node.pitfalls.some((p) => p.toLowerCase().includes(q))) {
        matches.push({ node, matchHint: '易错排雷命中' });
      }
      if (matches.length >= 12) break;
    }
    return matches;
  }, [query]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportProgress(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
    setProgressMenuOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-2 sm:px-3 lg:px-4 flex items-center justify-between gap-1.5 sm:gap-2 bg-[#080f1f]/85 backdrop-blur-xl border-b border-slate-700/50 shadow-lg shadow-black/30">
      {/* Left: Title + Progress */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/30 to-indigo-500/30 border border-cyan-400/40 flex items-center justify-center shadow-inner shadow-cyan-400/20">
            <Atom className="w-4.5 h-4.5 text-cyan-300" />
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="text-sm font-bold tracking-wide text-slate-100">
              无机化学 · 期末核心网
            </div>
            <div className="text-[11px] text-slate-400">40 考点 · 13 跨章突触</div>
          </div>
        </div>

        {/* Overall Progress Pill */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700/60">
          <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden flex">
            <div
              className="h-full bg-amber-400 transition-all duration-300"
              style={{ width: `${(stats.mastered / stats.total) * 100}%` }}
            />
            <div
              className="h-full bg-orange-500/80 transition-all duration-300"
              style={{ width: `${(stats.fuzzy / stats.total) * 100}%` }}
            />
          </div>
          <span className="text-xs font-medium text-amber-300 tabular-nums">
            {stats.mastered}/{stats.total}
          </span>
          <span className="text-[11px] text-slate-400 tabular-nums">({stats.pct}%)</span>
        </div>
      </div>

      {/* Center: Live Search */}
      <div className="relative flex-1 min-w-0 max-w-md mx-0.5 sm:mx-1">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-2.5 sm:left-3 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 220)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜考点/公式：镧系收缩、能斯特、Cr..."
            className="w-full h-9 pl-8 sm:pl-9 pr-7 sm:pr-8 rounded-lg bg-slate-900/90 border border-slate-700/70 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-500/20 transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 text-slate-400 hover:text-slate-200"
              aria-label="清空搜索"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Search Dropdown */}
        {searchFocused && query.trim() && (
          <div className="absolute left-0 right-0 top-11 max-h-80 overflow-y-auto rounded-xl bg-[#0b1326]/98 border border-slate-700/80 shadow-2xl shadow-black/60 p-1.5 z-50">
            {searchResults.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                未找到匹配 “{query}” 的考点
              </div>
            ) : (
              searchResults.map(({ node, matchHint }) => {
                const palette = BRANCH_PALETTES[getPartIdForNode(node)];
                const status = masteryMap[node.id] ?? 'unreviewed';
                return (
                  <button
                    key={node.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onSelectNode(node.id);
                      setSearchFocused(false);
                      searchInputRef.current?.blur();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/90 flex items-start justify-between gap-2 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              status === 'mastered' ? '#fbbf24' : palette.primary,
                          }}
                        />
                        <span className="text-xs font-medium text-slate-100 truncate">
                          {ORDER_CIRCLES[node.studyOrder]} {node.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 pl-3.5 truncate">
                        {node.chapter} · {matchHint}
                      </div>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 shrink-0">
                      定位
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Filter Unmastered/Fuzzy */}
        <button
          type="button"
          onClick={onToggleOnlyUnmastered}
          title="仅看未掌握或模糊节点"
          className={`h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition cursor-pointer ${
            onlyUnmastered
              ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 shadow-sm shadow-amber-500/20'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">仅看未掌握</span>
        </button>

        {/* Expand / Collapse All */}
        <button
          type="button"
          onClick={onToggleExpandAll}
          title={allExpanded ? '一键收起章节' : '全部展开星图'}
          className="h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
        >
          {allExpanded ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">一键收起</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">全部展开</span>
            </>
          )}
        </button>

        {/* Learning Path */}
        <button
          type="button"
          onClick={onToggleLearningPath}
          title="开启学习路径：显示 ①~④ 阶复习顺序"
          className={`flex h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium items-center gap-1.5 border transition cursor-pointer ${
            showLearningPath
              ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-sm shadow-cyan-500/20'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">学习路径</span>
        </button>

        {showLearningPath && (
          <button
            type="button"
            onClick={onJumpNextUnmastered}
            title="按 ①→④ 顺序跳至下一个未掌握节点"
            className="h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">下一考点</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}

        {/* Progress Import/Export */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProgressMenuOpen((v) => !v)}
            title="导入或导出复习进度 JSON"
            className="h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">进度</span>
          </button>

          {progressMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setProgressMenuOpen(false)}
              />
              <div className="absolute right-0 top-10 w-48 rounded-xl bg-[#0b1326] border border-slate-700/80 shadow-2xl shadow-black/60 p-1.5 z-50">
                <div className="px-2.5 py-1.5 mb-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] flex items-center justify-between">
                  <span className="text-slate-400">复习进度</span>
                  <span className="font-semibold text-amber-300 tabular-nums">
                    {stats.mastered}/{stats.total} ({stats.pct}%)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onExportProgress();
                    setProgressMenuOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  导出进度 JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-2.5 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  导入进度 JSON
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setProgressMenuOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  重置全部进度
                </button>
              </div>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Quiz Entry Button with Wrong-Book Counter Badge */}
        <button
          type="button"
          onClick={onOpenQuiz}
          className="relative h-8 px-2.5 sm:px-3 rounded-lg text-xs font-semibold flex items-center gap-1 sm:gap-1.5 bg-gradient-to-r from-amber-500/25 via-orange-500/25 to-rose-500/25 border border-amber-400/50 text-amber-200 hover:from-amber-500/35 hover:to-rose-500/35 shadow-sm shadow-amber-500/15 transition cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span>闯关</span>
          <span className="hidden sm:inline -ml-1">题库</span>
          {wrongCount > 0 && (
            <span
              title={`错题本剩余 ${wrongCount} 题未清零`}
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border border-rose-200/70 text-[10px] font-bold text-white flex items-center justify-center shadow-md shadow-rose-900/60 tabular-nums"
            >
              {wrongCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
