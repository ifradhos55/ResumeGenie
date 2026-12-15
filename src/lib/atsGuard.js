const PROFICIENCY_PATTERNS = [
  /\bfamiliar with\b/gi,
  /\bbeginner\b/gi,
  /\bbasic knowledge\b/gi,
  /\bexposure to\b/gi,
  /\bnovice\b/gi,
  /\bsome experience with\b/gi
];

const WEAK_VERB_PATTERNS = [
  /\bresponsible for\b/gi,
  /\bworked with a team to\b/gi,
  /\bhelped with\b/gi,
  /\bassisted with\b/gi,
  /\blearned how to\b/gi,
  /\bbuilt a project for class\b/gi
];

const TEER_4_5_SIGNALS = [
  /\bcashier\b/i,
  /\bfood counter attendant\b/i,
  /\bkitchen helper\b/i,
  /\bdishwasher\b/i,
  /\bgeneral labourer\b|\bwarehouse labourer\b|\blaborer\b/i,
  /\bdelivery driver\b|\bcourier\b/i,
  /\bbarista\b/i,
  /\bserver\b|\bbusser\b|\bhostess\b/i,
  /\bcleaner\b|\bjanitor\b|\bhousekeeper\b/i,
  /\bretail sales associate\b|\bstore clerk\b|\bstock clerk\b/i,
  /\bdata entry clerk\b/i
];

const TEER_0_3_SUPERVISORY_SIGNALS = [
  /\bsupervisor\b|\bmanager\b|\bcoordinator\b|\banalyst\b|\bdeveloper\b|\bengineer\b|\btechnician\b|\bspecialist\b|\badministrator\b|\bconsultant\b|\bdesigner\b|\barchitect\b/i
];

function stripLatex(text) {
  return (text || '')
    .replace(/%.*$/gm, ' ')
    .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?/g, ' ')
    .replace(/[{}]/g, ' ')
    .replace(/\s+/g, ' ');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findDoubleTapWarnings(resumeText) {
  if (!resumeText || !resumeText.trim()) return [];
  const raw = resumeText;

  // Locate a Skills section slice
  const skillsMatch = raw.match(
    /(?:\\(?:sub)?section\*?\{[^}]*skills[^}]*\}|(?:^|\n)(?:TECHNICAL\s+)?SKILLS\s*:?\s*\n)([\s\S]*?)(?=\\(?:sub)?section\*?\{|\n(?:EXPERIENCE|WORK EXPERIENCE|PROJECTS|EDUCATION|CERTIFICATIONS)\b|$)/i
  );
  if (!skillsMatch) return [];

  const skillsBlock = stripLatex(skillsMatch[1]);
  const bodyWithoutSkills = stripLatex(raw.replace(skillsMatch[0], ' '));

  // Extract individual skill tokens from Skills block
  const candidateSkills = skillsBlock
    .replace(/\b(Languages|Frameworks|Libraries|Databases|Tools|Cloud|DevOps|Frontend|Backend|Testing|Skills|Other)\s*:/gi, ',')
    .split(/[,•|;\n]/)
    .map((s) => s.replace(/\(.*?\)/g, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 28 && !/^\d+$/.test(s))
    .filter((s) => !/^(and|or|with|the|for|familiar|basic|proficient)$/i.test(s));

  const uniqueSkills = [...new Set(candidateSkills)];
  const unproven = [];

  for (const skill of uniqueSkills) {
    const baseToken = skill.replace(/\.js$/i, '');
    const regex = new RegExp(`(?:^|[^a-z0-9+#])${escapeRegex(baseToken)}(?:$|[^a-z0-9+#])`, 'i');
    if (!regex.test(bodyWithoutSkills)) {
      unproven.push(skill);
    }
  }

  return unproven.slice(0, 10);
}

