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

export const REWRITE_PRESETS = [
  {
    label: 'Tailor for this JD',
    prompt:
      'Tailor my summary, skills, and experience bullets to strongly align with the target job description while staying completely truthful to my existing background.'
  },
  {
    label: 'Quantify impact',
    prompt:
      'Strengthen the experience bullets with stronger action verbs, clearer scope, and realistic placeholder metrics where impact is implied.'
  },
  {
    label: 'Tighten & punch up',
    prompt:
      'Make the resume more concise, scannable, and ATS-friendly. Remove filler words and sharpen each bullet to 1-2 lines.'
  },
  {
    label: 'Senior positioning',
    prompt:
      'Elevate the tone of my summary and experience bullets to highlight architecture, ownership, cross-functional leadership, and mentoring.'
  }
];

export const CHAT_STARTERS = [
  'How can I weave the missing keywords in naturally?',
  'Rewrite my top 3 experience bullets with metrics',
  'Draft a short, tailored cover letter for this role',
  'What is the biggest gap a recruiter will notice?'
];

export const MOCK_RESUME = `\\documentclass[11pt,letterpaper]{article}
\\begin{document}
\\section*{Jane Doe}
San Francisco, CA | jane.doe@email.com | (555) 123-4567 | github.com/janedoe

\\subsection*{PROFESSIONAL SUMMARY}
Experienced Frontend Developer with 4 years of experience building scalable web applications. Proficient in modern JavaScript, HTML, and CSS. Adept at working in agile environments and collaborating with cross-functional teams to deliver high-quality software.

\\subsection*{SKILLS}
\\begin{itemize}
  \\item \\textbf{Languages:} JavaScript (ES6+), HTML5, CSS3, SASS
  \\item \\textbf{Frameworks:} React.js, Redux, Next.js
  \\item \\textbf{Tools:} Git, Webpack, Jest, React Testing Library, NPM
\\end{itemize}

\\subsection*{EXPERIENCE}
\\textbf{Frontend Developer} | TechCorp Inc. | 2022 -- Present
\\begin{itemize}
  \\item Developed scalable user interfaces for e-commerce platforms using React and Redux.
  \\item Architected and integrated GraphQL endpoints for improved data fetching.
  \\item Optimized web page performance, reducing load times by 30\\%.
\\end{itemize}

\\textbf{Junior Web Developer} | PixelCraft Studio | 2020 -- 2022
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
