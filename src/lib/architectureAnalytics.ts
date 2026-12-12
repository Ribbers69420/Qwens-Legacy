import {
  ArchNode,
  CATEGORY_LABELS,
  PillarCategory,
} from './architectureEngine';

export interface DepthBucket {
  depth: number;
  label: string;
  count: number;
  percentage: number;
  avgChildren: number;
}

export interface CategoryBreakdownItem {
  category: PillarCategory;
  label: string;
  pillarCount: number;
  nodeCount: number;
  leafCount: number;
  percentage: number;
  barColorClass: string;
  swatchClass: string;
}

export interface PillarComplexityItem {
  id: string;
  pillarIndex: number;
  name: string;
  category: PillarCategory;
  nodeCount: number;
  leafCount: number;
  maxDepth: number;
  avgBranching: number;
  complexityScore: number;
  band: 'High' | 'Moderate' | 'Focused';
}

export interface ArchitectureAnalytics {
  totalModules: number;
  overallComplexityScore: number;
  meanPillarComplexity: number;
  meanDepth: number;
  avgBranchingFactor: number;
  highestComplexityPillar: PillarComplexityItem | null;
  depthDistribution: DepthBucket[];
  categoryBreakdown: CategoryBreakdownItem[];
  pillarComplexity: PillarComplexityItem[];
}

const DEPTH_LABELS: Record<number, string> = {
  1: 'Top-Level Pillars',
  2: 'Core Subsystems',
  3: 'Specialized Modules',
  4: 'Atomic Capabilities',
};

const CATEGORY_ORDER: PillarCategory[] = [
  'compute',
  'cognition',
  'interface',
  'frontier',
  'bots',
  'governance',
];

const CATEGORY_COLORS: Record<
  PillarCategory,
  { barColorClass: string; swatchClass: string }
