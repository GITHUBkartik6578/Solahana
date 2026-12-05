import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Printer, RotateCcw } from 'lucide-react';
import { CONTACT_EMAIL } from '../../data/legalPages';
import { PILLARS, pillarStatus, PROFILES, tierFor, topRecommendations } from '../../utils/diagnostic/diagnosticData';
import DiagnosticShare from './DiagnosticShare';

const CIRC = 427.25; // 2 * PI * 68
const card = 'rounded-2xl border border-slate-200/80 bg-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)] diag-card';

function useReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** The score counts up and the ring fills, unless the visitor prefers reduced motion. */
function useCount(target) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) return undefined;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 1100, 1);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return n;
}

function Gauge({ total }) {
  const shown = useCount(total);
  return (
    <div className="relative flex h-44 w-44 items-center justify-center" role="img" aria-label={`Score ${total} out of 100`}>
      <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="68" stroke="#1C2541" strokeWidth="11" fill="none" />
        <circle
          cx="80"
          cy="80"
          r="68"
          stroke="#C5A059"
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC - (shown / 100) * CIRC}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="font-serif-luxury text-[48px] font-bold leading-none text-white">{shown}</span>
        <span className="mt-1 text-[12px] uppercase tracking-widest text-slate-400">out of 100</span>
      </div>
    </div>
  );
}

