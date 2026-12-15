# ResumeGenie — Multi-Market AI ATS Compliance & Job-Search Studio

ResumeGenie is a modern, multi-market ATS compliance, resume tailoring, cover-letter generation, and application tracking studio built with React, Vite, Tailwind CSS, and Vercel Serverless Functions.

- **Live Web App:** https://resumegenie-three.vercel.app
- **Run Inside Claude Code / Cursor / Codex (Agensi Skill):** https://www.agensi.io/skills/resumegenie-ats-compliance-resume-tailoring

## Key Features

- **Multi-Market Job Modes:** Switch effortlessly between **Global / Regular Jobs**, **United States (US)**, **Canada — Regular**, **Canada — IRCC NOC 2021 TEER 0–3 Only**, **India Jobs**, **UK & Europe**, and **Remote / International** — plus Role Track and Seniority filters.
- **Battle-Tested ATS Guardrails:**
  - **Double-Tap Skill Verification:** Detects skills listed in `Skills` that aren't backed by a real `Experience` or `Projects` bullet.
  - **Proficiency-Label & Passive-Verb Blocker:** Catches weak phrases like `"Familiar with"`, `"Beginner"`, and `"Responsible for"`.
  - **LaTeX ATS Unicode Check:** Verifies `\input{glyphtounicode}` and `\pdfgentounicode=1` so ATS parsers don't garble ligatures.
  - **Knockout & Trap Detector:** Flags evergreen talent pools, commission-only/scam indicators, seniority mismatches, TEER 4/5 traps (in Canada TEER mode), and regional work-authorization/notice-period clauses.
- **Zero-Fluff Cover Letter Studio:** One-click 200–300 word tailored cover letters that mirror exact JD requirements tied to verified resume evidence — with zero self-disqualifying disclaimers, plus Copy, Download (`.txt`), and Print-to-PDF.
- **Application Tracker & Rejection Post-Mortem:** Built-in local tracker with automatic **duplicate URL/role warnings**, **per-company application cap heads-up**, **rejection pattern analytics**, and **CSV export**.
- **Actionable Keyword Queue & Line-by-Line Diff View:** Click any missing keyword to queue it for 1-click AI weaving, review every edit in a clean Diff view (`Keep Changes` / `Revert`), and track your score delta across iterations.
- **Zero-Friction Usability:** Works immediately in **Instant Local ATS Mode** or with **Google Gemini** (via server-side `GEMINI_API_KEY` on Vercel or BYOK in Settings) and built-in server-side `/api/fetch-job` URL importing.
