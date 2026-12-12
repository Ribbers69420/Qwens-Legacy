import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AtlasWorkspace } from './components/AtlasWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { ExportFormat } from './components/ExportSpecDialog';
import { AppView, TopBar } from './components/TopBar';
import { computeArchitectureAnalytics } from './lib/architectureAnalytics';
import {
  PillarCategory,
  extractExpertBots,
  getArchitectureStats,
  getNodePath,
  parseArchitectureTree,
  parseRouteParams,
} from './lib/architectureEngine';

const BlueprintView = lazy(() =>
  import('./components/BlueprintView').then((m) => ({ default: m.BlueprintView })),
);
const ExpertBotsView = lazy(() =>
  import('./components/ExpertBotsView').then((m) => ({ default: m.ExpertBotsView })),
);
const ExportSpecDialog = lazy(() =>
  import('./components/ExportSpecDialog').then((m) => ({ default: m.ExportSpecDialog })),
);
const PlayableWorldsView = lazy(() =>
  import('./components/PlayableWorldsView').then((m) => ({ default: m.PlayableWorldsView })),
);
const StatisticsView = lazy(() =>
  import('./components/StatisticsView').then((m) => ({ default: m.StatisticsView })),
);
const TreemapView = lazy(() =>
  import('./components/TreemapView').then((m) => ({ default: m.TreemapView })),
);

const VALID_VIEWS: readonly AppView[] = [
  'atlas',
  'treemap',
  'worlds',
  'bots',
  'statistics',
  'blueprint',
];
const BOOKMARKS_STORAGE_KEY = 'ultimate-ai-atlas-bookmarks-v1';

function loadSavedBookmarks(): Set<string> {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // Ignore storage read issues
  }
  return new Set();
}

function ViewFallback() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6 animate-pulse">
      <div className="h-7 w-64 bg-slate-200/80 rounded-md" />
      <div className="h-4 w-96 max-w-full bg-slate-200/60 rounded-md" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="h-40 bg-white border border-slate-200 rounded-xl" />
        <div className="h-40 bg-white border border-slate-200 rounded-xl" />
        <div className="h-40 bg-white border border-slate-200 rounded-xl" />
      </div>
    </div>
  );
}