export function runAtsComplianceAudit({
  resumeText = '',
  jobText = '',
  marketMode = 'global',
  seniority = 'any',
  roleTrack = 'auto'
}) {
  const resumeChecks = [];
  const jobAlerts = [];
  const cleanResume = stripLatex(resumeText);
  const cleanJob = jobText || '';

  // 1. Double-tap skill verification
  const unprovenSkills = findDoubleTapWarnings(resumeText);
  if (unprovenSkills.length > 0) {
    resumeChecks.push({
      id: 'double-tap',
      severity: 'warn',
      title: `Double-Tap Warning (${unprovenSkills.length} unproven skills)`,
      detail: `Listed in Skills but not proven in Experience or Projects: ${unprovenSkills.join(', ')}. Back high-priority skills with a bullet or trim noise.`
    });
  }

  // 2. Proficiency labels blocker
  const foundLabels = [];
  for (const pat of PROFICIENCY_PATTERNS) {
    const matches = cleanResume.match(pat);
    if (matches) foundLabels.push(...matches);
  }
  if (foundLabels.length > 0) {
    resumeChecks.push({
      id: 'proficiency-labels',
      severity: 'error',
      title: 'Weak Proficiency Labels Detected',
      detail: `Found "${[...new Set(foundLabels)].join('", "')}". Remove proficiency qualifiers — list tools plainly if you can discuss them in an interview, or cut them.`
    });
  }

  // 3. Weak action verbs
  const foundWeakVerbs = [];
  for (const pat of WEAK_VERB_PATTERNS) {
    const matches = cleanResume.match(pat);
    if (matches) foundWeakVerbs.push(...matches);
  }
  if (foundWeakVerbs.length > 0) {
    resumeChecks.push({
      id: 'weak-verbs',
      severity: 'warn',
      title: 'Passive Bullet Phrasing',
      detail: `Replace "${[...new Set(foundWeakVerbs)].join('", "')}" with direct action verbs (Engineered, Built, Deployed, Optimized, Automated).`
    });
  }

  // 4. Generic summary on developer tracks
  if (
    ['fullstack', 'backend'].includes(roleTrack) &&
    /professional summary/i.test(resumeText)
  ) {
    resumeChecks.push({
      id: 'generic-summary',
      severity: 'info',
      title: 'Generic Summary on Developer Track',
      detail:
        'Developer resumes often perform better with a crisp 1-line role-targeted headline (or leading straight into Experience/Projects) instead of a generic summary paragraph.'
    });
  }

  // 5. LaTeX ATS glyph-to-unicode check
  const isLatex = /\\documentclass|\\begin\{document\}/.test(resumeText);
  if (isLatex && !/glyphtounicode|pdfgentounicode/.test(resumeText)) {
    resumeChecks.push({
      id: 'latex-unicode',
      severity: 'warn',
      title: 'Missing LaTeX ATS Unicode Mapping',
      detail:
        'Add \\input{glyphtounicode} and \\pdfgentounicode=1 to your LaTeX preamble so Workday/Greenhouse PDF parsers do not garble ligatures (fi/fl).'
    });
  }

  // --- JOB DESCRIPTION KNOCKOUT & TRAP DETECTOR ---

  // A. Evergreen / Talent Pool detector
  if (
    /\b(future opportunities|talent pool|talent community|evergreen|general application|rolling pipeline)\b/i.test(
      cleanJob
    )
  ) {
    jobAlerts.push({
      id: 'evergreen',
      severity: 'warn',
      title: 'Evergreen / Talent Pool Posting',
      detail:
        'This looks like a general pipeline or "Future Opportunities" pool rather than an active open seat. Prioritize active requisitions first.'
    });
  }

  // B. Commission-only / MLM / scam indicators
  if (
    /\b(commission[- ]only|100%\s*commission|unlimited earning potential|mlm|multi-level|unpaid internship)\b/i.test(
      cleanJob
    )
  ) {
    jobAlerts.push({
      id: 'commission-scam',
      severity: 'error',
      title: 'High-Risk Compensation / Unpaid Flag',
      detail:
        'Detected commission-only, MLM, or unpaid-role language. Verify legitimacy before investing time.'
    });
  }

  // C. Seniority mismatch check
  const yearsMatches = [...cleanJob.matchAll(/(\d+)\+?\s*(?:to\s*\d+\s*)?years?\s+(?:of\s+)?(?:relevant\s+|professional\s+|industry\s+)?experience/gi)];
  const maxRequiredYears = yearsMatches.reduce(
    (max, m) => Math.max(max, parseInt(m[1], 10) || 0),
    0
  );
  if (
    seniority === 'entry' &&
    (maxRequiredYears >= 4 || /\b(senior|staff|principal|lead|director|vp)\b/i.test(cleanJob.slice(0, 180)))
  ) {
    jobAlerts.push({
      id: 'seniority-mismatch',
      severity: 'warn',
      title: 'Seniority Mismatch (Entry Target)',
      detail: `You selected Entry/Junior (0–2 yrs), but this posting appears to target Senior roles${maxRequiredYears >= 4 ? ` (${maxRequiredYears}+ years required)` : ''}.`
    });
  }

  // D. Market-specific knockout checks
  if (marketMode === 'ca_teer') {
    const looksTeer45 = TEER_4_5_SIGNALS.some((re) => re.test(cleanJob.slice(0, 600)));
    const hasSupervisory = TEER_0_3_SUPERVISORY_SIGNALS.some((re) => re.test(cleanJob.slice(0, 400)));
    if (looksTeer45 && !hasSupervisory) {
      jobAlerts.push({
        id: 'teer-4-5',
        severity: 'error',
        title: 'Potential IRCC TEER 4/5 Role (Not TEER 0–3)',
        detail:
          'Title/duties resemble a NOC 2021 TEER 4 or 5 occupation (typically ineligible for Express Entry). Verify the exact 5-digit NOC code before applying.'
      });
    } else {
      jobAlerts.push({
        id: 'teer-ok',
        severity: 'pass',
        title: 'Appears Compatible with Canada TEER 0–3',
        detail:
          'No TEER 4/5 traps detected in the role title. Double-check the employer’s sponsorship questions if on a PGWP.'
      });
    }
  }

  if (marketMode === 'us') {
    if (
      /\b(us citizen|u\.s\. citizen|security clearance|ts\/sci|itar|will not sponsor|no visa sponsorship|without sponsorship)\b/i.test(
        cleanJob
      )
    ) {
      jobAlerts.push({
        id: 'us-auth',
        severity: 'warn',
        title: 'US Work Authorization / Clearance Clause',
        detail:
          'This posting mentions US citizenship, security clearance, or no visa sponsorship. Confirm eligibility before applying.'
      });
    }
  }

  if (marketMode === 'ca_regular' || marketMode === 'ca_teer') {
    if (/\b(will not sponsor|without sponsorship|permanent resident|canadian citizen only|secret clearance|reliability status)\b/i.test(cleanJob)) {
      jobAlerts.push({
        id: 'ca-auth',
        severity: 'warn',
        title: 'Canadian Work Authorization / Sponsorship Clause',
        detail:
          'Posting includes sponsorship or clearance restrictions — check whether open work permits (e.g., PGWP) qualify.'
      });
    }
  }

  if (marketMode === 'india') {
    if (/\b(immediate joiner|15 days|30 days notice|service agreement|bond|ctc)\b/i.test(cleanJob)) {
      jobAlerts.push({
        id: 'india-terms',
        severity: 'info',
        title: 'India Screening Terms Detected',
        detail:
          'Posting references notice period, CTC, or a service agreement/bond. Prepare your notice-period and CTC details upfront.'
      });
    }
  }

  if (marketMode === 'uk_eu') {
    if (/\b(right to work|cannot sponsor|no sponsorship|fluent (german|french|dutch|spanish))\b/i.test(cleanJob)) {
      jobAlerts.push({
        id: 'uk-eu-auth',
        severity: 'warn',
        title: 'UK/EU Right-to-Work or Language Requirement',
        detail:
          'Posting specifies local Right-to-Work, no Skilled Worker/Blue Card sponsorship, or local language fluency.'
      });
    }
  }

  if (marketMode === 'remote') {
    if (/\b(remote\s*[-–(]\s*us only|must reside in|us time zones only|on-site|in-office)\b/i.test(cleanJob)) {
      jobAlerts.push({
        id: 'remote-geo',
        severity: 'warn',
        title: 'Geo-Restricted Remote or On-Site Clause',
        detail:
          'Posting may restrict location/timezones (e.g., US-only remote) or require partial on-site attendance.'
      });
    }
  }

  return {
    resumeChecks,
    jobAlerts,
    unprovenSkills
  };
}
