// Helpers for resolving, merging, filtering, and displaying offerings & cross-stage
// relationships when the same school selects new offerings across same or different stages.

export const SCHOOL_STAGE_META = {
  new: { label: 'New Leads', color: 'bg-blue-500', tab: 'new' },
  meeting_done: { label: 'Meeting Done', color: 'bg-purple-500', tab: 'meeting_done' },
  converted: { label: 'Converted', color: 'bg-orange-500', tab: 'converted' },
  active: { label: 'Active Schools', color: 'bg-green-500', tab: 'active' },
  renewal_meeting: { label: 'Renewal Meeting', color: 'bg-teal-500', tab: 'renewal_meeting' },
  renewed: { label: 'Renewed', color: 'bg-emerald-500', tab: 'renewed' },
  lost: { label: 'Lost', color: 'bg-red-500', tab: 'lost' },
  lost_lead: { label: 'Lost Lead', color: 'bg-red-400', tab: 'lost' },
  lost_customer: { label: 'Lost Customer', color: 'bg-red-600', tab: 'lost' },
  archived: { label: 'Archived', color: 'bg-slate-400', tab: 'archived' },
};

const KNOWN_FUNNEL_LABELS = {
  'robotics-curriculum-kits': 'Robotics Curriculum with Take-home Kits & Books',
  'robotics-lab-setup': 'Robotics Curriculum with Lab Setup & Books',
  'robotics-exhibition-prep': 'Robotics Exhibition Preparation',
  'host-robotics-exhibition': 'Host a Robotics Exhibition in Your School',
  'iit-bombay-competitions': 'Participate in Robotics Competitions at IIT Bombay',
  'robotics-competition-prep': 'Preparation for Robotics Competitions',
  'icse-group3-kits': 'Grade 9 & 10 ICSE Group 3 Subject Kits',
  'afterschool-robotics': 'Afterschool Robotics Classes',
  'robotics-summer-camp': 'Robotics Summer Camp',
  'robotics-ai-seminar': 'Robotics & AI Seminar for Students',
  'robotics-books': 'Robotics Books',
  'robotics-kits': 'Robotics Kits',
  'vibe-coding-seminar': 'Vibe Coding Seminar',
  'coding-afterschool': 'Coding & Logic Building After School Classes',
  'coding-summer-camp': 'Coding Summer Camp',
  'ai-center-excellence': 'Launch an AI Center for Excellence',
  'agentic-ai-workshop': 'Agentic AI Workshop for Students',
  'ai-seminar': 'AI Seminar',
  'agentic-ai-summer-camp': 'Agentic AI Summer Camp',
  'ai-services-agency-course': 'Start AI Services Agency Course',
  'entrepreneurship-workshop': 'Entrepreneurship 3 Day Workshop',
  'skill-titans-olympiad': 'Skill Titans TV Show & Entrepreneurship Olympiad',
  'fl-curriculum': 'Financial Literacy & Entrepreneurship Program',
  'ecell-opening': 'E-Cell Opening in School',
  'fl-summer-camp': 'Financial Literacy & Entrepreneurship Summer Camp',
};

export const normalizePhoneKey = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits.length >= 7 ? digits : '';
};

export const normalizeSchoolName = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const locationsCompatible = (locA, locB) => {
  const a = normalizeSchoolName(locA);
  const b = normalizeSchoolName(locB);
  if (!a || !b) return true;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const aliases = [
    ['bangalore', 'bengaluru'],
    ['bombay', 'mumbai'],
    ['madras', 'chennai'],
    ['calcutta', 'kolkata'],
    ['poona', 'pune'],
    ['gurgaon', 'gurugram'],
  ];
  return aliases.some((grp) => grp.some((x) => a.includes(x)) && grp.some((x) => b.includes(x)));
};

export const isSameStage = (statusA, statusB) => {
  const norm = (s) => (['lost', 'lost_lead', 'lost_customer'].includes(s) ? 'lost' : (s || 'new'));
  return norm(statusA) === norm(statusB);
};

