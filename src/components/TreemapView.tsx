import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Compass,
  Download,
  Layers,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchNode,
  CATEGORY_LABELS,
  PillarCategory,
} from '../lib/architectureEngine';
import {
  TREEMAP_CATEGORY_THEMES,
  TreemapGroupMode,
  TreemapMetric,
  TreemapRectItem,
  computeTreemapLayout,
} from '../lib/treemapEngine';
import type { ExportFormat } from './ExportSpecDialog';

interface TreemapViewProps {
  root: ArchNode;
  onInspectNode: (nodeId: string) => void;
  onEnterNodeWorld: (nodeId: string) => void;
  onOpenExport: (format: ExportFormat) => void;
}

const METRIC_OPTIONS: Array<{ id: TreemapMetric; label: string; unit: string }> = [
  { id: 'modules', label: 'Total Modules', unit: 'modules' },
  { id: 'leaves', label: 'Leaf Capabilities', unit: 'leaves' },
  { id: 'depthWeight', label: 'Depth-Weighted', unit: 'depth pts' },
];

const DEPTH_OPTIONS: Array<{ value: 1 | 2 | 3; label: string }> = [
  { value: 1, label: '1 Level' },
  { value: 2, label: '2 Levels' },
  { value: 3, label: '3 Levels' },
];

const CATEGORY_LIST: PillarCategory[] = [
  'compute',
  'cognition',
  'interface',
  'frontier',
  'bots',
  'governance',
];

