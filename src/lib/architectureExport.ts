import { ArchitectureAnalytics } from './architectureAnalytics';
import {
  ArchNode,
  ArchitectureStats,
  CATEGORY_LABELS,
} from './architectureEngine';

export interface ExportSpecOptions {
  scopeNode?: ArchNode;
  includeAnalytics?: boolean;
  includeToc?: boolean;
  generatedAt?: string;
}

interface SerializedArchNode {
  id: string;
  name: string;
  description: string;
  depth: number;
  category: string;
  pillarIndex: number;
  descendantCount: number;
  leafCount: number;
  children?: SerializedArchNode[];
}

function serializeNode(node: ArchNode): SerializedArchNode {
  const base: SerializedArchNode = {
    id: node.id,
    name: node.name,
    description: node.description,
    depth: node.depth,
    category: CATEGORY_LABELS[node.category],
    pillarIndex: node.pillarIndex,
    descendantCount: node.descendantCount,
    leafCount: node.leafCount,
  };
  if (node.children.length > 0) {
    base.children = node.children.map(serializeNode);
  }
  return base;
}

export function generateJsonSpecification(
  root: ArchNode,
  stats: ArchitectureStats,
  analytics: ArchitectureAnalytics,
  options: ExportSpecOptions = {},
): string {
  const target = options.scopeNode ?? root;
  const isFullTree = target.id === root.id;
  const generatedAt = options.generatedAt ?? new Date().toISOString();

  const payload: Record<string, unknown> = {
    specification: {
      title: `${target.name} — Architecture Specification`,
      scope: isFullTree ? 'full-architecture' : 'subtree',
      formatVersion: '1.0',
      generatedAt,
    },
    summary: isFullTree
      ? stats
      : {
          rootModule: target.name,
          depth: target.depth,
          category: CATEGORY_LABELS[target.category],
          subModules: target.descendantCount,
          leafCapabilities: target.leafCount,
        },
  };

  if (options.includeAnalytics !== false && isFullTree) {
    payload.analytics = {
      overallComplexityScore: analytics.overallComplexityScore,
      meanPillarComplexity: analytics.meanPillarComplexity,
      meanDepth: analytics.meanDepth,
      avgBranchingFactor: analytics.avgBranchingFactor,
      depthDistribution: analytics.depthDistribution,
      categoryBreakdown: analytics.categoryBreakdown.map(
        ({ category, label, pillarCount, nodeCount, leafCount, percentage }) => ({
          category,
          label,
          pillarCount,
          nodeCount,
          leafCount,
          percentage,
        }),
      ),
      pillarComplexity: analytics.pillarComplexity,
    };
  }

  payload.architecture = serializeNode(target);
  return JSON.stringify(payload, null, 2);
}

