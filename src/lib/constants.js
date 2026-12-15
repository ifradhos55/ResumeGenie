export const AGENSI_SKILL_URL =
  'https://www.agensi.io/skills/resumegenie-ats-compliance-resume-tailoring';

export const MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    tag: 'Recommended',
    description: 'Fast, balanced semantic ATS analysis & rewrites'
  },
  {
    id: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash-Lite',
    tag: 'Fastest',
    description: 'Ultra-low latency & highest free-tier quota'
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    tag: 'Deep Reasoning',
    description: 'Highest precision for senior & specialized roles'
  }
];

export const MARKET_MODES = [
  {
    id: 'global',
    label: 'Global / Regular Jobs',
    shortLabel: 'Global',
    flag: '🌍',
    description: 'All industries & regions — standard ATS compliance with no immigration filter.',
    guidance:
      'Apply universal ATS best practices across Greenhouse, Lever, Workday, and Ashby. Flag evergreen talent pools and seniority mismatches.'
  },
  {
    id: 'us',
    label: 'United States (US)',
    shortLabel: 'US Jobs',
    flag: '🇺🇸',
    description: 'US ATS norms (1-page focus, H-1B/OPT/clearance knockout detection).',
    guidance:
      'Evaluate for US ATS standards (concise 1-page for <10 yrs, strong metrics). Flag US work authorization, security clearance, or "no sponsorship" knockout clauses.'
  },
  {
    id: 'ca_regular',
    label: 'Canada — Regular Jobs',
    shortLabel: 'Canada',
    flag: '🇨🇦',
    description: 'Canadian hiring norms across all provinces & remote roles.',
    guidance:
      'Evaluate for Canadian ATS standards (no photo/DOB, clear city/province, concise impact). Flag Canadian work authorization or sponsorship knockouts.'
  },
  {
    id: 'ca_teer',
    label: 'Canada — IRCC TEER 0–3 Only',
    shortLabel: 'CA TEER 0–3',
    flag: '🍁',
    description: 'Express Entry / PGWP eligibility filter — verifies NOC 2021 TEER 0–3 and flags TEER 4–5 traps.',
    guidance:
      'Strictly verify whether the job title and duties align with Canada IRCC NOC 2021 TEER 0, 1, 2, or 3 (management, professional, technical, or skilled supervisory/admin). Explicitly warn if the role appears to be TEER 4 or 5 (entry-level clerical, retail clerk, cashier, labourer, food counter attendant) or has future-sponsorship knockouts.'
  },
  {
    id: 'india',
    label: 'India Jobs',
    shortLabel: 'India',
    flag: '🇮🇳',
    description: 'India tech & enterprise hiring (Naukri/LinkedIn/Instahyre, CTC & notice-period awareness).',
    guidance:
      'Evaluate for Indian tech & corporate ATS screening (strong DSA/stack keywords, project scale, internships/experience). Flag bond clauses, strict notice-period filters, or CTC/batch restrictions.'
  },
  {
    id: 'uk_eu',
    label: 'UK & Europe',
    shortLabel: 'UK / EU',
    flag: '🇬🇧',
    description: 'UK/EU CV standards (1–2 pages, Skilled Worker / Blue Card & language checks).',
    guidance:
      'Evaluate for UK & European CV expectations (1–2 pages, clear role scope). Flag Right-to-Work / Skilled Worker visa knockouts and mandatory local language requirements.'
  },
  {
    id: 'remote',
    label: 'Remote / International',
    shortLabel: 'Remote',
    flag: '🌐',
    description: 'Async & distributed teams — timezone, contractor/EOR & autonomy signals.',
    guidance:
      'Evaluate for remote-first hiring (self-directed ownership, async documentation, distributed collaboration). Flag hidden geo-restrictions (e.g., "Remote - US Only") or timezone locks.'
  }
];

export const ROLE_TRACKS = [
  { id: 'auto', label: 'Auto-Detect Track' },
  { id: 'fullstack', label: 'Full-Stack / Frontend' },
  { id: 'backend', label: 'Backend / Systems' },
  { id: 'qa_it', label: 'QA / IT Support / DevOps' },
  { id: 'data_ai', label: 'Data / AI / ML' },
  { id: 'ops_ecom', label: 'Operations / E-Commerce' },
  { id: 'product_biz', label: 'Product / Design / Business' },
  { id: 'general', label: 'General / Non-Tech' }
];

export const SENIORITY_LEVELS = [
  { id: 'any', label: 'Any Level' },
  { id: 'entry', label: 'Entry / Junior (0–2 yrs)' },
  { id: 'mid', label: 'Mid-Level (2–5 yrs)' },
  { id: 'senior', label: 'Senior / Staff (5+ yrs)' }
];