function truncateText(text: string, maxChars: number): string {
  if (maxChars <= 3) return '';
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

export function TreemapView({
  root,
  onInspectNode,
  onEnterNodeWorld,
  onOpenExport,
}: TreemapViewProps) {
  const [groupBy, setGroupBy] = useState<TreemapGroupMode>('category');
  const [metric, setMetric] = useState<TreemapMetric>('modules');
  const [maxVisibleDepth, setMaxVisibleDepth] = useState<1 | 2 | 3>(2);
  const [categoryFilter, setCategoryFilter] = useState<PillarCategory | 'all'>('all');
  const [focusId, setFocusId] = useState<string>(root.id);
  const [hoveredItem, setHoveredItem] = useState<TreemapRectItem | null>(null);
  const [pinnedItem, setPinnedItem] = useState<TreemapRectItem | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 560,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextWidth = Math.max(260, Math.floor(rect.width));
      const nextHeight = nextWidth < 640 ? 440 : 580;
      setCanvasSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight },
      );
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(
    () =>
      computeTreemapLayout({
        root,
        focusId,
        groupBy,
        metric,
        maxVisibleDepth,
        categoryFilter,
        width: canvasSize.width,
        height: canvasSize.height,
      }),
    [root, focusId, groupBy, metric, maxVisibleDepth, categoryFilter, canvasSize.width, canvasSize.height],
  );

  // Clear stale hover/pin when zoom focus changes
  useEffect(() => {
    setHoveredItem(null);
    setPinnedItem(null);
  }, [focusId, groupBy, categoryFilter]);

  const activeMetricMeta =
    METRIC_OPTIONS.find((m) => m.id === metric) ?? METRIC_OPTIONS[0];
  const isZoomedIn = layout.breadcrumbs.length > 1;

  const inspectedItem = hoveredItem ?? pinnedItem;

  const handleTileActivate = (item: TreemapRectItem) => {
    if (item.canZoomIn) {
      setFocusId(item.id);
    } else {
      setPinnedItem(item);
    }
  };

  const handleTileKeyDown = (e: KeyboardEvent<SVGGElement>, item: TreemapRectItem) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTileActivate(item);
    }
  };

  const handleZoomOutOneLevel = () => {
    if (layout.breadcrumbs.length <= 1) return;
    const parentCrumb = layout.breadcrumbs[layout.breadcrumbs.length - 2];
    setFocusId(parentCrumb.id);
  };

  const handleResetView = () => {
    setFocusId(root.id);
    setCategoryFilter('all');
    setPinnedItem(null);
    setHoveredItem(null);
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono tabular-nums text-xs text-slate-500">
            D3 Hierarchical Treemap · {root.descendantCount.toLocaleString()} Modules · 6 Architectural Domains
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            Architecture Tree Map
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Explore category proportions and nested hierarchy depth interactively. Click any domain,
            pillar, or subsystem tile to zoom directly into its internal structure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {(isZoomedIn || categoryFilter !== 'all') && (
            <button
              type="button"
              onClick={handleResetView}
              className="h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset View
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenExport('json')}
            className="h-10 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Tree Data
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <section
        aria-label="Treemap display controls"
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0 max-w-full">
          {/* Grouping Mode */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Group</span>
            <div
              role="group"
              aria-label="Treemap grouping mode"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full"
            >
              <button
                type="button"
                aria-pressed={groupBy === 'category'}
                onClick={() => {
                  setGroupBy('category');
                  setFocusId(root.id);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  groupBy === 'category'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Category
              </button>
              <button
                type="button"
                aria-pressed={groupBy === 'pillar'}
                onClick={() => {
                  setGroupBy('pillar');
                  setFocusId(root.id);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  groupBy === 'pillar'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Pillar
              </button>
            </div>
          </div>

          {/* Sizing Metric */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Size By</span>
            <div
              role="group"
              aria-label="Treemap tile sizing metric"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full"
            >
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={metric === opt.id}
                  onClick={() => setMetric(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    metric === opt.id
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visible Depth */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Depth</span>
            <div
              role="group"
              aria-label="Visible hierarchy depth levels"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full"
            >
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={maxVisibleDepth === opt.value}
                  onClick={() => setMaxVisibleDepth(opt.value)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    maxVisibleDepth === opt.value
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Filter Legend */}
        <div
          role="group"
          aria-label="Filter treemap by domain category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORY_LIST.map((cat) => {
            const theme = TREEMAP_CATEGORY_THEMES[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active ? 'all' : cat;
                  setCategoryFilter(next);
                  setFocusId(root.id);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    active ? 'bg-white' : theme.swatchClass
                  }`}
                />
                {theme.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Treemap Canvas + Live Docked Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        {/* Treemap Stage Card */}
        <section
          aria-label="Interactive hierarchical treemap"
          className="min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          {/* Zoom Breadcrumb Strip */}
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {isZoomedIn && (
                <button
                  type="button"
                  onClick={handleZoomOutOneLevel}
                  aria-label="Zoom out one hierarchy level"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md shrink-0 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Up
                </button>
              )}

              <nav aria-label="Treemap zoom trail" className="min-w-0">
                <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
                  {layout.breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === layout.breadcrumbs.length - 1;
                    return (
                      <li key={crumb.id} className="inline-flex items-center gap-1 min-w-0">
                        {idx > 0 && (
                          <ChevronRight
                            aria-hidden="true"
                            className="w-3.5 h-3.5 text-slate-300 shrink-0"
                          />
                        )}
                        {isLast ? (
                          <span className="font-semibold text-slate-950 truncate max-w-[240px]">
                            {crumb.name}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setFocusId(crumb.id)}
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

            <div className="font-mono tabular-nums text-xs text-slate-500">
              {layout.tiles.length} tiles · {layout.focus.value.toLocaleString()} {activeMetricMeta.unit}
              {' '}({layout.focus.shareOfRoot.toFixed(1)}%)
            </div>
          </div>

          {/* Responsive D3 SVG Surface */}
          <div className="p-3 bg-slate-50/40">
            <div ref={containerRef} className="w-full min-w-0">
            <svg
              role="img"
              aria-label={`Hierarchical treemap of ${layout.focus.name} sized by ${activeMetricMeta.label}`}
              width={canvasSize.width}
              height={canvasSize.height}
              viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
              className="block w-full h-auto select-none"
              onMouseLeave={() => setHoveredItem(null)}
            >
              <defs>
                {layout.containers.map((c) => (
                  <clipPath key={`clip-c-${c.id}`} id={`clip-c-${c.id}`}>
                    <rect x={c.x0 + 4} y={c.y0 + 2} width={Math.max(0, c.width - 8)} height={20} />
                  </clipPath>
                ))}
                {layout.tiles.map((t) => (
                  <clipPath key={`clip-t-${t.id}`} id={`clip-t-${t.id}`}>
                    <rect
                      x={t.x0 + 4}
                      y={t.y0 + 4}
                      width={Math.max(0, t.width - 8)}
                      height={Math.max(0, t.height - 8)}
                    />
                  </clipPath>
                ))}
              </defs>

              {/* Nested Group Containers */}
              {layout.containers.map((container) => {
                const isHovered = hoveredItem?.id === container.id;
                const canLabel = container.width >= 72 && container.height >= 26;
                const maxChars = Math.floor((container.width - 14) / 6.4);
                const labelText =
                  container.width >= 150
                    ? `${container.name} · ${container.shareOfFocus.toFixed(1)}%`
                    : container.name;

                return (
                  <g
                    key={container.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Zoom into ${container.name}, ${container.shareOfFocus.toFixed(1)} percent of view`}
                    onClick={() => handleTileActivate(container)}
                    onKeyDown={(e) => handleTileKeyDown(e, container)}
                    onMouseEnter={() => setHoveredItem(container)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={container.x0}
                      y={container.y0}
                      width={container.width}
                      height={container.height}
                      rx={6}
                      fill={container.fill}
                      stroke={isHovered ? '#0F172A' : container.border}
                      strokeWidth={isHovered ? 1.75 : 1}
                    />
                    {canLabel && (
                      <text
                        x={container.x0 + 7}
                        y={container.y0 + (container.relDepth === 1 ? 15 : 13)}
                        fill={container.textColor}
                        fontSize={container.relDepth === 1 ? 11 : 10}
                        fontWeight={600}
                        fontFamily="var(--font-display), system-ui, sans-serif"
                        clipPath={`url(#clip-c-${container.id})`}
                      >
                        {truncateText(labelText, maxChars)}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Interactive Leaf / Cut-off Tiles */}
              {layout.tiles.map((tile) => {
                const isHovered = hoveredItem?.id === tile.id;
                const isPinned = pinnedItem?.id === tile.id;
                const showTitle = tile.width >= 54 && tile.height >= 26;
                const showMeta = tile.width >= 68 && tile.height >= 44;
                const maxTitleChars = Math.floor((tile.width - 12) / 6.6);
                const maxMetaChars = Math.floor((tile.width - 12) / 6.2);

                return (
                  <g
                    key={tile.id}
                    data-testid="treemap-tile"
                    data-node-id={tile.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${tile.name}, ${tile.value} ${activeMetricMeta.unit}, ${tile.shareOfFocus.toFixed(1)} percent of current view${tile.canZoomIn ? ', click to zoom in' : ''}`}
                    onClick={() => handleTileActivate(tile)}
                    onKeyDown={(e) => handleTileKeyDown(e, tile)}
                    onMouseEnter={() => setHoveredItem(tile)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={tile.x0}
                      y={tile.y0}
                      width={tile.width}
                      height={tile.height}
                      rx={4}
                      fill={tile.fill}
                      stroke={isHovered || isPinned ? '#0F172A' : tile.border}
                      strokeWidth={isHovered || isPinned ? 1.75 : 1}
                    />
                    {showTitle && (
                      <g clipPath={`url(#clip-t-${tile.id})`}>
                        <text
                          x={tile.x0 + 7}
                          y={tile.y0 + 18}
                          fill={tile.textColor}
                          fontSize={tile.width >= 140 && tile.height >= 56 ? 12 : 11}
                          fontWeight={600}
                          fontFamily="var(--font-sans), system-ui, sans-serif"
                        >
                          {truncateText(tile.name, maxTitleChars)}
                        </text>
                        {showMeta && (
                          <text
                            x={tile.x0 + 7}
                            y={tile.y0 + 34}
                            fill={tile.subtextColor}
                            fontSize={10.5}
                            fontWeight={500}
                            fontFamily="var(--font-mono), monospace"
                          >
                            {truncateText(
                              `${tile.value} · ${tile.shareOfFocus.toFixed(1)}%`,
                              maxMetaChars,
                            )}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
            </div>
          </div>
        </section>

        {/* Right Docked Live Inspector Panel */}
        <aside
          aria-label="Treemap node inspector"
          className="min-w-0 bg-white border border-slate-200 rounded-xl p-5 space-y-5 lg:sticky lg:top-20"
        >
          {inspectedItem ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-xs shrink-0 ${
                      TREEMAP_CATEGORY_THEMES[inspectedItem.category].swatchClass
                    }`}
                  />
                  <span>{CATEGORY_LABELS[inspectedItem.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {inspectedItem.isVirtualCategory
                      ? 'Domain Group'
                      : `Depth L${inspectedItem.archDepth}`}
                  </span>
                </div>

                <h2 className="font-display text-lg font-bold text-slate-950 leading-snug">
                  {inspectedItem.name}
                </h2>

                {inspectedItem.description && (
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {inspectedItem.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Share of View</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-950">
                    {inspectedItem.shareOfFocus.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Share of Total</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-950">
                    {inspectedItem.shareOfRoot.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Sub-Modules</div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900">
                    {inspectedItem.descendantCount.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Leaf Capabilities</div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900">
                    {inspectedItem.leafCount.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {inspectedItem.canZoomIn && (
                  <button
                    type="button"
                    onClick={() => setFocusId(inspectedItem.id)}
                    className="w-full h-9 px-3 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    Zoom Into Subtree
                  </button>
                )}

                {inspectedItem.archNodeId && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectNode(inspectedItem.archNodeId!)}
                      className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                    >
                      Atlas
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterNodeWorld(inspectedItem.archNodeId!)}
                      className="h-9 px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      World
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-sky-600" />
                  <span>Current Focus · Depth L{layout.focus.archDepth}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-slate-950 leading-snug">
                  {layout.focus.name}
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  {layout.focus.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Total Modules</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-950">
                    {layout.focus.descendantCount.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg space-y-0.5">
                  <div className="text-[11px] text-slate-500">Leaf Capabilities</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-950">
                    {layout.focus.leafCount.toLocaleString()}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Hover over any tile to inspect its share and structure, or click a branch tile to
                drill deeper into the architecture hierarchy.
              </p>

              {layout.focus.archNodeId && layout.focus.archNodeId !== root.id && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectNode(layout.focus.archNodeId!)}
                    className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    Atlas
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterNodeWorld(layout.focus.archNodeId!)}
                    className="h-9 px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    World
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Depth Shading Reference */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-800">Hierarchy Depth Scale</div>
            <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[10px] text-slate-600">
              <div className="space-y-1">
                <div className="h-2.5 rounded-xs bg-sky-200 border border-sky-300" />
                <div>L1 Pillar</div>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 rounded-xs bg-sky-100 border border-sky-200" />
                <div>L2 System</div>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 rounded-xs bg-sky-50 border border-sky-200" />
                <div>L3 Module</div>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 rounded-xs bg-white border border-sky-200" />
                <div>L4 Leaf</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
