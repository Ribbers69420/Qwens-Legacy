import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUICK_TAG_FILTERS,
  parseArchitectureTree,
  getNodePath,
  getQuickTagCounts,
  parseRouteParams,
  searchArchitectureNodes,
  stepHighlightIndex,
  tokenizeHighlight,
  extractExpertBots,
  getArchitectureStats,
  getArtworkForNode,
  buildGenieWorldPrompt,
} from './architectureEngine';

test('parses all 24 top-level pillars and nested descendants faithfully', () => {
  const { root, nodeMap, allNodes } = parseArchitectureTree();
  assert.equal(root.name, 'Ultimate AI Assistant');
  assert.equal(root.children.length, 24);
  assert.equal(root.children[0].name, 'Quantum-Enhanced Core');
  assert.equal(root.children[23].name, 'Creativity and Invention Engine');

  const stats = getArchitectureStats(root, allNodes);
  assert.equal(stats.pillarCount, 24);
  assert.ok(stats.totalNodes > 500, `Expected >500 nodes, got ${stats.totalNodes}`);
  assert.ok(stats.leafCount > 350, `Expected >350 leaf capabilities, got ${stats.leafCount}`);
  assert.equal(stats.maxDepth, 4);
  assert.equal(nodeMap.size, allNodes.length);
});

test('extracts exactly 12 Enhanced Expert Bots and 12 Advanced Expert Bots', () => {
  const { root } = parseArchitectureTree();
  const bots = extractExpertBots(root);
  const enhanced = bots.filter((b) => b.tier === 'enhanced');
  const advanced = bots.filter((b) => b.tier === 'advanced');

  assert.equal(enhanced.length, 12);
  assert.equal(advanced.length, 12);
  assert.equal(enhanced[0].codename, 'LinguaCore');
  assert.equal(advanced[0].codename, 'SecuriNet');
  assert.ok(
    bots.every((b) => b.capabilities.length === 4),
    'Every expert bot should list its 4 core sub-capabilities',
  );
});

test('searches across node names and descriptions with category filtering', () => {
  const { allNodes, nodeMap } = parseArchitectureTree();
  const fourierResults = searchArchitectureNodes(allNodes, 'Quantum Fourier');
  assert.equal(fourierResults.length, 1);
  assert.equal(fourierResults[0].name, 'Quantum Fourier Transform');
  assert.equal(
    fourierResults[0].parentTrail,
    'Quantum-Enhanced Core / Quantum Gate-Based Computing',
  );

  const path = getNodePath(fourierResults[0].id, nodeMap);
  assert.deepEqual(
    path.map((n) => n.name),
    [
      'Ultimate AI Assistant',
      'Quantum-Enhanced Core',
      'Quantum Gate-Based Computing',
      'Quantum Fourier Transform',
    ],
  );

  const botsOnly = searchArchitectureNodes(allNodes, 'quantum', 'bots');
  assert.ok(botsOnly.length >= 2);
  assert.ok(botsOnly.every((n) => n.category === 'bots'));
});

test('filters modules via instant quick tags and ranks prefix matches first', () => {
  const { allNodes } = parseArchitectureTree();
  assert.ok(QUICK_TAG_FILTERS.length >= 6);

  const quantumTagOnly = searchArchitectureNodes(allNodes, '', 'all', ['quantum']);
  assert.ok(quantumTagOnly.length > 15, 'Quantum tag should surface quantum modules');

  const tagCounts = getQuickTagCounts(allNodes, 'all');
  assert.equal(tagCounts.quantum, quantumTagOnly.length);

  const quantumAndNeural = searchArchitectureNodes(allNodes, '', 'all', ['quantum', 'neural']);
  assert.ok(
    quantumAndNeural.length > 0 && quantumAndNeural.length < quantumTagOnly.length,
    'Combining tags should narrow results cleanly',
  );

  const ranked = searchArchitectureNodes(allNodes, 'Quantum Annealing', 'all', ['quantum']);
  assert.equal(ranked[0]?.name, 'Quantum Annealing');
});

test('tokenizes case-insensitive search highlight segments safely', () => {
  assert.deepEqual(tokenizeHighlight('Quantum Fourier Transform', 'fourier'), [
    { text: 'Quantum ', match: false },
    { text: 'Fourier', match: true },
    { text: ' Transform', match: false },
  ]);
  assert.deepEqual(tokenizeHighlight('Neuro-Symbolic AI', ''), [
    { text: 'Neuro-Symbolic AI', match: false },
  ]);
  assert.deepEqual(tokenizeHighlight('A+B (test)', '(test)'), [
    { text: 'A+B ', match: false },
    { text: '(test)', match: true },
  ]);
});

test('parses valid URL route params and falls back safely on unknown values', () => {
  const { root, nodeMap } = parseArchitectureTree();
  const secondPillar = root.children[1];
  const validViews = ['atlas', 'worlds', 'bots', 'statistics', 'blueprint'] as const;

  const parsed = parseRouteParams(
    `?view=statistics&node=${encodeURIComponent(secondPillar.id)}`,
    nodeMap,
    validViews,
    'atlas',
    root.children[0].id,
  );
  assert.equal(parsed.view, 'statistics');
  assert.equal(parsed.nodeId, secondPillar.id);

  const fallback = parseRouteParams(
    '?view=invalid&node=does-not-exist',
    nodeMap,
    validViews,
    'atlas',
    root.children[0].id,
  );
  assert.equal(fallback.view, 'atlas');
  assert.equal(fallback.nodeId, root.children[0].id);
});

test('steps keyboard highlight index with clean wrap-around and empty guards', () => {
  assert.equal(stepHighlightIndex(0, 1, 0), -1);
  assert.equal(stepHighlightIndex(-1, 1, 5), 0);
  assert.equal(stepHighlightIndex(-1, -1, 5), 4);
  assert.equal(stepHighlightIndex(0, 1, 5), 1);
  assert.equal(stepHighlightIndex(4, 1, 5), 0);
  assert.equal(stepHighlightIndex(0, -1, 5), 4);
  assert.equal(stepHighlightIndex(2, -1, 5), 1);
});

test('builds Genie 4 first-person POV world prompts with no music/hum/drone directives', () => {
  const { allNodes, nodeMap } = parseArchitectureTree();
  const cosmicNode = allNodes.find((n) => n.name === 'Exoplanet Biosignature Analysis');
  assert.ok(cosmicNode, 'Should locate Exoplanet Biosignature Analysis node');

  const path = getNodePath(cosmicNode.id, nodeMap);
  const artwork = getArtworkForNode(cosmicNode, nodeMap);
  assert.equal(artwork.id, 'cosmic-array');

  const prompt = buildGenieWorldPrompt(cosmicNode, path, artwork, 'observatory');
  assert.ok(prompt.includes('Continuous first-person'), 'Prompt must specify continuous first-person POV');
  assert.ok(prompt.includes('frame 0'), 'Prompt must anchor motion at frame 0');
  assert.ok(prompt.includes('Exoplanet Biosignature Analysis'));
  assert.ok(!/\b(hum|drone)\b/i.test(prompt), 'Prompt should avoid hum/drone audio directives');
});
