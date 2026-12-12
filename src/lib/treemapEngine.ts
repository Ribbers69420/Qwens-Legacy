import { hierarchy, treemap, treemapSquarify } from 'd3-hierarchy';
import {
  ArchNode,
  CATEGORY_LABELS,
  PillarCategory,
} from './architectureEngine';

export type TreemapGroupMode = 'category' | 'pillar';
export type TreemapMetric = 'modules' | 'leaves' | 'depthWeight';

export interface TreemapCategoryTheme {
  category: PillarCategory;
  label: string;
  accentHex: string;
  headerBg: string;
  headerText: string;
  tileFillByDepth: [string, string, string, string];
  tileBorder: string;
  tileText: string;
  tileSubtext: string;
  swatchClass: string;
}

export const TREEMAP_CATEGORY_THEMES: Record<PillarCategory, TreemapCategoryTheme> = {
  compute: {
    category: 'compute',
    label: CATEGORY_LABELS.compute,
    accentHex: '#0284C7',
    headerBg: '#E0F2FE',
    headerText: '#0C4A6E',
    tileFillByDepth: ['#BAE6FD', '#E0F2FE', '#F0F9FF', '#F8FCFF'],
    tileBorder: '#7DD3FC',
    tileText: '#0C4A6E',
    tileSubtext: '#0369A1',
    swatchClass: 'bg-sky-600',
  },
  cognition: {
    category: 'cognition',
    label: CATEGORY_LABELS.cognition,
    accentHex: '#4F46E5',
    headerBg: '#E0E7FF',
    headerText: '#312E81',
    tileFillByDepth: ['#C7D2FE', '#E0E7FF', '#EEF2FF', '#F5F7FF'],
    tileBorder: '#A5B4FC',
    tileText: '#312E81',
    tileSubtext: '#4338CA',
    swatchClass: 'bg-indigo-600',
  },
  interface: {
    category: 'interface',
    label: CATEGORY_LABELS.interface,
    accentHex: '#0D9488',
    headerBg: '#CCFBF1',
    headerText: '#134E4A',
    tileFillByDepth: ['#99F6E4', '#CCFBF1', '#F0FDFA', '#F7FEFC'],
    tileBorder: '#5EEAD4',
    tileText: '#134E4A',
    tileSubtext: '#0F766E',
    swatchClass: 'bg-teal-600',
  },
  frontier: {
    category: 'frontier',
    label: CATEGORY_LABELS.frontier,
    accentHex: '#D97706',
    headerBg: '#FEF3C7',
    headerText: '#78350F',
    tileFillByDepth: ['#FDE68A', '#FEF3C7', '#FFFBEB', '#FFFDF5'],
    tileBorder: '#FCD34D',
    tileText: '#78350F',
    tileSubtext: '#B45309',
    swatchClass: 'bg-amber-600',
  },
  bots: {
    category: 'bots',
    label: CATEGORY_LABELS.bots,
    accentHex: '#334155',
    headerBg: '#E2E8F0',
    headerText: '#0F172A',
    tileFillByDepth: ['#CBD5E1', '#E2E8F0', '#F1F5F9', '#F8FAFC'],
    tileBorder: '#94A3B8',
    tileText: '#0F172A',
    tileSubtext: '#334155',
    swatchClass: 'bg-slate-800',
  },
  governance: {
    category: 'governance',
    label: CATEGORY_LABELS.governance,
    accentHex: '#059669',
    headerBg: '#D1FAE5',
    headerText: '#064E3B',
    tileFillByDepth: ['#A7F3D0', '#D1FAE5', '#ECFDF5', '#F4FDF9'],
    tileBorder: '#6EE7B7',
    tileText: '#064E3B',
    tileSubtext: '#047857',
    swatchClass: 'bg-emerald-600',
  },
};

const CATEGORY_ORDER: PillarCategory[] = [
  'compute',
  'cognition',
  'interface',
  'frontier',
  'bots',
  'governance',
];

interface TreemapSourceNode {
  id: string;
  name: string;
  description: string;
  archNodeId: string | null;
  category: PillarCategory;
  archDepth: number;
  pillarIndex: number;
  descendantCount: number;
  leafCount: number;
  isVirtualCategory: boolean;
  children: TreemapSourceNode[];
}

interface PrunedTreemapNode {
  source: TreemapSourceNode;
  value?: number;
  children?: PrunedTreemapNode[];
}

export interface TreemapRectItem {
  id: string;
  name: string;
  description: string;
  archNodeId: string | null;
  category: PillarCategory;
  archDepth: number;
  relDepth: number;
  pillarIndex: number;
  descendantCount: number;
  leafCount: number;
  isVirtualCategory: boolean;
  hasChildren: boolean;
  canZoomIn: boolean;
  value: number;
  shareOfFocus: number;
  shareOfRoot: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  height: number;
  fill: string;
  border: string;
  textColor: string;
  subtextColor: string;
}

export interface TreemapBreadcrumb {
  id: string;
  name: string;
  archNodeId: string | null;
}

