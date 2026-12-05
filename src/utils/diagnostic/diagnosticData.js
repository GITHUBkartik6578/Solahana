/**
 * The Wealth & Financial Architecture Diagnostic (sent by the owner): a profile step, ten questions across five pillars
 * and a 100-point index. All wording comes from the owner's page. Everything here is plain data and pure functions so it
 * can be tested; nothing is sent anywhere (the answers and the score stay in the browser).
 */

export const PILLAR_KEYS = ['liquidity', 'protection', 'consolidation', 'growth', 'legacy'];

export const PROFILES = {
  salaried: {
    id: 'salaried',
    label: 'Salaried Professional / Corporate Executive',
    shortLabel: 'Corporate Executive',
    sub: 'Optimizing ESOPs, bonuses, tax slabs, personal health/term cover & fund consolidation.',
  },
  business: {
    id: 'business',
    label: 'Business Owner / Self-Employed Entrepreneur',
    shortLabel: 'Business Owner',
    sub: 'Separating enterprise capital from family wealth, keyman shielding & liquidity reserves.',
  },
  hni: {
    id: 'hni',
    label: 'HNI / Family Office & Multi-Asset Investor',
    shortLabel: 'HNI / Family Office',
    sub: 'Multi-asset consolidation, direct vs. regular drag, estate governance & generational continuity.',
  },
  early: {
    id: 'early',
    label: 'Early-Career Wealth Builder',
    shortLabel: 'Early Wealth Builder',
    sub: 'Building foundational liquidity, pure term/health shield & disciplined compounding habits.',
  },
};

export const PROFILE_KEYS = ['salaried', 'business', 'hni', 'early'];

export const PILLARS = [
  { key: 'liquidity', no: '01', name: 'Liquidity & Cash Flow Discipline', short: 'Liquidity', desc: 'Emergency runway & debt service ratio', strip: 'Runway buffer & debt service ratios', stripName: 'LIQUIDITY' },
  { key: 'protection', no: '02', name: 'Risk Shielding & Protection', short: 'Risk Shield', desc: 'Medical contingency & income/liability cover', strip: 'Medical, life & liability ring-fencing', stripName: 'RISK SHIELD' },
  { key: 'consolidation', no: '03', name: 'Consolidation & Portfolio Structure', short: 'Consolidation', desc: 'Single-view architecture & zero product overlap', strip: 'Eliminating fragmentation & overlap', stripName: 'CONSOLIDATION' },
  { key: 'growth', no: '04', name: 'Wealth Growth & Tax Efficiency', short: 'Growth & Tax', desc: 'Inflation-beating allocation & tax discipline', strip: 'Real-return compounding & discipline', stripName: 'GROWTH & TAX' },
  { key: 'legacy', no: '05', name: 'Legacy, Governance & Continuity', short: 'Legacy', desc: 'Family vault, nominations & review cadence', strip: 'Family vault, nominations & succession', stripName: 'LEGACY' },
];

const isWide = (p) => p === 'business' || p === 'hni';

