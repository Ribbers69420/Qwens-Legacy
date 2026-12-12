import { ArrowUpRight, Compass } from 'lucide-react';
import { useMemo, useRef } from 'react';
import {
  ArchNode,
  WORLD_ARTWORK_PRESETS,
  getArtworkForNode,
  getNodePath,
} from '../lib/architectureEngine';
import { GenieWorldStage } from './GenieWorldStage';

interface PlayableWorldsViewProps {
  root: ArchNode;
  nodeMap: Map<string, ArchNode>;
  selectedId: string;
  onSelectNode: (nodeId: string) => void;
  onOpenInAtlas: (nodeId: string) => void;
}

export function PlayableWorldsView({
  root,
  nodeMap,
  selectedId,
  onSelectNode,
  onOpenInAtlas,
}: PlayableWorldsViewProps) {
  const stageTopRef = useRef<HTMLDivElement | null>(null);

  const activeNode = nodeMap.get(selectedId) ?? root.children[0] ?? root;
  const path = useMemo(() => getNodePath(activeNode.id, nodeMap), [activeNode.id, nodeMap]);
  const activeArtwork = useMemo(
    () => getArtworkForNode(activeNode, nodeMap),
    [activeNode, nodeMap],
  );

  const handleSelectPresetPillar = (pillarName: string) => {
    const match = root.children.find((p) => p.name === pillarName);
    if (match) {
      onSelectNode(match.id);
      stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Header & Pillar selector */}
      <div
        ref={stageTopRef}
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-6"
      >
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-xs text-slate-500">
            Genie 4 Live Interactions · Real-Time Spatial Exploration
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            Playable Architecture Worlds
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Explore any subsystem or expert bot as a continuous first-person Genie 4 environment.
            Choose a flagship wing below or target any of the 24 architectural pillars directly.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <div className="space-y-1">
            <label
              htmlFor="world-pillar-select"
              className="block text-xs font-medium text-slate-600"
            >
              Target Pillar or Active Module
            </label>
            <select
              id="world-pillar-select"
              value={activeNode.pillarId ?? root.children[0]?.id ?? ''}
              onChange={(e) => onSelectNode(e.target.value)}
              className="h-10 px-3 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              {root.children.map((pillar) => (
                <option key={pillar.id} value={pillar.id}>
                  {String(pillar.pillarIndex).padStart(2, '0')}. {pillar.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenInAtlas(activeNode.id)}
            className="h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            Inspect in Atlas
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Genie 4 Playable World Chamber */}
      <GenieWorldStage node={activeNode} path={path} artwork={activeArtwork} />

      {/* 6 Flagship Architectural Environments */}
      <section aria-label="Flagship architectural environments" className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-950">
            Flagship Architectural Environments
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            6 curated 16:9 seed environments
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WORLD_ARTWORK_PRESETS.map((preset) => {
            const matchingPillar = root.children.find((p) => p.name === preset.pillarName);
            const isSelected = activeArtwork.id === preset.id;
            return (
              <article
                key={preset.id}
                className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-sky-500' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="relative aspect-video bg-slate-900 overflow-hidden">
                    <img
                      src={preset.imagePath}
                      alt={`${preset.title} — ${preset.pillarName}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="font-mono text-xs text-slate-500">
                      {matchingPillar
                        ? `Pillar ${String(matchingPillar.pillarIndex).padStart(2, '0')} · ${matchingPillar.leafCount} capabilities`
                        : preset.pillarName}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-950">
                      {preset.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {matchingPillar?.description ?? preset.environmentAnchor}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectPresetPillar(preset.pillarName)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-white hover:bg-sky-700'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {isSelected ? 'Loaded in Stage' : 'Load Environment'}
                  </button>

                  {matchingPillar && (
                    <button
                      type="button"
                      onClick={() => onOpenInAtlas(matchingPillar.id)}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-950 transition-colors whitespace-nowrap"
                    >
                      View Tree
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