> = {
  compute: { barColorClass: 'bg-sky-600', swatchClass: 'bg-sky-600' },
  cognition: { barColorClass: 'bg-indigo-600', swatchClass: 'bg-indigo-600' },
  interface: { barColorClass: 'bg-teal-600', swatchClass: 'bg-teal-600' },
  frontier: { barColorClass: 'bg-amber-600', swatchClass: 'bg-amber-600' },
  bots: { barColorClass: 'bg-slate-800', swatchClass: 'bg-slate-800' },
  governance: { barColorClass: 'bg-emerald-600', swatchClass: 'bg-emerald-600' },
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function collectSubtreeNodes(node: ArchNode, out: ArchNode[] = []): ArchNode[] {
  out.push(node);
  for (const child of node.children) {
    collectSubtreeNodes(child, out);
  }
  return out;
}

/**
 * Computes a deterministic structural complexity score (0–100) from real tree topology:
 * - 45% subtree breadth/volume (normalized against 70 nodes per pillar)
 * - 30% structural depth (max depth relative to root, normalized against depth 4)
 * - 25% branching density (average children per internal branch node, normalized against 6.0)
 */
export function computePillarComplexityScore(params: {
  nodeCount: number;
  maxDepth: number;
  avgBranching: number;
}): number {
  const volumeNorm = Math.min(1, params.nodeCount / 70);
  const depthNorm = Math.min(1, params.maxDepth / 4);
  const branchingNorm = Math.min(1, params.avgBranching / 6);
  const raw = (volumeNorm * 0.45 + depthNorm * 0.3 + branchingNorm * 0.25) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function classifyComplexityBand(score: number): 'High' | 'Moderate' | 'Focused' {
  if (score >= 75) return 'High';
  if (score >= 55) return 'Moderate';
  return 'Focused';
}

export function computeArchitectureAnalytics(
  root: ArchNode,
  allNodes: ArchNode[],
): ArchitectureAnalytics {
  const nonRootNodes = allNodes.filter((n) => n.depth > 0);
  const totalModules = nonRootNodes.length;

  // 1. Depth Distribution
  const depthMap = new Map<number, { count: number; totalChildren: number }>();
  let depthSum = 0;
  let internalNodeCount = 0;
  let internalChildrenSum = 0;

  for (const node of nonRootNodes) {
    depthSum += node.depth;
    const entry = depthMap.get(node.depth) ?? { count: 0, totalChildren: 0 };
    entry.count += 1;
    entry.totalChildren += node.children.length;
    depthMap.set(node.depth, entry);

    if (node.children.length > 0) {
      internalNodeCount += 1;
      internalChildrenSum += node.children.length;
    }
  }

  const sortedDepths = Array.from(depthMap.keys()).sort((a, b) => a - b);
  const depthDistribution: DepthBucket[] = sortedDepths.map((depth) => {
    const entry = depthMap.get(depth)!;
    return {
      depth,
      label: DEPTH_LABELS[depth] ?? `Level ${depth}`,
      count: entry.count,
      percentage: totalModules > 0 ? round1((entry.count / totalModules) * 100) : 0,
      avgChildren: entry.count > 0 ? round1(entry.totalChildren / entry.count) : 0,
    };
  });

  // 2. Category Breakdown
  const categoryBreakdown: CategoryBreakdownItem[] = CATEGORY_ORDER.map((category) => {
    const pillarsInCat = root.children.filter((p) => p.category === category);
    const nodeCount = pillarsInCat.reduce((sum, p) => sum + 1 + p.descendantCount, 0);
    const leafCount = pillarsInCat.reduce((sum, p) => sum + p.leafCount, 0);
    const colors = CATEGORY_COLORS[category];

    return {
      category,
      label: CATEGORY_LABELS[category],
      pillarCount: pillarsInCat.length,
      nodeCount,
      leafCount,
      percentage: totalModules > 0 ? round1((nodeCount / totalModules) * 100) : 0,
      barColorClass: colors.barColorClass,
      swatchClass: colors.swatchClass,
    };
  }).sort((a, b) => b.nodeCount - a.nodeCount);

  // 3. Per-Pillar Structural Complexity Scores
  const pillarComplexity: PillarComplexityItem[] = root.children.map((pillar) => {
    const subtree = collectSubtreeNodes(pillar);
    const nodeCount = subtree.length;
    let maxDepth = pillar.depth;
    let internalNodes = 0;
    let childrenSum = 0;

    for (const n of subtree) {
      if (n.depth > maxDepth) maxDepth = n.depth;
      if (n.children.length > 0) {
        internalNodes += 1;
        childrenSum += n.children.length;
      }
    }

    const avgBranching = internalNodes > 0 ? round1(childrenSum / internalNodes) : 0;
    const complexityScore = computePillarComplexityScore({
      nodeCount,
      maxDepth,
      avgBranching,
    });

    return {
      id: pillar.id,
      pillarIndex: pillar.pillarIndex,
      name: pillar.name,
      category: pillar.category,
      nodeCount,
      leafCount: pillar.leafCount,
      maxDepth,
      avgBranching,
      complexityScore,
      band: classifyComplexityBand(complexityScore),
    };
  });

  const sortedByComplexity = [...pillarComplexity].sort(
    (a, b) => b.complexityScore - a.complexityScore || b.nodeCount - a.nodeCount,
  );

  const meanPillarComplexity =
    pillarComplexity.length > 0
      ? round1(
          pillarComplexity.reduce((sum, item) => sum + item.complexityScore, 0) /
            pillarComplexity.length,
        )
      : 0;

  const avgBranchingFactor =
    internalNodeCount > 0 ? round1(internalChildrenSum / internalNodeCount) : 0;
  const meanDepth = totalModules > 0 ? round1(depthSum / totalModules) : 0;

  // Overall system complexity blends mean pillar complexity with system-wide pillar breadth
  const breadthFactor = Math.min(1, root.children.length / 24);
  const overallComplexityScore = Math.min(
    100,
    Math.round(meanPillarComplexity * 0.72 + breadthFactor * 28),
  );

  return {
    totalModules,
    overallComplexityScore,
    meanPillarComplexity,
    meanDepth,
    avgBranchingFactor,
    highestComplexityPillar: sortedByComplexity[0] ?? null,
    depthDistribution,
    categoryBreakdown,
    pillarComplexity: sortedByComplexity,
  };
}
