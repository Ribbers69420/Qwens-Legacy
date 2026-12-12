import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronRight,
  Download,
  Layers,
  PanelLeft,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ArchNode,
  CATEGORY_LABELS,
  PillarCategory,
  getArtworkForNode,
  getNodePath,
} from '../lib/architectureEngine';
import { ArchitectureSidebar } from './ArchitectureSidebar';
import type { ExportFormat } from './ExportSpecDialog';
import { GenieWorldStage } from './GenieWorldStage';

interface AtlasWorkspaceProps {
  root: ArchNode;
  allNodes: ArchNode[];
  nodeMap: Map<string, ArchNode>;
  selectedId: string;
  expandedIds: Set<string>;
  searchQuery: string;
  selectedTags: string[];
  categoryFilter: PillarCategory | 'all';
  showBookmarksOnly: boolean;
  bookmarkedIds: Set<string>;
  onSelectNode: (nodeId: string) => void;
  onToggleExpand: (nodeId: string) => void;
  onExpandAllPillars: () => void;
  onCollapseAll: () => void;
  onSearchChange: (query: string) => void;
  onToggleTag: (tagId: string) => void;
  onClearTags: () => void;
  onCategoryChange: (category: PillarCategory | 'all') => void;
  onToggleBookmarksOnly: () => void;
  onToggleBookmark: (nodeId: string) => void;
  onOpenExport: (format: ExportFormat) => void;
}

