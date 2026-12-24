import { PARTS, type ReviewNode, type ReviewPart } from '../data';

export type GraphNodeKind = 'root' | 'part' | 'chapter' | 'leaf';

export interface BranchPalette {
  primary: string;
  glow: string;
  softBg: string;
  border: string;
  badgeText: string;
  shortName: string;
}

export const BRANCH_PALETTES: Record<string, BranchPalette> = {
  part1_thermo_kinetics: {
    primary: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    softBg: 'rgba(14, 165, 233, 0.14)',
    border: 'rgba(56, 189, 248, 0.45)',
    badgeText: '#7dd3fc',
    shortName: '物化基础',
  },
  part2_structure: {
    primary: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.55)',
    softBg: 'rgba(168, 85, 247, 0.14)',
    border: 'rgba(192, 132, 252, 0.45)',
    badgeText: '#d8b4fe',
    shortName: '物质结构',
  },
  part3_equilibria: {
    primary: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.55)',
    softBg: 'rgba(249, 115, 22, 0.14)',
    border: 'rgba(251, 146, 60, 0.45)',
    badgeText: '#fdba74',
    shortName: '三大平衡',
  },
  part4_elements: {
    primary: '#34d399',
    glow: 'rgba(52, 211, 153, 0.55)',
    softBg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(52, 211, 153, 0.45)',
    badgeText: '#6ee7b7',
    shortName: '元素化学',
  },
};

export interface GraphNode {
  id: string;
  kind: GraphNodeKind;
  label: string;
  lines: string[];
  x: number;
  y: number;
  /** Adjusted label anchor position after AABB collision avoidance */
  labelX: number;
  labelY: number;
  labelWidth: number;
  labelHeight: number;
  textAnchor: 'start' | 'middle' | 'end';
  radius: number;
  angle: number;
  partId?: string;
  chapterId?: string;
  studyOrder?: 1 | 2 | 3 | 4;
  color: string;
  glow: string;
  reviewNode?: ReviewNode;
  childCount?: number;
  isExpanded?: boolean;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  color: string;
  kind: 'root-part' | 'part-chapter' | 'chapter-leaf';
}

export interface StarGraphLayout {
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodeById: Record<string, GraphNode>;
  chapterIdByNodeId: Record<string, string>;
  partIdByChapterId: Record<string, string>;
}

const ELLIPSE_X = 1.3;
const PART_ANGLES_DEG: Record<string, number> = {
  part1_thermo_kinetics: -36,
  part2_structure: -144,
  part3_equilibria: 144,
  part4_elements: 36,
};

const DEG2RAD = Math.PI / 180;

export function makeChapterId(partId: string, chapterName: string): string {
  return `chapter::${partId}::${chapterName}`;
}

function estimateCharWidth(ch: string, fontSize: number): number {
  return ch.charCodeAt(0) > 127 ? fontSize * 0.98 : fontSize * 0.56;
}

function measureLineWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) w += estimateCharWidth(ch, fontSize);
  return w;
}

function shortenTitle(title: string, maxLen: number): string {
  if (title.length <= maxLen) return title;
  return title.slice(0, maxLen - 1) + '…';
}

/**
 * Wrap label into at most 2 lines when in top/bottom quadrant (>7 chars)
 * or when a leaf title is long (>12 chars).
 */
function formatLabelLines(
  raw: string,
  quadrant: 'left' | 'right' | 'top' | 'bottom',
  kind: GraphNodeKind
): string[] {
  const clean =
    kind === 'chapter'
      ? raw.replace(/（[^）]*）/g, '').trim()
      : shortenTitle(raw, 17);

  if ((quadrant === 'top' || quadrant === 'bottom') && clean.length > 7) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), shortenTitle(clean.slice(mid), 9)];
  }
  if (kind === 'leaf' && clean.length > 13) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), clean.slice(mid)];
  }
  return [clean];
}

function getQuadrant(angleRad: number): 'left' | 'right' | 'top' | 'bottom' {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  if (c >= 0.34) return 'right';
  if (c <= -0.34) return 'left';
  return s < 0 ? 'top' : 'bottom';
}

interface BoxItem {
  node: GraphNode;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function computeBox(node: GraphNode): { x1: number; y1: number; x2: number; y2: number } {
  const halfH = node.labelHeight / 2;
  let x1: number;
  let x2: number;
  if (node.textAnchor === 'start') {
    x1 = node.labelX;
    x2 = node.labelX + node.labelWidth;
  } else if (node.textAnchor === 'end') {
    x1 = node.labelX - node.labelWidth;
    x2 = node.labelX;
  } else {
    x1 = node.labelX - node.labelWidth / 2;
    x2 = node.labelX + node.labelWidth / 2;
  }
  return { x1, y1: node.labelY - halfH, x2, y2: node.labelY + halfH };
}

/**
 * Lightweight AABB collision avoidance (28 iterations, minGap = 6px)
 * keeps all 0-degree horizontal labels crisp and non-overlapping.
 */
function resolveLabelCollisions(nodes: GraphNode[], iterations = 28, minGap = 6): void {
  const movable = nodes.filter((n) => n.kind === 'chapter' || n.kind === 'leaf');
  if (movable.length < 2) return;

  for (let iter = 0; iter < iterations; iter++) {
    const boxes: BoxItem[] = movable.map((node) => ({
      node,
      ...computeBox(node),
    }));

    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) + minGap;
        const overlapY = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) + minGap;

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          const aIsChapter = a.node.kind === 'chapter';
          const bIsChapter = b.node.kind === 'chapter';
          const weightA = aIsChapter && !bIsChapter ? 0.2 : !aIsChapter && bIsChapter ? 0.8 : 0.5;
          const weightB = 1 - weightA;

