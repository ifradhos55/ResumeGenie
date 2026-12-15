import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, AlertTriangle, RefreshCw, CheckCircle2 } from 'lucide-react';
import Header from './components/Header';
import SettingsModal from './components/SettingsModal';
import ResumePanel from './components/ResumePanel';
import JobPanel from './components/JobPanel';
import ResultsPanel from './components/ResultsPanel';
import { MOCK_RESUME, MOCK_JOB } from './lib/constants';
import {
  callGemini,
  checkServerCapabilities,
  fetchJobDescriptionFromUrl,
  getEffectiveClientGeminiKey
} from './lib/api';
import { analyzeLocally } from './lib/localAts';

const DRAFT_KEYS = {
  resume: 'resumegenie_draft_resume',
  job: 'resumegenie_draft_job',
  url: 'resumegenie_draft_url'
};

function loadDraft(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export default function App() {
  const [resumeText, setResumeText] = useState(() => loadDraft(DRAFT_KEYS.resume));
  const [jobText, setJobText] = useState(() => loadDraft(DRAFT_KEYS.job));
  const [jobUrl, setJobUrl] = useState(() => loadDraft(DRAFT_KEYS.url));
  const [jobMeta, setJobMeta] = useState(null);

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

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isScraping, setIsScraping] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewritePrompt, setRewritePrompt] = useState('');

  const [results, setResults] = useState(null);
  const [previousScore, setPreviousScore] = useState(null);
  const [selectedMissingKeywords, setSelectedMissingKeywords] = useState([]);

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

  // Refresh clock for rate-limit countdowns
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Check server API capabilities on mount
  useEffect(() => {
    checkServerCapabilities().then(setServerCapabilities);
  }, []);

  // Auto-save drafts to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEYS.resume, resumeText);
    } catch {
      // ignore
    }
  }, [resumeText]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEYS.job, jobText);
    } catch {
      // ignore
    }
  }, [jobText]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEYS.url, jobUrl);
    } catch {
      // ignore
    }
  }, [jobUrl]);

  const aiStatus = serverCapabilities.hasServerGeminiKey
    ? hasClientKey
      ? 'byok'
      : 'server'
    : hasClientKey
      ? 'byok'
      : 'local';

  const canUseAi = aiStatus === 'server' || aiStatus === 'byok';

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
        setJobMeta({ title: data.title, source: data.source });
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

    // If no Gemini key is available (neither server nor BYOK), run Instant Local ATS Mode
    if (!canUseAi) {
      if (resumeFile) {
        setError(
          'PDF analysis requires Gemini AI. Add a free Gemini API key in Settings, or paste your resume text for Instant Local ATS Mode.'
        );
        setIsAnalyzing(false);
        return;
      }
      setTimeout(() => {
        const localResult = analyzeLocally(resumeText, jobText);
        setResults(localResult);
        setIsAnalyzing(false);
      }, 320);
      return;
    }

    const prompt = `You are an expert technical recruiter and Applicant Tracking System (ATS).
First, evaluate whether the JOB DESCRIPTION text is a genuine job posting or career role specification.
If it is NOT a job description, set "isJobDescription" to false and set scores to 0 and arrays to [].
If it IS a job description, set "isJobDescription" to true and perform a thorough, honest ATS analysis comparing the RESUME to the JOB DESCRIPTION.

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
- advice: 2-sentence executive summary of fit and main lever to improve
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
      setResults({ ...parsed, mode: 'gemini' });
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
Update the user's resume according to this instruction:
"${cleanInstruction}"

Rules:
1. Preserve the exact format (if it is LaTeX, output valid complete LaTeX; if plain text, output clean plain text).
2. Keep the candidate's real companies, titles, and dates intact — never fabricate employers or degrees.
3. Return ONLY the updated resume text with no conversational commentary.

${jobText.trim() ? `TARGET JOB DESCRIPTION (for context):\n${jobText}\n` : ''}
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

  const handleToggleMissingKeyword = (kw) => {
    setSelectedMissingKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const handleWeaveSelectedKeywords = () => {
    if (selectedMissingKeywords.length === 0) return;
    handleRewrite(
      `Naturally incorporate these target keywords into the Skills section and relevant Experience bullets where they make truthful technical sense: ${selectedMissingKeywords.join(', ')}.`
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

Give concise, practical, specific advice grounded strictly in the resume and job description. Format clearly with markdown bullets and bold highlights when helpful.`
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

  const canAnalyze = Boolean((resumeText.trim() || resumeFile) && jobText.trim());

  return (
    <div className="min-h-screen bg-zinc-950 ambient-bg text-zinc-100 flex flex-col">
      <Header
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        cooldowns={cooldowns}
        now={now}
        aiStatus={aiStatus}
        onOpenSettings={() => setSettingsOpen(true)}
        onLoadExample={loadExample}
        onClearAll={clearAll}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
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
                    <span>Analyzing Resume &amp; Job Alignment...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {results
                        ? canUseAi
                          ? 'Re-Analyze Match with Gemini'
                          : 'Re-Analyze Match (Local ATS)'
                        : canUseAi
                          ? 'Analyze Match with Gemini AI'
                          : 'Analyze Match (Instant Local ATS)'}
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
              onOpenSettings={() => setSettingsOpen(true)}
              canUseAi={canUseAi}
              resumeFile={resumeFile}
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

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-100 text-xs font-medium shadow-2xl shadow-black/60">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
