const SKILL_CATALOG = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL', 'HTML', 'HTML5', 'CSS', 'CSS3', 'SASS', 'SCSS', 'Bash', 'Shell', 'R', 'Scala', 'GraphQL',
  // Frontend
  'React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Redux', 'Zustand', 'Context API', 'Tailwind CSS', 'Webpack', 'Vite', 'Apollo Client', 'Jest', 'React Testing Library', 'Cypress', 'Playwright', 'Storybook', 'Design Systems', 'WCAG', 'Accessibility', 'a11y', 'Responsive Design', 'Web Performance',
  // Backend & APIs
  'Node.js', 'Express', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'REST', 'REST API', 'Microservices', 'gRPC', 'WebSockets', 'OAuth', 'JWT',
  // Data & Databases
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'DynamoDB', 'Elasticsearch', 'Snowflake', 'BigQuery', 'Kafka', 'Spark', 'Airflow', 'dbt', 'Pandas', 'NumPy', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'LLM', 'RAG', 'Machine Learning',
  // Cloud & DevOps
  'AWS', 'GCP', 'Google Cloud', 'Azure', 'Vercel', 'Netlify', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Linux', 'Git', 'Datadog', 'Prometheus', 'Grafana',
  // Collaboration & Process
  'Agile', 'Scrum', 'Code Review', 'Mentoring', 'System Design', 'Architecture', 'Product Management', 'Cross-functional', 'Technical Writing'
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

export function analyzeLocally(resumeText, jobText) {
  const cleanResume = stripLatex(resumeText || '');
  const cleanJob = jobText || '';

  const jdLooksValid =
    cleanJob.trim().length >= 60 &&
    /(responsibilities|qualifications|requirements|experience|role|skills|engineer|developer|manager|analyst|designer|team|about)/i.test(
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
      mode: 'local'
    };
  }

  const jobKeywords = SKILL_CATALOG.filter((skill) => containsTerm(cleanJob, skill));
  const matched = [];
  const missing = [];

  for (const kw of jobKeywords) {
    if (containsTerm(cleanResume, kw)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  // Fallback token overlap if job has few catalog terms
  const keywordScore =
    jobKeywords.length > 0 ? Math.round((matched.length / jobKeywords.length) * 100) : 65;

  // Check quantified impact metrics in resume
  const metricMatches = cleanResume.match(/\b\d+(?:\.\d+)?%|\$\d+[KMBkmb]?|\b\d+\+?\s*(?:users|clients|projects|engineers|teams|ms|seconds|x)\b/gi) || [];
  const impactScore = Math.min(100, 45 + metricMatches.length * 14);

  // Check years of experience alignment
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
      `Add missing high-priority keywords you have experience with: ${missing.slice(0, 5).join(', ')}.`
    );
  }
  if (metricMatches.length < 3) {
    topFixes.push(
      'Quantify more experience bullets with concrete metrics (%, latency, revenue, users, or scale).'
    );
  }
  if (jdYearsMatch && resYearsMatch && parseInt(resYearsMatch[1], 10) < parseInt(jdYearsMatch[1], 10)) {
    topFixes.push(
      `The role asks for ${jdYearsMatch[1]}+ years of experience; emphasize ownership, architecture, and leadership scope to bridge the gap.`
    );
  }
  if (topFixes.length === 0) {
    topFixes.push('Strong baseline alignment! Add a Gemini API key in Settings for deep semantic scoring and AI rewrites.');
  }

  const advice =
    missing.length > 0
      ? `Instant Local ATS matched ${matched.length} of ${jobKeywords.length} detected role keywords. Prioritize incorporating ${missing.slice(0, 3).join(', ')} where truthful, or connect Gemini in Settings for deep semantic analysis.`
      : `Strong keyword coverage (${matched.length}/${jobKeywords.length} detected skills). Connect Gemini in Settings for deep semantic evaluation and AI bullet rewrites.`;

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
    mode: 'local'
  };
}
