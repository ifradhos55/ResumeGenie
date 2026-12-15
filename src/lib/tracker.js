const TRACKER_KEY = 'resumegenie_application_tracker_v1';

export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
  'Skipped'
];

export const REJECTION_REASONS = [
  'Sponsorship / Work Auth Knockout',
  'Screening Question Knockout',
  'Missing Required Skills / Stack',
  'Seniority / Years Mismatch',
  'Evergreen / Talent Pool',
  'No Cover Letter / Generic Resume',
  'Domain / Role Mismatch',
  'Other / Unspecified'
];

export function loadApplications() {
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveApplications(apps) {
  try {
    localStorage.setItem(TRACKER_KEY, JSON.stringify(apps));
  } catch {
    // ignore quota errors
  }
}

function normalizeUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url.trim());
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

export function findDuplicateApplication(apps, { url, company, role }) {
  const normUrl = normalizeUrl(url);
  const normCompany = (company || '').trim().toLowerCase();
  const normRole = (role || '').trim().toLowerCase();

  for (const app of apps) {
    if (normUrl && normalizeUrl(app.url) === normUrl) {
      return { type: 'exact_url', match: app };
    }
    if (
      normCompany &&
      normRole &&
      (app.company || '').trim().toLowerCase() === normCompany &&
      (app.role || '').trim().toLowerCase() === normRole
    ) {
      return { type: 'company_role', match: app };
    }
  }
  return null;
}

export function getCompanyApplicationCount(apps, company) {
  const norm = (company || '').trim().toLowerCase();
  if (!norm) return 0;
  return apps.filter(
    (a) =>
      (a.company || '').trim().toLowerCase() === norm &&
      a.status !== 'Skipped'
  ).length;
}

export function summarizeRejections(apps) {
  const rejected = apps.filter((a) => a.status === 'Rejected');
  const counts = {};
  for (const app of rejected) {
    const reason = app.rejectionReason || 'Other / Unspecified';
    counts[reason] = (counts[reason] || 0) + 1;
  }
  return {
    totalRejected: rejected.length,
    patterns: Object.entries(counts)
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
  };
}

export function exportApplicationsCsv(apps) {
  const headers = [
    'Date',
    'Company',
    'Role',
    'Market',
    'MatchScore',
    'Status',
    'RejectionReason',
    'JobURL',
    'Notes'
  ];
  const escape = (val) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = [
    headers.join(','),
    ...apps.map((a) =>
      [
        a.date,
        a.company,
        a.role,
        a.market,
        a.score ?? '',
        a.status,
        a.rejectionReason || '',
        a.url || '',
        a.notes || ''
      ]
        .map(escape)
        .join(',')
    )
  ];

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `resumegenie-applications-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
