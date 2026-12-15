import React, { useState, useEffect } from 'react';
import {
  X,
  ClipboardList,
  Plus,
  Download,
  Trash2,
  AlertTriangle,
  BarChart3,
  ExternalLink
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  REJECTION_REASONS,
  findDuplicateApplication,
  getCompanyApplicationCount,
  summarizeRejections,
  exportApplicationsCsv
} from '../lib/tracker';
import { MARKET_MODES } from '../lib/constants';

const STATUS_BADGE = {
  Saved: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  Applied: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Interview: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Offer: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Skipped: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
};

export default function TrackerModal({
  isOpen,
  onClose,
  applications,
  onAddApplication,
  onUpdateApplication,
  onDeleteApplication,
  prefill
}) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState('Applied');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen && prefill) {
      setCompany(prefill.company || '');
      setRole(prefill.role || '');
      setUrl(prefill.url || '');
      setStatus('Applied');
      setNotes('');
    }
  }, [isOpen, prefill]);

  if (!isOpen) return null;

  const duplicate = findDuplicateApplication(applications, { url, company, role });
  const companyCount = getCompanyApplicationCount(applications, company);
  const rejectionSummary = summarizeRejections(applications);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    onAddApplication({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString().slice(0, 10),
      company: company.trim(),
      role: role.trim(),
      url: url.trim(),
      market:
        MARKET_MODES.find((m) => m.id === prefill?.marketMode)?.shortLabel || 'Global',
      score: prefill?.score ?? null,
      status,
      rejectionReason: status === 'Rejected' ? REJECTION_REASONS[0] : '',
      notes: notes.trim()
    });
    setCompany('');
    setRole('');
    setUrl('');
    setNotes('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Application Tracker and Rejection Post-Mortem"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <ClipboardList className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-zinc-100 text-base">
                Application Tracker &amp; Post-Mortem
              </h2>
              <p className="text-xs text-zinc-400">
                Duplicate guard, per-company cap check &amp; rejection pattern analytics (saved locally)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {applications.length > 0 && (
              <button
                type="button"
                onClick={() => exportApplicationsCsv(applications)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Log Form */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/90 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Log Application
              </h3>
              {prefill?.score !== null && prefill?.score !== undefined && (
                <span className="text-[11px] text-indigo-300 font-mono">
                  Current ATS Score: {prefill.score}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company *"
                className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              />
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role Title *"
                className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s} className="bg-zinc-900">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Job URL (optional — enables duplicate check)"
                className="sm:col-span-2 px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add to Tracker
              </button>
            </div>

            {duplicate && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  Duplicate detected: already logged <strong>{duplicate.match.company}</strong> —{' '}
                  {duplicate.match.role} ({duplicate.match.status} on {duplicate.match.date}).
                </span>
              </div>
            )}

            {!duplicate && companyCount >= 2 && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>
                  Company cap heads-up: you already have {companyCount} active/past applications at{' '}
                  <strong>{company}</strong>. Many ATS portals cap applications per 90 days.
                </span>
              </div>
            )}
          </form>

          {/* Rejection Post-Mortem Summary */}
          {rejectionSummary.totalRejected > 0 && (
            <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-2.5">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-rose-400" />
                <h3 className="text-xs font-semibold text-rose-200">
                  Rejection Post-Mortem Patterns ({rejectionSummary.totalRejected} tracked)
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {rejectionSummary.patterns.map((p) => (
                  <span
                    key={p.reason}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-zinc-900 border border-rose-500/25 text-zinc-200"
                  >
                    <span className="font-mono font-bold text-rose-400">{p.count}×</span>
                    <span>{p.reason}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Applications Table */}
          {applications.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              No applications tracked yet. Log your first role above to activate duplicate protection and rejection pattern insights.
            </div>
          ) : (
            <div className="space-y-2">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-zinc-100">{app.company}</span>
                      <span className="text-xs text-zinc-400">— {app.role}</span>
                      {app.score !== null && app.score !== undefined && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-indigo-300">
                          {app.score}% ATS
                        </span>
                      )}
                      {app.market && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                          {app.market}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                      <span>{app.date}</span>
                      {app.url && (
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                        >
                          Job Link
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        onUpdateApplication(app.id, {
                          status: e.target.value,
                          rejectionReason:
                            e.target.value === 'Rejected'
                              ? app.rejectionReason || REJECTION_REASONS[0]
                              : ''
                        })
                      }
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg border focus:outline-none cursor-pointer ${
                        STATUS_BADGE[app.status] || STATUS_BADGE.Saved
                      }`}
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-zinc-900 text-zinc-200">
                          {s}
                        </option>
                      ))}
                    </select>

                    {app.status === 'Rejected' && (
                      <select
                        value={app.rejectionReason || REJECTION_REASONS[0]}
                        onChange={(e) =>
                          onUpdateApplication(app.id, { rejectionReason: e.target.value })
                        }
                        className="px-2 py-1 text-[11px] bg-zinc-900 border border-rose-500/30 rounded-lg text-rose-200 focus:outline-none"
                      >
                        {REJECTION_REASONS.map((r) => (
                          <option key={r} value={r} className="bg-zinc-900 text-zinc-200">
                            {r}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteApplication(app.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Remove entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
