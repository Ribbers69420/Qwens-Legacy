import { RAW_ARCHITECTURE_TREE } from '../data/architectureTree';

export type PillarCategory =
  | 'compute'
  | 'cognition'
  | 'interface'
  | 'frontier'
  | 'bots'
  | 'governance';

export type WorldLens = 'walkthrough' | 'laboratory' | 'observatory';

export interface ArchNode {
  id: string;
  name: string;
  description: string;
  searchName: string;
  searchDesc: string;
  parentTrail: string;
  depth: number;
  parentId: string | null;
  pillarId: string | null;
  pillarIndex: number; // 1-based for top-level pillars, 0 for root
  category: PillarCategory;
  children: ArchNode[];
  descendantCount: number;
  leafCount: number;
}

export interface ExpertBotRecord {
  id: string;
  tier: 'enhanced' | 'advanced';
  codename: string;
  subtitle: string;
  description: string;
  capabilities: Array<{ id: string; name: string; description: string }>;
  node: ArchNode;
}

export interface ArchitectureStats {
  totalNodes: number;
  pillarCount: number;
  leafCount: number;
  maxDepth: number;
  enhancedBotCount: number;
  advancedBotCount: number;
}

export interface WorldArtworkPreset {
  id: string;
  title: string;
  pillarName: string;
  imagePath: string;
  environmentAnchor: string;
  foleyCue: string;
  quickSteers: string[];
}

export const WORLD_ARTWORK_PRESETS: WorldArtworkPreset[] = [
  {
    id: 'quantum-core',
    title: 'Quantum Cryostat Corridor',
    pillarName: 'Quantum-Enhanced Core',
    imagePath: '/src/assets/images/world_quantum_core_1797102915303.jpg',
    environmentAnchor:
      'walking steadily down a clean brushed-aluminum walkway flanked by glass enclosures housing suspended gold-plated superconducting dilution refrigerators under crisp skylight daylight',
    foleyCue:
      'clean footsteps clicking across aluminum deck plates, faint mechanical latch clicks, and soft air-conditioning drafts through glass bays',
    quickSteers: [
      'Walk closer to the central cryostat bay and inspect the gold superconducting coils',
      'Turn down the side inspection corridor toward the quantum repeater optical cabinets',
      'Open a maintenance glass viewport to observe the cooled logical qubit arrays',
    ],
  },
  {
    id: 'neuro-symbolic',
    title: 'Neuro-Symbolic Theorem Atrium',
    pillarName: 'Neuro-Symbolic AI Integration',
    imagePath: '/src/assets/images/world_neuro_symbolic_1797102914586.jpg',
    environmentAnchor:
      'walking smoothly across a brushed steel footbridge inside a sunlit minimalist architectural atrium lined with tall translucent frosted glass walls etched with formal logic graphs and concept trees',
    foleyCue:
      'crisp shoe steps across steel and pale limestone floors, subtle glass echoes, and distant quiet footsteps on upper galleries',
    quickSteers: [
      'Cross the glass footbridge toward the illuminated theorem-proving wall panels',
      'Descend to the lower travertine court to inspect the concept-grounding alcoves',
      'Follow the sunlit balcony corridor overlooking the multi-level knowledge lattice',
    ],
  },
  {
    id: 'neuromorphic-lab',
    title: 'Photonic Neuromorphic Gallery',
    pillarName: 'Adaptive Neuromorphic Hardware',
    imagePath: '/src/assets/images/world_neuromorphic_lab_1797102916699.jpg',
    environmentAnchor:
      'advancing along a clean white acoustic laboratory corridor beside floor-to-ceiling glass walls revealing optical tables packed with crystalline photonic waveguides and memristive wafer rigs',
    foleyCue:
      'soft sole footsteps on polished concrete, subtle glass partition reflections, and precise micrometer clicks inside the cleanroom benches',
    quickSteers: [
      'Step through the glass lab doorway toward the photonic waveguide optical table',
      'Move along the bench to examine the 3D-stacked compute-in-memory wafer modules',
      'Continue down the daylight corridor to the spiking neural network test bay',
    ],
  },
  {
    id: 'reality-twins',
    title: 'Digital Twin Spatial Studio',
    pillarName: 'Reality Augmentation',
    imagePath: '/src/assets/images/world_reality_twins_1797102916643.jpg',
    environmentAnchor:
      'walking along a steel mezzanine walkway in a clerestory-lit spatial engineering studio overlooking an expansive dark slate table holding a finely detailed topographical architectural scale model',
    foleyCue:
      'measured footsteps on concrete and steel stairs, rustling architectural drawings, and crisp ambient studio acoustics',
    quickSteers: [
      'Walk around the basalt topography table to inspect the synchronized infrastructure model',
      'Descend the steel walkway toward the spatial computing drafting desks',
      'Look across the lower collaborative studio bay as daylight shifts through clerestory windows',
    ],
  },
  {
    id: 'biological-interface',
    title: 'Biohybrid Research Conservatory',
    pillarName: 'Biological Integration',
    imagePath: '/src/assets/images/world_biological_interface_1797102915714.jpg',
    environmentAnchor:
      'walking down a sunlit pale travertine conservatory corridor framed by stainless steel balustrades, lush structured botanical greenery on one side and clear glass microfluidics research benches on the other',
    foleyCue:
      'gentle footsteps on stone tile, soft rustle of foliage in warm airflow, and subtle glass pipette taps at the research benches',
    quickSteers: [
      'Approach the glass microfluidics benches to inspect the bioelectronic culture arrays',
      'Walk deeper into the sunlit botanical conservatory corridor past the glass atrium',
      'Pause at the stainless railing overlooking the lower biohybrid garden terrace',
    ],
  },
  {
    id: 'cosmic-array',
    title: 'High-Altitude Radio Telescope Terrace',
    pillarName: 'Cosmic Intelligence',
    imagePath: '/src/assets/images/world_cosmic_array_1797102916101.jpg',
    environmentAnchor:
      'walking forward along a weathered concrete high-altitude observatory terrace at crisp blue-hour twilight overlooking a vast desert valley of matte white parabolic radio telescopes beneath a clear starry sky',
    foleyCue:
      'gravel-dusted concrete footsteps, dry high-altitude desert breeze across metal railings, and faint distant mechanical dish slewing',
    quickSteers: [
      'Walk along the concrete parapet toward the overlook facing the main telescope array',
      'Watch the parabolic dishes slowly pivot in unison toward the twilight horizon',
      'Follow the path lamps down the terrace steps toward the astronomical control dome',
    ],
  },
];

