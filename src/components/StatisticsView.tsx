import { ArrowUpRight, Compass, Download, FileCode2, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArchitectureAnalytics } from '../lib/architectureAnalytics';
import { CATEGORY_LABELS, PillarCategory } from '../lib/architectureEngine';
import { ExportFormat } from './ExportSpecDialog';

interface StatisticsViewProps {
  analytics: ArchitectureAnalytics;
  onInspectPillar: (nodeId: string) => void;
  onEnterPillarWorld: (nodeId: string) => void;
  onOpenExport: (format: ExportFormat) => void;
}

type SortKey = 'complexity' | 'index' | 'modules';

export function StatisticsView({
  analytics,
  onInspectPillar,
  onEnterPillarWorld,
  onOpenExport,
}: StatisticsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<PillarCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('complexity');

  const maxDepthBucketCount = useMemo(
    () => Math.max(1, ...analytics.depthDistribution.map((d) => d.count)),
    [analytics.depthDistribution],
  );

  const filteredPillars = useMemo(() => {
    const base =
      selectedCategory === 'all'
        ? analytics.pillarComplexity
        : analytics.pillarComplexity.filter((p) => p.category === selectedCategory);

    return [...base].sort((a, b) => {
      if (sortBy === 'index') return a.pillarIndex - b.pillarIndex;
      if (sortBy === 'modules') return b.nodeCount - a.nodeCount;
      return b.complexityScore - a.complexityScore || b.nodeCount - a.nodeCount;
    });
  }, [analytics.pillarComplexity, selectedCategory, sortBy]);

  const bandCounts = useMemo(() => {
    let high = 0;
    let moderate = 0;
    let focused = 0;
    for (const p of analytics.pillarComplexity) {
      if (p.band === 'High') high += 1;
      else if (p.band === 'Moderate') moderate += 1;
      else focused += 1;
    }
    return { high, moderate, focused };
  }, [analytics.pillarComplexity]);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Direct Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono tabular-nums text-xs text-slate-500">
            Structural Topology Analysis · {analytics.totalModules.toLocaleString()} Indexed Modules
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            Architecture Statistics &amp; Complexity
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Quantitative breakdown of hierarchy depth distribution, domain allocation shares, and
            topology-derived structural complexity scores across all 24 pillars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenExport('markdown')}
            className="h-10 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Export Markdown Spec
          </button>
          <button
            type="button"
            onClick={() => onOpenExport('json')}
            className="h-10 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Export JSON Spec
          </button>
        </div>
      </div>

      {/* Top Structural Complexity KPI Strip */}
      <section
        aria-label="Overall complexity metrics"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
      >
        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Overall Complexity Score</div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-950">
              {analytics.overallComplexityScore}
            </span>
            <span className="font-mono text-xs text-slate-400">/ 100</span>
          </div>
          <div className="font-mono tabular-nums text-xs text-slate-500">
            Mean pillar: {analytics.meanPillarComplexity.toFixed(1)}
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Mean Hierarchy Depth</div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-950">
              {analytics.meanDepth.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-slate-400">levels</span>
          </div>
          <div className="font-mono tabular-nums text-xs text-slate-500">
            Depth range: 1 to {analytics.depthDistribution.length}
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Avg Branching Factor</div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-950">
              {analytics.avgBranchingFactor.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-slate-400">children / branch</span>
          </div>
          <div className="font-mono tabular-nums text-xs text-slate-500">
            {bandCounts.high} High · {bandCounts.moderate} Moderate · {bandCounts.focused} Focused
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-slate-500">Highest Complexity Pillar</div>
          <div className="font-display text-base font-bold text-slate-950 truncate pt-1">
            {analytics.highestComplexityPillar?.name ?? '—'}
          </div>
          <div className="font-mono tabular-nums text-xs text-sky-700 font-medium">
            Score {analytics.highestComplexityPillar?.complexityScore ?? 0} / 100 ·{' '}
            {analytics.highestComplexityPillar?.nodeCount ?? 0} modules
          </div>
        </div>
      </section>

      {/* Two-Column Visual Charts: Depth Distribution & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Panel 1: Node Depth Distribution */}
        <section
          aria-label="Node depth distribution"
          className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
        >
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Node Depth Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Module volume and branching fan-out across each tier of the architecture hierarchy.
            </p>
          </div>

          <div className="space-y-5">
            {analytics.depthDistribution.map((bucket) => {
              const relativeWidth = Math.max(4, Math.round((bucket.count / maxDepthBucketCount) * 100));
              return (
                <div key={bucket.depth} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <div className="font-medium text-slate-900">
                      <span className="font-mono tabular-nums text-slate-400 mr-2">
                        L{bucket.depth}
                      </span>
                      {bucket.label}
                    </div>
                    <div className="font-mono tabular-nums text-slate-600 shrink-0">
                      <span className="font-semibold text-slate-950">{bucket.count}</span>{' '}
                      nodes · {bucket.percentage.toFixed(1)}%
                    </div>
                  </div>

                  <div className="h-3 w-full bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-sky-600 rounded-sm transition-all duration-200"
                      style={{ width: `${relativeWidth}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>
                      {bucket.avgChildren > 0
                        ? `Avg ${bucket.avgChildren.toFixed(1)} direct children per node`
                        : 'Terminal leaf tier'}
                    </span>
                    <span>{bucket.percentage.toFixed(1)}% of total</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Panel 2: Category Breakdown Percentages */}
        <section
          aria-label="Category breakdown percentages"
          className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Category Breakdown Percentages
              </h2>
              <p className="text-xs text-slate-500">
                Share of total modules by architectural domain. Click any row to filter complexity below.
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
              >
                Show All
              </button>
            )}
          </div>

          {/* Stacked proportional domain bar */}
          <div className="space-y-5">
            <div
              aria-label="Proportional category bar"
              className="h-3.5 w-full bg-slate-100 rounded-sm overflow-hidden flex gap-px"
            >
              {analytics.categoryBreakdown.map((item) => (
                <div
                  key={item.category}
                  title={`${item.label}: ${item.percentage.toFixed(1)}% (${item.nodeCount} modules)`}
                  className={`h-full ${item.barColorClass} transition-opacity ${
                    selectedCategory !== 'all' && selectedCategory !== item.category
                      ? 'opacity-25'
                      : 'opacity-100'
                  }`}
                  style={{ width: `${item.percentage}%` }}
                />
              ))}
            </div>

            <div className="divide-y divide-slate-100">
              {analytics.categoryBreakdown.map((item) => {
                const isSelected = selectedCategory === item.category;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() =>
                      setSelectedCategory((prev) =>
                        prev === item.category ? 'all' : item.category,
                      )
                    }
                    className={`w-full py-2.5 px-2 -mx-2 rounded-lg text-left flex items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rounded-xs shrink-0 ${item.swatchClass}`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {item.label}
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-500">
                          {item.pillarCount} pillars · {item.leafCount} leaves
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-semibold text-slate-950">
                        {item.percentage.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-500">{item.nodeCount} modules</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Pillar Complexity Scores Panel */}
      <section
        aria-label="Pillar structural complexity scores"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Pillar Structural Complexity Scores
            </h2>
            <p className="text-xs text-slate-500">
              Weighted composite of subtree volume (45%), hierarchy depth (30%), and average
              branching density (25%).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Sort pillar complexity"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setSortBy('complexity')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sortBy === 'complexity'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Score
              </button>
              <button
                type="button"
                onClick={() => setSortBy('modules')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sortBy === 'modules'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Modules
              </button>
              <button
                type="button"
                onClick={() => setSortBy('index')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sortBy === 'index'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pillar Order
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-5 pr-3 w-12 font-mono">#</th>
                <th className="py-3 px-3 min-w-[220px]">Pillar</th>
                <th className="py-3 px-3 min-w-[130px]">Domain</th>
                <th className="py-3 px-3 text-right font-mono w-20">Modules</th>
                <th className="py-3 px-3 text-right font-mono w-20">Depth</th>
                <th className="py-3 px-3 text-right font-mono w-24">Branching</th>
                <th className="py-3 px-3 min-w-[200px]">Complexity Score</th>
                <th className="py-3 pl-3 pr-5 text-right w-36">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredPillars.map((pillar) => {
                const barTone =
                  pillar.band === 'High'
                    ? 'bg-slate-900'
                    : pillar.band === 'Moderate'
                      ? 'bg-sky-600'
                      : 'bg-slate-400';

                return (
                  <tr key={pillar.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 font-mono tabular-nums text-xs text-slate-400">
                      {String(pillar.pillarIndex).padStart(2, '0')}
                    </td>
                    <td className="py-3.5 px-3 font-display font-semibold text-slate-950">
                      {pillar.name}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {CATEGORY_LABELS[pillar.category]}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-900">
                      {pillar.nodeCount}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      L{pillar.maxDepth}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      {pillar.avgBranching.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-xs overflow-hidden min-w-[90px]">
                          <div
                            className={`h-full rounded-xs ${barTone}`}
                            style={{ width: `${pillar.complexityScore}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold text-slate-950 w-16 text-right shrink-0">
                          {pillar.complexityScore} · {pillar.band}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectPillar(pillar.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md inline-flex items-center gap-1 transition-colors"
                        >
                          Atlas
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEnterPillarWorld(pillar.id)}
                          aria-label={`Enter playable world for ${pillar.name}`}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-md inline-flex items-center gap-1 transition-colors"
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

        {/* Footer action strip */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Need these analytics and the complete 24-pillar specification for offline review?
          </span>
          <button
            type="button"
            onClick={() => onOpenExport('markdown')}
            className="inline-flex items-center gap-1.5 font-semibold text-sky-700 hover:text-sky-900 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Open Specification Exporter
          </button>
        </div>
      </section>
    </main>
  );
}