          // Prefer vertical separation for horizontal labels
          if (overlapY <= overlapX * 1.35) {
            const dir = a.node.labelY <= b.node.labelY ? -1 : 1;
            const shift = overlapY * 0.55;
            a.node.labelY += dir * shift * weightA;
            b.node.labelY -= dir * shift * weightB;
            // Gently nudge leaf node y along with its label so dot stays attached
            if (a.node.kind === 'leaf') a.node.y += dir * shift * weightA * 0.65;
            if (b.node.kind === 'leaf') b.node.y -= dir * shift * weightB * 0.65;
          } else {
            const dir = a.node.labelX <= b.node.labelX ? -1 : 1;
            const shift = overlapX * 0.45;
            a.node.labelX += dir * shift * weightA;
            b.node.labelX -= dir * shift * weightB;
          }
        }
      }
    }
    if (!moved) break;
  }
}

export function buildStarLayout(
  expandedParts: Set<string>,
  expandedChapters: Set<string>,
  visibleLeafIds?: Set<string>,
  showLearningPath = false
): StarGraphLayout {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const chapterIdByNodeId: Record<string, string> = {};
  const partIdByChapterId: Record<string, string> = {};

  // Level 0: Center soma
  const rootNode: GraphNode = {
    id: 'root',
    kind: 'root',
    label: '《无机化学》期末核心网',
    lines: ['《无机化学》', '期末核心网'],
    x: 0,
    y: 0,
    labelX: 0,
    labelY: 0,
    labelWidth: 120,
    labelHeight: 44,
    textAnchor: 'middle',
    radius: 50,
    angle: 0,
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.7)',
  };
  nodes.push(rootNode);

  const rPart = 195;
  const rChapter = 385;
  const rLeafBase = 595;

  PARTS.forEach((part: ReviewPart) => {
    const palette = BRANCH_PALETTES[part.partId] ?? BRANCH_PALETTES.part1_thermo_kinetics;
    const partAngleDeg = PART_ANGLES_DEG[part.partId] ?? 0;
    const partAngleRad = partAngleDeg * DEG2RAD;
    const partExpanded = expandedParts.has(part.partId);

    const px = Math.cos(partAngleRad) * rPart * ELLIPSE_X;
    const py = Math.sin(partAngleRad) * rPart;

    const partNode: GraphNode = {
      id: part.partId,
      kind: 'part',
      label: part.branch,
      lines: [palette.shortName],
      x: px,
      y: py,
      labelX: px,
      labelY: py,
      labelWidth: 96,
      labelHeight: 28,
      textAnchor: 'middle',
      radius: 28,
      angle: partAngleRad,
      partId: part.partId,
      studyOrder: part.studyOrder,
      color: palette.primary,
      glow: palette.glow,
      childCount: part.nodes.length,
      isExpanded: partExpanded,
    };
    nodes.push(partNode);
    edges.push({
      id: `e::root::${part.partId}`,
      sourceId: 'root',
      targetId: part.partId,
      color: palette.primary,
      kind: 'root-part',
    });

    // Group nodes by chapter preserving part.chapters order
    const chaptersMap = new Map<string, ReviewNode[]>();
    for (const ch of part.chapters) chaptersMap.set(ch, []);
    for (const n of part.nodes) {
      const list = chaptersMap.get(n.chapter);
      if (list) list.push(n);
      else chaptersMap.set(n.chapter, [n]);
      const cid = makeChapterId(part.partId, n.chapter);
      chapterIdByNodeId[n.id] = cid;
      partIdByChapterId[cid] = part.partId;
    }

    if (!partExpanded) return;

    const chapterEntries = Array.from(chaptersMap.entries());
    const chCount = chapterEntries.length;
    const chSpreadDeg = chCount <= 2 ? 36 : 56;

    chapterEntries.forEach(([chapterName, chapterNodes], chIdx) => {
      const chapterId = makeChapterId(part.partId, chapterName);
      const filteredLeaves = visibleLeafIds
        ? chapterNodes.filter((n) => visibleLeafIds.has(n.id))
        : chapterNodes;

      const offsetRatio = chCount === 1 ? 0 : chIdx / (chCount - 1) - 0.5;
      const chAngleDeg = partAngleDeg + offsetRatio * chSpreadDeg;
      const chAngleRad = chAngleDeg * DEG2RAD;
      const cx = Math.cos(chAngleRad) * rChapter * ELLIPSE_X;
      const cy = Math.sin(chAngleRad) * rChapter;

      const quadrant = getQuadrant(chAngleRad);
      const chLines = formatLabelLines(chapterName, quadrant, 'chapter');
      const chFontSize = 12.5;
      const chMaxW = Math.max(...chLines.map((l) => measureLineWidth(l, chFontSize)));
      const chLabelW = chMaxW + 18;
      const chLabelH = chLines.length * 16 + 10;

      let chLabelX = cx;
      let chLabelY = cy;
      let chAnchor: 'start' | 'middle' | 'end' = 'middle';
      if (quadrant === 'right') {
        chLabelX = cx + 18;
        chAnchor = 'start';
      } else if (quadrant === 'left') {
        chLabelX = cx - 18;
        chAnchor = 'end';
      } else if (quadrant === 'top') {
        chLabelY = cy - 22 - (chLines.length - 1) * 8;
        chAnchor = 'middle';
      } else {
        chLabelY = cy + 22 + (chLines.length - 1) * 8;
        chAnchor = 'middle';
      }

      const chExpanded = expandedChapters.has(chapterId);

      const chapterGraphNode: GraphNode = {
        id: chapterId,
        kind: 'chapter',
        label: chapterName,
        lines: chLines,
        x: cx,
        y: cy,
        labelX: chLabelX,
        labelY: chLabelY,
        labelWidth: chLabelW,
        labelHeight: chLabelH,
        textAnchor: chAnchor,
        radius: 13,
        angle: chAngleRad,
        partId: part.partId,
        chapterId,
        studyOrder: part.studyOrder,
        color: palette.primary,
        glow: palette.glow,
        childCount: filteredLeaves.length,
        isExpanded: chExpanded,
      };
      nodes.push(chapterGraphNode);
      edges.push({
        id: `e::${part.partId}::${chapterId}`,
        sourceId: part.partId,
        targetId: chapterId,
        color: palette.primary,
        kind: 'part-chapter',
      });

      if (!chExpanded || filteredLeaves.length === 0) return;

      const leafCount = filteredLeaves.length;
      const leafSpreadDeg = Math.min(34, Math.max(12, leafCount * 6.5));

      filteredLeaves.forEach((leaf, leafIdx) => {
        const lRatio = leafCount === 1 ? 0 : leafIdx / (leafCount - 1) - 0.5;
        const leafAngleDeg = chAngleDeg + lRatio * leafSpreadDeg;
        const leafAngleRad = leafAngleDeg * DEG2RAD;
        // Slight radial stagger for dense chapters (e.g., 5-6 leaves)
        const stagger = leafCount >= 4 && leafIdx % 2 === 1 ? 58 : 0;
        const rLeaf = rLeafBase + stagger;

        const lx = Math.cos(leafAngleRad) * rLeaf * ELLIPSE_X;
        const ly = Math.sin(leafAngleRad) * rLeaf;

        const lQuadrant = getQuadrant(leafAngleRad);
        const lLines = formatLabelLines(leaf.title, lQuadrant, 'leaf');
        const lFontSize = 11.5;
        const prefixW = showLearningPath ? 17 : 0;
        const lMaxW = Math.max(
          ...lLines.map((l, idx) => measureLineWidth(l, lFontSize) + (idx === 0 ? prefixW : 0))
        );
        const lLabelW = lMaxW + 16;
        const lLabelH = lLines.length * 15 + 8;

        let lLabelX = lx;
        let lLabelY = ly;
        let lAnchor: 'start' | 'middle' | 'end' = 'middle';
        if (lQuadrant === 'right') {
          lLabelX = lx + 14;
          lAnchor = 'start';
        } else if (lQuadrant === 'left') {
          lLabelX = lx - 14;
          lAnchor = 'end';
        } else if (lQuadrant === 'top') {
          lLabelY = ly - 17 - (lLines.length - 1) * 7;
          lAnchor = 'middle';
        } else {
          lLabelY = ly + 17 + (lLines.length - 1) * 7;
          lAnchor = 'middle';
        }

        const leafGraphNode: GraphNode = {
          id: leaf.id,
          kind: 'leaf',
          label: leaf.title,
          lines: lLines,
          x: lx,
          y: ly,
          labelX: lLabelX,
          labelY: lLabelY,
          labelWidth: lLabelW,
          labelHeight: lLabelH,
          textAnchor: lAnchor,
          radius: 8,
          angle: leafAngleRad,
          partId: part.partId,
          chapterId,
          studyOrder: leaf.studyOrder,
          color: palette.primary,
          glow: palette.glow,
          reviewNode: leaf,
        };
        nodes.push(leafGraphNode);
        edges.push({
          id: `e::${chapterId}::${leaf.id}`,
          sourceId: chapterId,
          targetId: leaf.id,
          color: palette.primary,
          kind: 'chapter-leaf',
        });
      });
    });
  });

  resolveLabelCollisions(nodes, 28, 6);

  const nodeById: Record<string, GraphNode> = {};
  for (const n of nodes) nodeById[n.id] = n;

  return { nodes, edges, nodeById, chapterIdByNodeId, partIdByChapterId };
}
