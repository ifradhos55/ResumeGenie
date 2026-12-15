# ResumeGenie v2 — AI ATS Compliance & Resume Tailoring

ResumeGenie is a modern ATS compliance, keyword gap analysis, and resume tailoring studio built with React, Vite, Tailwind CSS, and Vercel Serverless Functions.

## Key Features

- **Zero-Friction Usability:** Works immediately in **Instant Local ATS Mode** with no API key required, or connect **Google Gemini** (via server-side `GEMINI_API_KEY` on Vercel or Bring-Your-Own-Key in the in-app Settings modal) for deep semantic scoring, native PDF analysis, AI rewrites, and interactive coaching.
- **Multi-Format Resume Workspace:** Drag-and-drop or paste **LaTeX (`.tex`)**, **Plain Text / Markdown**, or **PDF** resumes. Includes an upgraded XSS-safe LaTeX live preview, one-click Copy, Download (`.tex`/`.txt`), and Print-to-PDF export.
- **Actionable Keyword Queue & AI Diff View:** Click any missing keyword in the ATS dashboard to queue it, then weave selected keywords into your resume with one click. Every AI rewrite opens a line-by-line **Diff** view so you can keep or revert changes safely.
- **Built-in Job URL Importer:** Server-side `/api/fetch-job` extracts structured `JobPosting` JSON-LD and clean HTML text out of the box (with optional Firecrawl support for JS-rendered career boards).
- **Refinement Coach Chat:** Persistent, markdown-rendered Gemini chat grounded in your resume, job description, and latest match analysis, complete with one-click starter prompts.
- **Auto-Saved Drafts:** Resume, job description, and URL drafts persist automatically in `localStorage`.

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` if you want to supply default keys locally, or enter your Gemini API key directly in the in-app **Settings** modal.

## Deploying to Vercel

1. Push the repository and deploy with `vercel --prod` (or connect the GitHub repo in Vercel).
2. *(Optional, recommended)* Add `GEMINI_API_KEY` (and optionally `FIRECRAWL_API_KEY`) in **Vercel Project Settings → Environment Variables**. Keys stay server-side inside `/api/gemini` and `/api/fetch-job` and are never exposed in the client bundle.
