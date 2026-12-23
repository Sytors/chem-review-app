import part1Data from './part1_thermo_kinetics.json';
import part2Data from './part2_structure.json';
import part3Data from './part3_equilibria.json';
import part4Data from './part4_elements.json';

export interface FormulaItem {
  expr: string;
  note: string;
}

export interface ComparisonTable {
  headers: string[];
  rows: string[][];
}

export interface ReviewNode {
  id: string;
  title: string;
  chapter: string;
  branch: string;
  studyOrder: 1 | 2 | 3 | 4;
  tags: string[];
  summary: string;
  formulas?: FormulaItem[];
  steps?: string[];
  table?: ComparisonTable;
  pitfalls: string[];
}

export interface ReviewPart {
  partId: string;
  branch: string;
  studyOrder: 1 | 2 | 3 | 4;
  chapters: string[];
  nodes: ReviewNode[];
}

export interface CrossLink {
  id: string;
  from: string;
  to: string;
  label: string;
  reason: string;
}

export const PARTS: ReviewPart[] = [
  part1Data as ReviewPart,
  part2Data as ReviewPart,
  part3Data as ReviewPart,
  part4Data as ReviewPart,
];

export const ALL_NODES: ReviewNode[] = PARTS.flatMap((part) => part.nodes);

export const NODE_MAP: Record<string, ReviewNode> = Object.fromEntries(
  ALL_NODES.map((node) => [node.id, node])
);

