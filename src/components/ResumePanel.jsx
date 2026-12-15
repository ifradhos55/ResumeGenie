import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  Code,
  Eye,
  Copy,
  Check,
  Download,
  Printer,
  Undo2,
  Wand2,
  Sparkles,
  X,
  RefreshCw,
  GitCompare
} from 'lucide-react';
import { renderLatexToHtml, openPrintableResume, computeLineDiff } from '../lib/latex';
import { REWRITE_PRESETS } from '../lib/constants';

export default function ResumePanel({
  resumeText,
  setResumeText,
  resumeFile,
  setResumeFile,
  resumeMode,
  setResumeMode,
  previousResume,
  onUndoRewrite,
  onAcceptDiff,
  rewritePrompt,
  setRewritePrompt,
  isRewriting,
  onRewrite,
  selectedMissingKeywords,
  onRemoveSelectedKeyword,
  onWeaveSelectedKeywords,
  onNotify,
  onError
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showRewriteBar, setShowRewriteBar] = useState(false);
  const fileInputRef = useRef(null);

  const wordCount = resumeText.trim()
    ? resumeText.trim().split(/\s+/).length
    : 0;

  const isLatex = /\\(documentclass|begin\{document\}|section\*?|textbf|item)/.test(resumeText);

  const processFile = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (file.type === 'application/pdf' || ext === 'pdf') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = event.target.result.split(',')[1];
        setResumeFile({
          name: file.name,
          size: file.size,
          mimeType: 'application/pdf',
          base64: base64Data
        });
        setResumeMode('pdf');
        setShowRewriteBar(false);
        setResumeText('');
        onNotify?.(`Loaded PDF: ${file.name}`);
      };
      reader.readAsDataURL(file);
      return;
    }

    if (['tex', 'txt', 'md'].includes(ext) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = String(event.target.result || '');
        setResumeFile(null);
        setResumeText(content);
        setResumeMode('edit');
        onNotify?.(`Imported ${file.name}`);
      };
      reader.readAsText(file);
      return;
    }

    onError?.('Supported file formats: PDF, .tex, .txt, and .md');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleCopy = async () => {
    if (!resumeText.trim()) return;
    try {
      await navigator.clipboard.writeText(resumeText);
      setCopied(true);
      onNotify?.('Resume copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onError?.('Could not copy to clipboard');
    }
  };

  const handleDownload = () => {
    if (!resumeText.trim()) return;
    const ext = isLatex ? 'tex' : 'txt';
    const blob = new Blob([resumeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-tailored.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(`Downloaded resume-tailored.${ext}`);
  };

  const handlePrint = () => {
    if (!resumeText.trim()) return;
    const ok = openPrintableResume(resumeText);
    if (!ok) onError?.('Popup blocked — allow popups to print/save PDF.');
  };

  const diffLines =
    resumeMode === 'diff' && previousResume !== null
      ? computeLineDiff(previousResume, resumeText)
      : [];

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`relative bg-zinc-900/75 backdrop-blur-md rounded-2xl border transition-all overflow-hidden flex flex-col min-h-[430px] shadow-xl shadow-black/20 ${
        isDragging
          ? 'border-indigo-400 ring-2 ring-indigo-500/30'
          : 'border-zinc-800/90'
      }`}
    >
      {/* Top Toolbar */}
      <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-950/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
            <FileText className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-semibold text-sm text-zinc-100">
                Your Resume
              </h2>
              {!resumeFile && wordCount > 0 && (
                <span className="text-[11px] text-zinc-500 font-mono">
                  {wordCount} words {isLatex ? '· LaTeX' : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Upload button */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.tex,.txt,.md"
            className="hidden"
            onChange={(e) => {
              processFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg transition-colors"
            title="Upload PDF, .tex, .txt, or .md"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload</span>
          </button>

          {/* Segmented Mode Switcher */}
          <div className="inline-flex bg-zinc-950/90 p-0.5 rounded-lg border border-zinc-800/90">
            <button
              type="button"
              onClick={() => {
                setResumeMode('edit');
                setResumeFile(null);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                resumeMode === 'edit'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Code className="w-3 h-3" />
              Source
            </button>
            <button
              type="button"
              onClick={() => {
                setResumeMode('preview');
                setResumeFile(null);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                resumeMode === 'preview'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Eye className="w-3 h-3" />
              Preview
            </button>
            {previousResume !== null && (
              <button
                type="button"
                onClick={() => setResumeMode('diff')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                  resumeMode === 'diff'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-indigo-400 hover:text-indigo-300'
                }`}
              >
                <GitCompare className="w-3 h-3" />
                Diff
              </button>
            )}
          </div>

          {/* Export utilities */}
          {!resumeFile && resumeText.trim() && (
            <div className="inline-flex items-center gap-1 pl-1 border-l border-zinc-800">
              {previousResume !== null && (
                <button
                  type="button"
                  onClick={onUndoRewrite}
                  title="Revert to version before last AI rewrite"
                  className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10 transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                title="Copy source"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                title={`Download .${isLatex ? 'tex' : 'txt'}`}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePrint}
                title="Print / Save as PDF"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-20 bg-zinc-950/85 backdrop-blur-sm flex flex-col items-center justify-center border-2 border-dashed border-indigo-400 rounded-2xl pointer-events-none">
          <Upload className="w-10 h-10 text-indigo-400 mb-2" />
          <p className="text-sm font-semibold text-zinc-100">Drop your resume here</p>
          <p className="text-xs text-zinc-400 mt-1">PDF, LaTeX (.tex), or Plain Text (.txt / .md)</p>
        </div>
      )}

      {/* Main Content Area */}
      {resumeMode === 'pdf' && resumeFile ? (
        <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-zinc-950/20">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center mb-4">
            <span className="font-mono text-indigo-300 font-bold text-base">PDF</span>
          </div>
          <p className="text-zinc-100 font-semibold text-sm">{resumeFile.name}</p>
          <p className="text-zinc-500 text-xs mt-1 mb-5">
            {resumeFile.size ? `${(resumeFile.size / 1024).toFixed(1)} KB · ` : ''}
            Native multimodal PDF analysis ready with Gemini
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-medium transition-colors"
            >
              Replace PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setResumeMode('edit');
                setResumeFile(null);
              }}
              className="px-3.5 py-2 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-lg text-xs font-medium transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
      ) : resumeMode === 'diff' && previousResume !== null ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center justify-between gap-2 text-xs">
            <span className="text-indigo-200 font-medium">
              Reviewing AI Rewrite Changes
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onUndoRewrite}
                className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium transition-colors"
              >
                Revert
              </button>
              <button
                type="button"
                onClick={onAcceptDiff}
                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors"
              >
                Keep Changes
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-0.5 bg-zinc-950/40 max-h-[380px]">
            {diffLines.map((line, idx) => (
              <div
                key={idx}
                className={`px-2 py-0.5 rounded whitespace-pre-wrap break-words ${
                  line.type === 'added'
                    ? 'bg-emerald-500/15 text-emerald-300 border-l-2 border-emerald-400'
                    : line.type === 'removed'
                      ? 'bg-rose-500/15 text-rose-300/90 line-through border-l-2 border-rose-400'
                      : 'text-zinc-500'
                }`}
              >
                <span className="select-none mr-2 opacity-60">
                  {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                </span>
                {line.text || ' '}
              </div>
            ))}
          </div>
        </div>
      ) : resumeMode === 'edit' ? (
        <textarea
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          placeholder="Paste your LaTeX or plain-text resume here — or drag & drop a PDF, .tex, or .txt file..."
          className="w-full flex-1 min-h-[290px] p-4 resize-none bg-transparent focus:outline-none text-[13px] font-mono leading-relaxed text-zinc-200 placeholder-zinc-600"
          spellCheck="false"
        />
      ) : (
        <div
          className="w-full flex-1 min-h-[290px] max-h-[420px] p-6 overflow-y-auto bg-zinc-900/40"
          dangerouslySetInnerHTML={{ __html: renderLatexToHtml(resumeText) }}
        />
      )}

      {/* Selected Missing Keywords Queue Bar */}
      {!resumeFile && selectedMissingKeywords.length > 0 && (
        <div className="px-4 py-2.5 bg-violet-500/10 border-t border-violet-500/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-violet-300 mr-1">
              Queued to add:
            </span>
            {selectedMissingKeywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-500/20 text-violet-200 border border-violet-400/30"
              >
                {kw}
                <button
                  type="button"
                  onClick={() => onRemoveSelectedKeyword(kw)}
                  className="hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            disabled={isRewriting || !resumeText.trim()}
            onClick={onWeaveSelectedKeywords}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white shadow-sm transition-colors"
          >
            {isRewriting ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Weave into Resume
          </button>
        </div>
      )}

      {/* AI Rewrite Toolbar */}
      {!resumeFile && (
        <div className="border-t border-zinc-800/80 bg-zinc-950/50 px-4 py-3">
          {showRewriteBar ? (
            <div className="space-y-2.5">
              {/* Quick Presets */}
              <div className="flex flex-wrap gap-1.5">
                {REWRITE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isRewriting || !resumeText.trim()}
                    onClick={() => onRewrite(preset.prompt)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-900 border border-zinc-800 hover:border-indigo-500/40 hover:text-indigo-300 text-zinc-400 transition-colors disabled:opacity-40"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={rewritePrompt}
                  onChange={(e) => setRewritePrompt(e.target.value)}
                  placeholder="Describe how to rewrite your resume (e.g., Emphasize React & TypeScript architecture)..."
                  className="w-full sm:flex-1 px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/60 text-zinc-200 placeholder-zinc-600"
                  disabled={isRewriting}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && rewritePrompt.trim()) {
                      onRewrite(rewritePrompt);
                    }
                  }}
                />
                <div className="flex w-full sm:w-auto gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRewrite(rewritePrompt)}
                    disabled={isRewriting || !rewritePrompt.trim() || !resumeText.trim()}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isRewriting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Rewriting...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5" />
                        Rewrite
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRewriteBar(false)}
                    disabled={isRewriting}
                    className="px-2.5 py-2 text-xs text-zinc-500 hover:text-zinc-200 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowRewriteBar(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>AI Rewrite &amp; Tailoring Tools</span>
              </button>
              <button
                type="button"
                disabled={isRewriting || !resumeText.trim()}
                onClick={() => onRewrite(REWRITE_PRESETS[0].prompt)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-40 transition-colors"
              >
                {isRewriting ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                One-Click Tailor for JD
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