export function AtlasWorkspace({
  root,
  allNodes,
  nodeMap,
  selectedId,
  expandedIds,
  searchQuery,
  selectedTags,
  categoryFilter,
  showBookmarksOnly,
  bookmarkedIds,
  onSelectNode,
  onToggleExpand,
  onExpandAllPillars,
  onCollapseAll,
  onSearchChange,
  onToggleTag,
  onClearTags,
  onCategoryChange,
  onToggleBookmarksOnly,
  onToggleBookmark,
  onOpenExport,
}: AtlasWorkspaceProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const selectedNode = nodeMap.get(selectedId) ?? root.children[0] ?? root;
  const path = useMemo(() => getNodePath(selectedNode.id, nodeMap), [selectedNode.id, nodeMap]);
  const artwork = useMemo(() => getArtworkForNode(selectedNode, nodeMap), [selectedNode, nodeMap]);
  const isBookmarked = bookmarkedIds.has(selectedNode.id);

  const { prevPillar, nextPillar } = useMemo(() => {
    const currentIdx = root.children.findIndex((p) => p.id === selectedNode.pillarId);
    if (currentIdx === -1) {
      return { prevPillar: null, nextPillar: root.children[0] ?? null };
    }
    return {
      prevPillar: currentIdx > 0 ? root.children[currentIdx - 1] : null,
      nextPillar:
        currentIdx < root.children.length - 1 ? root.children[currentIdx + 1] : null,
    };
  }, [root.children, selectedNode.pillarId]);

  const handleSelectAndCloseMobile = (nodeId: string) => {
    onSelectNode(nodeId);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto flex min-h-[calc(100vh-3.5rem)]">
      {/* Desktop fixed left hierarchy column */}
      <div className="hidden lg:block w-[340px] shrink-0 sticky top-14 h-[calc(100vh-3.5rem)]">
        <ArchitectureSidebar
          root={root}
          allNodes={allNodes}
          nodeMap={nodeMap}
          selectedId={selectedNode.id}
          expandedIds={expandedIds}
          searchQuery={searchQuery}
          selectedTags={selectedTags}
          categoryFilter={categoryFilter}
          showBookmarksOnly={showBookmarksOnly}
          bookmarkedIds={bookmarkedIds}
          onSelectNode={onSelectNode}
          onToggleExpand={onToggleExpand}
          onExpandAllPillars={onExpandAllPillars}
          onCollapseAll={onCollapseAll}
          onSearchChange={onSearchChange}
          onToggleTag={onToggleTag}
          onClearTags={onClearTags}
          onCategoryChange={onCategoryChange}
          onToggleBookmarksOnly={onToggleBookmarksOnly}
        />
      </div>

      {/* Mobile hierarchy slide-over drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-[86vw] max-w-[340px] h-full bg-white shadow-xl">
            <ArchitectureSidebar
              root={root}
              allNodes={allNodes}
              nodeMap={nodeMap}
              selectedId={selectedNode.id}
              expandedIds={expandedIds}
              searchQuery={searchQuery}
              selectedTags={selectedTags}
              categoryFilter={categoryFilter}
              showBookmarksOnly={showBookmarksOnly}
              bookmarkedIds={bookmarkedIds}
              onSelectNode={handleSelectAndCloseMobile}
              onToggleExpand={onToggleExpand}
              onExpandAllPillars={onExpandAllPillars}
              onCollapseAll={onCollapseAll}
              onSearchChange={onSearchChange}
              onToggleTag={onToggleTag}
              onClearTags={onClearTags}
              onCategoryChange={onCategoryChange}
              onToggleBookmarksOnly={onToggleBookmarksOnly}
            />
          </div>
        </div>
      )}

      {/* Main Content Stage */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 py-6 sm:py-8 space-y-8">
        {/* Mobile explorer trigger + Breadcrumb trail */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shrink-0"
            >
              <PanelLeft className="w-3.5 h-3.5" />
              Browse Tree
            </button>

            <nav aria-label="Architecture breadcrumb" className="min-w-0">
              <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
                {path.map((crumb, idx) => {
                  const isLast = idx === path.length - 1;
                  return (
                    <li key={crumb.id} className="inline-flex items-center gap-1 min-w-0">
                      {idx > 0 && (
                        <ChevronRight
                          aria-hidden="true"
                          className="w-3.5 h-3.5 text-slate-300 shrink-0"
                        />
                      )}
                      {isLast ? (
                        <span className="font-medium text-slate-900 truncate max-w-[240px]">
                          {crumb.name}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectNode(crumb.id)}
                          className="hover:text-sky-700 transition-colors truncate max-w-[180px]"
                        >
                          {crumb.name}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenExport('markdown')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <Download className="w-3.5 h-3.5" />
              Export Spec
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(selectedNode.id)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                isBookmarked
                  ? 'bg-sky-50 border-sky-200 text-sky-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-sky-600 text-sky-600' : ''}`}
              />
              {isBookmarked ? 'Saved' : 'Save Module'}
            </button>
          </div>
        </div>

        {/* Selected Node Dossier Header */}
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            {selectedNode.depth > 0 ? (
              <span>Pillar {String(selectedNode.pillarIndex).padStart(2, '0')}</span>
            ) : (
              <span>Root Architecture</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[selectedNode.category]}</span>
            <span aria-hidden="true">·</span>
            <span>Depth {selectedNode.depth}</span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedNode.children.length > 0
                ? `${selectedNode.descendantCount} sub-modules (${selectedNode.leafCount} capabilities)`
                : 'Leaf capability'}
            </span>
          </div>

          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            {selectedNode.name}
          </h1>

          <p className="text-base text-slate-600 leading-relaxed">
            {selectedNode.description}
          </p>
        </div>

        {/* Integrated Genie 4 Playable World Chamber */}
        <GenieWorldStage
          node={selectedNode}
          path={path}
          artwork={artwork}
          compact
        />

        {/* Direct Child Subsystems / Capabilities Grid */}
        {selectedNode.children.length > 0 ? (
          <section aria-label="Direct subsystems" className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-950">
                {selectedNode.depth === 0
                  ? 'Architectural Pillars'
                  : 'Direct Subsystems & Capabilities'}
              </h2>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                {selectedNode.children.length} direct{' '}
                {selectedNode.children.length === 1 ? 'module' : 'modules'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedNode.children.map((child, index) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectNode(child.id)}
                  className="group text-left p-5 bg-white border border-slate-200 hover:border-sky-400 rounded-xl transition-colors flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-sky-600"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-display text-sm font-semibold text-slate-950 group-hover:text-sky-800 transition-colors">
                        {selectedNode.depth === 0 && (
                          <span className="font-mono tabular-nums text-xs text-slate-400 mr-2">
                            {String(index + 1).padStart(2, '0')}.
                          </span>
                        )}
                        {child.name}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-sky-600 shrink-0 transition-colors mt-0.5" />
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {child.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500 font-mono tabular-nums">
                    <span>
                      {child.children.length > 0
                        ? `${child.children.length} branches · ${child.leafCount} leaves`
                        : 'Terminal capability'}
                    </span>
                    <span className="text-sky-700 font-sans font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      Inspect
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section
            aria-label="Sibling capabilities"
            className="p-5 bg-white border border-slate-200 rounded-xl space-y-3"
          >
            <div className="flex items-center gap-2 text-slate-900">
              <Layers className="w-4 h-4 text-sky-600" />
              <h2 className="font-display text-sm font-semibold">
                Parent Subsystem Context
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              This is a foundational leaf capability inside{' '}
              <span className="font-semibold text-slate-900">
                {path[path.length - 2]?.name ?? 'Ultimate AI Assistant'}
              </span>
              . You can step directly into its simulated workspace above or navigate back up the
              hierarchy to explore sibling modules.
            </p>
            {path.length >= 2 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {path[path.length - 2].children.map((sibling) => (
                  <button
                    key={sibling.id}
                    type="button"
                    onClick={() => onSelectNode(sibling.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      sibling.id === selectedNode.id
                        ? 'bg-sky-50 border-sky-300 text-sky-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    {sibling.name}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Sequential Pillar Navigation */}
        {(prevPillar || nextPillar) && (
          <nav
            aria-label="Adjacent architectural pillars"
            className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
          >
            {prevPillar ? (
              <button
                type="button"
                onClick={() => {
                  onSelectNode(prevPillar.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex items-center gap-3 px-4 py-3 bg-white border border-slate-200 hover:border-sky-400 rounded-xl text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 transition-colors" />
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-slate-500">
                    Previous · Pillar {String(prevPillar.pillarIndex).padStart(2, '0')}
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 group-hover:text-sky-800 truncate">
                    {prevPillar.name}
                  </div>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextPillar && (
              <button
                type="button"
                onClick={() => {
                  onSelectNode(nextPillar.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex items-center justify-between sm:justify-end gap-3 px-4 py-3 bg-white border border-slate-200 hover:border-sky-400 rounded-xl text-left sm:text-right transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-slate-500">
                    Next · Pillar {String(nextPillar.pillarIndex).padStart(2, '0')}
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 group-hover:text-sky-800 truncate">
                    {nextPillar.name}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 transition-colors" />
              </button>
            )}
          </nav>
        )}
      </main>
    </div>
  );
}
