import React from 'react';
import { AlertOctagon } from 'lucide-react';
import { consentText, diagnosticAnswers, diagnosticPillars, diagnosticSummary, SELF_REPORTED } from '../../utils/healthCheckAdminView';
import { ISSUE_LABELS, TIER_TONE, STATUS } from '../../utils/adminInsights';
import { HBarList, StatusPill } from './adminCharts';

const PILLAR_TONE = { gap: 'critical', moderate: 'warning', strong: 'good' };

/**
 * One visitor's shared scorecard, for the planner who will call them: profile, tier, the five pillars, the main
 * problems to talk about, and every question with the option they chose.
 */
export default function DiagnosticLeadDetail({ lead }) {
  const summary = diagnosticSummary(lead);
  if (!summary) return null;
  const pillars = diagnosticPillars(lead);
  const answers = diagnosticAnswers(lead);
  const gaps = answers.filter((a) => a.gap);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-[#EEF2FB] px-3 py-1 text-[11px] font-semibold text-[#1A3170]">{summary.profile}</span>
        <StatusPill tone={TIER_TONE[summary.tier]} label={summary.badge} />
        <span className="text-[12px] font-semibold text-[#0F1F45]">
          Total {summary.total}/100 <span className="font-normal text-[#64748B]">· {SELF_REPORTED}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E4E8F0] bg-[#F7F8FB] p-4">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#5A7FD6]">Five pillars (out of 20)</p>
          <HBarList
            rows={pillars.map((p) => ({ key: p.key, label: `${p.no}. ${p.name}`, note: p.status, count: p.score, color: STATUS[PILLAR_TONE[p.tone]] }))}
            max={20}
            suffix="/20"
            showShare={false}
            labelWidth="w-[50%]"
          />
        </div>
        <div className="rounded-xl border border-[#E4E8F0] bg-[#F7F8FB] p-4">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#5A7FD6]">Problems to discuss ({gaps.length})</p>
          {gaps.length === 0 ? (
            <p className="text-[12px] text-[#475569]">No weak options picked. Every answer scored 11 or more of 20.</p>
          ) : (
            <ul className="space-y-2">
              {gaps
                .slice()
                .sort((a, b) => a.points - b.points)
                .map((a) => (
                  <li key={a.id} className="flex items-start gap-2 text-[12px] leading-snug text-[#334155]">
                    <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: STATUS.critical }} aria-hidden="true" />
                    <span>
                      <span className="font-semibold text-[#0F1F45]">{ISSUE_LABELS[a.id]}</span>
                      <span className="block text-[11px] text-[#64748B]">
                        Chose “{a.choice}” · {a.points}/{a.max} points
                      </span>
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E4E8F0]">
        <table className="w-full text-left text-[11.5px] text-[#334155]">
          <thead className="bg-[#F7F8FB] text-[10px] uppercase tracking-wider text-[#0F1F45]">
            <tr>
              <th className="px-3 py-2 font-bold">#</th>
              <th className="px-3 py-2 font-bold">Question</th>
              <th className="px-3 py-2 font-bold">Option chosen</th>
              <th className="px-3 py-2 text-right font-bold">Points</th>
              <th className="px-3 py-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E8F0]">
            {answers.map((a, i) => (
              <tr key={a.id} className={a.gap ? 'bg-red-50/40' : ''}>
                <td className="px-3 py-2 font-mono text-[#5B6B84]">Q{i + 1}</td>
                <td className="px-3 py-2">
                  <span className="block text-[10px] uppercase tracking-wider text-[#5A7FD6]">{a.pillar}</span>
                  {a.question}
                </td>
                <td className="px-3 py-2 font-semibold text-[#0F1F45]">
                  {a.choice}
                  {a.detail && <span className="block font-normal text-[#64748B]">{a.detail}</span>}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {a.points}/{a.max}
                </td>
                <td className="px-3 py-2">{a.gap ? <StatusPill tone="critical" label="Gap" /> : a.points >= 16 ? <StatusPill tone="good" label="Strong" /> : <StatusPill tone="warning" label="Moderate" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11.5px] text-[#475569]">
        {consentText(lead)}
        {lead.diagnostic?.sharedAt ? `. Shared ${new Date(lead.diagnostic.sharedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
      </p>
      <p className="text-[11.5px] text-[#64748B]">
        {lead.deleteAfter ? `Due for deletion after ${new Date(lead.deleteAfter).toLocaleDateString('en-IN', { dateStyle: 'medium' })}. ` : ''}
        {SELF_REPORTED}: the visitor picked these options themselves; the scores were worked out again on the server from those picks. No amount or account number is
        collected.
      </p>
    </div>
  );
}
