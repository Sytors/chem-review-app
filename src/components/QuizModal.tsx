import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Flame,
  Layers,
  LocateFixed,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
  X,
  XCircle,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { NODE_MAP, PARTS } from '../data';
import quizBankRaw from '../data/quizBank.json';
import { RichMathText } from './RichMathText';

export interface QuizQuestion {
  id: string;
  nodeId: string;
  branch: string;
  isPastExam: boolean;
  accuracyRate?: string;
  trapTag: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

const QUIZ_BANK: QuizQuestion[] = quizBankRaw as QuizQuestion[];

type QuizMode = 'branch' | 'mock15' | 'wrong';
type QuizStage = 'lobby' | 'playing' | 'summary';

interface QuizModalProps {
  open: boolean;
  wrongIds: string[];
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
  onAddWrong: (questionId: string) => void;
  onRemoveWrong: (questionId: string) => void;
  onMarkNodesFuzzy: (nodeIds: string[]) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  open,
  wrongIds,
  onClose,
  onSelectNode,
  onAddWrong,
  onRemoveWrong,
  onMarkNodesFuzzy,
}) => {
  const [stage, setStage] = useState<QuizStage>('lobby');
  const [mode, setMode] = useState<QuizMode>('branch');
  const [selectedBranch, setSelectedBranch] = useState<string>(PARTS[0].branch);

  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [sessionWrongQuestions, setSessionWrongQuestions] = useState<QuizQuestion[]>([]);
  const [markedFuzzyDone, setMarkedFuzzyDone] = useState(false);

  const branchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of QUIZ_BANK) {
      counts[q.branch] = (counts[q.branch] ?? 0) + 1;
    }
    return counts;
  }, []);

  const wrongQuestionList = useMemo(() => {
    const wrongSet = new Set(wrongIds);
    return QUIZ_BANK.filter((q) => wrongSet.has(q.id));
  }, [wrongIds]);

  const weakBranchSummary = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of sessionWrongQuestions) {
      map[q.branch] = (map[q.branch] ?? 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [sessionWrongQuestions]);

  // If modal reopens (false -> true) after finishing a previous session, return cleanly to lobby
  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRef.current && stage === 'summary') {
      setStage('lobby');
    }
    prevOpenRef.current = open;
  }, [open, stage]);

  if (!open) return null;

  const startSession = (targetMode: QuizMode, branchOverride?: string) => {
    let pool: QuizQuestion[] = [];
    if (targetMode === 'branch') {
      const br = branchOverride ?? selectedBranch;
      pool = QUIZ_BANK.filter((q) => q.branch === br);
    } else if (targetMode === 'mock15') {
      pool = shuffleArray(QUIZ_BANK).slice(0, 15);
    } else {
      pool = shuffleArray(wrongQuestionList);
    }

    if (pool.length === 0) return;

    setMode(targetMode);
    setSessionQuestions(pool);
    setCurrentIdx(0);
    setPickedOption(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setSessionWrongQuestions([]);
    setMarkedFuzzyDone(false);
    setStage('playing');
  };

  const currentQuestion = sessionQuestions[currentIdx];

  const handlePickOption = (optIdx: number) => {
    if (!currentQuestion || pickedOption !== null) return;
    setPickedOption(optIdx);

    const isCorrect = optIdx === currentQuestion.answerIndex;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setCombo((prev) => {
        const next = prev + 1;
        setMaxCombo((m) => Math.max(m, next));
        return next;
      });
      if (wrongIds.includes(currentQuestion.id)) {
        onRemoveWrong(currentQuestion.id);
      }
    } else {
      setCombo(0);
      onAddWrong(currentQuestion.id);
      setSessionWrongQuestions((prev) =>
        prev.some((q) => q.id === currentQuestion.id) ? prev : [...prev, currentQuestion]
      );
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= sessionQuestions.length) {
      setStage('summary');
    } else {
      setCurrentIdx((i) => i + 1);
      setPickedOption(null);
    }
  };

  const handleLocateNode = (nodeId: string) => {
    onClose();
    onSelectNode(nodeId);
  };

  const accuracyPct =
    sessionQuestions.length > 0
      ? Math.round((correctCount / sessionQuestions.length) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#091226]/95 border border-slate-700/80 shadow-2xl shadow-black/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-800/90 bg-[#0b1630]/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/30 to-rose-500/30 border border-amber-400/50 flex items-center justify-center">
              <Zap className="w-4.5 h-4.5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-100 leading-tight">
                ⚡ 化学突触闯关
              </h2>
              <div className="text-[11px] text-slate-400">
                45 道高仿真题与排雷题 · 错题直达星图节点
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {stage !== 'lobby' && (
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="px-2.5 py-1 rounded-lg text-xs text-slate-300 bg-slate-800/80 border border-slate-700 hover:bg-slate-700 cursor-pointer"
              >
                切换模式
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="关闭闯关弹窗"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stage 1: Lobby */}
        {stage === 'lobby' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setMode('branch')}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  mode === 'branch'
                    ? 'bg-cyan-500/15 border-cyan-400/65 shadow-lg shadow-cyan-950/40'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
                  <Layers className="w-4 h-4" />
                  按主干突击
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  分模块逐一击破物化、结构、三大平衡与元素化学
                </p>
              </button>

              <button
                type="button"
                onClick={() => startSession('mock15')}
                className="p-3.5 rounded-xl border text-left bg-slate-900/70 border-slate-800 hover:border-amber-400/60 hover:bg-amber-500/10 transition cursor-pointer group"
              >
                <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                  <Shuffle className="w-4 h-4" />
                  全真模拟 15 题
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  全库随机抽取 15 题综合测验，直击期末高频坑
                </p>
              </button>

              <button
                type="button"
                disabled={wrongQuestionList.length === 0}
                onClick={() => startSession('wrong')}
                className={`p-3.5 rounded-xl border text-left transition ${
                  wrongQuestionList.length === 0
                    ? 'bg-slate-900/40 border-slate-800/60 opacity-55 cursor-not-allowed'
                    : 'bg-rose-500/10 border-rose-400/50 hover:bg-rose-500/20 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-rose-300 font-semibold text-sm">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    错题清零
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-rose-500/25 border border-rose-400/50 text-rose-200 tabular-nums">
                    {wrongQuestionList.length} 题
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  {wrongQuestionList.length === 0
                    ? '当前错题本已清空，继续保持！'
                    : '专攻历史错题，答对后自动移出错题本'}
                </p>
              </button>
            </div>

            {/* Branch Selector when in 'branch' mode */}
            <div className="rounded-xl bg-slate-900/65 border border-slate-800 p-4">
              <div className="text-xs font-semibold text-slate-300 mb-3">
                选择要突击的知识主干（共 {QUIZ_BANK.length} 题，含 10 道 1~4 章课堂真题）：
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PARTS.map((part) => {
                  const count = branchCounts[part.branch] ?? 0;
                  const active = selectedBranch === part.branch;
                  return (
                    <button
                      key={part.partId}
                      type="button"
                      onClick={() => setSelectedBranch(part.branch)}
                      className={`px-3.5 py-3 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-400/70 text-slate-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-sm font-semibold">{part.branch}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 tabular-nums">
                        {count} 题
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => startSession('branch', selectedBranch)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-900/40 flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  开始突击（{branchCounts[selectedBranch] ?? 0} 题）
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage 2: Playing */}
        {stage === 'playing' && currentQuestion && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Progress & Meta Bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  第 {currentIdx + 1} / {sessionQuestions.length} 题
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-800 border border-slate-700 text-slate-300">
                  {currentQuestion.branch}
                </span>
                {currentQuestion.isPastExam && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 border border-amber-400/50 text-amber-200 flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    课堂真题
                    {currentQuestion.accuracyRate && (
                      <span className="text-amber-300/90">
                        · 全班正确率 {currentQuestion.accuracyRate}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {combo >= 2 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500/20 border border-orange-400/50 text-orange-200 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  Combo ×{combo}
                </span>
              )}
            </div>

            {/* Progress bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-300"
                style={{
                  width: `${((currentIdx + (pickedOption !== null ? 1 : 0)) / sessionQuestions.length) * 100}%`,
                }}
              />
            </div>

            {/* Question Stem */}
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 text-[15px] leading-relaxed text-slate-100">
              <RichMathText text={currentQuestion.question} />
            </div>

            {/* Options */}
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const answered = pickedOption !== null;
                const isSelected = pickedOption === idx;
                const isCorrectOpt = idx === currentQuestion.answerIndex;

                let cls =
                  'bg-slate-900/70 border-slate-700/70 text-slate-200 hover:bg-slate-800/90 hover:border-cyan-400/50';
                if (answered) {
                  if (isCorrectOpt) {
                    cls =
                      'bg-emerald-500/20 border-emerald-400/70 text-emerald-100 shadow-sm shadow-emerald-900/40';
                  } else if (isSelected) {
                    cls = 'bg-rose-500/20 border-rose-400/70 text-rose-100';
                  } else {
                    cls = 'bg-slate-900/40 border-slate-800/70 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handlePickOption(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border flex items-start gap-3 transition ${
                      answered ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <span className="w-6 h-6 rounded-md bg-slate-950/60 border border-current/25 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <div className="flex-1 text-sm leading-relaxed">
                      <RichMathText text={opt} />
                    </div>
                    {answered && isCorrectOpt && (
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    {answered && isSelected && !isCorrectOpt && (
                      <XCircle className="w-4.5 h-4.5 text-rose-400 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Feedback & Explanation */}
            {pickedOption !== null && (
              <div
                className={`rounded-xl border p-4 space-y-2.5 ${
                  pickedOption === currentQuestion.answerIndex
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-rose-950/35 border-rose-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {pickedOption === currentQuestion.answerIndex ? (
                      <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        回答正确！
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" />
                        踩坑了 · 已加入错题本
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-rose-500/20 border border-rose-400/40 text-rose-200">
                      #{currentQuestion.trapTag}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLocateNode(currentQuestion.nodeId)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    🔍 定位到对应知识节点
                  </button>
                </div>

                <div className="text-[13px] leading-relaxed text-slate-200">
                  <RichMathText text={currentQuestion.explanation} />
                </div>

                {NODE_MAP[currentQuestion.nodeId] && (
                  <div className="text-[11px] text-slate-400">
                    关联星图节点：{NODE_MAP[currentQuestion.nodeId].title}
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-900 hover:bg-white flex items-center gap-1 cursor-pointer"
                  >
                    {currentIdx + 1 >= sessionQuestions.length ? '查看结算报告' : '下一题'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stage 3: Summary / Settlement */}
        {stage === 'summary' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-[#0d1936] border border-slate-700/80 p-5 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mx-auto mb-2.5">
                <Trophy className="w-6 h-6 text-amber-300" />
              </div>
              <div className="text-2xl font-extrabold text-slate-50 tabular-nums">
                正确率 {accuracyPct}%
              </div>
              <div className="text-xs text-slate-400 mt-1">
                答对 {correctCount} / {sessionQuestions.length} 题 · 最高连击 Combo ×{maxCombo}
              </div>
            </div>

            {weakBranchSummary.length > 0 ? (
              <div className="rounded-xl bg-rose-950/25 border border-rose-500/35 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    薄弱主干与本次错题（{sessionWrongQuestions.length} 题）
                  </div>
                  <button
                    type="button"
                    disabled={markedFuzzyDone}
                    onClick={() => {
                      const ids = Array.from(
                        new Set(sessionWrongQuestions.map((q) => q.nodeId))
                      );
                      onMarkNodesFuzzy(ids);
                      setMarkedFuzzyDone(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition ${
                      markedFuzzyDone
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 cursor-default'
                        : 'bg-orange-500/25 border-orange-400/60 text-orange-100 hover:bg-orange-500/35 cursor-pointer'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {markedFuzzyDone
                      ? '已全部标为「模糊」'
                      : '一键将本次错题对应节点标为模糊'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {weakBranchSummary.map(([br, cnt]) => (
                    <span
                      key={br}
                      className="px-2.5 py-1 rounded-lg text-xs bg-slate-900/90 border border-rose-400/35 text-rose-200"
                    >
                      {br}：错 {cnt} 题
                    </span>
                  ))}
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {sessionWrongQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-slate-200 line-clamp-2 leading-snug">
                          <RichMathText text={q.question} />
                        </div>
                        <div className="text-[11px] text-rose-300/90 mt-0.5">
                          #{q.trapTag} · {NODE_MAP[q.nodeId]?.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLocateNode(q.nodeId)}
                        className="px-2 py-1 rounded-md text-[11px] bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 shrink-0 cursor-pointer"
                      >
                        定位节点
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/40 p-4 text-center text-sm text-emerald-200">
                🎯 本轮全部答对，零踩坑！
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                返回模式选择
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500/25 border border-cyan-400/50 text-cyan-100 hover:bg-cyan-500/35 cursor-pointer"
              >
                回到星图
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
