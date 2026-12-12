import { ArrowUpRight, Compass, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ExpertBotRecord } from '../lib/architectureEngine';

interface ExpertBotsViewProps {
  bots: ExpertBotRecord[];
  onInspectBot: (nodeId: string) => void;
  onEnterBotWorld: (nodeId: string) => void;
}

type TierFilter = 'all' | 'enhanced' | 'advanced';

export function ExpertBotsView({
  bots,
  onInspectBot,
  onEnterBotWorld,
}: ExpertBotsViewProps) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [query, setQuery] = useState('');

  const filteredBots = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return bots.filter((bot) => {
      if (tierFilter !== 'all' && bot.tier !== tierFilter) return false;
      if (!normalized) return true;
      return (
        bot.codename.toLowerCase().includes(normalized) ||
        bot.subtitle.toLowerCase().includes(normalized) ||
        bot.description.toLowerCase().includes(normalized) ||
        bot.capabilities.some(
          (cap) =>
            cap.name.toLowerCase().includes(normalized) ||
            cap.description.toLowerCase().includes(normalized),
        )
      );
    });
  }, [bots, tierFilter, query]);

  const enhancedCount = bots.filter((b) => b.tier === 'enhanced').length;
  const advancedCount = bots.filter((b) => b.tier === 'advanced').length;

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono tabular-nums text-xs text-slate-500">
            {enhancedCount} Enhanced Specialist Bots · {advancedCount} Advanced Frontier Bots
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            style={{ textWrap: 'balance' }}
          >
            Expert Bot Directory
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every core specialist and frontier research bot defined across the Ultimate AI Assistant
            architecture, complete with its four verified capability modules.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <label htmlFor="bot-search" className="sr-only">
              Filter expert bots by name or capability
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="bot-search"
              type="text"
              inputMode="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter bots or skills..."
              className="w-full sm:w-64 h-10 pl-9 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear bot search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter expert bots by tier"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tierFilter === 'all'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({bots.length})
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('enhanced')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tierFilter === 'enhanced'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Enhanced ({enhancedCount})
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('advanced')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tierFilter === 'advanced'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Advanced ({advancedCount})
            </button>
          </div>
        </div>
      </div>

      {/* Results grid */}
      {filteredBots.length === 0 ? (
        <div className="py-16 text-center bg-white border border-slate-200 rounded-xl space-y-3">
          <p className="text-base font-semibold text-slate-900">No expert bots match "{query}"</p>
          <p className="text-sm text-slate-500">
            Clear your search or switch the tier filter to view all 24 specialist bots.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTierFilter('all');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBots.map((bot) => (
            <article
              key={bot.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="font-mono text-xs text-slate-500">
                    {bot.tier === 'enhanced' ? 'Enhanced Expert Bot' : 'Advanced Frontier Bot'} ·{' '}
                    {bot.capabilities.length} modules
                  </p>
                  <h2 className="font-display text-lg font-bold text-slate-950">
                    {bot.codename}
                  </h2>
                  {bot.subtitle && (
                    <p className="text-xs font-medium text-sky-800">{bot.subtitle}</p>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{bot.description}</p>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Core Capabilities</div>
                  <ul className="space-y-1.5">
                    {bot.capabilities.map((cap) => (
                      <li key={cap.id} className="text-xs leading-snug text-slate-600">
                        <span className="font-medium text-slate-900">{cap.name}</span>
                        {cap.description ? ` — ${cap.description}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onEnterBotWorld(bot.id)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Enter Bot World
                </button>
                <button
                  type="button"
                  onClick={() => onInspectBot(bot.id)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 hover:text-sky-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  Inspect
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
