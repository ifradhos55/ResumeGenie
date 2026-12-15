import React, { useRef, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Lightbulb,
  RefreshCw,
  Bot,
  Send,
  Sparkles,
  TrendingUp,
  Target,
  Plus,
  Check,
  Copy,
  Key,
  ShieldAlert,
  FileText,
  Download,
  Printer,
  ClipboardList
} from 'lucide-react';
import { CHAT_STARTERS } from '../lib/constants';
import { renderMarkdownToHtml } from '../lib/markdown';
import { openPrintableResume } from '../lib/latex';

function getScorePalette(score) {
  if (score >= 80) {
    return {
      text: 'text-emerald-400',
      stroke: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/25',
      bar: 'bg-emerald-400',
      label: 'Strong Match'
    };
  }
  if (score >= 55) {
    return {
      text: 'text-amber-400',
      stroke: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/25',
      bar: 'bg-amber-400',
      label: 'Good Potential'
    };
  }
  return {
    text: 'text-rose-400',
    stroke: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/25',
    bar: 'bg-rose-400',
    label: 'Needs Tailoring'
  };
}

function getSeverityStyle(severity) {
  if (severity === 'error') {
    return 'bg-rose-500/10 border-rose-500/25 text-rose-200';
  }
  if (severity === 'warn') {
    return 'bg-amber-500/10 border-amber-500/25 text-amber-200';
  }
  if (severity === 'pass') {
    return 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200';
  }
  return 'bg-indigo-500/10 border-indigo-500/25 text-indigo-200';
}

