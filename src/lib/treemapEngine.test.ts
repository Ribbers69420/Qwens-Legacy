import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArchitectureTree } from './architectureEngine';
import { computeTreemapLayout } from './treemapEngine';

test('computes valid D3 hierarchical treemap in category mode with all 6 domains and 24 pillars', () => {
  const { root } = parseArchitectureTree();
  const layout = computeTreemapLayout({
    root,
    focusId: root.id,
    groupBy: 'category',
    metric: 'modules',
    maxVisibleDepth: 2,
    categoryFilter: 'all',
    width: 1000,
    height: 600,
  });

  assert.equal(layout.containers.length, 6, 'Should render 6 domain category containers');
  assert.equal(layout.tiles.length, 24, 'Should render all 24 pillars inside domain containers');
  assert.equal(layout.breadcrumbs.length, 1);
  assert.equal(layout.focus.shareOfRoot, 100);

  for (const tile of layout.tiles) {
    assert.ok(tile.x0 >= 0 && tile.y0 >= 0, 'Coordinates must stay within canvas origin');
    assert.ok(tile.x1 <= 1000 && tile.y1 <= 600, 'Coordinates must stay within canvas bounds');
    assert.ok(tile.width > 0 && tile.height > 0, 'Every pillar tile must have positive area');
    assert.equal(tile.canZoomIn, true, 'Every pillar has child subsystems and can zoom in');
  }
});

test('supports zooming into a domain category and drilling down into a pillar subtree', () => {
  const { root } = parseArchitectureTree();
  const quantumPillar = root.children[0];

  const domainZoom = computeTreemapLayout({
    root,
    focusId: 'category:compute',
    groupBy: 'category',
    metric: 'leaves',
    maxVisibleDepth: 2,
    categoryFilter: 'all',
    width: 960,
    height: 540,
  });

  assert.equal(domainZoom.breadcrumbs.length, 2);
  assert.equal(domainZoom.breadcrumbs[1].id, 'category:compute');
  assert.equal(domainZoom.containers.length, 4, 'Compute & Memory contains 4 pillars');

  const pillarZoom = computeTreemapLayout({
    root,
    focusId: quantumPillar.id,
    groupBy: 'category',
    metric: 'depthWeight',
    maxVisibleDepth: 2,
    categoryFilter: 'all',
    width: 960,
    height: 540,
  });

  assert.equal(pillarZoom.breadcrumbs.length, 3);
  assert.equal(pillarZoom.focus.name, 'Quantum-Enhanced Core');
  assert.equal(pillarZoom.containers.length, 7, 'Quantum-Enhanced Core has 7 core subsystems');
  assert.ok(pillarZoom.tiles.length >= 25, 'Should display nested modules inside each subsystem');
});

test('handles category filter and pillar grouping cleanly without invalid focus crashes', () => {
  const { root } = parseArchitectureTree();
  const filtered = computeTreemapLayout({
    root,
    focusId: 'non-existent-id',
    groupBy: 'pillar',
    metric: 'modules',
    maxVisibleDepth: 1,
    categoryFilter: 'bots',
    width: 800,
    height: 500,
  });

  assert.equal(filtered.focus.id, root.id, 'Should gracefully fall back to root when focusId is absent');
  assert.equal(filtered.tiles.length, 2, 'Bots domain has 2 top-level pillars');
  assert.ok(filtered.tiles.every((t) => t.category === 'bots'));
});
