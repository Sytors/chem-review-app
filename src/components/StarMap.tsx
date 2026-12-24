import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize, Minus, Plus, RotateCcw } from 'lucide-react';
import { CROSS_LINKS } from '../data';
import {
  type GraphNode,
  type StarGraphLayout,
} from '../utils/starLayout';
import type { MasteryMap } from '../utils/storage';

interface StarMapProps {
  layout: StarGraphLayout;
  masteryMap: MasteryMap;
  selectedNodeId: string | null;
  drawerOpen: boolean;
  showLearningPath: boolean;
  onTogglePart: (partId: string) => void;
  onToggleChapter: (chapterId: string) => void;
  onSelectLeaf: (nodeId: string) => void;
  focusRequest: { nodeId: string; nonce: number } | null;
}

interface Viewport {
  tx: number;
  ty: number;
  scale: number;
}

const DRAWER_WIDTH = 480;
const ORDER_CIRCLES: Record<number, string> = {
  1: '①',
  2: '②',
  3: '③',
  4: '④',
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const StarMap: React.FC<StarMapProps> = ({
  layout,
  masteryMap,
  selectedNodeId,
  drawerOpen,
  showLearningPath,
  onTogglePart,
  onToggleChapter,
  onSelectLeaf,
  focusRequest,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Viewport>({ tx: 0, ty: 0, scale: 0.85 });
  const viewportRef = useRef<Viewport>(viewport);
  viewportRef.current = viewport;

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const animFrameRef = useRef<number | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origTx: number;
    origTy: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origTx: 0,
    origTy: 0,
    moved: false,
  });

  const cancelAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const animateTo = useCallback(
    (target: Viewport, durationMs = 350) => {
      cancelAnimation();
      const start = { ...viewportRef.current };
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const e = easeOutCubic(progress);
        setViewport({
          tx: start.tx + (target.tx - start.tx) * e,
          ty: start.ty + (target.ty - start.ty) * e,
          scale: start.scale + (target.scale - start.scale) * e,
        });
        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          animFrameRef.current = null;
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [cancelAnimation]
  );

  const fitCanvas = useCallback(
    (animate = true) => {
      const el = containerRef.current;
      if (!el || layout.nodes.length === 0) return;
      const rect = el.getBoundingClientRect();
      const availW = drawerOpen && rect.width >= 640 ? rect.width - DRAWER_WIDTH : rect.width;
      const availH = rect.height;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of layout.nodes) {
        const padX = n.labelWidth + 40;
        const padY = n.labelHeight + 30;
        minX = Math.min(minX, n.x - padX, n.labelX - padX);
        maxX = Math.max(maxX, n.x + padX, n.labelX + padX);
        minY = Math.min(minY, n.y - padY, n.labelY - padY);
        maxY = Math.max(maxY, n.y + padY, n.labelY + padY);
      }

      const contentW = Math.max(300, maxX - minX);
      const contentH = Math.max(300, maxY - minY);
      const scale = Math.min(1.05, Math.max(0.42, Math.min((availW - 48) / contentW, (availH - 48) / contentH)));
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const target: Viewport = {
        tx: availW / 2 - cx * scale,
        ty: availH / 2 - cy * scale,
        scale,
      };
      if (animate) animateTo(target, 350);
      else setViewport(target);
    },
    [layout.nodes, drawerOpen, animateTo]
  );

  // Initial fit on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      fitCanvas(false);
    }
  }, [fitCanvas]);

  // Auto-pan & zoom ONLY once per new focusRequest.nonce (never snap back when expanding/collapsing other branches)
  const lastHandledNonceRef = useRef<number>(-1);
  useEffect(() => {
    if (!focusRequest) return;
    if (lastHandledNonceRef.current === focusRequest.nonce) return;
    const node = layout.nodeById[focusRequest.nodeId];
    const el = containerRef.current;
    if (!node || !el) return;

    lastHandledNonceRef.current = focusRequest.nonce;

    const rect = el.getBoundingClientRect();
    const effectiveDrawer = rect.width >= 640 ? DRAWER_WIDTH : 0;
    const targetX = (rect.width - effectiveDrawer) / 2;
    const targetY = rect.height / 2;
    const targetScale = Math.max(viewportRef.current.scale, 0.95);

    animateTo(
      {
        tx: targetX - node.x * targetScale,
        ty: targetY - node.y * targetScale,
        scale: targetScale,
      },
      350
    );
  }, [focusRequest, layout.nodeById, animateTo]);

  // Clean up rAF on unmount
  useEffect(() => cancelAnimation, [cancelAnimation]);

  // Wheel zoom centered on cursor (immediately interrupts auto-pan)
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      cancelAnimation();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setViewport((prev) => {
        const nextScale = Math.min(2.4, Math.max(0.32, prev.scale * factor));
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          tx: mouseX - (mouseX - prev.tx) * ratio,
          ty: mouseY - (mouseY - prev.ty) * ratio,
        };
      });
    },
    [cancelAnimation]
  );

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
    startTx: number;
    startTy: number;
    midX: number;
    midY: number;
  }>({
    active: false,
    startDist: 0,
    startScale: 1,
    startTx: 0,
    startTy: 0,
    midX: 0,
    midY: 0,
  });

  // Pointer drag pan & two-finger pinch-to-zoom (immediately interrupts auto-pan)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimation();
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      pinchRef.current = {
        active: true,
        startDist: Math.max(10, dist),
        startScale: viewportRef.current.scale,
        startTx: viewportRef.current.tx,
        startTy: viewportRef.current.ty,
        midX,
        midY,
      };
      dragRef.current.active = false;
      dragRef.current.moved = true;
      setIsDragging(true);
      return;
    }

    if (activePointersRef.current.size === 1) {
      pinchRef.current.active = false;
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origTx: viewportRef.current.tx,
        origTy: viewportRef.current.ty,
        moved: false,
      };
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current.active && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const curMidX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const curMidY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);

      const p = pinchRef.current;
      const nextScale = Math.min(2.4, Math.max(0.32, p.startScale * (dist / p.startDist)));
      const ratio = nextScale / p.startScale;
      setViewport({
        scale: nextScale,
        tx: curMidX - (p.midX - p.startTx) * ratio,
        ty: curMidY - (p.midY - p.startTy) * ratio,
      });
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    setViewport((prev) => ({
      ...prev,
      tx: dragRef.current.origTx + dx,
      ty: dragRef.current.origTy + dy,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current.active = false;
    }
    if (activePointersRef.current.size === 0) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const zoomBy = (factor: number) => {
    cancelAnimation();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = (drawerOpen && rect.width >= 640 ? rect.width - DRAWER_WIDTH : rect.width) / 2;
    const cy = rect.height / 2;
    setViewport((prev) => {
      const nextScale = Math.min(2.4, Math.max(0.32, prev.scale * factor));
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        tx: cx - (cx - prev.tx) * ratio,
        ty: cy - (cy - prev.ty) * ratio,
      };
    });
  };

  const resetView = () => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const availW = drawerOpen && rect.width >= 640 ? rect.width - DRAWER_WIDTH : rect.width;
    const availH = rect.height;
    const defaultScale = rect.width < 640 ? 0.48 : 0.78;
    animateTo({ tx: availW / 2, ty: availH / 2, scale: defaultScale }, 350);
  };

  // Resolve active cross-links (falls back to parent chapter or part if endpoint is collapsed)
  const activeFocusId = hoveredNodeId ?? selectedNodeId;

  const resolvedCrossLinks = useMemo(() => {
    return CROSS_LINKS.map((link) => {
      const resolvePoint = (nodeId: string): GraphNode | undefined => {
        if (layout.nodeById[nodeId]) return layout.nodeById[nodeId];
        const chId = layout.chapterIdByNodeId[nodeId];
        if (chId && layout.nodeById[chId]) return layout.nodeById[chId];
        const partId = chId ? layout.partIdByChapterId[chId] : undefined;
        if (partId && layout.nodeById[partId]) return layout.nodeById[partId];
        return undefined;
      };
      const fromNode = resolvePoint(link.from);
      const toNode = resolvePoint(link.to);
      if (!fromNode || !toNode || fromNode.id === toNode.id) return null;

      const isHighlighted =
        activeFocusId !== null &&
        (link.from === activeFocusId ||
          link.to === activeFocusId ||
          fromNode.id === activeFocusId ||
          toNode.id === activeFocusId);

      // Show cross-link when highlighted OR when both exact leaves are visible
      const bothExactVisible =
        Boolean(layout.nodeById[link.from]) && Boolean(layout.nodeById[link.to]);
      if (!isHighlighted && !bothExactVisible) return null;

      return { link, fromNode, toNode, isHighlighted };
    }).filter(Boolean) as {
      link: (typeof CROSS_LINKS)[number];
      fromNode: GraphNode;
      toNode: GraphNode;
      isHighlighted: boolean;
    }[];
  }, [layout, activeFocusId]);

  const handleNodeClick = (e: React.MouseEvent, node: GraphNode) => {
    e.stopPropagation();
    if (dragRef.current.moved) return;
    if (node.kind === 'part') {
      onTogglePart(node.id);
    } else if (node.kind === 'chapter') {
      onToggleChapter(node.id);
    } else if (node.kind === 'leaf') {
      onSelectLeaf(node.id);
    }
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative w-full h-full overflow-hidden select-none touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        background:
          'radial-gradient(circle at 46% 50%, #0f1c36 0%, #081022 52%, #050914 100%)',
      }}
    >
      {/* Subtle lab dot grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <svg className="w-full h-full block">
        <defs>
          <filter id="glow-soft" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-gold" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="soma-grad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#0284c7" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.98" />
          </radialGradient>
        </defs>

        <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.scale})`}>
          {/* Concentric faint orbital rings */}
          <ellipse
            cx={0}
            cy={0}
            rx={195 * 1.3}
            ry={195}
            fill="none"
            stroke="rgba(148,163,184,0.08)"
            strokeDasharray="4 6"
          />
          <ellipse
            cx={0}
            cy={0}
            rx={385 * 1.3}
            ry={385}
            fill="none"
            stroke="rgba(148,163,184,0.06)"
            strokeDasharray="4 8"
          />

          {/* Hierarchical curved edges */}
          <g>
            {layout.edges.map((edge) => {
              const s = layout.nodeById[edge.sourceId];
              const t = layout.nodeById[edge.targetId];
              if (!s || !t) return null;
              const mx = (s.x + t.x) / 2;
              const my = (s.y + t.y) / 2;
              // Slight organic curve
              const dx = t.x - s.x;
              const dy = t.y - s.y;
              const cx = mx - dy * 0.08;
              const cy = my + dx * 0.08;

              const strokeW =
                edge.kind === 'root-part' ? 2.6 : edge.kind === 'part-chapter' ? 1.8 : 1.25;
              const opacity =
                edge.kind === 'root-part' ? 0.65 : edge.kind === 'part-chapter' ? 0.45 : 0.35;

              return (
                <path
                  key={edge.id}
                  d={`M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={strokeW}
                  strokeOpacity={opacity}
                />
              );
            })}
          </g>

          {/* Cross-chapter synaptic links */}
          <g>
            {resolvedCrossLinks.map(({ link, fromNode, toNode, isHighlighted }) => {
              // Arc slightly toward origin for elegant synaptic curvature
              const cx = (fromNode.x + toNode.x) * 0.35;
              const cy = (fromNode.y + toNode.y) * 0.35;
              return (
                <g key={link.id}>
                  <path
                    d={`M ${fromNode.x} ${fromNode.y} Q ${cx} ${cy} ${toNode.x} ${toNode.y}`}
                    fill="none"
                    stroke={isHighlighted ? '#fde047' : '#38bdf8'}
                    strokeWidth={isHighlighted ? 2.2 : 1.1}
                    strokeOpacity={isHighlighted ? 0.9 : 0.22}
                    strokeDasharray={isHighlighted ? '6 5' : '4 6'}
                    className={isHighlighted ? 'synapse-active' : ''}
                    filter={isHighlighted ? 'url(#glow-soft)' : undefined}
                  />
                </g>
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {layout.nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isHovered = node.id === hoveredNodeId;
              const status = node.kind === 'leaf' ? masteryMap[node.id] ?? 'unreviewed' : undefined;
              const isMastered = status === 'mastered';
              const isFuzzy = status === 'fuzzy';

              if (node.kind === 'root') {
                return (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <circle
                      r={node.radius + 10}
                      fill="rgba(56, 189, 248, 0.1)"
                      stroke="rgba(56, 189, 248, 0.35)"
                      strokeWidth={1.2}
                    />
                    <circle
                      r={node.radius}
                      fill="url(#soma-grad)"
                      stroke="#7dd3fc"
                      strokeWidth={2}
                      filter="url(#glow-soft)"
                    />
                    <text
                      textAnchor="middle"
                      y={-4}
                      fill="#f0f9ff"
                      fontSize={12.5}
                      fontWeight={700}
                    >
                      《无机化学》
                    </text>
                    <text
                      textAnchor="middle"
                      y={14}
                      fill="#bae6fd"
                      fontSize={11.5}
                      fontWeight={600}
                    >
                      期末核心网
                    </text>
                  </g>
                );
              }

              if (node.kind === 'part') {
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={(e) => handleNodeClick(e, node)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={node.radius + (isHovered ? 6 : 3)}
                      fill={node.color}
                      fillOpacity={0.14}
                      stroke={node.color}
                      strokeOpacity={0.45}
                      strokeWidth={1.2}
                    />
                    <circle
                      r={node.radius}
                      fill="#0b152b"
                      stroke={node.color}
                      strokeWidth={2.2}
                      filter="url(#glow-soft)"
                    />
                    <text
                      textAnchor="middle"
                      y={showLearningPath ? -2 : 4}
                      fill="#f8fafc"
                      fontSize={12.5}
                      fontWeight={700}
                    >
                      {node.lines[0]}
                    </text>
                    {showLearningPath && node.studyOrder && (
                      <text
                        textAnchor="middle"
                        y={13}
                        fill={node.color}
                        fontSize={10.5}
                        fontWeight={600}
                      >
                        {ORDER_CIRCLES[node.studyOrder]} · {node.childCount}点
                      </text>
                    )}
                  </g>
                );
              }

              // Chapter (Level 2) or Leaf (Level 3): strictly 0-degree horizontal labels with dark pill backdrop
              const dotColor = isMastered
                ? '#fbbf24'
                : isFuzzy
                ? '#f97316'
                : node.color;

              const rectX =
                node.textAnchor === 'start'
                  ? node.labelX
                  : node.textAnchor === 'end'
                  ? node.labelX - node.labelWidth
                  : node.labelX - node.labelWidth / 2;
              const rectY = node.labelY - node.labelHeight / 2;

              const textX =
                node.textAnchor === 'start'
                  ? node.labelX + 8
                  : node.textAnchor === 'end'
                  ? node.labelX - 8
                  : node.labelX;

              const lineHeight = node.kind === 'chapter' ? 16 : 15;
              const firstLineY =
                node.labelY - ((node.lines.length - 1) * lineHeight) / 2 + 4;

              return (
                <g
                  key={node.id}
                  onClick={(e) => handleNodeClick(e, node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="cursor-pointer"
                >
                  {/* Selection / Mastery Halo */}
                  {(isSelected || isMastered || isHovered) && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.radius + (isSelected ? 7 : 5)}
                      fill={dotColor}
                      fillOpacity={isSelected ? 0.3 : 0.2}
                      stroke={dotColor}
                      strokeWidth={isSelected ? 1.5 : 1}
                      strokeOpacity={0.7}
                      filter={isMastered || isSelected ? 'url(#glow-gold)' : undefined}
                    />
                  )}

                  {/* Node Dot */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.radius}
                    fill={node.kind === 'chapter' ? '#0d1930' : dotColor}
                    stroke={isSelected ? '#ffffff' : dotColor}
                    strokeWidth={node.kind === 'chapter' ? 2 : isSelected ? 2 : 1.4}
                  />

                  {/* Chapter expand/collapse indicator */}
                  {node.kind === 'chapter' && (
                    <text
                      x={node.x}
                      y={node.y + 3.5}
                      textAnchor="middle"
                      fill={dotColor}
                      fontSize={10}
                      fontWeight={700}
                    >
                      {node.isExpanded ? '−' : '+'}
                    </text>
                  )}

                  {/* Label Backdrop (prevents edge lines cutting across text) */}
                  <rect
                    x={rectX}
                    y={rectY}
                    width={node.labelWidth}
                    height={node.labelHeight}
                    rx={6}
                    ry={6}
                    fill="rgba(10, 16, 30, 0.84)"
                    stroke={
                      isSelected
                        ? '#38bdf8'
                        : isMastered
                        ? 'rgba(251, 191, 36, 0.65)'
                        : isHovered
                        ? node.color
                        : 'rgba(148, 163, 184, 0.26)'
                    }
                    strokeWidth={isSelected ? 1.4 : 0.85}
                  />

                  {/* Horizontal 0-degree label text */}
                  {node.lines.map((line, li) => (
                    <text
                      key={li}
                      x={textX}
                      y={firstLineY + li * lineHeight}
                      textAnchor={node.textAnchor}
                      fill={
                        isSelected
                          ? '#f0f9ff'
                          : isMastered
                          ? '#fde68a'
                          : node.kind === 'chapter'
                          ? '#f1f5f9'
                          : '#cbd5e1'
                      }
                      fontSize={node.kind === 'chapter' ? 12.2 : 11.3}
                      fontWeight={node.kind === 'chapter' || isSelected ? 600 : 400}
                    >
                      {li === 0 && showLearningPath && node.studyOrder && node.kind === 'leaf'
                        ? `${ORDER_CIRCLES[node.studyOrder]} ${line}`
                        : line}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* Bottom-left Floating Zoom & Legend Controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="fixed bottom-4 left-4 z-20 flex flex-col gap-2"
      >
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#091226]/90 backdrop-blur-md border border-slate-700/70 shadow-xl">
          <button
            type="button"
            onClick={() => zoomBy(1.22)}
            title="放大"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.82)}
            title="缩小"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitCanvas(true)}
            title="适配画布"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="回到中心"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact Legend */}
        <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#091226]/85 backdrop-blur-md border border-slate-800 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/70" />
            已掌握
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            模糊
          </span>
          <span className="flex items-center gap-1">
            <span className="w-4 border-t border-dashed border-yellow-300" />
            跨章关联
          </span>
          <span>点击章节展开 · 拖拽/滚轮缩放</span>
        </div>
      </div>
    </div>
  );
};