export const REWRITE_PRESETS = [
  {
    label: 'Tailor for this JD',
    prompt:
      'Tailor my headline/summary, skills, and experience bullets to strongly align with the target job description using exact JD terminology where truthful. Enforce the double-tap rule (every high-priority skill in Skills must be backed by an Experience or Projects line) and remove any proficiency labels like "Familiar with".'
  },
  {
    label: 'Role-Targeted Headline',
    prompt:
      'Replace any generic Professional Summary with a crisp, ATS-targeted role headline mirroring the posting title and my top 2-3 verified domains, and reorder bullets inside each role so the most relevant bullet leads.'
  },
  {
    label: 'Quantify impact',
    prompt:
      'Strengthen the experience bullets with engineering action verbs (Engineered, Implemented, Built, Deployed, Optimized, Automated), clearer scope, and [X] placeholders only where a real metric should be filled in by the candidate.'
  },
  {
    label: 'Fix Double-Tap & ATS',
    prompt:
      'Fix ATS compliance issues: ensure every key skill listed in Skills is proven in an Experience or Projects bullet, remove weak phrases ("Responsible for", "Familiar with", "Beginner"), standardize dates to Mon YYYY -- Mon YYYY, and ensure clean single-column structure.'
  }
];

export const CHAT_STARTERS = [
  'How can I weave the missing keywords in naturally?',
  'Rewrite my top 3 experience bullets with stronger action verbs',
  'What knockout risks or recruiter red flags do you see?',
  'How do I fix any unproven (double-tap) skills on my resume?'
];

export const MOCK_RESUME = `\\documentclass[11pt,letterpaper]{article}
\\input{glyphtounicode}
\\pdfgentounicode=1
\\begin{document}
\\section*{Jane Doe}
San Francisco, CA | jane.doe@email.com | (555) 123-4567 | github.com/janedoe

\\subsection*{PROFESSIONAL SUMMARY}
Experienced Frontend Developer with 4 years of experience building scalable web applications. Proficient in modern JavaScript, HTML, and CSS. Adept at working in agile environments and collaborating with cross-functional teams to deliver high-quality software.

\\subsection*{SKILLS}
\\begin{itemize}
  \\item \\textbf{Languages:} JavaScript (ES6+), HTML5, CSS3, SASS
  \\item \\textbf{Frameworks:} React.js, Redux, Next.js
  \\item \\textbf{Tools:} Git, Webpack, Jest, React Testing Library, NPM (Familiar with Docker)
\\end{itemize}

\\subsection*{EXPERIENCE}
\\textbf{Frontend Developer} | TechCorp Inc. | Jan 2022 -- Present
\\begin{itemize}
  \\item Responsible for developing scalable user interfaces for e-commerce platforms using React and Redux.
  \\item Architected and integrated GraphQL endpoints for improved data fetching.
  \\item Optimized web page performance, reducing load times by 30\\%.
\\end{itemize}

\\textbf{Junior Web Developer} | PixelCraft Studio | May 2020 -- Dec 2021
\\begin{itemize}
  \\item Built responsive marketing and dashboard pages using HTML5, CSS3, and JavaScript.
  \\item Collaborated with designers to ship reusable UI components across 6 client projects.
\\end{itemize}
\\end{document}`;

export const MOCK_JOB = `Senior Frontend Engineer (React / TypeScript)

About the Role
We are looking for a Senior Frontend Engineer to join our core product team. You will be responsible for building complex, data-driven web applications using modern web technologies. You will work closely with backend engineers, designers, and product managers to deliver a seamless user experience.

Responsibilities
- Architect and develop new features using React and TypeScript.
- Manage application state using Redux or Zustand.
- Integrate with backend services using GraphQL and Apollo Client.
- Set up and maintain CI/CD pipelines and deploy to cloud platforms like AWS or Vercel.
- Ensure the application meets strict web accessibility (WCAG / a11y) standards.
- Mentor junior developers and conduct thorough code reviews.

Qualifications
- 5+ years of experience in frontend development.
- Deep expertise in React and strongly typed languages (TypeScript).
- Experience with state management tools (Redux, Zustand, Context API).
- Familiarity with GraphQL and Apollo Client.
- Experience with cloud platforms (AWS, Vercel, Netlify) and CI/CD.
- Strong understanding of web accessibility (WCAG / a11y) standards.
- Excellent communication skills.

Bonus: Experience with Node.js, Next.js, and Design Systems.`;
