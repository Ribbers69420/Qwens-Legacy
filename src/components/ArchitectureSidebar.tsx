import { Bookmark, ChevronDown, ChevronRight, CornerDownLeft, Search, X } from 'lucide-react';
import { KeyboardEvent, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchNode,
  CATEGORY_LABELS,
  PillarCategory,
  QUICK_TAG_FILTERS,
  getQuickTagCounts,
  searchArchitectureNodes,
  stepHighlightIndex,
  tokenizeHighlight,
} from '../lib/architectureEngine';

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const segments = tokenizeHighlight(text, query);
  return (
    <>
      {segments.map((seg, i) =>
        seg.match ? (
          <mark
            key={i}
            className="bg-sky-100 text-sky-950 rounded-xs px-0.5 font-semibold"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </>
  );
}

interface ArchitectureSidebarProps {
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
}

const FILTER_OPTIONS: Array<{ id: PillarCategory | 'all'; shortLabel: string }> = [
  { id: 'all', shortLabel: 'All' },
  { id: 'compute', shortLabel: 'Compute' },
  { id: 'cognition', shortLabel: 'Logic' },
  { id: 'interface', shortLabel: 'Sensory' },
  { id: 'frontier', shortLabel: 'Frontier' },
  { id: 'bots', shortLabel: 'Bots' },
  { id: 'governance', shortLabel: 'Safety' },
];

export function ArchitectureSidebar({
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
}: ArchitectureSidebarProps) {
  const deferredQuery = useDeferredValue(searchQuery);
  const isSearching = deferredQuery.trim().length > 0 || selectedTags.length > 0;
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const quickTagCounts = useMemo(
    () => getQuickTagCounts(allNodes, categoryFilter),
    [allNodes, categoryFilter],
  );

  const allSearchMatches = useMemo(() => {
    if (!isSearching) return [];
    return searchArchitectureNodes(allNodes, deferredQuery, categoryFilter, selectedTags);
  }, [allNodes, deferredQuery, categoryFilter, selectedTags, isSearching]);

  const searchResults = useMemo(() => allSearchMatches.slice(0, 80), [allSearchMatches]);

  useEffect(() => {
    setActiveIndex(searchResults.length > 0 ? 0 : -1);
  }, [deferredQuery, categoryFilter, selectedTags, searchResults.length]);

  useEffect(() => {
    if (!isSearching || activeIndex < 0) return;
    const el = resultButtonRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isSearching]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      const input = searchInputRef.current;
      if (!input || input.offsetParent === null) return;
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;

      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isEditable;

      if (isCmdK || isSlash) {
        event.preventDefault();
        input.focus();
        input.select();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (isSearching && searchResults.length > 0) {
        event.preventDefault();
        setActiveIndex((prev) => stepHighlightIndex(prev, 1, searchResults.length));
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (isSearching && searchResults.length > 0) {
        event.preventDefault();
        setActiveIndex((prev) => stepHighlightIndex(prev, -1, searchResults.length));
      }
      return;
    }

    if (event.key === 'Enter') {
      if (isSearching && searchResults.length > 0) {
        event.preventDefault();
        const targetIndex =
          activeIndex >= 0 && activeIndex < searchResults.length ? activeIndex : 0;
        const targetNode = searchResults[targetIndex];
        if (targetNode) {
          onSelectNode(targetNode.id);
        }
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      if (searchQuery || selectedTags.length > 0) {
        onSearchChange('');
        onClearTags();
      } else {
        searchInputRef.current?.blur();
      }
    }
  };

  const bookmarkedNodes = useMemo(() => {
    const list: ArchNode[] = [];
    for (const id of bookmarkedIds) {
      const n = nodeMap.get(id);
      if (n) list.push(n);
    }
    return list;
  }, [bookmarkedIds, nodeMap]);

  const visiblePillars = useMemo(() => {
    if (categoryFilter === 'all') return root.children;
    return root.children.filter((p) => p.category === categoryFilter);
  }, [root.children, categoryFilter]);

  const activeResultNode =
    isSearching && activeIndex >= 0 && activeIndex < searchResults.length
      ? searchResults[activeIndex]
      : null;

  const renderTreeNode = (node: ArchNode) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedIds.has(node.id);
    const isSelected = selectedId === node.id;
    const isBookmarked = bookmarkedIds.has(node.id);
    const indentPx = Math.max(0, (node.depth - 1) * 14);

    return (
      <div key={node.id} role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined}>
        <div
          className={`group flex items-center gap-1 rounded-md pr-2 transition-colors ${
            isSelected
              ? 'bg-sky-50 text-sky-950'
              : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-950'
          }`}
          style={{ paddingLeft: `${indentPx + 4}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => onToggleExpand(node.id)}
              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.name}`}
              className="w-6 h-7 flex items-center justify-center text-slate-400 hover:text-slate-700 shrink-0 rounded focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          ) : (
            <span className="w-6 h-7 flex items-center justify-center shrink-0 text-slate-300 select-none">
              ·
            </span>
          )}

          <button
            type="button"
            onClick={() => onSelectNode(node.id)}
            className="flex-1 min-w-0 py-1.5 text-left flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
          >
            <span
              className={`truncate text-[13px] leading-snug ${
                node.depth === 1
                  ? 'font-semibold text-slate-900'
                  : isSelected
                    ? 'font-semibold text-sky-950'
                    : 'font-normal'
              }`}
            >
              {node.depth === 1 && (
                <span className="font-mono tabular-nums text-[11px] text-slate-400 mr-1.5">
                  {String(node.pillarIndex).padStart(2, '0')}
                </span>
              )}
              {node.name}
            </span>

            <span className="flex items-center gap-1.5 shrink-0">
              {isBookmarked && (
                <Bookmark
                  className="w-3 h-3 text-sky-600 fill-sky-600"
                  aria-label="Saved"
                />
              )}
              {hasChildren && (
                <span className="font-mono tabular-nums text-[11px] text-slate-400">
                  {node.descendantCount}
                </span>
              )}
            </span>
          </button>
        </div>

        {hasChildren && isExpanded && (
          <div role="group" className="mt-0.5">
            {node.children.map(renderTreeNode)}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      aria-label="Architecture hierarchy explorer"
      className="flex flex-col h-full bg-white border-r border-slate-200"
    >
      {/* Search & Filters */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="relative">
          <label htmlFor="architecture-search" className="sr-only">
            Search architecture modules and capabilities
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            ref={searchInputRef}
            id="architecture-search"
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isSearching}
            aria-controls={isSearching ? 'architecture-search-results' : undefined}
            aria-activedescendant={
              activeResultNode ? `search-option-${activeResultNode.id}` : undefined
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={`Search ${(allNodes.length - 1).toLocaleString()} modules & bots...`}
            className="w-full h-10 pl-9 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
          {searchQuery || selectedTags.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onClearTags();
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search and tag filters"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 bg-white border border-slate-200 rounded"
            >
              /
            </kbd>
          )}
        </div>

        {/* Instant Pill Tag Filters */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">Quick filters</span>
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={onClearTags}
                className="text-[11px] font-medium text-sky-700 hover:text-sky-900 transition-colors"
              >
                Clear tags ({selectedTags.length})
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Instant pill tag filters"
            className="flex flex-wrap gap-1.5"
          >
            {QUICK_TAG_FILTERS.map((tag) => {
              const active = selectedTags.includes(tag.id);
              const count = quickTagCounts[tag.id] ?? 0;
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  title={`${tag.label} — ${count} matching modules`}
                  onClick={() => {
                    onToggleTag(tag.id);
                    searchInputRef.current?.focus();
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-sky-600 border-sky-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:text-sky-800 hover:bg-sky-50/50'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category segmented buttons */}
        <div
          role="group"
          aria-label="Filter architecture domains"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = categoryFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onCategoryChange(opt.id)}
                title={CATEGORY_LABELS[opt.id]}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onToggleBookmarksOnly}
            aria-pressed={showBookmarksOnly}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
              showBookmarksOnly
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Saved ({bookmarkedIds.size})
          </button>
        </div>

        {/* Tree / Search utility bar */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-mono tabular-nums whitespace-nowrap">
            {isSearching
              ? allSearchMatches.length > searchResults.length
                ? `${searchResults.length} of ${allSearchMatches.length} matches`
                : `${allSearchMatches.length} ${allSearchMatches.length === 1 ? 'match' : 'matches'}`
              : showBookmarksOnly
                ? `${bookmarkedNodes.length} saved`
                : `${visiblePillars.length} pillars`}
          </span>

          {isSearching ? (
            <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
              ↑↓ Select · ↵ Inspect
            </span>
          ) : !showBookmarksOnly ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onExpandAllPillars}
                className="text-slate-600 hover:text-sky-700 font-medium transition-colors whitespace-nowrap"
              >
                Expand
              </button>
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
              <button
                type="button"
                onClick={onCollapseAll}
                className="text-slate-600 hover:text-sky-700 font-medium transition-colors whitespace-nowrap"
              >
                Collapse
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Tree / Search Results / Bookmarks List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {isSearching ? (
          searchResults.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">No matching modules</p>
              <p className="text-xs text-slate-500">
                Try another keyword, remove a tag filter, or reset the domain filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onClearTags();
                  onCategoryChange('all');
                }}
                className="mt-2 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-md transition-colors"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div
              id="architecture-search-results"
              role="listbox"
              aria-label="Matching architecture modules"
              className="space-y-1"
            >
              {searchResults.map((node, index) => {
                const isHighlighted = index === activeIndex;
                const isSelected = selectedId === node.id;
                return (
                  <button
                    key={node.id}
                    ref={(el) => {
                      resultButtonRefs.current[index] = el;
                    }}
                    id={`search-option-${node.id}`}
                    role="option"
                    aria-selected={isHighlighted}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      setActiveIndex(index);
                      onSelectNode(node.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                      isHighlighted
                        ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-400/30 text-sky-950'
                        : isSelected
                          ? 'bg-slate-50 border-slate-300 text-slate-950'
                          : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[13px] font-semibold text-slate-900 truncate">
                        <HighlightedText text={node.name} query={deferredQuery} />
                      </div>
                      {isHighlighted && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-medium text-sky-700 shrink-0">
                          <CornerDownLeft className="w-3 h-3" aria-hidden="true" />
                          Inspect
                        </span>
                      )}
                    </div>
                    {node.parentTrail && (
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {node.parentTrail}
                      </div>
                    )}
                    {node.description && (
                      <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                        <HighlightedText text={node.description} query={deferredQuery} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )
        ) : showBookmarksOnly ? (
          bookmarkedNodes.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">No saved modules yet</p>
              <p className="text-xs text-slate-500">
                Select any pillar, subsystem, or expert bot and click Save to pin it here.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {bookmarkedNodes.map((node) => {
                const isSelected = selectedId === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => onSelectNode(node.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-sky-50 border-sky-200 text-sky-950'
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-slate-900 truncate">
                      {node.name}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {node.description}
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div role="tree" aria-label="Ultimate AI Assistant Pillars">
            <button
              type="button"
              onClick={() => onSelectNode(root.id)}
              className={`w-full text-left px-3 py-2 mb-1.5 rounded-md text-xs font-semibold flex items-center justify-between transition-colors ${
                selectedId === root.id
                  ? 'bg-sky-50 text-sky-950'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{root.name}</span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                {root.descendantCount}
              </span>
            </button>
            {visiblePillars.map(renderTreeNode)}
          </div>
        )}
      </div>
    </aside>
  );
}
