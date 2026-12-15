import React from 'react';
import { Globe, Layers, Briefcase } from 'lucide-react';
import { MARKET_MODES, ROLE_TRACKS, SENIORITY_LEVELS } from '../lib/constants';

export default function MarketBar({
  marketMode,
  setMarketMode,
  roleTrack,
  setRoleTrack,
  seniority,
  setSeniority
}) {
  const activeMarket = MARKET_MODES.find((m) => m.id === marketMode) || MARKET_MODES[0];

  return (
    <div className="bg-zinc-900/65 backdrop-blur-md border border-zinc-800/90 rounded-2xl p-3.5 shadow-lg shadow-black/20 space-y-3">
      {/* Market Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mr-1.5">
          <Globe className="w-3.5 h-3.5 text-indigo-400" />
          Target Market
        </span>
        {MARKET_MODES.map((m) => {
          const isActive = m.id === marketMode;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMarketMode(m.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                isActive
                  ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50 shadow-sm'
                  : 'bg-zinc-950/60 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              <span>{m.flag}</span>
              <span>{m.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Row: Market hint + Track + Seniority */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2.5 border-t border-zinc-800/70">
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          <span className="text-zinc-200 font-medium">{activeMarket.label}:</span>{' '}
          {activeMarket.description}
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 bg-zinc-950/80 border border-zinc-800 rounded-lg px-2.5 py-1.5">
            <Layers className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <select
              value={roleTrack}
              onChange={(e) => setRoleTrack(e.target.value)}
              className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
            >
              {ROLE_TRACKS.map((t) => (
                <option key={t.id} value={t.id} className="bg-zinc-900 text-zinc-200">
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 bg-zinc-950/80 border border-zinc-800 rounded-lg px-2.5 py-1.5">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <select
              value={seniority}
              onChange={(e) => setSeniority(e.target.value)}
              className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
            >
              {SENIORITY_LEVELS.map((s) => (
                <option key={s.id} value={s.id} className="bg-zinc-900 text-zinc-200">
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
