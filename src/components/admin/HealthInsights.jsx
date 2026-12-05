import React, { useState } from 'react';
import { Activity, AlertOctagon, Gauge, PhoneCall, Share2 } from 'lucide-react';
import { PILLAR_KEYS, PROFILE_KEYS, TIER_IDS, pillarStatus } from '../../utils/diagnostic/diagnosticData';
import { ISSUE_LABELS, PILLAR_NAMES, PROFILE_NAMES, QUESTION_INFO, TIER_NAMES, TIER_TONE, percent, shortDate, toRows, SERIES, STATUS } from '../../utils/adminInsights';
import { bandTitle } from '../../utils/healthCheckAdminView';
import { ChartCard, EmptyNote, HBarList, KpiTile, StatusPill, TrendBars } from './adminCharts';

const PILLAR_TONE = { gap: 'critical', moderate: 'warning', strong: 'good' };

/**
 * "What went wrong for our visitors": insights across every Financial Health Check-up whose owner chose to share the
 * scorecard. Only counts reach this component (GET /api/health-check/stats); no name, number or email.
 */
export default function HealthInsights({ stats }) {
  const [openQ, setOpenQ] = useState(null);
  if (!stats) return null;
  const { totals, daily, diagnostic: d, callbacks } = stats;
  const n = d.count;
  const topIssue = d.topIssues[0];

  const tierRows = TIER_IDS.map((t) => ({ key: t, label: TIER_NAMES[t], count: d.tiers[t] || 0, tone: TIER_TONE[t] }));
  const profileRows = toRows(d.profiles, PROFILE_KEYS, PROFILE_NAMES);
  const pillarRows = PILLAR_KEYS.map((k) => {
    const avg = d.avgPillars[k];
    return { key: k, label: PILLAR_NAMES[k], count: avg ?? 0, color: avg === null ? SERIES[0] : STATUS[PILLAR_TONE[pillarStatus(avg).tone]], note: avg === null ? '' : pillarStatus(avg).label };
  });
  const gapRows = PILLAR_KEYS.map((k) => ({ key: k, label: PILLAR_NAMES[k], count: d.pillarGaps[k] || 0, color: STATUS.critical }));
  const bucketData = d.buckets.map((b) => ({ range: `${b.from}–${b.to}`, count: b.count }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiTile label="Check-ups started" value={totals.started} hint="Visitors who gave contact details and began" icon={Activity} />
        <KpiTile label="Scorecards shared" value={totals.shared} hint={`${totals.shareRate}% of those who started chose to share`} icon={Share2} />
        <KpiTile label="Average score" value={n ? `${d.avgTotal}/100` : '—'} hint={n ? `Across ${n} shared scorecard${n === 1 ? '' : 's'}` : 'No scorecards shared yet'} icon={Gauge} />
        <KpiTile
          label="Most common problem"
          value={topIssue ? `${topIssue.share}%` : '—'}
          hint={topIssue ? ISSUE_LABELS[topIssue.questionId] : 'Shows once scorecards are shared'}
          icon={AlertOctagon}
          accent={STATUS.critical}
        />
        <KpiTile label="Older callback requests" value={callbacks.count} hint={callbacks.count ? `Average score ${callbacks.avgScore}/100 (earlier Check-up)` : 'From the earlier Check-up'} icon={PhoneCall} />
      </div>

      <ChartCard
        title="Check-ups over the last 30 days"
        subtitle="Started = contact details left on the first screen. Shared = the visitor ticked “Share with my planner” on the scorecard."
        table={{ columns: ['Date', 'Started', 'Shared'], rows: daily.map((x) => [x.date, x.started, x.shared]) }}
      >
        <TrendBars
          data={daily}
          xKey="date"
          xFormat={shortDate}
          series={[
            { key: 'started', label: 'Started', color: SERIES[0] },
            { key: 'shared', label: 'Scorecard shared', color: SERIES[1] },
          ]}
        />
      </ChartCard>

      {n === 0 ? (
        <EmptyNote>
          No scorecards have been shared yet. The charts below fill in as visitors tick “Share with my planner” at the end of the Check-up. Answers of visitors who do not
          share stay in their browser and are never counted here.
        </EmptyNote>
      ) : (
        <>
          <ChartCard
            title="What customers struggle with most"
            subtitle={`Share of the ${n} shared scorecards that picked a weak option (under 11 of 20 points) on each question, most common first.`}
            table={{ columns: ['Problem', 'Question', 'People', '% of shared'], rows: d.topIssues.map((x) => [ISSUE_LABELS[x.questionId], `Q${QUESTION_INFO[x.questionId].no}`, x.count, `${x.share}%`]) }}
          >
            {d.topIssues.length === 0 ? (
              <EmptyNote>No weak options picked so far. Every shared scorecard is at least moderate on every question.</EmptyNote>
            ) : (
              <HBarList
                rows={d.topIssues.map((x) => ({
                  key: x.questionId,
                  label: ISSUE_LABELS[x.questionId],
                  note: `Q${QUESTION_INFO[x.questionId].no} · ${PILLAR_NAMES[QUESTION_INFO[x.questionId].pillarKey]}`,
                  count: x.count,
                  color: STATUS.critical,
                }))}
                total={n}
                max={n}
                labelWidth="w-[48%]"
              />
            )}
          </ChartCard>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Average score per pillar"
              subtitle="Out of 20. Under 11 = Priority Gap, 11–15 = Moderate, 16+ = Strong."
              table={{ columns: ['Pillar', 'Average /20', 'Status'], rows: pillarRows.map((r) => [r.label, r.count, r.note]) }}
            >
              <HBarList rows={pillarRows} max={20} suffix="/20" showShare={false} />
            </ChartCard>
            <ChartCard
              title="People with a Priority Gap, by pillar"
              subtitle="How many shared scorecards scored under 11 of 20 on each pillar."
              table={{ columns: ['Pillar', 'People', '% of shared'], rows: gapRows.map((r) => [r.label, r.count, `${percent(r.count, n)}%`]) }}
            >
              <HBarList rows={gapRows} total={n} max={n} />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <ChartCard title="Tier split" subtitle="Overall result of each shared scorecard." table={{ columns: ['Tier', 'People', '% of shared'], rows: tierRows.map((r) => [r.label, r.count, `${percent(r.count, n)}%`]) }}>
              <HBarList rows={tierRows} total={n} max={n} labelWidth="w-[52%]" />
            </ChartCard>
            <ChartCard title="Who they are" subtitle="Profile chosen at the start of the diagnostic." table={{ columns: ['Profile', 'People', '% of shared'], rows: profileRows.map((r) => [r.label, r.count, `${percent(r.count, n)}%`]) }}>
              <HBarList rows={profileRows} total={n} max={n} />
            </ChartCard>
            <ChartCard title="Score distribution" subtitle="Total scores in bands of 10." table={{ columns: ['Score', 'People'], rows: bucketData.map((b) => [b.range, b.count]) }}>
              <TrendBars data={bucketData} xKey="range" series={[{ key: 'count', label: 'People', color: SERIES[0] }]} height={190} />
            </ChartCard>
          </div>

          <ChartCard
            title="Answer breakdown, question by question"
            subtitle="How many people picked each option. Weak options (under 11 points) are marked as a gap. Option wording shown is the Salaried version; other profiles see the same options in slightly different words."
          >
            <ul className="divide-y divide-[#E4E8F0] rounded-xl border border-[#E4E8F0]">
              {d.questions.map((q) => {
                const info = QUESTION_INFO[q.id];
                const open = openQ === q.id;
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => setOpenQ(open ? null : q.id)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F7F8FB] cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#2F5BC7]">
                          Q{info.no} · {PILLAR_NAMES[info.pillarKey]}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] font-semibold leading-snug text-[#0F1F45]">{info.title}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {q.gaps > 0 ? <StatusPill tone="critical" label={`${q.gaps} gap${q.gaps === 1 ? '' : 's'} · ${percent(q.gaps, n)}%`} /> : <StatusPill tone="good" label="No gaps" />}
                        <span className="text-[11px] font-semibold text-[#1A3170]">{open ? 'Hide' : 'View'}</span>
                      </span>
                    </button>
                    {open && (
                      <div className="px-4 pb-4">
                        <HBarList
                          rows={info.options.map((o, i) => ({
                            key: `${q.id}-${i}`,
                            label: o.label,
                            note: `${o.score} of 20 points${o.score < 11 ? ' · gap' : ''}`,
                            count: q.counts[i] || 0,
                            color: o.score < 11 ? STATUS.critical : SERIES[0],
                          }))}
                          total={n}
                          max={n}
                          labelWidth="w-[52%]"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </ChartCard>
        </>
      )}

      {callbacks.count > 0 && (
        <ChartCard
          title="Older callback requests by band"
          subtitle="From the earlier Financial Health Check-up (before the diagnostic). Self-reported scores."
          table={{ columns: ['Band', 'Requests'], rows: ['strong', 'good', 'attention'].map((b) => [bandTitle(b), callbacks.bands[b]]) }}
        >
          <HBarList
            rows={[
              { key: 'strong', label: bandTitle('strong'), count: callbacks.bands.strong, tone: 'good' },
              { key: 'good', label: bandTitle('good'), count: callbacks.bands.good, tone: 'warning' },
              { key: 'attention', label: bandTitle('attention'), count: callbacks.bands.attention, tone: 'critical' },
            ]}
            total={callbacks.count}
            max={callbacks.count}
          />
        </ChartCard>
      )}
    </div>
  );
}
