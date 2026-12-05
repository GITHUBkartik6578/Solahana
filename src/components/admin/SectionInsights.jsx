import React from 'react';
import { BookOpen, Calendar, CheckCircle2, FileText, HeartPulse, Mail, MailX, TrendingUp, UserCheck, UserPlus, Users, UserX, XCircle } from 'lucide-react';
import { ISSUE_LABELS, percent, shortDate, sumCounts, SERIES, STATUS } from '../../utils/adminInsights';
import { ChartCard, EmptyNote, HBarList, KpiTile, TrendBars } from './adminCharts';

/**
 * Detail panels for the admin sections, built from GET /api/admin/analytics (counts only). Each panel: headline numbers,
 * a 12-week trend and the breakdowns, every chart with a table view.
 */
const weekTable = (weekly, label) => ({ columns: ['Week starting', label], rows: weekly.map((w) => [w.week, w.count]) });
const listTable = (rows, label, total) => ({ columns: [label, 'Count', '% of total'], rows: rows.map((r) => [r.label, r.count, `${percent(r.count, total)}%`]) });
const weekLabel = (iso) => `Week of ${shortDate(iso)}`;

function Weekly({ title, weekly, label, subtitle }) {
  return (
    <ChartCard title={title} subtitle={subtitle || `Last 12 weeks · ${sumCounts(weekly)} in total`} table={weekTable(weekly, label)}>
      <TrendBars data={weekly} xKey="week" xFormat={shortDate} labelFormat={weekLabel} series={[{ key: 'count', label, color: SERIES[0] }]} />
    </ChartCard>
  );
}

function Breakdown({ title, subtitle, rows, total, label }) {
  return (
    <ChartCard title={title} subtitle={subtitle} table={listTable(rows, label, total)}>
      {total ? <HBarList rows={rows} total={total} /> : <EmptyNote>Nothing to show yet.</EmptyNote>}
    </ChartCard>
  );
}

const STATUS_TONE = { Pending: 'warning', Confirmed: null, Completed: 'good', Cancelled: 'critical' };

export function ConsultationInsights({ data }) {
  if (!data) return null;
  const statusRows = data.byStatus.map((s) => (STATUS_TONE[s.label] ? { ...s, tone: STATUS_TONE[s.label] } : s));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="All bookings" value={data.total} hint={`${data.last30} in the last 30 days`} icon={Calendar} />
        <KpiTile label="Pending" value={data.byStatus.find((s) => s.label === 'Pending')?.count ?? 0} hint="Waiting to be confirmed" icon={TrendingUp} accent={STATUS.warning} />
        <KpiTile label="Completion rate" value={`${data.completionRate}%`} hint="Bookings marked Completed" icon={CheckCircle2} accent={STATUS.good} />
        <KpiTile label="Cancellation rate" value={`${data.cancellationRate}%`} hint="Bookings marked Cancelled" icon={XCircle} accent={STATUS.critical} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Weekly title="New bookings per week" weekly={data.weekly} label="Bookings" />
        <Breakdown title="Bookings by status" subtitle="Where every booking stands today." rows={statusRows} total={data.total} label="Status" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Breakdown title="What clients want help with" subtitle="Goal chosen on the booking form (top 8, rest grouped as Other)." rows={data.byGoal} total={data.total} label="Goal" />
        <Breakdown title="Where clients are" subtitle="City given on the booking form (top 8)." rows={data.byCity} total={data.total} label="City" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Breakdown title="Preferred meeting mode" rows={data.byMode} total={data.total} label="Mode" />
        <Breakdown title="Preferred time" rows={data.byTime} total={data.total} label="Time" />
      </div>
    </div>
  );
}

export function UserInsights({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Registered users" value={data.total} hint={`${data.last30} joined in the last 30 days`} icon={Users} />
        <KpiTile label="Active in last 30 days" value={data.activeLast30} hint={`${percent(data.activeLast30, data.total)}% of all users logged in`} icon={UserPlus} />
        <KpiTile label="Verified" value={data.verified} hint={`${percent(data.verified, data.total)}% of all users`} icon={UserCheck} accent={STATUS.good} />
        <KpiTile label="Disabled" value={data.disabled} hint="Accounts switched off by an admin" icon={UserX} accent={STATUS.critical} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Weekly title="Sign-ups per week" weekly={data.weekly} label="Sign-ups" />
        <div className="space-y-6">
          <Breakdown title="Users by role" rows={data.byRole} total={data.total} label="Role" />
          <Breakdown title="Users by city" subtitle="Top 8, rest grouped as Other." rows={data.byCity} total={data.total} label="City" />
        </div>
      </div>
    </div>
  );
}