export default function App() {
  const { root, nodeMap, allNodes } = useMemo(() => parseArchitectureTree(), []);
  const stats = useMemo(() => getArchitectureStats(root, allNodes), [root, allNodes]);
  const analytics = useMemo(() => computeArchitectureAnalytics(root, allNodes), [root, allNodes]);
  const expertBots = useMemo(() => extractExpertBots(root), [root]);

  const defaultSelectedId = root.children[0]?.id ?? root.id;

  const initialRoute = useMemo(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return parseRouteParams(search, nodeMap, VALID_VIEWS, 'atlas', defaultSelectedId);
  }, [nodeMap, defaultSelectedId]);

  const [activeView, setActiveView] = useState<AppView>(initialRoute.view as AppView);
  const [selectedId, setSelectedId] = useState<string>(initialRoute.nodeId);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initialPath = getNodePath(initialRoute.nodeId, nodeMap);
    const ids = new Set<string>();
    for (const ancestor of initialPath) {
      if (ancestor.children.length > 0) {
        ids.add(ancestor.id);
      }
    }
    if (ids.size === 0) ids.add(defaultSelectedId);
    return ids;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<PillarCategory | 'all'>('all');
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(loadSavedBookmarks);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('markdown');

  useEffect(() => {
    try {
      window.localStorage.setItem(
        BOOKMARKS_STORAGE_KEY,
        JSON.stringify(Array.from(bookmarkedIds)),
      );
    } catch {
      // Ignore storage write issues
    }
  }, [bookmarkedIds]);

  // Keep browser URL synchronized for clean deep-linking & reloads
  useEffect(() => {
    try {
      const params = new URLSearchParams();
      if (activeView !== 'atlas') {
        params.set('view', activeView);
      }
      if (selectedId && selectedId !== defaultSelectedId) {
        params.set('node', selectedId);
      }
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // Ignore history API restrictions in sandboxed contexts
    }
  }, [activeView, selectedId, defaultSelectedId]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRouteParams(
        window.location.search,
        nodeMap,
        VALID_VIEWS,
        'atlas',
        defaultSelectedId,
      );
      setActiveView(parsed.view as AppView);
      setSelectedId(parsed.nodeId);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [nodeMap, defaultSelectedId]);

  const selectNodeAndExpandAncestors = useCallback(
    (nodeId: string) => {
      const target = nodeMap.get(nodeId);
      if (!target) return;
      setSelectedId(nodeId);
      const path = getNodePath(nodeId, nodeMap);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const ancestor of path) {
          if (ancestor.children.length > 0) {
            next.add(ancestor.id);
          }
        }
        return next;
      });
    },
    [nodeMap],
  );

  const handleToggleExpand = useCallback((nodeId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleExpandAllPillars = useCallback(() => {
    setExpandedIds(new Set(root.children.map((p) => p.id)));
  }, [root.children]);

  const handleCollapseAll = useCallback(() => {
    setExpandedIds(new Set());
  }, []);

  const handleToggleBookmark = useCallback((nodeId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleToggleTag = useCallback((tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  }, []);

  const handleClearTags = useCallback(() => {
    setSelectedTags([]);
  }, []);

  const handleInspectInAtlas = useCallback(
    (nodeId: string) => {
      selectNodeAndExpandAncestors(nodeId);
      setActiveView('atlas');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectNodeAndExpandAncestors],
  );

  const handleEnterWorldForNode = useCallback(
    (nodeId: string) => {
      selectNodeAndExpandAncestors(nodeId);
      setActiveView('worlds');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectNodeAndExpandAncestors],
  );

  const handleOpenExport = useCallback((format: ExportFormat) => {
    setExportFormat(format);
    setExportDialogOpen(true);
  }, []);

  const handleToggleBookmarksOnly = useCallback(() => {
    setShowBookmarksOnly((prev) => !prev);
  }, []);

  const handleOpenStatistics = useCallback(() => {
    setActiveView('statistics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectedNode = nodeMap.get(selectedId) ?? root;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLaunchWorldShortcut={() => {
          setActiveView('worlds');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <div className="flex-1">
        <ErrorBoundary onReset={() => setActiveView('atlas')}>
          <Suspense fallback={<ViewFallback />}>
            {activeView === 'atlas' && (
              <AtlasWorkspace
                root={root}
                allNodes={allNodes}
                nodeMap={nodeMap}
                selectedId={selectedId}
                expandedIds={expandedIds}
                searchQuery={searchQuery}
                selectedTags={selectedTags}
                categoryFilter={categoryFilter}
                showBookmarksOnly={showBookmarksOnly}
                bookmarkedIds={bookmarkedIds}
                onSelectNode={selectNodeAndExpandAncestors}
                onToggleExpand={handleToggleExpand}
                onExpandAllPillars={handleExpandAllPillars}
                onCollapseAll={handleCollapseAll}
                onSearchChange={setSearchQuery}
                onToggleTag={handleToggleTag}
                onClearTags={handleClearTags}
                onCategoryChange={setCategoryFilter}
                onToggleBookmarksOnly={handleToggleBookmarksOnly}
                onToggleBookmark={handleToggleBookmark}
                onOpenExport={handleOpenExport}
              />
            )}

            {activeView === 'treemap' && (
              <TreemapView
                root={root}
                onInspectNode={handleInspectInAtlas}
                onEnterNodeWorld={handleEnterWorldForNode}
                onOpenExport={handleOpenExport}
              />
            )}

            {activeView === 'worlds' && (
              <PlayableWorldsView
                root={root}
                nodeMap={nodeMap}
                selectedId={selectedId}
                onSelectNode={selectNodeAndExpandAncestors}
                onOpenInAtlas={handleInspectInAtlas}
              />
            )}

            {activeView === 'bots' && (
              <ExpertBotsView
                bots={expertBots}
                onInspectBot={handleInspectInAtlas}
                onEnterBotWorld={handleEnterWorldForNode}
              />
            )}

            {activeView === 'statistics' && (
              <StatisticsView
                analytics={analytics}
                onInspectPillar={handleInspectInAtlas}
                onEnterPillarWorld={handleEnterWorldForNode}
                onOpenExport={handleOpenExport}
              />
            )}

            {activeView === 'blueprint' && (
              <BlueprintView
                root={root}
                stats={stats}
                analytics={analytics}
                onInspectPillar={handleInspectInAtlas}
                onEnterPillarWorld={handleEnterWorldForNode}
                onOpenExport={handleOpenExport}
                onOpenStatistics={handleOpenStatistics}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </div>

      {exportDialogOpen && (
        <Suspense fallback={null}>
          <ExportSpecDialog
            open={exportDialogOpen}
            initialFormat={exportFormat}
            root={root}
            selectedNode={selectedNode}
            stats={stats}
            analytics={analytics}
            onClose={() => setExportDialogOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