export const isSameSchoolRecord = (a, b) => {
  if (!a || !b) return false;
  if (a.status === 'archived' || b.status === 'archived') return false;
  if (a.merged_into || b.merged_into) return false;

  if (a.id && (a.id === b.parent_inquiry_id || b.id === a.parent_inquiry_id)) return true;
  if (a.parent_inquiry_id && b.parent_inquiry_id && a.parent_inquiry_id === b.parent_inquiry_id) return true;

  const pa = normalizePhoneKey(a.phone);
  const pb = normalizePhoneKey(b.phone);
  if (pa && pb && pa === pb) return true;

  const na = normalizeSchoolName(a.school_name);
  const nb = normalizeSchoolName(b.school_name);
  if (na && nb && na === nb && locationsCompatible(a.location, b.location)) return true;

  return false;
};

export const getSiblingGroups = (anchor, allInquiries = []) => {
  if (!anchor) {
    return { siblings: [], sameStageSiblings: [], otherStageSiblings: [], allRelated: [] };
  }
  const siblings = (allInquiries || []).filter(
    (x) => x && x.id !== anchor.id && isSameSchoolRecord(anchor, x)
  );
  const sameStageSiblings = siblings.filter((x) => isSameStage(x.status, anchor.status));
  const otherStageSiblings = siblings.filter((x) => !isSameStage(x.status, anchor.status));
  const allRelated = [anchor, ...siblings].sort(
    (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
  );
  return { siblings, sameStageSiblings, otherStageSiblings, allRelated };
};

export const resolveOfferingTitle = (rawVal, offeringsList = [], crmOfferings = []) => {
  const val = String(rawVal || '').trim();
  if (!val) return '';

  const foundApi = (offeringsList || []).find(
    (o) => o && (o.id === val || o.title === val || o.name === val)
  );
  if (foundApi) return foundApi.title || foundApi.name || val;

  for (const cat of crmOfferings || []) {
    if (cat.id === val || cat.title === val) return cat.title;
    const sub = (cat.subOptions || []).find((s) => s.id === val || s.title === val);
    if (sub) return `${cat.title} - ${sub.title}`;
  }

  const lower = val.toLowerCase();
  if (KNOWN_FUNNEL_LABELS[lower]) return KNOWN_FUNNEL_LABELS[lower];
  return val;
};

export const getCombinedInquiryOfferings = (inquiry, offeringsList = [], crmOfferings = []) => {
  if (!inquiry) return [];
  const seen = new Set();
  const out = [];

  const pushItems = (arr, kind) => {
    for (const raw of arr || []) {
      const str = String(raw || '').trim();
      if (!str) continue;
      const label = resolveOfferingTitle(str, offeringsList, crmOfferings);
      const dedupKey = label.toLowerCase();
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      out.push({ raw: str, label, kind });
    }
  };

  pushItems(inquiry.selected_offerings, 'selected');
  pushItems(inquiry.support_needed, 'support');
  // Include programs_interested only when there are no specific selected/support offerings,
  // or preserve them separately so high-level categories stay distinct.
  pushItems(inquiry.programs_interested, 'program');

  return out;
};

export const inquiryMatchesOfferingFilter = (inquiry, filterVal, offeringsList = []) => {
  if (!filterVal || filterVal === 'all') return true;
  const targetTitle = resolveOfferingTitle(filterVal, offeringsList).toLowerCase();
  const targetRaw = String(filterVal).toLowerCase();

  const pools = [
    ...(inquiry.selected_offerings || []),
    ...(inquiry.support_needed || []),
    ...(inquiry.programs_interested || []),
    ...((inquiry.offering_requests || []).flatMap((r) => [
      ...(r.offerings || []),
      ...(r.support_needed || []),
      ...(r.programs_interested || []),
    ])),
  ];

  return pools.some((item) => {
    const raw = String(item || '').toLowerCase();
    const resolved = resolveOfferingTitle(item, offeringsList).toLowerCase();
    return raw === targetRaw || resolved === targetRaw || resolved === targetTitle;
  });
};
