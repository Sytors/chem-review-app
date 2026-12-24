import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL_NODES, NODE_MAP, PARTS } from './data';
import { QuizModal } from './components/QuizModal';
import { ReviewDrawer } from './components/ReviewDrawer';
import { StarMap } from './components/StarMap';
import { TopToolbar } from './components/TopToolbar';
import { buildStarLayout, makeChapterId } from './utils/starLayout';
import {
  exportProgressJson,
  loadMasteryMap,
  loadWrongBook,
  parseImportedProgress,
  saveMasteryMap,
  saveWrongBook,
  type MasteryMap,
  type MasteryStatus,
} from './utils/storage';

const ALL_PART_IDS = PARTS.map((p) => p.partId);
const ALL_CHAPTER_IDS = PARTS.flatMap((p) =>
  p.chapters.map((ch) => makeChapterId(p.partId, ch))
);

export const App: React.FC = () => {
  // Default expanded to: 4 main trunks + chapter nodes
  const [expandedParts, setExpandedParts] = useState<Set<string>>(
    () => new Set(ALL_PART_IDS)
  );
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    () => new Set()
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ nodeId: string; nonce: number } | null>(
    null
  );

  const [masteryMap, setMasteryMap] = useState<MasteryMap>(() => loadMasteryMap());
  const [wrongIds, setWrongIds] = useState<string[]>(() => loadWrongBook());
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [showLearningPath, setShowLearningPath] = useState(false);
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const visibleLeafIds = useMemo(() => {
    if (!onlyUnmastered) return undefined;
    const set = new Set<string>();
    for (const n of ALL_NODES) {
      if ((masteryMap[n.id] ?? 'unreviewed') !== 'mastered') {
        set.add(n.id);
      }
    }
    return set;
  }, [onlyUnmastered, masteryMap]);

  const layout = useMemo(
    () => buildStarLayout(expandedParts, expandedChapters, visibleLeafIds, showLearningPath),
    [expandedParts, expandedChapters, visibleLeafIds, showLearningPath]
  );

  // Global Escape key: closes QuizModal first, otherwise closes ReviewDrawer
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (quizModalOpen) setQuizModalOpen(false);
      else if (selectedNodeId) setSelectedNodeId(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [quizModalOpen, selectedNodeId]);

  const allExpanded =
    expandedParts.size === ALL_PART_IDS.length &&
    expandedChapters.size === ALL_CHAPTER_IDS.length;

  const handleTogglePart = useCallback((partId: string) => {
    setExpandedParts((prev) => {
      const next = new Set(prev);
      if (next.has(partId)) next.delete(partId);
      else next.add(partId);
      return next;
    });
  }, []);

  const handleToggleChapter = useCallback((chapterId: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }, []);

  const handleToggleExpandAll = useCallback(() => {
    if (allExpanded) {
      setExpandedParts(new Set(ALL_PART_IDS));
      setExpandedChapters(new Set());
    } else {
      setExpandedParts(new Set(ALL_PART_IDS));
      setExpandedChapters(new Set(ALL_CHAPTER_IDS));
    }
  }, [allExpanded]);

  /**
   * Unified node selection & fly-to interface (used by search, cross-links, and QuizModal).
   */
  const onSelectNode = useCallback((nodeId: string) => {
    const node = NODE_MAP[nodeId];
    if (!node) return;
    const part = PARTS.find((p) => p.studyOrder === node.studyOrder);
    if (part) {
      const chId = makeChapterId(part.partId, node.chapter);
      setExpandedParts((prev) => new Set(prev).add(part.partId));
      setExpandedChapters((prev) => new Set(prev).add(chId));
    }
    setSelectedNodeId(nodeId);
    setFocusRequest((prev) => ({ nodeId, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleChangeMastery = useCallback((nodeId: string, status: MasteryStatus) => {
    setMasteryMap((prev) => {
      const next = { ...prev, [nodeId]: status };
      saveMasteryMap(next);
      return next;
    });
  }, []);

  const handleMarkNodesFuzzy = useCallback(
    (nodeIds: string[]) => {
      setMasteryMap((prev) => {
        const next = { ...prev };
        for (const id of nodeIds) {
          if (NODE_MAP[id]) next[id] = 'fuzzy';
        }
        saveMasteryMap(next);
        return next;
      });
      showToast(`已将 ${nodeIds.length} 个薄弱考点标为「模糊」`);
    },
    [showToast]
  );

  const handleAddWrong = useCallback((questionId: string) => {
    setWrongIds((prev) => {
      if (prev.includes(questionId)) return prev;
      const next = [...prev, questionId];
      saveWrongBook(next);
      return next;
    });
  }, []);

  const handleRemoveWrong = useCallback((questionId: string) => {
    setWrongIds((prev) => {
      if (!prev.includes(questionId)) return prev;
      const next = prev.filter((id) => id !== questionId);
      saveWrongBook(next);
      return next;
    });
  }, []);

  const handleJumpNextUnmastered = useCallback(() => {
    const ordered = [...ALL_NODES].sort((a, b) => a.studyOrder - b.studyOrder);
    const currentIdx = selectedNodeId
      ? ordered.findIndex((n) => n.id === selectedNodeId)
      : -1;
    const rotated = [
      ...ordered.slice(currentIdx + 1),
      ...ordered.slice(0, currentIdx + 1),
    ];
    const nextNode = rotated.find((n) => (masteryMap[n.id] ?? 'unreviewed') !== 'mastered');
    if (nextNode) {
      onSelectNode(nextNode.id);
    } else {
      showToast('🎉 全部 40 个考点均已掌握！');
    }
  }, [selectedNodeId, masteryMap, onSelectNode, showToast]);

  const handleExportProgress = useCallback(() => {
    const json = exportProgressJson(masteryMap, wrongIds);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chem_review_progress_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出复习进度与错题本 JSON');
  }, [masteryMap, wrongIds, showToast]);

  const handleImportProgress = useCallback(
    (raw: string) => {
      const parsed = parseImportedProgress(raw);
      if (!parsed) {
        showToast('导入失败：JSON 格式无效');
        return;
      }
      setMasteryMap(parsed.mastery);
      saveMasteryMap(parsed.mastery);
      if (parsed.wrongIds !== undefined) {
        setWrongIds(parsed.wrongIds);
        saveWrongBook(parsed.wrongIds);
      }
      const wrongHint =
        parsed.wrongIds !== undefined ? `、错题 ${parsed.wrongIds.length} 题` : '';
      showToast(`已导入进度（掌握度 ${Object.keys(parsed.mastery).length} 条${wrongHint}）`);
    },
    [showToast]
  );

  const handleResetProgress = useCallback(() => {
    setMasteryMap({});
    saveMasteryMap({});
    setWrongIds([]);
    saveWrongBook([]);
    showToast('已重置全部掌握度与错题本');
  }, [showToast]);

  const selectedNode = selectedNodeId ? NODE_MAP[selectedNodeId] ?? null : null;

  return (
    <div className="w-full h-full relative bg-[#060b16] text-slate-100 overflow-hidden">
      <TopToolbar
        masteryMap={masteryMap}
        wrongCount={wrongIds.length}
        onlyUnmastered={onlyUnmastered}
        onToggleOnlyUnmastered={() => setOnlyUnmastered((v) => !v)}
        allExpanded={allExpanded}
        onToggleExpandAll={handleToggleExpandAll}
        showLearningPath={showLearningPath}
        onToggleLearningPath={() => setShowLearningPath((v) => !v)}
        onJumpNextUnmastered={handleJumpNextUnmastered}
        onSelectNode={onSelectNode}
        onExportProgress={handleExportProgress}
        onImportProgress={handleImportProgress}
        onResetProgress={handleResetProgress}
        onOpenQuiz={() => setQuizModalOpen(true)}
      />

      <main className="w-full h-full pt-14">
        <StarMap
          layout={layout}
          masteryMap={masteryMap}
          selectedNodeId={selectedNodeId}
          drawerOpen={Boolean(selectedNode)}
          showLearningPath={showLearningPath}
          onTogglePart={handleTogglePart}
          onToggleChapter={handleToggleChapter}
          onSelectLeaf={onSelectNode}
          focusRequest={focusRequest}
        />
      </main>

      <ReviewDrawer
        node={selectedNode}
        mastery={selectedNode ? masteryMap[selectedNode.id] ?? 'unreviewed' : 'unreviewed'}
        showLearningPath={showLearningPath}
        onChangeMastery={handleChangeMastery}
        onSelectNode={onSelectNode}
        onClose={() => setSelectedNodeId(null)}
      />

      <QuizModal
        open={quizModalOpen}
        wrongIds={wrongIds}
        onClose={() => setQuizModalOpen(false)}
        onSelectNode={onSelectNode}
        onAddWrong={handleAddWrong}
        onRemoveWrong={handleRemoveWrong}
        onMarkNodesFuzzy={handleMarkNodesFuzzy}
      />

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/95 border border-cyan-400/50 text-xs font-medium text-cyan-100 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
