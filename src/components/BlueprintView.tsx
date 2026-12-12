import { ArrowUpRight, Compass, FileCode2, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArchitectureAnalytics } from '../lib/architectureAnalytics';
import {
  ArchNode,
  ArchitectureStats,
  CATEGORY_LABELS,
  PillarCategory,
} from '../lib/architectureEngine';
import { ExportFormat } from './ExportSpecDialog';

interface BlueprintViewProps {
  root: ArchNode;
  stats: ArchitectureStats;
  analytics: ArchitectureAnalytics;
  onInspectPillar: (nodeId: string) => void;
  onEnterPillarWorld: (nodeId: string) => void;
  onOpenExport: (format: ExportFormat) => void;
  onOpenStatistics: () => void;
}

const CATEGORIES: Array<PillarCategory | 'all'> = [
  'all',
  'compute',
  'cognition',
  'interface',
  'frontier',
  'bots',
  'governance',
];

export function BlueprintView({
  root,
  stats,
  analytics,
  onInspectPillar,
  onEnterPillarWorld,
  onOpenExport,
  onOpenStatistics,
}: BlueprintViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<PillarCategory | 'all'>('all');

  const complexityById = useMemo(
    () => new Map(analytics.pillarComplexity.map((item) => [item.id, item])),
    [analytics.pillarComplexity],
  );

  const visiblePillars = useMemo(() => {
    if (categoryFilter === 'all') return root.children;
    return root.children.filter((p) => p.category === categoryFilter);
  }, [root.children, categoryFilter]);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-xs text-slate-500">
            Unified Systems Specification · Complete Hierarchy Index
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            Architecture Blueprint Matrix
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Structural breakdown of all 24 top-level pillars spanning quantum computing,
            neuro-symbolic reasoning, cognitive modeling, neuromorphic substrates, expert bots,
            governance, and cosmic intelligence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenStatistics}
            className="h-10 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            View Statistics
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenExport('markdown')}
            className="h-10 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Export Markdown
          </button>
          <button
            type="button"
            onClick={() => onOpenExport('json')}
            className="h-10 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Exact Structural Metrics Strip */}
      <section
        aria-label="Architecture summary counts"
        className="grid grid-cols-2 md:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200"
      >
        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Top-Level Pillars</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-950">
            {stats.pillarCount}
          </div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Total Architecture Modules</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-950">
            {stats.totalNodes}
          </div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Leaf Capabilities</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-950">
            {stats.leafCount}
          </div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Specialist Expert Bots</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-950">
            {stats.enhancedBotCount + stats.advancedBotCount}
          </div>
        </div>
      </section>

      {/* Domain filter segmented bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter blueprint pillars by domain"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <span className="font-mono tabular-nums text-xs text-slate-500">
          Showing {visiblePillars.length} of {root.children.length} pillars
        </span>
      </div>

      {/* Precision Data Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3.5 pl-5 pr-3 w-14 font-mono">#</th>
                <th className="py-3.5 px-3 min-w-[240px]">Architectural Pillar</th>
                <th className="py-3.5 px-3 min-w-[140px]">Domain</th>
                <th className="py-3.5 px-3 min-w-[280px]">Primary Subsystems</th>
                <th className="py-3.5 px-3 text-right font-mono w-24">Modules</th>
                <th className="py-3.5 px-3 text-right font-mono w-24">Leaves</th>
                <th className="py-3.5 px-3 text-right font-mono w-28">Complexity</th>
                <th className="py-3.5 pl-3 pr-5 text-right w-44">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {visiblePillars.map((pillar) => {
                const complexity = complexityById.get(pillar.id);
                return (
                <tr key={pillar.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 pl-5 pr-3 font-mono tabular-nums text-xs text-slate-400 align-top">
                    {String(pillar.pillarIndex).padStart(2, '0')}
                  </td>
                  <td className="py-4 px-3 align-top space-y-1">
                    <div className="font-display font-semibold text-slate-950">{pillar.name}</div>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-md">
                      {pillar.description}
                    </p>
                  </td>
                  <td className="py-4 px-3 text-xs text-slate-600 align-top whitespace-nowrap">
                    {CATEGORY_LABELS[pillar.category]}
                  </td>
                  <td className="py-4 px-3 text-xs text-slate-600 align-top leading-relaxed">
                    {pillar.children
                      .slice(0, 4)
                      .map((c) => c.name)
                      .join(' · ')}
                    {pillar.children.length > 4
                      ? ` · +${pillar.children.length - 4} more`
                      : ''}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums text-xs font-medium text-slate-900 align-top">
                    {pillar.descendantCount}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums text-xs text-slate-600 align-top">
                    {pillar.leafCount}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 align-top whitespace-nowrap">
                    {complexity ? `${complexity.complexityScore} / 100` : '—'}
                  </td>
                  <td className="py-4 pl-3 pr-5 text-right align-top whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectPillar(pillar.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md inline-flex items-center gap-1 transition-colors"
                      >
                        Atlas
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterPillarWorld(pillar.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-md inline-flex items-center gap-1 transition-colors"
                      >
                        <Compass className="w-3 h-3" />
                        World
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
