import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, AlertTriangle, RefreshCw, CheckCircle2 } from 'lucide-react';
import Header from './components/Header';
import MarketBar from './components/MarketBar';
import SettingsModal from './components/SettingsModal';
import TrackerModal from './components/TrackerModal';
import ResumePanel from './components/ResumePanel';
import JobPanel from './components/JobPanel';
import ResultsPanel from './components/ResultsPanel';
import { MOCK_RESUME, MOCK_JOB, MARKET_MODES, ROLE_TRACKS, SENIORITY_LEVELS } from './lib/constants';
import {
  callGemini,
  checkServerCapabilities,
  fetchJobDescriptionFromUrl,
  getEffectiveClientGeminiKey
} from './lib/api';
import { analyzeLocally } from './lib/localAts';
import { runAtsComplianceAudit } from './lib/atsGuard';
import {
  loadApplications,
  saveApplications,
  findDuplicateApplication
} from './lib/tracker';

const DRAFT_KEYS = {
  resume: 'resumegenie_draft_resume',
  job: 'resumegenie_draft_job',
  url: 'resumegenie_draft_url',
  market: 'resumegenie_market_mode',
  track: 'resumegenie_role_track',
  seniority: 'resumegenie_seniority'
};

function loadDraft(key, fallback = '') {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [resumeText, setResumeText] = useState(() => loadDraft(DRAFT_KEYS.resume));
  const [jobText, setJobText] = useState(() => loadDraft(DRAFT_KEYS.job));
  const [jobUrl, setJobUrl] = useState(() => loadDraft(DRAFT_KEYS.url));
  const [jobMeta, setJobMeta] = useState(null);

  const [marketMode, setMarketMode] = useState(() => loadDraft(DRAFT_KEYS.market, 'global'));
  const [roleTrack, setRoleTrack] = useState(() => loadDraft(DRAFT_KEYS.track, 'auto'));
  const [seniority, setSeniority] = useState(() => loadDraft(DRAFT_KEYS.seniority, 'any'));

  const [resumeMode, setResumeMode] = useState('edit'); // 'edit' | 'preview' | 'diff' | 'pdf'
  const [resumeFile, setResumeFile] = useState(null);
  const [previousResume, setPreviousResume] = useState(null);

  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [cooldowns, setCooldowns] = useState({});
  const [now, setNow] = useState(Date.now());

  const [serverCapabilities, setServerCapabilities] = useState({
    proxyAvailable: false,
    hasServerGeminiKey: false,
    hasServerFirecrawlKey: false
  });
  const [hasClientKey, setHasClientKey] = useState(() => Boolean(getEffectiveClientGeminiKey()));
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [applications, setApplications] = useState(() => loadApplications());
  const [trackerOpen, setTrackerOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isScraping, setIsScraping] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [isGeneratingCoverLetter, setIsGeneratingCoverLetter] = useState(false);
  const [rewritePrompt, setRewritePrompt] = useState('');

  const [results, setResults] = useState(null);
  const [previousScore, setPreviousScore] = useState(null);
  const [selectedMissingKeywords, setSelectedMissingKeywords] = useState([]);
  const [coverLetter, setCoverLetter] = useState('');

  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    checkServerCapabilities().then(setServerCapabilities);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEYS.resume, resumeText);
      localStorage.setItem(DRAFT_KEYS.job, jobText);
      localStorage.setItem(DRAFT_KEYS.url, jobUrl);
      localStorage.setItem(DRAFT_KEYS.market, marketMode);
      localStorage.setItem(DRAFT_KEYS.track, roleTrack);
      localStorage.setItem(DRAFT_KEYS.seniority, seniority);
    } catch {
      // ignore
    }
  }, [resumeText, jobText, jobUrl, marketMode, roleTrack, seniority]);

  useEffect(() => {
    saveApplications(applications);
  }, [applications]);

  const aiStatus = serverCapabilities.hasServerGeminiKey
    ? hasClientKey
      ? 'byok'
      : 'server'
    : hasClientKey
      ? 'byok'
      : 'local';

  const canUseAi = aiStatus === 'server' || aiStatus === 'byok';

  const duplicateWarning = jobUrl.trim()
    ? findDuplicateApplication(applications, { url: jobUrl })
    : null;

  const activeMarketObj = MARKET_MODES.find((m) => m.id === marketMode) || MARKET_MODES[0];
  const activeTrackObj = ROLE_TRACKS.find((t) => t.id === roleTrack) || ROLE_TRACKS[0];
  const activeSeniorityObj = SENIORITY_LEVELS.find((s) => s.id === seniority) || SENIORITY_LEVELS[0];

  const handleKeysUpdated = () => {
    setHasClientKey(Boolean(getEffectiveClientGeminiKey()));
    showToast('API settings saved');
  };

  const handleCooldown = (model, until) => {
    setCooldowns((prev) => ({ ...prev, [model]: until }));
  };

  const loadExample = () => {
    setResumeText(MOCK_RESUME);
    setJobText(MOCK_JOB);
    setJobUrl('');
    setJobMeta(null);
    setResumeFile(null);
    setResumeMode('edit');
    setPreviousResume(null);
    setResults(null);
    setPreviousScore(null);
    setSelectedMissingKeywords([]);
    setCoverLetter('');
    setChatMessages([]);
    setError(null);
    showToast('Loaded sample LaTeX resume & Senior Frontend JD');
  };

  const clearAll = () => {
    setResumeText('');
    setJobText('');
    setJobUrl('');
    setJobMeta(null);
    setResumeFile(null);
    setResumeMode('edit');
    setPreviousResume(null);
    setResults(null);
    setPreviousScore(null);
    setSelectedMissingKeywords([]);
    setCoverLetter('');
    setChatMessages([]);
    setChatInput('');
    setError(null);
    showToast('Workspace cleared');
  };

  const handleFetchJobUrl = async () => {
    if (!jobUrl.trim()) return;
    setIsScraping(true);
    setError(null);

    try {
      const data = await fetchJobDescriptionFromUrl(jobUrl);
      if (data?.text) {
        setJobText(data.text);
        setJobMeta({ title: data.title, company: data.company, source: data.source });
        showToast(`Imported job description (${data.source || 'web'})`);
      } else {
        throw new Error('Could not extract job text from that URL.');
      }
    } catch (err) {
      setError(err?.message || 'Failed to fetch job description from URL.');
    } finally {
      setIsScraping(false);
    }
  };

  const handleAnalyze = async () => {
    if ((!resumeText.trim() && !resumeFile) || !jobText.trim()) return;

    setIsAnalyzing(true);
    setError(null);
    if (results?.isJobDescription) {
      setPreviousScore(results.score);
    }
    setSelectedMissingKeywords([]);

    const compliance = runAtsComplianceAudit({
      resumeText,
      jobText,
      marketMode,
      seniority,
      roleTrack
    });

    if (!canUseAi) {
      if (resumeFile) {
        setError(
          'PDF analysis requires Gemini AI. Add a free Gemini API key in Settings, or paste your resume text for Instant Local ATS Mode.'
        );
        setIsAnalyzing(false);
        return;
      }
      setTimeout(() => {
        const localResult = analyzeLocally(resumeText, jobText, {
          marketMode,
          seniority,
          roleTrack
        });
        setResults(localResult);
        setIsAnalyzing(false);
      }, 300);
      return;
    }

    const prompt = `You are an expert technical recruiter and Applicant Tracking System (ATS) specialist.
Target Market: ${activeMarketObj.label} — ${activeMarketObj.guidance}
Target Role Track: ${activeTrackObj.label}
Target Seniority: ${activeSeniorityObj.label}

First, evaluate whether the JOB DESCRIPTION text is a genuine job posting or career role specification.
If it is NOT a job description, set "isJobDescription" to false and set scores to 0 and arrays to [].
If it IS a job description, set "isJobDescription" to true and perform a thorough, honest ATS analysis comparing the RESUME to the JOB DESCRIPTION.
Apply strict ATS best practices:
- Check the "double-tap rule": skills listed in Skills should also be proven in Experience or Projects bullets.
- Flag weak proficiency qualifiers ("Familiar with", "Beginner") or passive phrasing ("Responsible for").
- Apply the Target Market rules above (e.g., if Canada TEER 0-3 Only, check NOC 2021 TEER eligibility; if US/UK/EU/India/Remote, flag relevant authorization, notice-period, or location knockouts).

Return strictly valid JSON with:
- isJobDescription: boolean
- score: integer 0-100 overall ATS match score
- breakdown: object with integer 0-100 scores for:
  - skills (technical & domain skill overlap)
  - keywords (exact & semantic ATS keyword coverage)
  - experience (seniority, scope & years alignment)
  - impact (quantified results, clarity & ATS readability)
- matched: array of concise strings (key skills/tools/qualifications present in both)
- missing: array of concise strings (important skills/tools/requirements in JD missing from resume, ordered by priority)
- advice: 2-sentence executive summary of fit, market eligibility, and main lever to improve
- topFixes: array of exactly 3 short, specific, actionable recommendations for the candidate

${resumeFile ? 'RESUME IS ATTACHED AS A PDF DOCUMENT.' : `RESUME:\n${resumeText}`}

JOB DESCRIPTION:
${jobText}`;

    const parts = [{ text: prompt }];
    if (resumeFile) {
      parts.push({
        inlineData: {
          mimeType: resumeFile.mimeType,
          data: resumeFile.base64
        }
      });
    }

    const payload = {
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            isJobDescription: { type: 'BOOLEAN' },
            score: { type: 'INTEGER' },
            breakdown: {
              type: 'OBJECT',
              properties: {
                skills: { type: 'INTEGER' },
                keywords: { type: 'INTEGER' },
                experience: { type: 'INTEGER' },
                impact: { type: 'INTEGER' }
              },
              required: ['skills', 'keywords', 'experience', 'impact']
            },
            matched: { type: 'ARRAY', items: { type: 'STRING' } },
            missing: { type: 'ARRAY', items: { type: 'STRING' } },
            advice: { type: 'STRING' },
            topFixes: { type: 'ARRAY', items: { type: 'STRING' } }
          },
          required: [
            'isJobDescription',
            'score',
            'breakdown',
            'matched',
            'missing',
            'advice',
            'topFixes'
          ]
        }
      }
    };

    try {
      const data = await callGemini({
        model: selectedModel,
        payload,
        onCooldown: handleCooldown
      });
      const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!resultText) throw new Error('Empty response from Gemini.');

      const parsed = JSON.parse(resultText);
      setResults({ ...parsed, compliance, mode: 'gemini' });
      setChatMessages([]);
    } catch (err) {
      const msg = err?.message || 'Analysis failed.';
      if (msg.startsWith('RATE_LIMIT:')) {
        setError(
          'Gemini rate limit reached. Try switching to Gemini 2.5 Flash-Lite in the model menu or wait a moment.'
        );
      } else if (msg.startsWith('NO_API_KEY:') || msg.startsWith('AUTH_ERROR:')) {
        setError(msg.replace(/^(NO_API_KEY:|AUTH_ERROR:)\s*/, ''));
        setSettingsOpen(true);
      } else {
        setError(msg);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRewrite = async (instruction) => {
    const cleanInstruction = (instruction || '').trim();
    if (!resumeText.trim() || !cleanInstruction) return;

    if (!canUseAi) {
      setError('AI Rewriting requires a Gemini API key. Add one in Settings to enable it.');
      setSettingsOpen(true);
      return;
    }

    setIsRewriting(true);
    setError(null);

    const prompt = `You are an expert executive resume writer and LaTeX/ATS specialist.
Target Market: ${activeMarketObj.label}
Target Track: ${activeTrackObj.label}
Update the user's resume according to this instruction:
"${cleanInstruction}"

Strict Rules:
1. Preserve the exact format (if LaTeX, output valid complete LaTeX keeping \\input{glyphtounicode} and \\pdfgentounicode=1 if present; if plain text, output clean plain text).
2. Keep the candidate's real companies, titles, and dates intact — never fabricate employers, degrees, or fake metrics (use [X] if a real number is needed).
3. Enforce the double-tap rule (high-priority skills in Skills should be backed by a real Experience/Projects bullet).
4. Never include proficiency labels ("Familiar with", "Beginner", "Basic knowledge") or passive "Responsible for" phrasing.
5. Return ONLY the updated resume text with no conversational commentary.

${jobText.trim() ? `TARGET JOB DESCRIPTION:\n${jobText}\n` : ''}
CURRENT RESUME:
${resumeText}`;

    try {
      const data = await callGemini({
        model: selectedModel,
        payload: { contents: [{ parts: [{ text: prompt }] }] },
        onCooldown: handleCooldown
      });

      let updated = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!updated) throw new Error('Invalid response from Gemini.');

      updated = updated
        .replace(/^```[a-z]*\n/i, '')
        .replace(/```$/i, '')
        .trim();

      setPreviousResume(resumeText);
      setResumeText(updated);
      setRewritePrompt('');
      setResumeMode('diff');
      setSelectedMissingKeywords([]);
      showToast('Resume updated — review changes in Diff view');
    } catch (err) {
      const msg = err?.message || 'Failed to rewrite resume.';
      if (msg.startsWith('RATE_LIMIT:')) {
        setError('Rate limit reached. Switch to Flash-Lite or wait a few seconds.');
      } else {
        setError(msg.replace(/^(NO_API_KEY:|AUTH_ERROR:)\s*/, ''));
      }
    } finally {
      setIsRewriting(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    if ((!resumeText.trim() && !resumeFile) || !jobText.trim() || !canUseAi) return;
    setIsGeneratingCoverLetter(true);
    setError(null);

    const prompt = `You are an expert career strategist writing a crisp, factual, high-converting cover letter.
Target Market: ${activeMarketObj.label}

Rules:
1. Length: 200 to 300 words across 3 to 4 short paragraphs.
2. Mirror 2 to 3 of the job description's exact top requirements and tie each to real, verified experience or projects from the candidate's resume.
3. Direct, human, factual tone — NO buzzword stuffing, NO robotic filler ("I am writing to express my keen interest"), and NO em-dashes.
4. NEVER write self-disqualifying disclaimers (never say "Although I have not used X..." or "I lack experience in Y..."). Stay 100% truthful while centering every paragraph on verified fit.
5. Do not mention visa sponsorship.
6. Output ONLY the clean cover letter text ready to copy or export.

${resumeFile ? 'RESUME IS ATTACHED AS A PDF DOCUMENT.' : `RESUME:\n${resumeText}`}

JOB DESCRIPTION:
${jobText}`;

    const parts = [{ text: prompt }];
    if (resumeFile) {
      parts.push({
        inlineData: {
          mimeType: resumeFile.mimeType,
          data: resumeFile.base64
        }
      });
    }

    try {
      const data = await callGemini({
        model: selectedModel,
        payload: { contents: [{ parts }] },
        onCooldown: handleCooldown
      });
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) throw new Error('Could not generate cover letter.');
      setCoverLetter(text);
      showToast('Tailored cover letter ready');
    } catch (err) {
      setError(err?.message?.replace(/^(NO_API_KEY:|AUTH_ERROR:|RATE_LIMIT:)\s*/, '') || 'Failed to generate cover letter.');
    } finally {
      setIsGeneratingCoverLetter(false);
    }
  };

  const handleToggleMissingKeyword = (kw) => {
    setSelectedMissingKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const handleWeaveSelectedKeywords = () => {
    if (selectedMissingKeywords.length === 0) return;
    handleRewrite(
      `Naturally incorporate these target keywords into the Skills section AND prove each one in a relevant Experience or Projects bullet (double-tap rule) where truthful: ${selectedMissingKeywords.join(', ')}.`
    );
  };

  const handleUndoRewrite = () => {
    if (previousResume === null) return;
    setResumeText(previousResume);
    setPreviousResume(null);
    setResumeMode('edit');
    showToast('Reverted to previous version');
  };

  const handleAcceptDiff = () => {
    setPreviousResume(null);
    setResumeMode('preview');
    showToast('Changes kept — re-run Analyze to see your new score');
  };

  const handleSendChat = async (overrideMessage) => {
    const userText = (typeof overrideMessage === 'string' ? overrideMessage : chatInput).trim();
    if (!userText || isChatting || !canUseAi) return;

    if (typeof overrideMessage !== 'string') setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setIsChatting(true);

    try {
      const history = chatMessages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const payload = {
        systemInstruction: {
          parts: [
            {
              text: `You are ResumeGenie, an expert ATS strategist and technical recruiter.
Target Market: ${activeMarketObj.label} (${activeMarketObj.guidance})
Target Track: ${activeTrackObj.label} | Seniority: ${activeSeniorityObj.label}

Context:
--- RESUME ---
${resumeFile ? 'RESUME IS ATTACHED AS A PDF DOCUMENT.' : resumeText}

--- JOB DESCRIPTION ---
${jobText}

--- LATEST MATCH ANALYSIS ---
Score: ${results?.score ?? 0}/100
Summary: ${results?.advice || ''}
Matched Keywords: ${results?.matched?.join(', ') || 'None'}
Missing Keywords: ${results?.missing?.join(', ') || 'None'}

Give concise, practical, specific advice grounded strictly in the resume and job description. Enforce truthfulness (never invent employers/metrics) and the double-tap skill rule.`
            },
            ...(resumeFile
              ? [{ inlineData: { mimeType: resumeFile.mimeType, data: resumeFile.base64 } }]
              : [])
          ]
        },
        contents: [...history, { role: 'user', parts: [{ text: userText }] }]
      };

      const data = await callGemini({
        model: selectedModel,
        payload,
        onCooldown: handleCooldown
      });

      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I couldn't generate a response. Please try again.";
      setChatMessages((prev) => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: `**Error:** ${err?.message?.replace(/^(NO_API_KEY:|AUTH_ERROR:|RATE_LIMIT:)\s*/, '') || 'Chat request failed.'}`
        }
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  const handleAddApplication = (entry) => {
    setApplications((prev) => [entry, ...prev]);
    showToast(`Logged ${entry.company} — ${entry.role}`);
  };

  const handleUpdateApplication = (id, patch) => {
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const handleDeleteApplication = (id) => {
    setApplications((prev) => prev.filter((a) => a.id !== id));
  };

  const canAnalyze = Boolean((resumeText.trim() || resumeFile) && jobText.trim());

  // Best-effort role title extraction for tracker prefill
  const inferredRole =
    jobMeta?.title || (jobText.trim().split('\n')[0] || '').slice(0, 80);

  return (
    <div className="min-h-screen bg-zinc-950 ambient-bg text-zinc-100 flex flex-col">
      <Header
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        cooldowns={cooldowns}
        now={now}
        aiStatus={aiStatus}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenTracker={() => setTrackerOpen(true)}
        trackerCount={applications.length}
        onLoadExample={loadExample}
        onClearAll={clearAll}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Global Market, Track & Seniority Selector */}
        <MarketBar
          marketMode={marketMode}
          setMarketMode={setMarketMode}
          roleTrack={roleTrack}
          setRoleTrack={setRoleTrack}
          seniority={seniority}
          setSeniority={setSeniority}
        />

        {/* Duplicate Application Guard Banner */}
        {duplicateWarning && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Duplicate Guard:</strong> This job URL is already in your tracker as{' '}
                <strong>{duplicateWarning.match.company}</strong> — {duplicateWarning.match.role} ({duplicateWarning.match.status} on {duplicateWarning.match.date}).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 font-semibold"
            >
              View Tracker
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Workspace */}
          <div className="lg:col-span-7 space-y-5">
            <ResumePanel
              resumeText={resumeText}
              setResumeText={setResumeText}
              resumeFile={resumeFile}
              setResumeFile={setResumeFile}
              resumeMode={resumeMode}
              setResumeMode={setResumeMode}
              previousResume={previousResume}
              onUndoRewrite={handleUndoRewrite}
              onAcceptDiff={handleAcceptDiff}
              rewritePrompt={rewritePrompt}
              setRewritePrompt={setRewritePrompt}
              isRewriting={isRewriting}
              onRewrite={handleRewrite}
              selectedMissingKeywords={selectedMissingKeywords}
              onRemoveSelectedKeyword={handleToggleMissingKeyword}
              onWeaveSelectedKeywords={handleWeaveSelectedKeywords}
              onNotify={showToast}
              onError={setError}
            />

            <JobPanel
              jobUrl={jobUrl}
              setJobUrl={setJobUrl}
              jobText={jobText}
              setJobText={setJobText}
              jobMeta={jobMeta}
              isScraping={isScraping}
              onFetchUrl={handleFetchJobUrl}
            />

            {/* Primary CTA */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !canAnalyze}
                className={`w-full py-3.5 px-6 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                  isAnalyzing
                    ? 'bg-indigo-600/60 text-white cursor-wait'
                    : !canAnalyze
                      ? 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-110 text-white shadow-lg shadow-indigo-500/20'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Analyzing Resume &amp; Market Compliance...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {results
                        ? canUseAi
                          ? `Re-Analyze (${activeMarketObj.shortLabel})`
                          : `Re-Analyze Local ATS (${activeMarketObj.shortLabel})`
                        : canUseAi
                          ? `Analyze Match with Gemini (${activeMarketObj.shortLabel})`
                          : `Analyze Match — Local ATS (${activeMarketObj.shortLabel})`}
                    </span>
                  </>
                )}
              </button>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Intelligence Panel */}
          <div className="lg:col-span-5">
            <ResultsPanel
              results={results}
              previousScore={previousScore}
              isAnalyzing={isAnalyzing}
              selectedMissingKeywords={selectedMissingKeywords}
              onToggleMissingKeyword={handleToggleMissingKeyword}
              chatMessages={chatMessages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              isChatting={isChatting}
              onSendChat={handleSendChat}
              coverLetter={coverLetter}
              setCoverLetter={setCoverLetter}
              isGeneratingCoverLetter={isGeneratingCoverLetter}
              onGenerateCoverLetter={handleGenerateCoverLetter}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenTrackerForCurrent={() => setTrackerOpen(true)}
              canUseAi={canUseAi}
              resumeFile={resumeFile}
              onNotify={showToast}
            />
          </div>
        </div>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        serverCapabilities={serverCapabilities}
        onKeysUpdated={handleKeysUpdated}
      />

      <TrackerModal
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        applications={applications}
        onAddApplication={handleAddApplication}
        onUpdateApplication={handleUpdateApplication}
        onDeleteApplication={handleDeleteApplication}
        prefill={{
          company: jobMeta?.company || '',
          role: inferredRole,
          url: jobUrl,
          marketMode,
          score: results?.isJobDescription ? results.score : null
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-100 text-xs font-medium shadow-2xl shadow-black/60">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