function Radar({ pillars }) {
  const cx = 160;
  const cy = 152;
  const maxR = 96;
  const step = (Math.PI * 2) / 5;
  const start = -Math.PI / 2;
  const at = (i, r) => [cx + maxR * r * Math.cos(start + i * step), cy + maxR * r * Math.sin(start + i * step)];
  const pts = (r) => PILLARS.map((_, i) => at(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
  const data = PILLARS.map((p, i) => at(i, Math.max(pillars[p.key] / 20, 0.08)));
  const summary = PILLARS.map((p) => `${p.short} ${pillars[p.key]} of 20`).join(', ');
  return (
    <svg viewBox="0 0 320 300" className="h-auto w-full max-w-[300px] overflow-visible" role="img" aria-label={`Five-pillar radar. ${summary}.`}>
      {[0.25, 0.5, 0.75, 1].map((l) => (
        <polygon key={l} points={pts(l)} fill="none" stroke="#E2E8F0" strokeWidth="1" />
      ))}
      {PILLARS.map((p, i) => {
        const [x2, y2] = at(i, 1);
        const angle = start + i * step;
        const lx = cx + (maxR + 24) * Math.cos(angle);
        const ly = cy + (maxR + 24) * Math.sin(angle);
        const anchor = Math.cos(angle) > 0.25 ? 'start' : Math.cos(angle) < -0.25 ? 'end' : 'middle';
        return (
          <g key={p.key}>
            <line x1={cx} y1={cy} x2={x2.toFixed(1)} y2={y2.toFixed(1)} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="2,2" />
            <text x={lx.toFixed(1)} y={ly.toFixed(1)} textAnchor={anchor} dominantBaseline="middle" fill="#0B132B" fontSize="10.5" fontWeight="600">
              {p.short}
            </text>
            <text x={lx.toFixed(1)} y={(ly + 13).toFixed(1)} textAnchor={anchor} dominantBaseline="middle" fill="#A8843E" fontSize="10" fontWeight="600">
              {pillars[p.key]}/20
            </text>
          </g>
        );
      })}
      <polygon points={data.map((d) => d.map((v) => v.toFixed(1)).join(',')).join(' ')} fill="rgba(197,160,89,0.24)" stroke="#C5A059" strokeWidth="2.2" />
      {data.map(([x, y], i) => (
        <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4" fill="#0B132B" stroke="#C5A059" strokeWidth="2" />
      ))}
    </svg>
  );
}

const TONE = { gap: 'bg-rose-600', moderate: 'bg-[#C5A059]', strong: 'bg-emerald-600' };

/**
 * The scorecard. Everything is worked out in the browser from the answers. Nothing is sent unless the person ticks the
 * share box and presses the share button (DiagnosticShare). The contact details were already given on the contact screen,
 * so this screen offers a way to book a conversation instead of a second form, and says plainly what happens next.
 */
export default function DiagnosticResult({ profile, result, picked, contact, onRetake, headingRef }) {
  const { pillars, total } = result;
  const tier = useMemo(() => tierFor(total, profile), [total, profile]);
  const recs = useMemo(() => topRecommendations(pillars, profile), [pillars, profile]);
  const who = PROFILES[profile || 'salaried'].shortLabel;
  const date = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const firstName = (contact?.fullName || '').trim().split(/\s+/)[0];

  return (
    <div className="diag-report mx-auto max-w-[1000px] space-y-6 sm:space-y-8">
      <div className="diag-print-only border-b-2 border-[#0B132B] pb-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[20px] font-bold tracking-[0.2em] text-[#0B132B]">SOLAHANA</p>
            <p className="text-[12px] uppercase tracking-widest text-[#A8843E]">Financial Health Check-up | solahana.com</p>
          </div>
          <p className="text-right text-[12px] text-slate-500">
            Diagnostic Report
            <br />
            {date}
          </p>
        </div>
      </div>

      <section aria-label="Your score" className="diag-card overflow-hidden rounded-2xl border border-[#C5A059]/25 bg-[#0B132B] text-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)]">
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="flex flex-col items-center justify-center text-center lg:col-span-4">
            <Gauge total={total} />
            <p className="mt-3 text-[11.5px] uppercase tracking-widest text-[#E5CE9B]">{who} Benchmark</p>
          </div>
          <div className="space-y-4 lg:col-span-8">
            <p className="inline-flex items-center rounded-full border border-[#C5A059]/40 bg-[#C5A059]/15 px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#E5CE9B]">{tier.badge}</p>
            <h2 ref={headingRef} tabIndex={-1} className="font-serif-luxury text-[28px] font-semibold leading-tight text-white focus:outline-none sm:text-[36px]">
              {tier.headline}
            </h2>
            <p className="text-[14.5px] font-light leading-relaxed text-slate-300 sm:text-[16px]">{tier.commentary}</p>
            <div className="flex flex-wrap gap-3 pt-3 kundli-noprint">
              <Link
                to="/contact-us"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C5A059] px-5 text-[12.5px] font-semibold tracking-wide text-[#070C1C] transition-colors hover:bg-[#D4B475]"
              >
                Request 1-on-1 Consolidation Walkthrough
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-[12.5px] font-medium tracking-wide text-white transition-colors hover:bg-white/15"
              >
                <Printer className="h-4 w-4 text-[#D4B475]" aria-hidden="true" />
                Print / Save PDF Scorecard
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-12">
        <section className={`${card} flex flex-col justify-between p-6 sm:p-8 lg:col-span-5`}>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-widest text-[#A8843E]">Structural Geometry</p>
            <h3 className="mt-1 font-serif-luxury text-[24px] font-semibold text-[#0B132B]">5-Pillar Architecture Radar</h3>
            <p className="mt-1 text-[12.5px] text-slate-500">Visual balance across core wealth dimensions (Max 20 pts/axis)</p>
          </div>
          <div className="my-4 flex items-center justify-center">
            <Radar pillars={pillars} />
          </div>
          <p className="border-t border-slate-100 pt-3 text-center text-[12px] text-slate-500">Symmetrical outer expansion indicates balanced institutional resilience.</p>
        </section>

        <section className={`${card} p-6 sm:p-8 lg:col-span-7`}>
          <p className="text-[12px] font-semibold uppercase tracking-widest text-[#A8843E]">Dimension Audit</p>
          <h3 className="mt-1 font-serif-luxury text-[24px] font-semibold text-[#0B132B]">Pillar-by-Pillar Score Breakdown</h3>
          <p className="mb-6 mt-1 text-[12.5px] text-slate-500">Granular scoring identifying structural strengths and blind spots</p>
          <ul className="space-y-5">
            {PILLARS.map((p) => {
              const s = pillars[p.key];
              const st = pillarStatus(s);
              return (
                <li key={p.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px] sm:text-[14px]">
                    <p>
                      <span className="font-semibold text-[#0B132B]">
                        {p.no}. {p.name}
                      </span>
                      <span className="ml-2 hidden text-[12px] text-slate-500 sm:inline">— {p.desc}</span>
                    </p>
                    <p className="flex shrink-0 items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11.5px] font-medium text-slate-600">{st.label}</span>
                      <span className="font-bold text-[#0B132B]">
                        {s}
                        <span className="font-normal text-slate-500">/20</span>
                      </span>
                    </p>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                    <div className={`h-full rounded-full transition-all duration-700 ${TONE[st.tone]}`} style={{ width: `${(s / 20) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className={`${card} p-6 sm:p-10`}>
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-widest text-[#A8843E]">Boardroom Action Brief</p>
            <h3 className="mt-1 font-serif-luxury text-[24px] font-semibold text-[#0B132B] sm:text-[30px]">Priority Architectural Recommendations</h3>
          </div>
          <p className="text-[12.5px] text-slate-500">Calibrated to your lowest-scoring pillars</p>
        </div>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {recs.map((r, i) => (
            <li key={r.key} className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-widest text-[#A8843E]">
                  Priority 0{i + 1} · {r.tag}
                </span>
                <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[12px] font-semibold text-[#0B132B]">{r.score}/20</span>
              </div>
              <h4 className="font-serif-luxury text-[20px] font-semibold leading-snug text-[#0B132B]">{r.title}</h4>
              <p className="mt-2.5 text-[13px] leading-relaxed text-slate-600">{r.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="diag-card kundli-noprint overflow-hidden rounded-2xl border border-[#C5A059]/40 bg-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)]">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-[#1C2541] p-6 text-white sm:p-10 lg:col-span-5">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-widest text-[#D4B475]">Solahana Private Desk</p>
              <h3 className="mt-2 font-serif-luxury text-[24px] font-semibold leading-snug sm:text-[30px]">Consolidate Fragmented Wealth Into One Clear Architecture</h3>
              <p className="mt-3 text-[13px] font-light leading-relaxed text-slate-300 sm:text-[14px]">
                Schedule a confidential 1-on-1 diagnostic walkthrough with our Wealth Architects to eliminate portfolio overlap, ring-fence family & business risks, and structure long-term governance.
              </p>
            </div>
            <div className="mt-8 space-y-2 border-t border-white/10 pt-6 text-[12.5px] text-slate-300">
              <p className="flex items-center">
                <span className="w-20 font-semibold text-[#D4B475]">Direct Desk:</span>
                <a href={`mailto:${CONTACT_EMAIL}`} className="underline hover:text-[#E5CE9B]">
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p className="flex items-center">
                <span className="w-20 font-semibold text-[#D4B475]">Web:</span>
                <span>solahana.com</span>
              </p>
            </div>
          </div>
          <div className="p-6 sm:p-10 lg:col-span-7">
            <h4 className="text-[16px] font-semibold text-[#0B132B]">{firstName ? `Thank you, ${firstName}.` : 'Thank you.'} Here is what happens next.</h4>
            <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
              A Solahana planner may contact you by phone, WhatsApp or email on the details you shared at the start, to walk you through this scorecard. Your answers and your score stay in this browser; they have not been sent to Solahana unless you choose to share them below.
            </p>
            <DiagnosticShare key={JSON.stringify(picked || {})} contact={contact} profile={profile} picked={picked} />
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/contact-us"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B132B] px-6 text-[13px] font-semibold tracking-wide text-white transition-colors hover:bg-[#1C2541]"
              >
                Request a Private Consultation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button type="button" onClick={onRetake} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-medium text-slate-600 underline-offset-4 hover:text-[#0B132B] hover:underline">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retake Diagnostic
              </button>
            </div>
          </div>
        </div>
      </section>

      <p className="px-1 text-center text-[12px] leading-relaxed text-slate-500">
        This diagnostic is an educational self-assessment based only on the answers you gave. It is not financial, tax or insurance advice, and it does not recommend any product.
      </p>
    </div>
  );
}