const PILLAR_CATEGORY_MAP: Record<string, PillarCategory> = {
  'Quantum-Enhanced Core': 'compute',
  'Adaptive Neuromorphic Hardware': 'compute',
  'Core Language Model': 'compute',
  'Memory and Knowledge Systems': 'compute',
  'Neuro-Symbolic AI Integration': 'cognition',
  'Advanced Cognitive Architecture': 'cognition',
  'Temporal Intelligence': 'cognition',
  'Autonomous Knowledge Synthesis': 'cognition',
  'Extreme Adaptability': 'cognition',
  'Multimodal Super-Intelligence': 'interface',
  'Hyper-Personalization': 'interface',
  'Reality Augmentation': 'interface',
  'Biological Integration': 'interface',
  'Universal Language Model': 'interface',
  'Collective Intelligence Interfacing': 'interface',
  'Tool and Agent Orchestration': 'interface',
  'Singularity Preparation': 'frontier',
  'Cosmic Intelligence': 'frontier',
  'Creativity and Invention Engine': 'frontier',
  'Enhanced Expert Bots': 'bots',
  'Advanced Expert Bots': 'bots',
  'Ethical Superintelligence': 'governance',
  'Governance and Compliance': 'governance',
  'Resilience and Reliability': 'governance',
};

const PILLAR_ARTWORK_ID_MAP: Record<string, string> = {
  'Quantum-Enhanced Core': 'quantum-core',
  'Core Language Model': 'quantum-core',
  'Memory and Knowledge Systems': 'quantum-core',
  'Resilience and Reliability': 'quantum-core',
  'Neuro-Symbolic AI Integration': 'neuro-symbolic',
  'Advanced Cognitive Architecture': 'neuro-symbolic',
  'Ethical Superintelligence': 'neuro-symbolic',
  'Governance and Compliance': 'neuro-symbolic',
  'Universal Language Model': 'neuro-symbolic',
  'Adaptive Neuromorphic Hardware': 'neuromorphic-lab',
  'Autonomous Knowledge Synthesis': 'neuromorphic-lab',
  'Extreme Adaptability': 'neuromorphic-lab',
  'Tool and Agent Orchestration': 'neuromorphic-lab',
  'Enhanced Expert Bots': 'neuromorphic-lab',
  'Reality Augmentation': 'reality-twins',
  'Multimodal Super-Intelligence': 'reality-twins',
  'Hyper-Personalization': 'reality-twins',
  'Collective Intelligence Interfacing': 'reality-twins',
  'Creativity and Invention Engine': 'reality-twins',
  'Biological Integration': 'biological-interface',
  'Cosmic Intelligence': 'cosmic-array',
  'Singularity Preparation': 'cosmic-array',
  'Temporal Intelligence': 'cosmic-array',
  'Advanced Expert Bots': 'cosmic-array',
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function splitNameAndDescription(line: string): { name: string; description: string } {
  const sepIndex = line.indexOf(' — ');
  if (sepIndex === -1) {
    return { name: line.trim(), description: '' };
  }
  return {
    name: line.slice(0, sepIndex).trim(),
    description: line.slice(sepIndex + 3).trim(),
  };
}

function computeSubtreeCounts(node: ArchNode): { descendants: number; leaves: number } {
  if (node.children.length === 0) {
    node.descendantCount = 0;
    node.leafCount = 1;
    return { descendants: 0, leaves: 1 };
  }
  let totalDescendants = 0;
  let totalLeaves = 0;
  for (const child of node.children) {
    const counts = computeSubtreeCounts(child);
    totalDescendants += 1 + counts.descendants;
    totalLeaves += counts.leaves;
  }
  node.descendantCount = totalDescendants;
  node.leafCount = totalLeaves;
  return { descendants: totalDescendants, leaves: totalLeaves };
}

export function parseArchitectureTree(rawText: string = RAW_ARCHITECTURE_TREE): {
  root: ArchNode;
  nodeMap: Map<string, ArchNode>;
  allNodes: ArchNode[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    throw new Error('Architecture tree text is empty.');
  }

  const rootParts = splitNameAndDescription(lines[0]);
  const root: ArchNode = {
    id: 'root',
    name: rootParts.name,
    description: rootParts.description,
    searchName: rootParts.name.toLowerCase(),
    searchDesc: rootParts.description.toLowerCase(),
    parentTrail: '',
    depth: 0,
    parentId: null,
    pillarId: null,
    pillarIndex: 0,
    category: 'compute',
    children: [],
    descendantCount: 0,
    leafCount: 0,
  };

  const nodeMap = new Map<string, ArchNode>([[root.id, root]]);
  const allNodes: ArchNode[] = [root];
  const stack: ArchNode[] = [root];
  const usedIds = new Set<string>(['root']);
  let pillarCounter = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const branchMatch = line.match(/^([│ ]*)(├── |└── )(.*)$/);
    if (!branchMatch) {
      continue;
    }

    const prefix = branchMatch[1];
    const depth = Math.floor(prefix.length / 4) + 1;
    const content = branchMatch[3];
    const { name, description } = splitNameAndDescription(content);

    while (stack.length > depth) {
      stack.pop();
    }
    const parent = stack[stack.length - 1] ?? root;

    let pillarId = parent.pillarId;
    let pillarIndex = parent.pillarIndex;
    let category: PillarCategory = parent.category;

    if (depth === 1) {
      pillarCounter += 1;
      pillarIndex = pillarCounter;
      category = PILLAR_CATEGORY_MAP[name] ?? 'compute';
    }

    const baseId =
      depth === 1 ? `p${pillarIndex}-${slugify(name)}` : `${parent.id}__${slugify(name)}`;
    let uniqueId = baseId;
    let collision = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId}-${collision++}`;
    }
    usedIds.add(uniqueId);

    if (depth === 1) {
      pillarId = uniqueId;
    }

    const parentTrail =
      depth <= 1
        ? ''
        : parent.parentTrail
          ? `${parent.parentTrail} / ${parent.name}`
          : parent.name;

    const node: ArchNode = {
      id: uniqueId,
      name,
      description,
      searchName: name.toLowerCase(),
      searchDesc: description.toLowerCase(),
      parentTrail,
      depth,
      parentId: parent.id,
      pillarId,
      pillarIndex,
      category,
      children: [],
      descendantCount: 0,
      leafCount: 0,
    };

    parent.children.push(node);
    nodeMap.set(node.id, node);
    allNodes.push(node);
    stack.push(node);
  }

  computeSubtreeCounts(root);
  return { root, nodeMap, allNodes };
}

export function getNodePath(nodeId: string, nodeMap: Map<string, ArchNode>): ArchNode[] {
  const path: ArchNode[] = [];
  let current = nodeMap.get(nodeId) ?? null;
  while (current) {
    path.unshift(current);
    current = current.parentId ? nodeMap.get(current.parentId) ?? null : null;
  }
  return path;
}

export interface QuickTagFilter {
  id: string;
  label: string;
  keywords: string[];
}

export const QUICK_TAG_FILTERS: QuickTagFilter[] = [
  {
    id: 'quantum',
    label: 'Quantum',
    keywords: ['quantum', 'qubit', 'annealing', 'topological', 'entanglement'],
  },
  {
    id: 'neural',
    label: 'Neural',
    keywords: ['neural', 'neuromorphic', 'spiking', 'synaptic', 'brain', 'bci'],
  },
  {
    id: 'safety',
    label: 'Safety',
    keywords: ['safety', 'ethics', 'alignment', 'cryptograph', 'privacy', 'governance', 'security'],
  },
  {
    id: 'memory',
    label: 'Memory',
    keywords: ['memory', 'episodic', 'knowledge', 'retrieval', 'consolidation'],
  },
  {
    id: 'causal',
    label: 'Causal',
    keywords: ['causal', 'reasoning', 'logic', 'symbolic', 'inference', 'counterfactual'],
  },
  {
    id: 'holographic',
    label: 'Holographic',
    keywords: ['holographic', 'photonic', 'spatial', 'twin', 'simulation'],
  },
  {
    id: 'cosmic',
    label: 'Cosmic',
    keywords: ['cosmic', 'exoplanet', 'astrophys', 'space', 'orbital', 'interstellar'],
  },
  {
    id: 'swarm',
    label: 'Swarm',
    keywords: ['swarm', 'multi-agent', 'collective', 'bot', 'federated', 'agent'],
  },
];

const QUICK_TAG_MAP = new Map<string, QuickTagFilter>(
  QUICK_TAG_FILTERS.map((tag) => [tag.id, tag]),
);

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function tokenizeHighlight(text: string, query: string): HighlightSegment[] {
  const trimmed = query.trim();
  if (!trimmed || !text) {
    return [{ text, match: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const segments: HighlightSegment[] = [];
  let cursor = 0;
  let matchIdx = lowerText.indexOf(lowerQuery, cursor);

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      segments.push({ text: text.slice(cursor, matchIdx), match: false });
    }
    segments.push({
      text: text.slice(matchIdx, matchIdx + lowerQuery.length),
      match: true,
    });
    cursor = matchIdx + lowerQuery.length;
    matchIdx = lowerText.indexOf(lowerQuery, cursor);
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }

  return segments.length > 0 ? segments : [{ text, match: false }];
}

export function getQuickTagCounts(
  allNodes: ArchNode[],
  categoryFilter: PillarCategory | 'all' = 'all',
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const tag of QUICK_TAG_FILTERS) {
    counts[tag.id] = 0;
  }

  for (const node of allNodes) {
    if (node.depth === 0) continue;
    if (categoryFilter !== 'all' && node.category !== categoryFilter) continue;

    for (const tag of QUICK_TAG_FILTERS) {
      if (
        tag.keywords.some(
          (kw) => node.searchName.includes(kw) || node.searchDesc.includes(kw),
        )
      ) {
        counts[tag.id] += 1;
      }
    }
  }

  return counts;
}

export function stepHighlightIndex(
  currentIndex: number,
  delta: 1 | -1,
  total: number,
): number {
  if (total <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= total) {
    return delta > 0 ? 0 : total - 1;
  }
  return (currentIndex + delta + total) % total;
}

export function searchArchitectureNodes(
  allNodes: ArchNode[],
  query: string,
  categoryFilter: PillarCategory | 'all' = 'all',
  activeTagIds: string[] = [],
): ArchNode[] {
  const normalized = query.trim().toLowerCase();
  const activeTags = activeTagIds
    .map((id) => QUICK_TAG_MAP.get(id))
    .filter((tag): tag is QuickTagFilter => Boolean(tag));

  const matches = allNodes.filter((node) => {
    if (node.depth === 0) return false;
    if (categoryFilter !== 'all' && node.category !== categoryFilter) {
      return false;
    }

    if (activeTags.length > 0) {
      const matchesAllTags = activeTags.every((tag) =>
        tag.keywords.some(
          (kw) => node.searchName.includes(kw) || node.searchDesc.includes(kw),
        ),
      );
      if (!matchesAllTags) return false;
    }

    if (!normalized) return true;
    return node.searchName.includes(normalized) || node.searchDesc.includes(normalized);
  });

  if (!normalized) {
    return matches;
  }

  const getRank = (node: ArchNode): number => {
    if (node.searchName === normalized) return 0;
    if (node.searchName.startsWith(normalized)) return 1;
    if (node.searchName.includes(normalized)) return 2;
    return 3;
  };

  return [...matches].sort((a, b) => getRank(a) - getRank(b));
}

export function parseRouteParams(
  search: string,
  nodeMap: Map<string, ArchNode>,
  validViews: readonly string[],
  defaultView: string,
  defaultNodeId: string,
): { view: string; nodeId: string } {
  const params = new URLSearchParams(search);
  const rawView = params.get('view');
  const rawNode = params.get('node');

  const view = rawView && validViews.includes(rawView) ? rawView : defaultView;
  const nodeId = rawNode && nodeMap.has(rawNode) ? rawNode : defaultNodeId;
  return { view, nodeId };
}

export function extractExpertBots(root: ArchNode): ExpertBotRecord[] {
  const bots: ExpertBotRecord[] = [];
  const tiers: Array<{ pillarName: string; tier: 'enhanced' | 'advanced' }> = [
    { pillarName: 'Enhanced Expert Bots', tier: 'enhanced' },
    { pillarName: 'Advanced Expert Bots', tier: 'advanced' },
  ];

  for (const { pillarName, tier } of tiers) {
    const pillar = root.children.find((c) => c.name === pillarName);
    if (!pillar) continue;
    for (const botNode of pillar.children) {
      const spaceIdx = botNode.name.indexOf(' ');
      const codename = spaceIdx === -1 ? botNode.name : botNode.name.slice(0, spaceIdx);
      const subtitle = spaceIdx === -1 ? '' : botNode.name.slice(spaceIdx + 1).trim();
      bots.push({
        id: botNode.id,
        tier,
        codename,
        subtitle,
        description: botNode.description,
        capabilities: botNode.children.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
        })),
        node: botNode,
      });
    }
  }

  return bots;
}

export function getArchitectureStats(root: ArchNode, allNodes: ArchNode[]): ArchitectureStats {
  let maxDepth = 0;
  for (const n of allNodes) {
    if (n.depth > maxDepth) maxDepth = n.depth;
  }
  const bots = extractExpertBots(root);
  return {
    totalNodes: allNodes.length - 1, // exclude root wrapper
    pillarCount: root.children.length,
    leafCount: root.leafCount,
    maxDepth,
    enhancedBotCount: bots.filter((b) => b.tier === 'enhanced').length,
    advancedBotCount: bots.filter((b) => b.tier === 'advanced').length,
  };
}

export function getArtworkForNode(
  node: ArchNode,
  nodeMap: Map<string, ArchNode>,
): WorldArtworkPreset {
  const pillar = node.pillarId ? nodeMap.get(node.pillarId) : node.children[0];
  const presetId = pillar ? PILLAR_ARTWORK_ID_MAP[pillar.name] ?? 'quantum-core' : 'quantum-core';
  return (
    WORLD_ARTWORK_PRESETS.find((p) => p.id === presetId) ?? WORLD_ARTWORK_PRESETS[0]
  );
}

export function buildGenieWorldPrompt(
  node: ArchNode,
  path: ArchNode[],
  artwork: WorldArtworkPreset,
  lens: WorldLens = 'walkthrough',
): string {
  const pillarName = path[1]?.name ?? 'Ultimate AI Assistant';
  const subCapabilities = node.children
    .slice(0, 4)
    .map((c) => c.name)
    .join(', ');

  const lensMotion: Record<WorldLens, string> = {
    walkthrough:
      'Continuous first-person walking POV moving smoothly forward along a clear open walkway from frame 0 with no camera cuts',
    laboratory:
      'Continuous first-person close inspection POV gliding smoothly past physical research benches and transparent architectural test chambers from frame 0 with no camera cuts',
    observatory:
      'Continuous first-person elevated gallery POV stepping forward along a panoramic observation terrace with sweeping depth of field from frame 0 with no camera cuts',
  };

  const pillarContext =
    node.depth > 1 && pillarName !== node.name ? ` (${pillarName})` : '';

  const focusDetail =
    node.depth === 0
      ? `Representing the unified Ultimate AI Assistant campus connecting all 24 subsystems.`
      : `Dedicated architectural wing for ${node.name}${pillarContext}: ${node.description}${
          subCapabilities ? `. Adjacent bays visibly showcase ${subCapabilities}` : ''
        }.`;

  return `${lensMotion[lens]}, ${artwork.environmentAnchor}. ${focusDetail} Crisp natural architectural lighting, high-detail physical materials (brushed aluminum, glass, stone, copper), stable horizon, realistic parallax motion. Natural physical Foley only: ${artwork.foleyCue}. No background music or electronic soundtrack.`;
}

export const CATEGORY_LABELS: Record<PillarCategory | 'all', string> = {
  all: 'All Domains',
  compute: 'Compute & Memory',
  cognition: 'Cognition & Logic',
  interface: 'Multimodal & Bio',
  frontier: 'Frontier & Cosmic',
  bots: 'Expert Bots',
  governance: 'Ethics & Safety',
};