export function NewsletterInsights({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="All sign-ups" value={data.total} hint={`${data.last30} in the last 30 days`} icon={Mail} />
        <KpiTile label="Subscribed" value={data.subscribed} hint={`${percent(data.subscribed, data.total)}% still subscribed`} icon={CheckCircle2} accent={STATUS.good} />
        <KpiTile label="Unsubscribed" value={data.unsubscribed} hint={`${percent(data.unsubscribed, data.total)}% left the list`} icon={MailX} accent={STATUS.critical} />
        <KpiTile label="New in last 30 days" value={data.last30} icon={TrendingUp} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Weekly title="New subscribers per week" weekly={data.weekly} label="Subscribers" />
        <Breakdown title="Where they signed up" subtitle="Source recorded with the sign-up." rows={data.bySource} total={data.total} label="Source" />
      </div>
    </div>
  );
}

export function BlogInsights({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiTile label="All articles" value={data.total} icon={BookOpen} />
        <KpiTile label="Published" value={data.published} hint={`${percent(data.published, data.total)}% of all articles`} icon={CheckCircle2} accent={STATUS.good} />
        <KpiTile label="Drafts" value={data.drafts} hint="Not visible on the site" icon={FileText} accent={STATUS.warning} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Weekly title="Articles per week" subtitle={`By publish date (or created date for drafts) · last 12 weeks`} weekly={data.weekly} label="Articles" />
        <Breakdown title="Articles by category" subtitle="Top 8, rest grouped as Other." rows={data.byCategory} total={data.total} label="Category" />
      </div>
    </div>
  );
}

/** The dashboard overview: four weekly trends side by side (each on its own axis) and the Health Check-up headline. */
export function DashboardOverview({ analytics, healthStats, onOpen }) {
  return (
    <div className="space-y-6">
      {analytics && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Weekly title="Consultation bookings" weekly={analytics.consultations.weekly} label="Bookings" />
          <Weekly title="New users" weekly={analytics.users.weekly} label="Sign-ups" />
          <Weekly title="Newsletter sign-ups" weekly={analytics.newsletter.weekly} label="Subscribers" />
          <Weekly title="Blog articles" weekly={analytics.blogs.weekly} label="Articles" />
        </div>
      )}
      {healthStats && (
        <ChartCard
          title="Customers' financial health at a glance"
          subtitle={`${healthStats.totals.started} Check-ups started · ${healthStats.totals.shared} scorecards shared${healthStats.diagnostic.count ? ` · average score ${healthStats.diagnostic.avgTotal}/100` : ''}`}
          action={
            <button type="button" onClick={() => onOpen('healthchecks')} className="inline-flex items-center gap-1 rounded-lg bg-[#1A3170] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2F5BC7] cursor-pointer">
              <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
              Full insights
            </button>
          }
          table={{ columns: ['Top problem', 'People', '% of shared'], rows: healthStats.diagnostic.topIssues.slice(0, 5).map((x) => [ISSUE_LABELS[x.questionId], x.count, `${x.share}%`]) }}
        >
          {healthStats.diagnostic.topIssues.length ? (
            <>
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#5A7FD6]">Top 5 problems in shared scorecards</p>
              <HBarList
                rows={healthStats.diagnostic.topIssues.slice(0, 5).map((x) => ({ key: x.questionId, label: ISSUE_LABELS[x.questionId], count: x.count, color: STATUS.critical }))}
                total={healthStats.diagnostic.count}
                max={healthStats.diagnostic.count}
                labelWidth="w-[48%]"
              />
            </>
          ) : (
            <EmptyNote>No scorecards shared yet. Problems show here once visitors share their scorecard with a planner.</EmptyNote>
          )}
        </ChartCard>
      )}
    </div>
  );
}
