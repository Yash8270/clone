// Centralized chunk + hero-asset prefetcher for OLL school landing pages.
// Calling prefetchSchoolByPath(path) on hover/touch/focus or prefetchAllSchoolRoutes()
// on idle warms both the JS code-split chunk and hero images so transitions feel instant.

const prefetchedChunks = new Set();
const prefetchedImages = new Set();

export const SCHOOL_LOADERS = {
  roboticsBeginner: () => import('../pages/school/RoboticsBeginnerLanding'),
  roboticsAdvance: () => import('../pages/school/RoboticsAdvanceLanding'),
  roboticsICSE910: () => import('../pages/school/RoboticsICSE910Landing'),
  stemPreschool: () => import('../pages/school/StemPreschoolLanding'),
  cbseCTAI: () => import('../pages/school/CBSECTAILanding'),
  futureSkills: () => import('../pages/school/FutureSkillsLanding'),
  compositeSkillLab: () => import('../pages/school/CompositeSkillLabLanding'),
  afterSchoolClub: () => import('../pages/school/AfterSchoolClubLanding'),
  entrepreneurship: () => import('../pages/school/EntrepreneurshipBootcampLanding'),
  atalTinkeringLab: () => import('../pages/school/AtalTinkeringLabLanding'),
  franchise: () => import('../pages/franchise/FranchiseLandingPage'),
  offerings: () => import('../pages/OfferingsPage'),
};

const ROUTE_TO_KEYS = [
  { match: 'stem-preschool', keys: ['stemPreschool'], imgs: ['/franchise/hero-kid.webp'] },
  { match: 'pre-school', keys: ['stemPreschool'], imgs: ['/franchise/hero-kid.webp'] },
  { match: 'robotics-ai-lab-for-schools-turnkey-solution', keys: ['roboticsBeginner'], imgs: [] },
  { match: 'advance-robotics', keys: ['roboticsAdvance'], imgs: ['/school/advance/kit_grade_3.webp', '/school/advance/kit_grade_10.webp'] },
  { match: 'icse-robotics', keys: ['roboticsICSE910'], imgs: [] },
  { match: 'computational-thinking', keys: ['cbseCTAI'], imgs: [] },
  { match: 'future-skills', keys: ['futureSkills'], imgs: [] },
  { match: 'ict-robotics-ai', keys: ['futureSkills'], imgs: [] },
  { match: 'composite-skill-lab', keys: ['compositeSkillLab'], imgs: ['/school/composite/csl_page_1.webp'] },
  { match: 'after-school', keys: ['afterSchoolClub'], imgs: ['/franchise/hero-kid.webp', '/school/afterschool/asc_page_6.webp'] },
  { match: 'entrepreneurship', keys: ['entrepreneurship'], imgs: ['/school/entrepreneurship/ent_page_1.webp'] },
  { match: 'atal-tinkering-lab', keys: ['atalTinkeringLab'], imgs: ['/school/afterschool/asc_page_6.webp'] },
  { match: '/school/atl', keys: ['atalTinkeringLab'], imgs: ['/school/afterschool/asc_page_6.webp'] },
  { match: '/offerings', keys: ['offerings'], imgs: [] },
  { match: 'franchise', keys: ['franchise'], imgs: ['/franchise/hero-kid.webp'] },
];

export function warmImage(src) {
  if (typeof window === 'undefined' || !src || prefetchedImages.has(src)) return;
  prefetchedImages.add(src);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = src;
}

export function prefetchChunkKey(key) {
  if (!key || prefetchedChunks.has(key) || !SCHOOL_LOADERS[key]) return;
  prefetchedChunks.add(key);
  try {
    SCHOOL_LOADERS[key]();
  } catch {
    prefetchedChunks.delete(key);
  }
}

export function prefetchSchoolByPath(path) {
  if (!path || typeof path !== 'string') return;
  const lower = path.toLowerCase();
  for (const entry of ROUTE_TO_KEYS) {
    if (lower.includes(entry.match)) {
      entry.keys.forEach(prefetchChunkKey);
      entry.imgs.forEach(warmImage);
    }
  }
}

let allPrefetched = false;
export function prefetchAllSchoolRoutes() {
  if (typeof window === 'undefined' || allPrefetched) return;
  allPrefetched = true;
  const keys = [
    'stemPreschool',
    'roboticsBeginner',
    'roboticsAdvance',
    'compositeSkillLab',
    'afterSchoolClub',
    'entrepreneurship',
    'atalTinkeringLab',
    'roboticsICSE910',
    'cbseCTAI',
    'futureSkills',
    'offerings',
  ];
  // Warm in 2 quick idle batches so main thread stays silky smooth
  const runBatch = (slice) => slice.forEach(prefetchChunkKey);
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => runBatch(keys.slice(0, 6)), { timeout: 1200 });
    window.requestIdleCallback(() => runBatch(keys.slice(6)), { timeout: 2200 });
  } else {
    setTimeout(() => runBatch(keys.slice(0, 6)), 400);
    setTimeout(() => runBatch(keys.slice(6)), 900);
  }
}

// Broadcast navigation start so TopProgressBar reacts in <16ms on route transitions
export function notifyRouteTransitionStart() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('oll:nav-start'));
  }
}
