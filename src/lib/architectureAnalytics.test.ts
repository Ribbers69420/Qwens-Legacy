import test from 'node:test';
import assert from 'node:assert/strict';
import { getArchitectureStats, parseArchitectureTree } from './architectureEngine';
import {
  computeArchitectureAnalytics,
  computePillarComplexityScore,
} from './architectureAnalytics';
import {
  formatByteSize,
  generateJsonSpecification,
  generateMarkdownSpecification,
} from './architectureExport';

test('computes accurate node depth distribution and category percentages', () => {
  const { root, allNodes } = parseArchitectureTree();
  const analytics = computeArchitectureAnalytics(root, allNodes);

  const depthSum = analytics.depthDistribution.reduce((s, d) => s + d.count, 0);
  assert.equal(depthSum, analytics.totalModules);
  assert.equal(analytics.depthDistribution[0].depth, 1);
  assert.equal(analytics.depthDistribution[0].count, 24);

  const categoryNodeSum = analytics.categoryBreakdown.reduce((s, c) => s + c.nodeCount, 0);
  assert.equal(categoryNodeSum, analytics.totalModules);

  const categoryPctSum = analytics.categoryBreakdown.reduce((s, c) => s + c.percentage, 0);
  assert.ok(
    Math.abs(categoryPctSum - 100) <= 0.5,
    `Category percentages should sum close to 100%, got ${categoryPctSum}`,
  );
});

test('computes deterministic bounded structural complexity scores for all 24 pillars', () => {
  const { root, allNodes } = parseArchitectureTree();
  const analytics = computeArchitectureAnalytics(root, allNodes);

  assert.equal(analytics.pillarComplexity.length, 24);
  assert.ok(analytics.overallComplexityScore >= 0 && analytics.overallComplexityScore <= 100);
  assert.ok(analytics.highestComplexityPillar !== null);

  for (const item of analytics.pillarComplexity) {
    assert.ok(item.complexityScore >= 0 && item.complexityScore <= 100);
    assert.ok(item.nodeCount > 0);
    assert.ok(item.maxDepth >= 1);
  }

  // Verify descending sort order
  for (let i = 1; i < analytics.pillarComplexity.length; i++) {
    assert.ok(
      analytics.pillarComplexity[i - 1].complexityScore >=
        analytics.pillarComplexity[i].complexityScore,
    );
  }

  // Boundary formula check
  assert.equal(
    computePillarComplexityScore({ nodeCount: 70, maxDepth: 4, avgBranching: 6 }),
    100,
  );
  assert.equal(
    computePillarComplexityScore({ nodeCount: 0, maxDepth: 0, avgBranching: 0 }),
    0,
  );
});

test('exports valid full JSON specification including analytics and all 24 pillars', () => {
  const { root, allNodes } = parseArchitectureTree();
  const stats = getArchitectureStats(root, allNodes);
  const analytics = computeArchitectureAnalytics(root, allNodes);

  const jsonString = generateJsonSpecification(root, stats, analytics, {
    generatedAt: '2026-12-12T00:00:00.000Z',
  });
  const parsed = JSON.parse(jsonString);

  assert.equal(parsed.specification.scope, 'full-architecture');
  assert.equal(parsed.summary.pillarCount, 24);
  assert.equal(parsed.architecture.children.length, 24);
  assert.equal(parsed.analytics.pillarComplexity.length, 24);
  assert.ok(formatByteSize(jsonString).endsWith('KB'));
});

test('exports complete Markdown specification with analytics tables, TOC, and all pillars', () => {
  const { root, allNodes } = parseArchitectureTree();
  const stats = getArchitectureStats(root, allNodes);
  const analytics = computeArchitectureAnalytics(root, allNodes);

  const markdown = generateMarkdownSpecification(root, stats, analytics, {
    generatedAt: '2026-12-12T00:00:00.000Z',
  });

  assert.ok(markdown.startsWith('# Ultimate AI Assistant — Architecture Specification'));
  assert.ok(markdown.includes('## Structural Analytics'));
  assert.ok(markdown.includes('### Node Depth Distribution'));
  assert.ok(markdown.includes('### Domain Category Breakdown'));
  assert.ok(markdown.includes('### Pillar Complexity Scores'));
  assert.ok(markdown.includes('## Table of Contents'));
  assert.ok(markdown.includes('### 01. Quantum-Enhanced Core'));
  assert.ok(markdown.includes('### 24. Creativity and Invention Engine'));
  assert.ok(markdown.includes('**Quantum Fourier Transform**'));
});