export default function ResultsPanel({
  results,
  previousScore,
  isAnalyzing,
  selectedMissingKeywords,
  onToggleMissingKeyword,
  chatMessages,
  chatInput,
  setChatInput,
  isChatting,
  onSendChat,
  coverLetter,
  setCoverLetter,
  isGeneratingCoverLetter,
  onGenerateCoverLetter,
  onOpenSettings,
  onOpenTrackerForCurrent,
  canUseAi,
  resumeFile,
  onNotify
}) {
  const [activeTab, setActiveTab] = useState('analysis'); // 'analysis' | 'cover' | 'chat'
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [copiedCover, setCopiedCover] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatting, activeTab]);

  const copyMessage = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgIdx(idx);
      setTimeout(() => setCopiedMsgIdx(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleCopyCover = async () => {
    if (!coverLetter.trim()) return;
    try {
      await navigator.clipboard.writeText(coverLetter);
      setCopiedCover(true);
      onNotify?.('Cover letter copied to clipboard');
      setTimeout(() => setCopiedCover(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownloadCover = () => {
    if (!coverLetter.trim()) return;
    const blob = new Blob([coverLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cover-letter-tailored.txt';
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Downloaded cover-letter-tailored.txt');
  };

  const palette = results ? getScorePalette(results.score) : null;
  const scoreDelta =
    results && results.isJobDescription && previousScore !== null
      ? results.score - previousScore
      : null;

  const breakdownItems = results?.breakdown
    ? [
        { label: 'Technical Skills', value: results.breakdown.skills },
        { label: 'Keyword Coverage', value: results.breakdown.keywords },
        { label: 'Experience Fit', value: results.breakdown.experience },
        { label: 'Impact & Clarity', value: results.breakdown.impact }
      ]
    : [];

  const allGuardAlerts = [
    ...(results?.compliance?.jobAlerts || []),
    ...(results?.compliance?.resumeChecks || [])
  ];

  return (
    <section className="bg-zinc-900/75 backdrop-blur-md rounded-2xl border border-zinc-800/90 shadow-xl shadow-black/20 flex flex-col min-h-[620px] lg:sticky lg:top-20 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-950/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-indigo-400" />
          <h2 className="font-display font-semibold text-sm text-zinc-100">
            ATS Match Intelligence
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {results?.isJobDescription && (
            <button
              type="button"
              onClick={onOpenTrackerForCurrent}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              title="Log this job & score in Application Tracker"
            >
              <ClipboardList className="w-3 h-3 text-indigo-400" />
              Log Job
            </button>
          )}
          {results?.mode && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                results.mode === 'gemini'
                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/25'
              }`}
            >
              {results.mode === 'gemini' ? 'Gemini' : 'Local ATS'}
            </span>
          )}
        </div>
      </div>

      {/* Sub-tabs when results are present */}
      {results?.isJobDescription && !isAnalyzing && (
        <div className="px-4 pt-3 pb-0 bg-zinc-950/20 border-b border-zinc-800/80 flex gap-1">
          {[
            { id: 'analysis', label: 'ATS Audit', icon: Target },
            { id: 'cover', label: 'Cover Letter', icon: FileText },
            { id: 'chat', label: 'Coach Chat', icon: Bot }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-400 text-indigo-200'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 p-5 overflow-y-auto">
        {!results && !isAnalyzing && (
          <div className="h-full min-h-[460px] flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>
            <h3 className="font-display text-base font-semibold text-zinc-100 mb-2">
              Ready to Score, Guard &amp; Tailor
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-5">
              Pick your <strong className="text-zinc-200">Target Market</strong> above (Global, US, Canada, Canada TEER 0–3, India, UK/EU, or Remote), add your resume and job posting, then click <strong className="text-zinc-200">Analyze Match</strong>.
            </p>
            <div className="grid grid-cols-2 gap-2 w-full text-left">
              <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
                <p className="text-[11px] font-semibold text-zinc-200">Double-Tap &amp; Traps</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Catches unproven skills, TEER 4/5 traps, sponsorship knockouts &amp; talent pools.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
                <p className="text-[11px] font-semibold text-zinc-200">Cover Letter + Diff</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  1-click tailored cover letters, keyword weaving, and line-by-line diffs.
                </p>
              </div>
            </div>
          </div>
        )}

        {isAnalyzing && (
          <div className="h-full min-h-[460px] flex flex-col items-center justify-center text-center">
            <div className="relative w-14 h-14 flex items-center justify-center mb-4">
              <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping" />
              <div className="relative w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
              </div>
            </div>
            <p className="text-sm font-semibold text-zinc-100">
              Running ATS &amp; Market Compliance Audit...
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Checking skills, double-tap proof, knockouts, and market fit
            </p>
          </div>
        )}

        {results && !isAnalyzing && !results.isJobDescription && (
          <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
            <h3 className="font-display font-semibold text-base text-rose-300 mb-1">
              Not a Valid Job Description
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              The text provided doesn&apos;t look like a job posting. Paste the role&apos;s responsibilities and qualifications to get an accurate ATS match score.
            </p>
          </div>
        )}

        {/* TAB 1: ATS ANALYSIS */}
        {results?.isJobDescription && !isAnalyzing && activeTab === 'analysis' && (
          <div className="space-y-5">
            {results.mode === 'local' && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-3">
                <div className="text-[11px] text-amber-200/90 leading-snug">
                  <span className="font-semibold text-amber-300">Instant Local Mode:</span>{' '}
                  Add a free Gemini key for deep semantic scoring, PDF support, AI rewrites &amp; Cover Letters.
                </div>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] font-semibold transition-colors"
                >
                  <Key className="w-3 h-3" />
                  Connect
                </button>
              </div>
            )}

            {/* Score Ring + Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
              <div className="sm:col-span-5 flex flex-col items-center">
                <div className="relative w-32 h-32">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <path
                      className="text-zinc-800"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                    />
                    <path
                      className={`${palette.stroke} transition-all duration-700 ease-out`}
                      strokeDasharray={`${results.score}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`font-display text-3xl font-bold tracking-tight ${palette.text}`}>
                      {results.score}%
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {palette.label}
                    </span>
                  </div>
                </div>

                {scoreDelta !== null && scoreDelta !== 0 && (
                  <div
                    className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      scoreDelta > 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    <TrendingUp className="w-3 h-3" />
                    {scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`} vs previous
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                {breakdownItems.map((item) => {
                  const barPalette = getScorePalette(item.value);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400 font-medium">{item.label}</span>
                        <span className="font-mono font-semibold text-zinc-200">
                          {item.value}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barPalette.bar} transition-all duration-700`}
                          style={{ width: `${Math.max(4, Math.min(100, item.value))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Executive Advice */}
            <div className={`p-3.5 rounded-xl border ${palette.bg} ${palette.border} flex gap-3`}>
              <Lightbulb className={`w-4 h-4 shrink-0 mt-0.5 ${palette.text}`} />
              <p className="text-xs text-zinc-200 leading-relaxed">{results.advice}</p>
            </div>

            {/* ATS Guardrails & Market Knockout Alerts */}
            {allGuardAlerts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    ATS Guardrails &amp; Market Checks ({allGuardAlerts.length})
                  </h3>
                </div>
                <div className="space-y-2">
                  {allGuardAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-xl border text-xs space-y-0.5 ${getSeverityStyle(alert.severity)}`}
                    >
                      <p className="font-semibold">{alert.title}</p>
                      <p className="opacity-90 leading-relaxed text-[11px]">{alert.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top Priority Fixes */}
            {results.topFixes?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Priority Improvements
                </h3>
                <ul className="space-y-1.5">
                  {results.topFixes.map((fix, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-zinc-300 bg-zinc-950/50 border border-zinc-800/80 rounded-lg px-3 py-2 flex items-start gap-2"
                    >
                      <span className="text-indigo-400 font-mono font-semibold text-[11px] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span className="leading-relaxed">{fix}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Missing Keywords (Interactive) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-rose-400" />
                  <h3 className="text-xs font-semibold text-zinc-200">
                    Missing Keywords ({results.missing.length})
                  </h3>
                </div>
                {!resumeFile && results.missing.length > 0 && (
                  <span className="text-[11px] text-zinc-500">Click to queue for AI weave</span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {results.missing.length > 0 ? (
                  results.missing.map((word, i) => {
                    const isSelected = selectedMissingKeywords.includes(word);
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={Boolean(resumeFile)}
                        onClick={() => onToggleMissingKeyword(word)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                          isSelected
                            ? 'bg-violet-500/20 text-violet-200 border-violet-400/50 ring-1 ring-violet-400/30'
                            : 'bg-rose-500/10 text-rose-300 border-rose-500/20 hover:border-rose-400/50 hover:bg-rose-500/15'
                        } ${resumeFile ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        {isSelected ? (
                          <Check className="w-3 h-3 text-violet-300" />
                        ) : (
                          <Plus className="w-3 h-3 opacity-70" />
                        )}
                        {word}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-xs text-zinc-500 italic">
                    No major keywords missing — great alignment!
                  </p>
                )}
              </div>
            </div>

            {/* Matched Keywords */}
            <div className="space-y-2.5 pt-4 border-t border-zinc-800/80">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold text-zinc-200">
                  Matched Keywords ({results.matched.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {results.matched.length > 0 ? (
                  results.matched.map((word, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full text-xs font-medium"
                    >
                      <Check className="w-3 h-3" />
                      {word}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-zinc-500 italic">No direct keyword matches yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COVER LETTER STUDIO */}
        {results?.isJobDescription && !isAnalyzing && activeTab === 'cover' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-zinc-100">
                  Zero-Fluff Tailored Cover Letter
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  200–300 words, mirrors 2–3 exact JD requirements tied to your real work, zero self-disqualifying disclaimers.
                </p>
              </div>
              <button
                type="button"
                disabled={isGeneratingCoverLetter || !canUseAi}
                onClick={onGenerateCoverLetter}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white transition-colors"
              >
                {isGeneratingCoverLetter ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Drafting...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    {coverLetter ? 'Regenerate' : 'Generate Cover Letter'}
                  </>
                )}
              </button>
            </div>

            {!canUseAi && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-2 text-xs text-amber-200">
                <span>Connect a Gemini key in Settings to generate tailored cover letters.</span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 font-semibold"
                >
                  Settings
                </button>
              </div>
            )}

            {coverLetter ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-zinc-500">
                    {coverLetter.trim().split(/\s+/).length} words
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCover}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                    >
                      {copiedCover ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCover}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .txt
                    </button>
                    <button
                      type="button"
                      onClick={() => openPrintableResume(coverLetter)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF
                    </button>
                  </div>
                </div>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  className="w-full min-h-[340px] p-4 rounded-xl bg-zinc-950/70 border border-zinc-800 text-sm leading-relaxed text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                />
              </div>
            ) : (
              <div className="py-16 text-center text-xs text-zinc-500">
                Click <strong className="text-zinc-300">Generate Cover Letter</strong> above to draft a role-specific cover letter grounded strictly in your resume.
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REFINEMENT COACH CHAT */}
        {results?.isJobDescription && !isAnalyzing && activeTab === 'chat' && (
          <div className="bg-zinc-950/60 border border-zinc-800/90 rounded-xl flex flex-col h-[480px] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-2">
                  <Bot className="w-8 h-8 text-indigo-400/80 mb-2" />
                  <p className="text-xs font-medium text-zinc-300 mb-3">
                    Ask for bullet rewrites, knockout strategy, or double-tap fixes
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {CHAT_STARTERS.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        disabled={!canUseAi || isChatting}
                        onClick={() => onSendChat(starter)}
                        className="text-left px-2.5 py-1.5 rounded-lg text-[11px] bg-zinc-900 border border-zinc-800 hover:border-indigo-500/40 text-zinc-300 hover:text-indigo-200 transition-colors disabled:opacity-45"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <span className="whitespace-pre-wrap">{msg.text}</span>
                      ) : (
                        <>
                          <div
                            className="prose-chat"
                            dangerouslySetInnerHTML={{
                              __html: renderMarkdownToHtml(msg.text)
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => copyMessage(msg.text, i)}
                            className="mt-2 inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-200 transition-colors"
                          >
                            {copiedMsgIdx === i ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {isChatting && (
                <div className="flex justify-start">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSendChat();
              }}
              className="p-2.5 bg-zinc-900/90 border-t border-zinc-800 flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={
                  canUseAi
                    ? 'Ask Gemini for targeted advice or bullet rewrites...'
                    : 'Connect a Gemini API key in Settings to enable chat...'
                }
                disabled={!canUseAi || isChatting}
                className="flex-1 px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 text-zinc-200 placeholder-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/60 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!canUseAi || !chatInput.trim() || isChatting}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white rounded-lg transition-colors flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