function toMarkdownAnchor(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function renderNodeAsMarkdown(node: ArchNode, baseDepth: number, lines: string[]): void {
  const relDepth = node.depth - baseDepth;

  if (relDepth === 1) {
    const prefix = node.depth === 1 ? `${String(node.pillarIndex).padStart(2, '0')}. ` : '';
    lines.push(`### ${prefix}${node.name}`);
    lines.push('');
    if (node.description) {
      lines.push(`> ${node.description}`);
      lines.push('');
    }
    lines.push(
      `- **Domain**: ${CATEGORY_LABELS[node.category]} · **Sub-Modules**: ${node.descendantCount} · **Leaf Capabilities**: ${node.leafCount}`,
    );
    lines.push('');
    for (const child of node.children) {
      renderNodeAsMarkdown(child, baseDepth, lines);
    }
    lines.push('');
    return;
  }

  if (relDepth === 2) {
    lines.push(`#### ${node.name}`);
    if (node.description) {
      lines.push(`${node.description}`);
    }
    lines.push('');
    for (const child of node.children) {
      renderNodeAsMarkdown(child, baseDepth, lines);
    }
    if (node.children.length > 0) {
      lines.push('');
    }
    return;
  }

  const bulletIndent = '  '.repeat(Math.max(0, relDepth - 3));
  const descPart = node.description ? ` — ${node.description}` : '';
  lines.push(`${bulletIndent}- **${node.name}**${descPart}`);
  for (const child of node.children) {
    renderNodeAsMarkdown(child, baseDepth, lines);
  }
}

export function generateMarkdownSpecification(
  root: ArchNode,
  stats: ArchitectureStats,
  analytics: ArchitectureAnalytics,
  options: ExportSpecOptions = {},
): string {
  const target = options.scopeNode ?? root;
  const isFullTree = target.id === root.id;
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  const includeAnalytics = options.includeAnalytics !== false;
  const includeToc = options.includeToc !== false;

  const lines: string[] = [];

  lines.push(`# ${target.name} — Architecture Specification`);
  lines.push('');
  if (target.description) {
    lines.push(target.description);
    lines.push('');
  }
  lines.push(`- **Export Scope**: ${isFullTree ? 'Full Architecture Tree' : `Subtree (${target.name})`}`);
  lines.push(`- **Generated**: ${generatedAt}`);
  if (isFullTree) {
    lines.push(
      `- **Structure**: ${stats.pillarCount} Pillars · ${stats.totalNodes} Modules · ${stats.leafCount} Leaf Capabilities · ${stats.enhancedBotCount + stats.advancedBotCount} Expert Bots`,
    );
  } else {
    lines.push(
      `- **Structure**: Depth ${target.depth} · ${target.descendantCount} Sub-Modules · ${target.leafCount} Leaf Capabilities`,
    );
  }
  lines.push('');

  if (includeAnalytics && isFullTree) {
    lines.push('## Structural Analytics');
    lines.push('');
    lines.push(
      `- **Overall Complexity Score**: ${analytics.overallComplexityScore} / 100 (Mean Pillar Complexity: ${analytics.meanPillarComplexity} / 100)`,
    );
    lines.push(
      `- **Mean Hierarchy Depth**: ${analytics.meanDepth} levels · **Average Branching Factor**: ${analytics.avgBranchingFactor} children per branch`,
    );
    lines.push('');

    lines.push('### Node Depth Distribution');
    lines.push('');
    lines.push('| Depth | Tier | Node Count | Share (%) | Avg Children |');
    lines.push('| ---: | :--- | ---: | ---: | ---: |');
    for (const bucket of analytics.depthDistribution) {
      lines.push(
        `| ${bucket.depth} | ${bucket.label} | ${bucket.count} | ${bucket.percentage.toFixed(1)}% | ${bucket.avgChildren.toFixed(1)} |`,
      );
    }
    lines.push('');

    lines.push('### Domain Category Breakdown');
    lines.push('');
    lines.push('| Domain | Pillars | Total Modules | Leaf Capabilities | Share (%) |');
    lines.push('| :--- | ---: | ---: | ---: | ---: |');
    for (const cat of analytics.categoryBreakdown) {
      lines.push(
        `| ${cat.label} | ${cat.pillarCount} | ${cat.nodeCount} | ${cat.leafCount} | ${cat.percentage.toFixed(1)}% |`,
      );
    }
    lines.push('');

    lines.push('### Pillar Complexity Scores');
    lines.push('');
    lines.push('| Pillar | Modules | Leaves | Max Depth | Avg Branching | Complexity Score | Band |');
    lines.push('| :--- | ---: | ---: | ---: | ---: | ---: | :--- |');
    for (const item of analytics.pillarComplexity) {
      lines.push(
        `| ${String(item.pillarIndex).padStart(2, '0')}. ${item.name} | ${item.nodeCount} | ${item.leafCount} | ${item.maxDepth} | ${item.avgBranching.toFixed(1)} | ${item.complexityScore} / 100 | ${item.band} |`,
      );
    }
    lines.push('');
  }

  if (includeToc && target.children.length > 0) {
    lines.push('## Table of Contents');
    lines.push('');
    for (const child of target.children) {
      const label =
        child.depth === 1
          ? `${String(child.pillarIndex).padStart(2, '0')}. ${child.name}`
          : child.name;
      lines.push(`- [${label}](#${toMarkdownAnchor(label)})`);
    }
    lines.push('');
  }

  lines.push('## Complete Architecture Specification');
  lines.push('');

  if (target.children.length === 0) {
    lines.push(`- **${target.name}** — ${target.description}`);
  } else {
    for (const child of target.children) {
      renderNodeAsMarkdown(child, target.depth, lines);
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function formatByteSize(text: string): string {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