export interface TreemapLayoutResult {
  focus: {
    id: string;
    name: string;
    description: string;
    archNodeId: string | null;
    category: PillarCategory | null;
    archDepth: number;
    value: number;
    shareOfRoot: number;
    descendantCount: number;
    leafCount: number;
    childCount: number;
  };
  breadcrumbs: TreemapBreadcrumb[];
  containers: TreemapRectItem[];
  tiles: TreemapRectItem[];
  totalRootValue: number;
  maxSubtreeDepth: number;
}

export interface TreemapLayoutParams {
  root: ArchNode;
  focusId: string;
  groupBy: TreemapGroupMode;
  metric: TreemapMetric;
  maxVisibleDepth: 1 | 2 | 3;
  categoryFilter: PillarCategory | 'all';
  width: number;
  height: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function archNodeToSource(node: ArchNode): TreemapSourceNode {
  return {
    id: node.id,
    name: node.name,
    description: node.description,
    archNodeId: node.id,
    category: node.category,
    archDepth: node.depth,
    pillarIndex: node.pillarIndex,
    descendantCount: node.descendantCount,
    leafCount: node.leafCount,
    isVirtualCategory: false,
    children: node.children.map(archNodeToSource),
  };
}

function buildTreemapSourceRoot(
  root: ArchNode,
  groupBy: TreemapGroupMode,
  categoryFilter: PillarCategory | 'all',
): TreemapSourceNode {
  const filteredPillars =
    categoryFilter === 'all'
      ? root.children
      : root.children.filter((p) => p.category === categoryFilter);

  if (groupBy === 'pillar') {
    const children = filteredPillars.map(archNodeToSource);
    return {
      id: root.id,
      name: root.name,
      description: root.description,
      archNodeId: root.id,
      category: categoryFilter === 'all' ? 'compute' : categoryFilter,
      archDepth: 0,
      pillarIndex: 0,
      descendantCount: filteredPillars.reduce((s, p) => s + 1 + p.descendantCount, 0),
      leafCount: filteredPillars.reduce((s, p) => s + p.leafCount, 0),
      isVirtualCategory: false,
      children,
    };
  }

  const categoryNodes: TreemapSourceNode[] = [];
  for (const cat of CATEGORY_ORDER) {
    if (categoryFilter !== 'all' && cat !== categoryFilter) continue;
    const pillarsInCat = filteredPillars.filter((p) => p.category === cat);
    if (pillarsInCat.length === 0) continue;

    const descendantCount = pillarsInCat.reduce((sum, p) => sum + 1 + p.descendantCount, 0);
    const leafCount = pillarsInCat.reduce((sum, p) => sum + p.leafCount, 0);

    categoryNodes.push({
      id: `category:${cat}`,
      name: CATEGORY_LABELS[cat],
      description: `${pillarsInCat.length} architectural pillars spanning ${descendantCount} modules and ${leafCount} atomic capabilities.`,
      archNodeId: null,
      category: cat,
      archDepth: 0,
      pillarIndex: 0,
      descendantCount,
      leafCount,
      isVirtualCategory: true,
      children: pillarsInCat.map(archNodeToSource),
    });
  }

  return {
    id: root.id,
    name: root.name,
    description: root.description,
    archNodeId: root.id,
    category: categoryFilter === 'all' ? 'compute' : categoryFilter,
    archDepth: 0,
    pillarIndex: 0,
    descendantCount: categoryNodes.reduce((s, c) => s + c.descendantCount, 0),
    leafCount: categoryNodes.reduce((s, c) => s + c.leafCount, 0),
    isVirtualCategory: false,
    children: categoryNodes,
  };
}

function computeSourceMetric(node: TreemapSourceNode, metric: TreemapMetric): number {
  if (node.children.length === 0) {
    if (metric === 'depthWeight') {
      return Math.max(1, node.archDepth);
    }
    return 1;
  }

  if (metric === 'leaves') {
    return Math.max(1, node.leafCount);
  }

  if (metric === 'modules') {
    return node.isVirtualCategory || node.archDepth === 0
      ? Math.max(1, node.descendantCount)
      : 1 + node.descendantCount;
  }

  // depthWeight: sum of depth-weighted leaves across subtree
  let sum = 0;
  for (const child of node.children) {
    sum += computeSourceMetric(child, metric);
  }
  return Math.max(1, sum);
}

function findNodeAndPath(
  current: TreemapSourceNode,
  targetId: string,
  trail: TreemapSourceNode[] = [],
): TreemapSourceNode[] | null {
  const nextTrail = [...trail, current];
  if (current.id === targetId) return nextTrail;
  for (const child of current.children) {
    const found = findNodeAndPath(child, targetId, nextTrail);
    if (found) return found;
  }
  return null;
}

function getMaxRelativeDepth(node: TreemapSourceNode, depth = 0): number {
  if (node.children.length === 0) return depth;
  let max = depth;
  for (const child of node.children) {
    const childDepth = getMaxRelativeDepth(child, depth + 1);
    if (childDepth > max) max = childDepth;
  }
  return max;
}

function pruneForDepth(
  node: TreemapSourceNode,
  currentRelDepth: number,
  maxVisibleDepth: number,
  metric: TreemapMetric,
): PrunedTreemapNode {
  if (node.children.length === 0 || currentRelDepth >= maxVisibleDepth) {
    return {
      source: node,
      value: computeSourceMetric(node, metric),
    };
  }

  return {
    source: node,
    children: node.children.map((child) =>
      pruneForDepth(child, currentRelDepth + 1, maxVisibleDepth, metric),
    ),
  };
}

function pickFillForDepth(theme: TreemapCategoryTheme, archDepth: number): string {
  const idx = Math.max(0, Math.min(3, archDepth - 1));
  return theme.tileFillByDepth[idx];
}

export function computeTreemapLayout(params: TreemapLayoutParams): TreemapLayoutResult {
  const {
    root,
    focusId,
    groupBy,
    metric,
    maxVisibleDepth,
    categoryFilter,
    width,
    height,
  } = params;

  const safeWidth = Math.max(260, Math.round(width));
  const safeHeight = Math.max(280, Math.round(height));

  const sourceRoot = buildTreemapSourceRoot(root, groupBy, categoryFilter);
  const totalRootValue = computeSourceMetric(sourceRoot, metric);

  const foundTrail = findNodeAndPath(sourceRoot, focusId) ?? [sourceRoot];
  const focusSource = foundTrail[foundTrail.length - 1];
  const maxSubtreeDepth = getMaxRelativeDepth(focusSource);
  const effectiveDepth = Math.min(maxVisibleDepth, Math.max(1, maxSubtreeDepth));

  const prunedRoot = pruneForDepth(focusSource, 0, effectiveDepth, metric);

  const rootHierarchy = hierarchy<PrunedTreemapNode>(prunedRoot, (d) => d.children)
    .sum((d) => (d.children ? 0 : d.value ?? 1))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const layout = treemap<PrunedTreemapNode>()
    .tile(treemapSquarify.ratio(1.35))
    .size([safeWidth, safeHeight])
    .round(true)
    .paddingOuter(4)
    .paddingInner((node) => (node.depth === 0 ? 5 : 3))
    .paddingTop((node) => {
      if (node.depth === 0) return 4;
      if (node.depth === 1 && node.children && node.children.length > 0) return 24;
      if (node.depth === 2 && node.children && node.children.length > 0) return 18;
      return 3;
    });

  const laidOut = layout(rootHierarchy);
  const focusValue = laidOut.value ?? computeSourceMetric(focusSource, metric);

  const containers: TreemapRectItem[] = [];
  const tiles: TreemapRectItem[] = [];

  for (const node of laidOut.descendants()) {
    if (node.depth === 0) continue;
    const src = node.data.source;
    const theme = TREEMAP_CATEGORY_THEMES[src.category];
    const w = Math.max(0, node.x1 - node.x0);
    const h = Math.max(0, node.y1 - node.y0);
    if (w < 1 || h < 1) continue;

    const val = node.value ?? 0;
    const isContainer = Boolean(node.children && node.children.length > 0);
    const item: TreemapRectItem = {
      id: src.id,
      name: src.name,
      description: src.description,
      archNodeId: src.archNodeId,
      category: src.category,
      archDepth: src.archDepth,
      relDepth: node.depth,
      pillarIndex: src.pillarIndex,
      descendantCount: src.descendantCount,
      leafCount: src.leafCount,
      isVirtualCategory: src.isVirtualCategory,
      hasChildren: src.children.length > 0,
      canZoomIn: src.children.length > 0,
      value: val,
      shareOfFocus: focusValue > 0 ? round1((val / focusValue) * 100) : 0,
      shareOfRoot: totalRootValue > 0 ? round1((val / totalRootValue) * 100) : 0,
      x0: node.x0,
      y0: node.y0,
      x1: node.x1,
      y1: node.y1,
      width: w,
      height: h,
      fill: isContainer ? theme.headerBg : pickFillForDepth(theme, src.archDepth),
      border: theme.tileBorder,
      textColor: isContainer ? theme.headerText : theme.tileText,
      subtextColor: theme.tileSubtext,
    };

    if (isContainer) {
      containers.push(item);
    } else {
      tiles.push(item);
    }
  }

  return {
    focus: {
      id: focusSource.id,
      name: focusSource.name,
      description: focusSource.description,
      archNodeId: focusSource.archNodeId,
      category: focusSource.id === root.id ? null : focusSource.category,
      archDepth: focusSource.archDepth,
      value: focusValue,
      shareOfRoot: totalRootValue > 0 ? round1((focusValue / totalRootValue) * 100) : 100,
      descendantCount: focusSource.descendantCount,
      leafCount: focusSource.leafCount,
      childCount: focusSource.children.length,
    },
    breadcrumbs: foundTrail.map((n) => ({
      id: n.id,
      name: n.name,
      archNodeId: n.archNodeId,
    })),
    containers,
    tiles,
    totalRootValue,
    maxSubtreeDepth,
  };
}