export const CROSS_LINKS: CrossLink[] = [
  {
    id: 'link-vapor-gibbs',
    from: 'ch1-vapor-pressure-crystals',
    to: 'ch2-equilibrium-constant-isotherm',
    label: '饱和蒸气压 ↔ 相变平衡常数',
    reason: '纯液体蒸发相平衡的标准平衡常数即为相对饱和蒸气压 $K^\\ominus = p^*/p^\\ominus$，与 $\\Delta_r G_m^\\ominus = -RT\\ln K^\\ominus$ 直接相通。',
  },
  {
    id: 'link-thermo-kinetics',
    from: 'ch2-hess-formation-combustion',
    to: 'ch3-arrhenius-activation-energy',
    label: '反应焓变 ↔ 正逆活化能差',
    reason: '热力学状态函数 $\\Delta_r H_m^\\ominus$ 与动力学能垒通过 $\\Delta_r H_m^\\ominus = E_{a1} - E_{a2}$ 衔接，催化剂同等降低 $E_{a1}, E_{a2}$ 故不改 $\\Delta H$ 与 $K^\\ominus$。',
  },
  {
    id: 'link-multi-eq-ksp',
    from: 'ch2-equilibrium-constant-isotherm',
    to: 'ch6-ksp-precipitation',
    label: '多重平衡规则 ↔ 酸碱溶解与沉淀转化',
    reason: '沉淀的酸碱溶解常数（$K_{sp}/K_w^n$、$K_{sp}/K_b^n$、$K_{sp}/K_{a1}K_{a2}$）及沉淀转化常数（$K_{sp,\\text{旧}}/K_{sp,\\text{新}}$）均直接由多重平衡规则推导。',
  },
  {
    id: 'link-ksp-coordination',
    from: 'ch6-ksp-precipitation',
    to: 'ch8-coordination-equilibria',
    label: '沉淀溶解平衡 ↔ 配位溶解沉淀',
    reason: '难溶盐加配位剂溶解的平衡常数 $K^\\ominus = K_{sp}^\\ominus \\cdot K_{\\text{稳}}^\\ominus$，如 $\\text{AgCl}$ 溶于氨水、$\\text{AgI}$ 溶于 $\\text{KCN}$。',
  },
  {
    id: 'link-ksp-nernst',
    from: 'ch6-ksp-precipitation',
    to: 'ch7-nernst-insoluble-electrode',
    label: '溶度积 $K_{sp}^\\ominus$ ↔ 难溶盐等效电势',
    reason: '氧化型生成沉淀降低游离金属离子浓度，通过等效电势 $E^\\ominus(\\text{AgX/Ag}) = E^\\ominus(\\text{Ag}^+/\\text{Ag}) + 0.0592\\lg K_{sp}^\\ominus$ 显著拉低电极电势。',
  },
  {
    id: 'link-gibbs-emf',
    from: 'ch2-equilibrium-constant-isotherm',
    to: 'ch7-emf-direction-equilibrium',
    label: '热力学 $\\Delta_r G_m^\\ominus$ ↔ 电动势与氧化还原 $K^\\ominus$',
    reason: '$\\Delta_r G_m^\\ominus = -zFE^\\ominus = -RT\\ln K^\\ominus$ 统一了化学热力学与电化学的方向判据和平衡常数计算。',
  },
  {
    id: 'link-vsepr-coord-vb',
    from: 'ch5-hybridization-polarity',
    to: 'ch8-coordination-vb-hybrid',
    label: '主族杂化理论 ↔ 配合物内外轨杂化',
    reason: '配合物价键理论将主族 $sp/sp^2/sp^3$ 杂化拓展至 $(n-1)d$ 与 $nd$ 轨道，形成 $dsp^2/d^2sp^3$ 内轨型与 $sp^3/sp^3d^2$ 外轨型。',
  },
  {
    id: 'link-electron-config-coord',
    from: 'ch4-electron-config-rules',
    to: 'ch8-coordination-vb-hybrid',
    label: '离子失电子 $n+0.4l$ ↔ 中心离子 $d$ 电子构型',
    reason: '判定配合物磁矩与内外轨型的第一步，必须先按 $n+0.4l$ 规则正确剥离 $ns$ 电子得到中心离子的 $(n-1)d^m$ 构型。',
  },
  {
    id: 'link-redox-cr-mn',
    from: 'ch7-nernst-insoluble-electrode',
    to: 'ch10-chromium-chemistry',
    label: '能斯特酸度效应 ↔ Cr(VI)/Mn(VII) 介质氧化性',
    reason: '$\\text{H}^+$ 位于含氧酸根还原半反应的分子项高次幂，解释了 $\\text{Cr}_2\\text{O}_7^{2-}$、$\\text{MnO}_4^-$ 酸性极强氧化、碱性氧化性骤降的本质。',
  },
  {
    id: 'link-coord-feco-redox',
    from: 'ch8-coordination-vb-hybrid',
    to: 'ch10-fe-co-ni-complexes',
    label: '内外轨稳定性 ↔ Co(II)/Co(III) 配位电势反转',
    reason: '$[\\text{Co(NH}_3)_6]^{3+}$ 与 $[\\text{Co(CN)}_6]^{3-}$ 的 $d^2sp^3$ 内轨高稳定性使 $E^\\ominus(\\text{Co(III)/Co(II)})$ 从 $1.92\\ \\text{V}$ 骤降至 $0.11\\ \\text{V}$ 乃至 $-0.83\\ \\text{V}$。',
  },
  {
    id: 'link-polarization-sblock',
    from: 'ch5-intermolecular-hydrogen-polarization',
    to: 'ch9-s-block-salts-diagonal',
    label: '离子极化力 ↔ 碱土金属碳酸盐热稳定性与对角线规则',
    reason: '阳离子半径越小、极化力越强，越易拉扯 $\\text{CO}_3^{2-}$ 电子云促使其分解，解释了 $\\text{Li}_2\\text{CO}_3$ 及 $\\text{MgCO}_3 \\to \\text{BaCO}_3$ 热稳定性递增。',
  },
  {
    id: 'link-buffer-borax',
    from: 'ch6-buffer-neutralization',
    to: 'ch12-boron-chemistry',
    label: '共轭酸碱缓冲原理 ↔ 硼砂标准缓冲溶液',
    reason: '硼砂水解生成等物质的量的 $\\text{H}_3\\text{BO}_3$ 与 $[\\text{B(OH)}_4]^-$，构成 $\\text{pH}=9.24$ 的天然 $1:1$ 共轭缓冲体系。',
  },
  {
    id: 'link-nernst-as-i2',
    from: 'ch7-emf-direction-equilibrium',
    to: 'ch13-as-sb-bi-chemistry',
    label: '反应方向受酸度调控 ↔ $\\text{H}_3\\text{AsO}_3 + \\text{I}_2$ 可逆控制',
    reason: '$\\text{H}_3\\text{AsO}_4/\\text{H}_3\\text{AsO}_3$（$0.560\\ \\text{V}$）与 $\\text{I}_2/\\text{I}^-$（$0.535\\ \\text{V}$）标态电势接近，调节 $\\text{pH}$ 即可逆转反应方向。',
  },
];
