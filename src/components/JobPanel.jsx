import React from 'react';
import { Briefcase, Link, RefreshCw, X } from 'lucide-react';

export default function JobPanel({
  jobUrl,
  setJobUrl,
  jobText,
  setJobText,
  jobMeta,
  isScraping,
  onFetchUrl
}) {
  const wordCount = jobText.trim() ? jobText.trim().split(/\s+/).length : 0;

  return (
    <section className="bg-zinc-900/75 backdrop-blur-md rounded-2xl border border-zinc-800/90 overflow-hidden flex flex-col min-h-[290px] shadow-xl shadow-black/20">
      {/* Header + URL Bar */}
      <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-950/40 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-semibold text-sm text-zinc-100">
                Job Description
              </h2>
              {wordCount > 0 && (
                <span className="text-[11px] text-zinc-500 font-mono">
                  {wordCount} words
                </span>
              )}
              {jobMeta?.source && (
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                  via {jobMeta.source}
                </span>
              )}
            </div>
          </div>

          {jobText && (
            <button
              type="button"
              onClick={() => setJobText('')}
              className="text-[11px] text-zinc-500 hover:text-zinc-300 inline-flex items-center gap-1 transition-colors"
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onFetchUrl();
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Link className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="Paste a job posting URL (Greenhouse, Lever, Ashby, company careers)..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/60 text-zinc-200 placeholder-zinc-600"
              disabled={isScraping}
            />
          </div>
          <button
            type="submit"
            disabled={isScraping || !jobUrl.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-45 text-zinc-100 text-xs font-medium rounded-lg border border-zinc-700/70 transition-colors whitespace-nowrap"
          >
            {isScraping ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Fetching...
              </>
            ) : (
              'Fetch URL'
            )}
          </button>
        </form>
      </div>

      {/* Textarea */}
      <textarea
        value={jobText}
        onChange={(e) => setJobText(e.target.value)}
        placeholder="Paste the job description here, or import it from a URL above..."
        className="w-full flex-1 min-h-[190px] p-4 resize-none bg-transparent focus:outline-none text-sm leading-relaxed text-zinc-200 placeholder-zinc-600"
        spellCheck="false"
      />
    </section>
  );
}
