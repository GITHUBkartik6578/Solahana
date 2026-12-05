import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react';
import { getQuestionsForProfile, PILLARS, PROFILE_KEYS, PROFILES, scoreDiagnostic } from '../../utils/diagnostic/diagnosticData';
import { readSession, writeContact } from '../../utils/kundli/kundliSession';
import KundliContact from '../kundli/KundliContact';
import DiagnosticResult from './DiagnosticResult';
import './diagnosticPrint.css';

const TOTAL_STEPS = 11; // the profile step plus ten questions
const STAGES = [
  { text: 'Calibrating Liquidity & Debt Ratios...', pct: 30, delay: 0 },
  { text: 'Auditing Risk Shield & Liability Cover...', pct: 60, delay: 450 },
  { text: 'Evaluating Consolidation & Overlap Index...', pct: 85, delay: 900 },
  { text: 'Generating Solahana Architecture Scorecard...', pct: 100, delay: 1350 },
];

const goldButton =
  'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#C5A059] px-8 text-[14px] font-bold tracking-wide text-[#070C1C] shadow-[0_10px_30px_-5px_rgba(197,160,89,0.35)] transition-colors hover:bg-[#D4B475] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5CE9B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B132B]';

function Intro({ onStart, headingRef }) {
  return (
    <div className="mx-auto max-w-[900px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)]">
      <div className="relative overflow-hidden bg-[#0B132B] px-6 py-10 text-white sm:px-12 sm:py-14">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#C5A059]/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 rounded-full border border-[#C5A059]/20" />
        <p className="relative mb-6 inline-flex items-center gap-2 rounded-full border border-[#C5A059]/40 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5CE9B]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#C5A059]" aria-hidden="true" />
          Private Wealth & Family Office Benchmark
        </p>
        <h2 ref={headingRef} tabIndex={-1} className="relative max-w-2xl font-serif-luxury text-[32px] font-semibold leading-[1.15] tracking-tight text-white focus:outline-none sm:text-[48px]">
          Wealth & Financial Architecture Diagnostic
        </h2>
        <p className="relative mt-5 max-w-2xl text-[14.5px] font-light leading-relaxed text-slate-300 sm:text-[16px]">
          A 3-minute institutional assessment evaluating <strong className="font-medium text-white">liquidity discipline</strong>, <strong className="font-medium text-white">risk shielding</strong>,{' '}
          <strong className="font-medium text-white">portfolio consolidation</strong>, <strong className="font-medium text-white">tax efficiency</strong>, and{' '}
          <strong className="font-medium text-white">family legacy continuity</strong>.
        </p>
        <div className="relative mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <button type="button" onClick={onStart} className={goldButton}>
            Begin Diagnostic
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="flex items-center text-[12.5px] text-slate-400">
            <Lock className="mr-1.5 h-4 w-4 shrink-0 text-[#C5A059]" aria-hidden="true" />
            Zero account credentials or sensitive numbers required
          </span>
        </div>
      </div>
      <div className="bg-white px-6 py-8 sm:px-12">
        <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-slate-400">Five Structural Pillars Evaluated (100-Point Index)</p>
        <ol className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map((p, i) => (
            <li key={p.key} className={`rounded-xl border bg-[#F8FAFC] p-3.5 ${i === 2 ? 'border-[#C5A059]/40' : 'border-slate-200/70'} ${i === 4 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
              <p className="mb-1 text-[12px] font-semibold text-[#A8843E]">
                {p.no}. {p.stripName}
              </p>
              <p className="text-[12px] leading-snug text-slate-600">{p.strip}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Quiz({ step, profile, picked, onPickProfile, onPick, onPrev, onNext, headingRef }) {
  const questions = useMemo(() => getQuestionsForProfile(profile), [profile]);
  const isProfile = step === 0;
  const q = isProfile ? null : questions[step - 1];
  const selected = isProfile ? (profile ? PROFILE_KEYS.indexOf(profile) : undefined) : picked[q.id];
  const pct = Math.round(((step + 1) / TOTAL_STEPS) * 100);
  const titleId = `diag-title-${step}`;

  const items = isProfile
    ? PROFILE_KEYS.map((key) => ({ label: PROFILES[key].label, sub: PROFILES[key].sub, onSelect: () => onPickProfile(key) }))
    : q.options.map((o, i) => ({ label: o.label, sub: o.sub, onSelect: () => onPick(q.id, i, o.score) }));

  return (
    <div className="mx-auto max-w-[900px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)]">
      <div className="h-1.5 w-full bg-[#070C1C]" aria-hidden="true">
        <div className="h-1.5 bg-gradient-to-r from-[#A8843E] via-[#C5A059] to-[#E5CE9B] transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <div className="p-6 sm:p-10 md:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-6">
          <span className="inline-block rounded-full bg-[#C5A059]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A8843E]">
            {isProfile ? 'Step 00 · Profile Calibration' : q.pillar}
          </span>
          <span className="text-[12.5px] font-medium text-slate-500">
            Step <strong className="font-semibold text-[#0B132B]">{step + 1}</strong> of {TOTAL_STEPS}
          </span>
        </div>

        <div className="mt-7">
          <h2 id={titleId} ref={headingRef} tabIndex={-1} className="font-serif-luxury text-[24px] font-semibold leading-snug text-[#0B132B] focus:outline-none sm:text-[30px]">
            {isProfile ? 'Select your primary financial profile to calibrate diagnostic benchmarks:' : q.title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-slate-500">
            {isProfile ? 'We tailor risk thresholds, liquidity benchmarks, and governance criteria to match your wealth complexity.' : q.context}
          </p>

          <div role="radiogroup" aria-labelledby={titleId} className="mt-7 space-y-3.5">
            {items.map((item, idx) => {
              const on = selected === idx;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={item.onSelect}
                  className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] focus-visible:ring-offset-2 sm:p-5 ${
                    on ? 'border-[#C5A059] bg-[#0B132B] text-white shadow-[0_12px_28px_-6px_rgba(11,19,43,0.25)]' : 'border-slate-200 bg-[#F8FAFC]/60 hover:-translate-y-0.5 hover:border-[#C5A059] hover:shadow-[0_10px_25px_-8px_rgba(11,19,43,0.1)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[12px] font-semibold ${on ? 'border-[#C5A059] bg-[#C5A059] text-[#0B132B]' : 'border-slate-300 bg-white text-[#0B132B]'}`}
                  >
                    {on ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : String.fromCharCode(65 + idx)}
                  </span>
                  <span className="grow">
                    <span className="block text-[14.5px] font-semibold sm:text-[16px]">{item.label}</span>
                    <span className={`mt-1 block text-[12.5px] leading-relaxed ${on ? 'text-slate-300' : 'text-slate-500'}`}>{item.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-9 flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={onPrev}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B132B] ${step === 0 ? 'invisible' : ''}`}
            tabIndex={step === 0 ? -1 : 0}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
          <p className="hidden text-[12px] text-slate-500 sm:block">Select an option to advance automatically</p>
          <button
            type="button"
            onClick={onNext}
            disabled={selected === undefined}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0B132B] px-6 text-[13px] font-semibold text-white transition-all hover:bg-[#1C2541] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {step === TOTAL_STEPS - 1 ? 'Generate Scorecard' : 'Continue'}
            {step === TOTAL_STEPS - 1 ? <Check className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function Processing({ headingRef }) {
  const [stage, setStage] = useState(STAGES[0]);
  useEffect(() => {
    const timers = STAGES.map((s) => setTimeout(() => setStage(s), s.delay));
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div className="mx-auto max-w-[900px] rounded-2xl border border-[#C5A059]/20 bg-[#0B132B] p-10 text-center text-white shadow-[0_20px_50px_-12px_rgba(11,19,43,0.14)] sm:p-16">
      <div className="mx-auto h-16 w-16 animate-spin rounded-full border-2 border-[#C5A059]/30 border-t-[#C5A059]" aria-hidden="true" />
      <h2 ref={headingRef} tabIndex={-1} className="mt-7 font-serif-luxury text-[24px] font-semibold text-white focus:outline-none sm:text-[30px]">
        Compiling Wealth Architecture Scorecard
      </h2>
      <p role="status" className="mt-3 text-[14px] tracking-wide text-[#E5CE9B]">
        {stage.text}
      </p>
      <div className="mx-auto mt-6 h-1.5 max-w-xs overflow-hidden rounded-full bg-[#1C2541]" aria-hidden="true">
        <div className="h-full bg-[#C5A059] transition-all duration-300" style={{ width: `${stage.pct}%` }} />
      </div>
    </div>
  );
}

/**
 * The Wealth & Financial Architecture Diagnostic (intro, the required contact screen, a profile step, ten questions, a
 * short processing screen and the scorecard). Answers and the score live only in this component's memory and are not
 * stored. What reaches Solahana is the name, mobile and email given on the contact screen and, only if the person ticks
 * the share box on the scorecard, the profile, the option chosen per question and the scores (DiagnosticShare).
 */
export default function WealthDiagnostic() {
  const [view, setView] = useState('intro'); // intro | contact | quiz | processing | result
  const [step, setStep] = useState(0); // 0 = profile, 1..10 = questions
  const [profile, setProfile] = useState(null);
  const [scores, setScores] = useState({}); // q1..q10 -> points
  const [picked, setPicked] = useState({}); // q1..q10 -> option index
  const [contact, setContact] = useState(() => readSession().contact || null);
  const headingRef = useRef(null);
  const topRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    writeContact(contact);
  }, [contact]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Focus the new screen's heading (not on the first load) and bring the card into view
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [view, step]);

  // Warn before a refresh or tab close would lose the answers
  const dirty = view === 'quiz' && (profile !== null || Object.keys(scores).length > 0);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const advance = (from) => {
    if (from < TOTAL_STEPS - 1) setStep(from + 1);
    else setView('processing');
  };
  const autoAdvance = (from) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => advance(from), 280);
  };

  useEffect(() => {
    if (view !== 'processing') return undefined;
    const id = setTimeout(() => setView('result'), 1850);
    return () => clearTimeout(id);
  }, [view]);

  const result = useMemo(() => (view === 'result' ? scoreDiagnostic(scores) : null), [view, scores]);

  const retake = () => {
    clearTimeout(timer.current);
    setProfile(null);
    setScores({});
    setPicked({});
    setStep(0);
    setView('quiz');
  };

  return (
    <div ref={topRef} className="kundli-root scroll-mt-28">
      {view === 'intro' && <Intro onStart={() => setView(contact ? 'quiz' : 'contact')} headingRef={headingRef} />}
      {view === 'contact' && (
        <KundliContact
          saved={null}
          onSaved={(c) => {
            setContact(c);
            setView('quiz');
          }}
          onBack={() => setView('intro')}
          headingRef={headingRef}
        />
      )}
      {view === 'quiz' && (
        <Quiz
          step={step}
          profile={profile}
          picked={picked}
          headingRef={headingRef}
          onPickProfile={(key) => {
            setProfile(key);
            autoAdvance(0);
          }}
          onPick={(id, idx, score) => {
            setPicked((p) => ({ ...p, [id]: idx }));
            setScores((s) => ({ ...s, [id]: score }));
            autoAdvance(step);
          }}
          onPrev={() => {
            clearTimeout(timer.current);
            setStep((s) => Math.max(0, s - 1));
          }}
          onNext={() => {
            clearTimeout(timer.current);
            advance(step);
          }}
        />
      )}
      {view === 'processing' && <Processing headingRef={headingRef} />}
      {view === 'result' && result && <DiagnosticResult profile={profile} result={result} picked={picked} contact={contact} onRetake={retake} headingRef={headingRef} />}
    </div>
  );
}