/** The ten questions for a profile (the wording of a few questions changes with the profile). */
export function getQuestionsForProfile(profileKey) {
  const p = profileKey || 'salaried';
  return [
    {
      id: 'q1',
      pillar: 'Pillar 01 · Liquidity & Cash Flow Discipline',
      pillarKey: 'liquidity',
      title: isWide(p)
        ? 'How many months of core family & fixed obligations can your liquid reserves sustain without liquidating long-term assets?'
        : 'If regular active income paused tomorrow, how many months of core living expenses can your liquid reserves cover?',
      context: isWide(p)
        ? 'True liquidity excludes locked real estate, business working capital, or volatile equity drawdowns.'
        : 'Evaluates your immediate shock-absorber buffer held in savings, sweep-in FDs, or liquid funds.',
      options: [
        { label: 'Less than 1 month', sub: 'High vulnerability to immediate cash-flow disruption', score: 4 },
        { label: '1 to 3 months', sub: 'Basic short-term buffer; insufficient for prolonged cycles', score: 10 },
        { label: '6 months of core expenses', sub: 'Healthy standard contingency reserve', score: 16 },
        { label: '12+ months in dedicated liquid reserves', sub: 'Institutional-grade liquidity runway', score: 20 },
      ],
    },
    {
      id: 'q2',
      pillar: 'Pillar 01 · Liquidity & Cash Flow Discipline',
      pillarKey: 'liquidity',
      title: 'What proportion of your net monthly inflow is committed toward debt servicing and EMIs?',
      context: 'Measures structural cash-flow flexibility and vulnerability to interest-rate cycles.',
      options: [
        { label: 'More than 50% of net inflow', sub: 'Heavy leverage constraining surplus capital deployment', score: 4 },
        { label: '30% to 50% of net inflow', sub: 'Moderate debt load requiring active cash-flow monitoring', score: 10 },
        { label: '10% to 30% of net inflow', sub: 'Controlled, productive leverage within safe thresholds', score: 16 },
        { label: 'Under 10% or completely Debt-Free', sub: 'Maximum surplus velocity and balance-sheet resilience', score: 20 },
      ],
    },
    {
      id: 'q3',
      pillar: 'Pillar 02 · Risk Shielding & Protection',
      pillarKey: 'protection',
      title: 'How resilient is your family’s healthcare contingency shield against major medical inflation?',
      context:
        p === 'salaried'
          ? 'Employer-provided group cover terminates upon job transition or retirement.'
          : 'Medical inflation in metro India compounds at ~12–14% annually; one event can erode core wealth.',
      options: [
        { label: 'Employer-provided only or no active health policy', sub: 'Critical exposure to out-of-pocket wealth erosion', score: 4 },
        { label: 'Basic ₹5 Lakh individual/family policy', sub: 'Under-insured for modern tertiary healthcare costs', score: 10 },
        { label: '₹15–25 Lakh Family Floater + Super Top-Up', sub: 'Solid domestic hospitalization ring-fence', score: 16 },
        { label: '₹50 Lakh+ Comprehensive / Global Health Architecture', sub: 'Complete medical wealth preservation shield', score: 20 },
      ],
    },
    {
      id: 'q4',
      pillar: 'Pillar 02 · Risk Shielding & Protection',
      pillarKey: 'protection',
      title: isWide(p)
        ? 'How comprehensively are your family’s lifestyle, business liabilities, and keyman risks ring-fenced?'
        : 'How does your pure Term Life cover compare to your annual income and liabilities?',
      context: 'Separating pure risk protection from investment products ensures capital efficiency.',
      options: [
        { label: 'No pure Term cover (or reliant only on traditional endowment/ULIPs)', sub: 'Severe protection gap with low capital efficiency', score: 4 },
        { label: 'Less than 5x annual income', sub: 'Covers immediate liabilities only; lifestyle gap remains', score: 10 },
        { label: '10x to 15x annual income', sub: 'Strong income-replacement shield for dependents', score: 16 },
        {
          label: isWide(p) ? '15x+ income + full business/MWPA liability ring-fencing' : '15x+ annual income + complete liability coverage',
          sub: 'Institutional-grade family & estate protection',
          score: 20,
        },
      ],
    },
    {
      id: 'q5',
      pillar: 'Pillar 03 · Consolidation & Portfolio Structure',
      pillarKey: 'consolidation',
      title: 'How consolidated is your family’s overall asset architecture across banks, brokers, and advisors?',
      context: 'Fragmentation is the #1 silent wealth killer—hiding concentration risks and idle capital.',
      options: [
        { label: 'Scattered across multiple apps, banks, old agents & statements', sub: 'No unified net-worth visibility or risk control', score: 4 },
        { label: 'Manually tracked on spreadsheets, but never audited for overlap', sub: 'Partial visibility without structural diagnosis', score: 10 },
        { label: 'Single aggregated view, but asset allocation is ad-hoc', sub: 'Good tracking, lacking disciplined target weights', score: 16 },
        { label: 'Fully consolidated Wealth Architecture with defined asset allocation', sub: 'Unified command center with clear role for every asset', score: 20 },
      ],
    },
    {
      id: 'q6',
      pillar: 'Pillar 03 · Consolidation & Portfolio Structure',
      pillarKey: 'consolidation',
      title: 'How lean and purpose-built are your underlying investment instruments?',
      context: 'Holding 15+ mutual funds or legacy policies often creates closet-indexing and hidden fee drag.',
      options: [
        { label: '15+ overlapping funds/policies with unclear XIRR & expense drag', sub: 'Severe clutter and duplicated underlying holdings', score: 5 },
        { label: 'Moderate clutter; partial clarity on post-tax net returns', sub: 'Room for structural pruning and cost optimization', score: 12 },
        { label: 'Lean, curated instruments mapped to distinct time horizons', sub: 'Zero redundancy; high clarity on risk-adjusted alpha', score: 20 },
      ],
    },
    {
      id: 'q7',
      pillar: 'Pillar 04 · Wealth Growth & Tax Efficiency',
      pillarKey: 'growth',
      title: 'What percentage of your net surplus is systematically deployed into inflation-beating growth assets?',
      context: 'Excessive capital in savings accounts or low-yield deposits loses real purchasing power after tax.',
      options: [
        { label: 'Under 10% (majority sits in savings accounts or traditional FDs)', sub: 'High post-tax inflation erosion risk', score: 5 },
        { label: '10% to 20% of surplus deployed systematically', sub: 'Moderate compounding pace', score: 12 },
        { label: '20% to 35% allocated across structured growth vehicles', sub: 'Strong long-term wealth accumulation engine', score: 17 },
        { label: '35%+ deployed via disciplined multi-asset allocation', sub: 'Accelerated institutional compounding trajectory', score: 20 },
      ],
    },
    {
      id: 'q8',
      pillar: 'Pillar 04 · Wealth Growth & Tax Efficiency',
      pillarKey: 'growth',
      title: 'How do you approach tax structuring, capital gains harvesting, and portfolio rebalancing?',
      context: 'Reactive decisions during market extremes or March deadlines erode multi-year net returns.',
      options: [
        { label: 'Last-minute January–March rush to save tax', sub: 'Often leads to locked-in, sub-optimal product choices', score: 5 },
        { label: 'Ad-hoc adjustments triggered by market noise or peer tips', sub: 'Behavioral drag on long-term compounding', score: 12 },
        { label: 'Proactive year-start tax structuring, asset location & periodic rebalancing', sub: 'Disciplined post-tax return optimization', score: 20 },
      ],
    },
    {
      id: 'q9',
      pillar: 'Pillar 05 · Legacy & Family Continuity',
      pillarKey: 'legacy',
      title: 'If you were unreachable for 30 days, could your spouse/family effortlessly locate and access all assets & policies?',
      context: 'Over ₹1 Lakh Crore lies unclaimed in Indian financial institutions due to missing records and nominations.',
      options: [
        { label: 'No — complete details reside only with me', sub: 'Severe operational & family continuity bottleneck', score: 4 },
        { label: 'Informal awareness exists, but no structured master inventory', sub: 'High friction during urgent family transitions', score: 10 },
        { label: 'Documented master inventory & updated nominations across accounts', sub: 'Clean operational readiness for immediate family', score: 16 },
        { label: 'Comprehensive Family Vault, updated nominations & formal Will/Trust', sub: 'Seamless multi-generational governance & transfer', score: 20 },
      ],
    },
    {
      id: 'q10',
      pillar: 'Pillar 05 · Legacy & Family Continuity',
      pillarKey: 'legacy',
      title: 'What governance cadence governs your overall wealth architecture?',
      context: 'A wealth plan without scheduled fiduciary review drifts away from evolving family milestones.',
      options: [
        { label: 'Reactive — only looked at during market volatility or emergencies', sub: 'Absence of structured oversight', score: 4 },
        { label: 'Reviewed sporadically once every few years', sub: 'Misalignment with changing tax laws and life goals', score: 10 },
        { label: 'Structured annual self-review of net worth and goals', sub: 'Good personal discipline', score: 16 },
        { label: 'Formal semi-annual/annual fiduciary architecture review', sub: 'True family-office governance standard', score: 20 },
      ],
    },
  ];
}

