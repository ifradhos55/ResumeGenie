import React, { useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  Clock,
  Settings,
  RotateCcw,
  FileCode2,
  CheckCircle2,
  Cpu,
  ClipboardList,
  ExternalLink
} from 'lucide-react';
import { MODELS, AGENSI_SKILL_URL } from '../lib/constants';

export default function Header({
  selectedModel,
  onSelectModel,
  cooldowns,
  now,
  aiStatus,
  onOpenSettings,
  onOpenTracker,
  trackerCount,
  onLoadExample,
  onClearAll
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentModel = MODELS.find((m) => m.id === selectedModel) || MODELS[0];

  const statusConfig = {
    server: {
      label: 'Gemini Ready',
      dot: 'bg-emerald-400',
      pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
    },
    byok: {
      label: 'Gemini (BYOK)',
      dot: 'bg-indigo-400',
      pill: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-300'
    },
    local: {
      label: 'Local ATS Mode',
      dot: 'bg-amber-400',
      pill: 'border-amber-500/25 bg-amber-500/10 text-amber-300'
    }
  }[aiStatus] || {
    label: 'Local ATS Mode',
    dot: 'bg-amber-400',
    pill: 'border-amber-500/25 bg-amber-500/10 text-amber-300'
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 p-[1px] shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full rounded-[11px] bg-zinc-950/90 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-zinc-50">
                ResumeGenie
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                Global ATS
              </span>
            </div>
            <p className="text-xs text-zinc-400 hidden md:block">
              Multi-Market ATS Compliance, Cover Letters, Diff Rewrites &amp; Application Guard
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Agensi Skill CTA */}
          <a
            href={AGENSI_SKILL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-violet-200 bg-violet-500/10 border border-violet-500/25 hover:bg-violet-500/20 rounded-lg transition-colors"
            title="Run ResumeGenie directly inside Claude Code, Cursor, or Codex"
          >
            <span>Agent Skill</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>

          {/* Application Tracker */}
          <button
            onClick={onOpenTracker}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg transition-colors"
            title="Open Application Tracker & Rejection Post-Mortem"
          >
            <ClipboardList className="w-3.5 h-3.5 text-indigo-400" />
            <span>Tracker</span>
            {trackerCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-indigo-500/20 text-indigo-300">
                {trackerCount}
              </span>
            )}
          </button>

          {/* AI Status / Settings Trigger */}
          <button
            onClick={onOpenSettings}
            title="Configure Gemini & Firecrawl API keys"
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all hover:brightness-110 ${statusConfig.pill}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
            <span>{statusConfig.label}</span>
            <Settings className="w-3.5 h-3.5 opacity-80" />
          </button>

          {/* Model Dropdown */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg transition-colors"
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">{currentModel.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-72 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl shadow-black/60 overflow-hidden z-20 p-1.5">
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Gemini Model
                  </div>
                  {MODELS.map((model) => {
                    const cd = cooldowns[model.id] || 0;
                    const isOnCooldown = cd > now;
                    const secondsLeft = Math.ceil((cd - now) / 1000);
                    const isSelected = selectedModel === model.id;

                    return (
                      <button
                        key={model.id}
                        disabled={isOnCooldown}
                        onClick={() => {
                          onSelectModel(model.id);
                          setDropdownOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex flex-col gap-0.5 ${
                          isSelected
                            ? 'bg-indigo-500/15 border border-indigo-500/30'
                            : 'border border-transparent hover:bg-zinc-800/70'
                        } ${isOnCooldown ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold flex items-center gap-1.5 ${
                              isSelected ? 'text-indigo-200' : 'text-zinc-200'
                            }`}
                          >
                            {model.label}
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />}
                          </span>
                          {isOnCooldown ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded-full">
                              <Clock className="w-2.5 h-2.5" />
                              {secondsLeft}s
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded-md">
                              {model.tag}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-500">{model.description}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <button
            onClick={onLoadExample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 rounded-lg transition-colors"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Example</span>
          </button>

          <button
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-400 bg-zinc-900 border border-zinc-800 hover:text-zinc-200 hover:border-zinc-700 rounded-lg transition-colors"
            title="Clear resume, job description, and results"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
