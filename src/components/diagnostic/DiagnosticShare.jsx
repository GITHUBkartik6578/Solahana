import React, { useId, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { CONSENT_TEXTS, SHARE_CONSENT_VERSION } from '../../utils/financialHealthCheck';
import { isValidPicks, QUESTION_IDS } from '../../utils/diagnostic/diagnosticData';
import { TextWithLink } from '../planning/healthCheckParts';
import healthCheckService from '../../services/healthCheckService';

/**
 * The only place on the diagnostic that can send the scorecard, and only after the person ticks the share box (it starts
 * unticked) and presses the button. What is sent is the profile and the option number chosen per question, tied to the
 * contact row made on the contact screen; the server works the scores out again itself. Without a contact row id (the
 * contact details were not saved) nothing is offered.
 */
export default function DiagnosticShare({ contact, profile, picked }) {
  const boxId = useId();
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState('idle'); // idle | sending | sent | failed

  if (!contact?.id || !contact?.phone || !profile || !isValidPicks(picked)) return null;

  const share = async () => {
    if (!agreed || state === 'sending' || state === 'sent') return;
    setState('sending');
    try {
      await healthCheckService.shareDiagnostic(contact.id, {
        phone: contact.phone,
        profile,
        picks: Object.fromEntries(QUESTION_IDS.map((id) => [id, picked[id]])),
        consent: { share: true, textVersion: SHARE_CONSENT_VERSION },
      });
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  if (state === 'sent') {
    return (
      <div role="status" className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[13.5px] leading-relaxed text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
        <p>
          <span className="font-semibold">Scorecard shared.</span> Your Solahana planner can now see your profile, the option you chose for each question and
          your scores, so the conversation can start where your gaps are.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5">
      <p className="text-[13.5px] font-semibold text-[#0B132B]">Want your planner to see this scorecard before the call?</p>
      <label htmlFor={boxId} className="mt-3 flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-slate-600">
        <input
          id={boxId}
          type="checkbox"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            if (state === 'failed') setState('idle');
          }}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-[#0B132B]"
        />
        <span>
          <TextWithLink text={CONSENT_TEXTS[SHARE_CONSENT_VERSION]} linkText="Privacy Policy" to="/privacy-policy" />
        </span>
      </label>
      <button
        type="button"
        onClick={share}
        disabled={!agreed || state === 'sending'}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C5A059] px-5 text-[13px] font-semibold tracking-wide text-[#070C1C] transition-colors hover:bg-[#D4B475] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {state === 'sending' ? 'Sharing…' : 'Share with my planner'}
      </button>
      {state === 'failed' && (
        <p role="alert" className="mt-3 text-[13px] text-rose-700">
          Your scorecard could not be shared just now. Please try again, or use Request a Private Consultation.
        </p>
      )}
    </div>
  );
}