/** Each pillar is the rounded average of its two questions (max 20), the total is out of 100. Missing answers count as 0. */
export function scoreDiagnostic(scores) {
  const a = scores || {};
  const pair = (x, y) => Math.round(((a[x] || 0) + (a[y] || 0)) / 2);
  const pillars = {
    liquidity: pair('q1', 'q2'),
    protection: pair('q3', 'q4'),
    consolidation: pair('q5', 'q6'),
    growth: pair('q7', 'q8'),
    legacy: pair('q9', 'q10'),
  };
  const total = PILLAR_KEYS.reduce((sum, k) => sum + pillars[k], 0);
  return { pillars, total };
}

/** The diagnostic tier and headline for a total score. */
export function tierFor(total, profileKey) {
  const who = PROFILES[profileKey || 'salaried'].shortLabel;
  if (total >= 80) {
    return {
      id: 'I',
      badge: 'Tier I · Architectural Excellence',
      headline: 'Institutional-Grade Structure & Balance-Sheet Resilience',
      commentary: `As a ${who}, your financial architecture demonstrates strong structural discipline across liquidity, risk ring-fencing, and capital allocation. Your primary mandate now shifts from accumulation to advanced tax optimization, multi-asset consolidation, and seamless generational governance.`,
    };
  }
  if (total >= 55) {
    return {
      id: 'II',
      badge: 'Tier II · Strong Foundation, Fragmented Structure',
      headline: 'Healthy Capital Creation Held Back by Structural Silos',
      commentary:
        'Your earning and saving trajectory is solid, yet fragmented holdings, overlapping instruments, or partial protection gaps are creating silent drag. Consolidating scattered accounts into one unified Wealth Architecture can unlock superior post-tax efficiency without increasing risk.',
    };
  }
  return {
    id: 'III',
    badge: 'Tier III · Critical Blind-Spot Alert',
    headline: 'Immediate Structural Reinforcement & Risk Shielding Required',
    commentary:
      'Your current financial setup carries significant structural vulnerabilities—particularly around liquidity buffers, unshielded medical/income risks, or undocumented family continuity. Before chasing market returns, ring-fencing your downside and consolidating existing assets is essential.',
  };
}

