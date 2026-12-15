import React, { useState, useEffect } from 'react';
import { X, Key, ShieldCheck, ExternalLink, CheckCircle2, Trash2 } from 'lucide-react';
import { getStoredKeys, saveStoredKeys } from '../lib/api';

export default function SettingsModal({
  isOpen,
  onClose,
  serverCapabilities,
  onKeysUpdated
}) {
  const [geminiKey, setGeminiKey] = useState('');
  const [firecrawlKey, setFirecrawlKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      const stored = getStoredKeys();
      setGeminiKey(stored.geminiKey);
      setFirecrawlKey(stored.firecrawlKey);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveStoredKeys({ geminiKey, firecrawlKey });
    onKeysUpdated();
    onClose();
  };

  const handleClear = () => {
    setGeminiKey('');
    setFirecrawlKey('');
    saveStoredKeys({ geminiKey: '', firecrawlKey: '' });
    onKeysUpdated();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="API and Engine Settings"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <Key className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-zinc-100 text-base">
                API &amp; Engine Settings
              </h2>
              <p className="text-xs text-zinc-400">
                Keys are saved locally in your browser only
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {serverCapabilities?.hasServerGeminiKey && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <div>
                <span className="font-semibold">Server-side Gemini key is active.</span>{' '}
                You can use all AI features immediately, or override it below with your own key.
              </div>
            </div>
          )}

          {/* Gemini Key */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Google Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
              >
                Get free key
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500"
            />
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Unlocks semantic ATS scoring, PDF resume analysis, AI section rewrites, and interactive refinement chat. Without a key, ResumeGenie runs in Instant Local ATS Mode.
            </p>
          </div>

          {/* Firecrawl Key (Optional) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Firecrawl API Key <span className="text-zinc-500 font-normal">(Optional)</span>
              </label>
              <a
                href="https://www.firecrawl.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-300"
              >
                firecrawl.dev
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={firecrawlKey}
              onChange={(e) => setFirecrawlKey(e.target.value)}
              placeholder="fc-..."
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500"
            />
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              URL fetching works out of the box on Vercel using built-in HTML &amp; JobPosting extraction. Add Firecrawl only if you want JS-rendered scraping for protected job boards.
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-zinc-500 bg-zinc-950/60 border border-zinc-800/80 rounded-xl px-3.5 py-2.5">
            <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0" />
            <span>Stored strictly in your browser&apos;s localStorage and sent only when invoking the API.</span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear saved keys
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm shadow-indigo-500/20 transition-colors"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
