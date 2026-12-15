import { runAtsComplianceAudit } from './atsGuard';

const SKILL_CATALOG = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL', 'HTML', 'HTML5', 'CSS', 'CSS3', 'SASS', 'SCSS', 'Bash', 'Shell', 'R', 'Scala', 'GraphQL',
  // Frontend
  'React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Redux', 'Zustand', 'Context API', 'Tailwind CSS', 'Webpack', 'Vite', 'Apollo Client', 'Jest', 'React Testing Library', 'Cypress', 'Playwright', 'Storybook', 'Design Systems', 'WCAG', 'Accessibility', 'a11y', 'Responsive Design', 'Web Performance',
  // Backend & APIs
  'Node.js', 'Express', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'ASP.NET', 'REST', 'REST API', 'Microservices', 'gRPC', 'WebSockets', 'OAuth', 'JWT',
  // Data & Databases
  'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'DynamoDB', 'Elasticsearch', 'Snowflake', 'BigQuery', 'Kafka', 'Spark', 'Airflow', 'dbt', 'Pandas', 'NumPy', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'LLM', 'RAG', 'Machine Learning',
  // Cloud & DevOps
  'AWS', 'GCP', 'Google Cloud', 'Azure', 'Vercel', 'Netlify', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Linux', 'Git', 'Datadog', 'Prometheus', 'Grafana',
  // Operations, Product & Collaboration
  'Agile', 'Scrum', 'Code Review', 'Mentoring', 'System Design', 'Architecture', 'Product Management', 'Cross-functional', 'Technical Writing', 'Excel', 'SQL', 'Jira', 'CRM', 'Customer Support', 'Merchandising', 'Operations', 'Project Management', 'QA', 'Manual Testing', 'Automated Testing'
];

function stripLatex(text) {
  return text
    .replace(/%.*$/gm, ' ')
    .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?/g, ' ')
    .replace(/[{}]/g, ' ')
    .replace(/\s+/g, ' ');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(haystack, term) {
  const pattern = new RegExp(`(?:^|[^a-z0-9+#.])${escapeRegex(term)}(?:$|[^a-z0-9+#.])`, 'i');
  return pattern.test(haystack);
}

export function analyzeLocally(
  resumeText,
  jobText,
  { marketMode = 'global', seniority = 'any', roleTrack = 'auto' } = {}
) {
  const cleanResume = stripLatex(resumeText || '');
  const cleanJob = jobText || '';

  const jdLooksValid =
    cleanJob.trim().length >= 60 &&
    /(responsibilities|qualifications|requirements|experience|role|skills|engineer|developer|manager|analyst|designer|team|about|coordinator|specialist)/i.test(
      cleanJob
    );

  if (!jdLooksValid) {
    return {
      isJobDescription: false,
      score: 0,
      matched: [],
      missing: [],
      advice: 'The provided text does not appear to be a job description.',
      breakdown: { skills: 0, experience: 0, keywords: 0, impact: 0 },
      topFixes: [],
      compliance: { resumeChecks: [], jobAlerts: [], unprovenSkills: [] },
      mode: 'local'
    };
  }

  const jobKeywords = [...new Set(SKILL_CATALOG)].filter((skill) => containsTerm(cleanJob, skill));
  const matched = [];
  const missing = [];

  for (const kw of jobKeywords) {
    if (containsTerm(cleanResume, kw)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const compliance = runAtsComplianceAudit({
    resumeText,
    jobText,
    marketMode,
    seniority,
    roleTrack
  });

  const keywordScore =
    jobKeywords.length > 0 ? Math.round((matched.length / jobKeywords.length) * 100) : 65;

  const metricMatches =
    cleanResume.match(
      /\b\d+(?:\.\d+)?%|\$\d+[KMBkmb]?|\b\d+\+?\s*(?:users|clients|projects|engineers|teams|ms|seconds|x|products|SKUs)\b/gi
    ) || [];
  const compliancePenalty = compliance.resumeChecks.filter((c) => c.severity === 'error').length * 8;
  const impactScore = Math.max(25, Math.min(100, 48 + metricMatches.length * 13 - compliancePenalty));

  const jdYearsMatch = cleanJob.match(/(\d+)\+?\s*years/i);
  const resYearsMatch = cleanResume.match(/(\d+)\+?\s*years/i);
  let experienceScore = 75;
  if (jdYearsMatch && resYearsMatch) {
    const jdY = parseInt(jdYearsMatch[1], 10);
    const resY = parseInt(resYearsMatch[1], 10);
    experienceScore = resY >= jdY ? 95 : Math.max(45, Math.round((resY / jdY) * 85));
  }

  const skillsScore = keywordScore;
  const overall = Math.round(
    skillsScore * 0.45 + keywordScore * 0.25 + experienceScore * 0.15 + impactScore * 0.15
  );

  const topFixes = [];
  if (missing.length > 0) {
    topFixes.push(
      `Add missing high-priority keywords you genuinely have: ${missing.slice(0, 5).join(', ')}.`
    );
  }
  if (compliance.unprovenSkills.length > 0) {
    topFixes.push(
      `Double-tap fix: prove ${compliance.unprovenSkills.slice(0, 3).join(', ')} inside an Experience or Projects bullet (or cut from Skills).`
    );
  }
  if (metricMatches.length < 3) {
    topFixes.push(
      'Quantify more experience bullets with real scale, latency, users, or measurable outcomes.'
    );
  }
  if (topFixes.length === 0) {
    topFixes.push('Strong baseline alignment! Connect Gemini in Settings for deep semantic scoring and AI rewrites.');
  }

  const advice =
    missing.length > 0
      ? `Instant Local ATS matched ${matched.length} of ${jobKeywords.length} detected keywords (${compliance.resumeChecks.length} compliance checks flagged). Prioritize incorporating ${missing.slice(0, 3).join(', ')} where truthful.`
      : `Strong keyword coverage (${matched.length}/${jobKeywords.length} detected skills). Connect Gemini in Settings for semantic scoring, AI tailoring, and Cover Letter generation.`;

  return {
    isJobDescription: true,
    score: Math.max(5, Math.min(99, overall)),
    matched,
    missing,
    advice,
    breakdown: {
      skills: skillsScore,
      experience: experienceScore,
      keywords: keywordScore,
      impact: impactScore
    },
    topFixes,
    compliance,
    mode: 'local'
  };
}