/** The status word and colour class for one pillar score (out of 20). */
export function pillarStatus(score) {
  if (score < 11) return { label: 'Priority Gap', tone: 'gap' };
  if (score < 16) return { label: 'Moderate', tone: 'moderate' };
  return { label: 'Strong', tone: 'strong' };
}

const CATALOG = {
  consolidation: {
    tag: 'Core Solahana Mandate',
    title: 'Eliminate Fragmentation via Portfolio Consolidation',
    body: 'Scattered schemes and legacy policies obscure true XIRR and create hidden stock overlap. Consolidate all holdings into one unified Wealth Architecture with clear asset-class boundaries.',
  },
  protection: {
    tag: 'Risk Ring-Fencing',
    title: 'Fortify Medical & Income Protection Shields',
    body: (wide) =>
      wide
        ? 'Ring-fence personal family wealth from enterprise liabilities using high-deductible super top-ups, comprehensive global health cover, and MWPA-backed term protection.'
        : 'Upgrade beyond employer-dependent health cover and ensure pure term insurance covers 15x annual income plus liabilities—keeping long-term investments untouched during emergencies.',
  },
  liquidity: {
    tag: 'Balance-Sheet Stability',
    title: 'Ring-Fence a 6–12 Month Liquidity Runway',
    body: 'Maintain dedicated, non-volatile liquid reserves covering at least 6 to 12 months of core obligations so market downturns never force premature liquidation of growth assets.',
  },
  growth: {
    tag: 'Post-Tax Compounding',
    title: 'Shift from Ad-Hoc Tax Decisions to Asset Location',
    body: 'Replace March tax-saving rushes and idle low-yield balances with a pre-planned, inflation-beating asset allocation reviewed systematically for capital-gains efficiency.',
  },
  legacy: {
    tag: 'Family Governance',
    title: 'Establish a Master Family Vault & Succession Charter',
    body: 'Document every bank account, demat holding, policy, and liability in a unified Family Vault, audit all nominations, and formalize a Will or Trust structure.',
  },
};

/** The version of these questions and this scoring, stored with every shared scorecard. */
export const DIAGNOSTIC_VERSION = 'wfad-v1';
export const QUESTION_IDS = Object.freeze(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10']);
export const TIER_IDS = Object.freeze(['I', 'II', 'III']);

/** How many options each question has (the same for every profile). */
export const OPTION_COUNTS = Object.freeze(Object.fromEntries(getQuestionsForProfile('salaried').map((q) => [q.id, q.options.length])));

/** True when picks holds exactly q1..q10, each a whole option index that exists for that question. */
export function isValidPicks(picks) {
  if (!picks || typeof picks !== 'object' || Array.isArray(picks)) return false;
  const keys = Object.keys(picks);
  if (keys.length !== QUESTION_IDS.length || !QUESTION_IDS.every((id) => keys.includes(id))) return false;
  return QUESTION_IDS.every((id) => Number.isInteger(picks[id]) && picks[id] >= 0 && picks[id] < OPTION_COUNTS[id]);
}

/**
 * The scorecard worked out from the profile and the option chosen for each question. The browser and the server both use
 * this, so a shared scorecard is always recalculated on the server from the choices, never trusted as sent.
 */
export function scorecardFromPicks(profileKey, picks) {
  const questions = getQuestionsForProfile(profileKey);
  const points = Object.fromEntries(questions.map((q) => [q.id, q.options[picks[q.id]].score]));
  const { pillars, total } = scoreDiagnostic(points);
  return { points, pillars, total, tier: tierFor(total, profileKey).id };
}

/** The three lowest-scoring pillars (ties keep the pillar order), each with its recommendation. */
export function topRecommendations(pillars, profileKey) {
  const wide = isWide(profileKey);
  return PILLAR_KEYS.map((key, order) => ({ key, order, score: pillars[key] }))
    .sort((x, y) => x.score - y.score || x.order - y.order)
    .slice(0, 3)
    .map(({ key, score }) => {
      const rec = CATALOG[key];
      return { key, score, tag: rec.tag, title: rec.title, body: typeof rec.body === 'function' ? rec.body(wide) : rec.body };
    });
}
