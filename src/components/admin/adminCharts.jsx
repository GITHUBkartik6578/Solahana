import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertOctagon, AlertTriangle, CheckCircle2, Table2, BarChart3 } from 'lucide-react';
import { SERIES, STATUS } from '../../utils/adminInsights';

/**
 * Chart pieces for the admin dashboard. Colours: categorical slots 1 and 2 of the reference palette for series, and the
 * reserved status colours (always with an icon and a label, never colour alone). Light-surface slots under 3:1 contrast
 * are only used with a visible value label, and every chart card can switch to a plain table.
 */
const INK = '#0F1F45';
const INK_2 = '#5B6B84';
const GRID = '#e7e7e7';
const AXIS = '#c2c2c2';

const STATUS_ICON = { good: CheckCircle2, warning: AlertTriangle, critical: AlertOctagon };

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : n ?? '—');

/** A small status label: icon + text + colour, for tiers, pillar status and booking status. */
export function StatusPill({ tone, label, className = '' }) {
  const Icon = STATUS_ICON[tone] || CheckCircle2;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${className}`} style={{ borderColor: `${STATUS[tone] || INK_2}66`, color: INK }}>
      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: STATUS[tone] || INK_2 }} aria-hidden="true" />
      {label}
    </span>
  );
}

/** A headline number. */
export function KpiTile({ label, value, hint, icon: Icon, accent = SERIES[0] }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E4E8F0] bg-white p-5 shadow-sm">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#475569]">{label}</p>
        <p className="mt-1.5 font-serif-luxury text-[26px] font-bold leading-tight text-[#0F1F45]">{value ?? '—'}</p>
        {hint && <p className="mt-1 text-[10.5px] leading-snug text-[#5B6B84]">{hint}</p>}
      </div>
      {Icon && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E8F0]" style={{ backgroundColor: `${accent}14`, color: accent }}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

/**
 * A titled chart card. `table` = { columns: [..], rows: [[..], ..] } is the same data as a plain table, one click away
 * (and what screen readers get).
 */
export function ChartCard({ title, subtitle, table, children, className = '', action }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`rounded-2xl border border-[#E4E8F0] bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] font-bold text-[#0F1F45]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11.5px] leading-snug text-[#5B6B84]">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {table && (
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E8F0] px-2 py-1 text-[10.5px] font-semibold text-[#475569] hover:bg-[#F7F8FB] cursor-pointer"
              aria-pressed={asTable}
            >
              {asTable ? <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" /> : <Table2 className="h-3.5 w-3.5" aria-hidden="true" />}
              {asTable ? 'Chart' : 'Table'}
            </button>
          )}
        </div>
      </div>
      {asTable && table ? <DataTable {...table} /> : children}
    </section>
  );
}

export function DataTable({ columns, rows }) {
  return (
    <div className="max-h-[320px] overflow-auto rounded-lg border border-[#E4E8F0]">
      <table className="w-full text-left text-[11.5px] text-[#334155]">
        <thead className="sticky top-0 bg-[#F7F8FB] text-[10px] uppercase tracking-wider text-[#0F1F45]">
          <tr>
            {columns.map((c, i) => (
              <th key={c} className={`px-3 py-2 font-bold ${i ? 'text-right' : ''}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E4E8F0]">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className={`px-3 py-1.5 ${j ? 'text-right tabular-nums' : ''}`}>
                  {fmt(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyNote({ children }) {
  return <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F8FB] px-4 py-6 text-center text-[12px] text-[#5B6B84]">{children}</p>;
}

/**
 * Horizontal bars with the value (and share) written beside each bar, so the numbers never depend on colour.
 * rows: [{ key?, label, count, tone?, color?, note? }]; `max` defaults to the biggest count; `suffix` e.g. "/20".
 */
export function HBarList({ rows, total, max, suffix = '', showShare = true, labelWidth = 'w-[42%]' }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.count || 0));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const width = top ? Math.max(0, Math.min(100, ((r.count || 0) / top) * 100)) : 0;
        const color = r.color || (r.tone ? STATUS[r.tone] : SERIES[0]);
        const share = showShare && total ? ` · ${Math.round(((r.count || 0) / total) * 1000) / 10}%` : '';
        return (
          <li key={r.key || r.label} className="flex items-center gap-3 text-[12px]" title={`${r.label}: ${fmt(r.count)}${suffix}${share}`}>
            <span className={`${labelWidth} shrink-0 leading-snug text-[#334155]`}>
              {r.tone ? <StatusPill tone={r.tone} label={r.label} /> : r.label}
              {r.note && <span className="block text-[10.5px] text-[#64748B]">{r.note}</span>}
            </span>
            <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF2F7]" aria-hidden="true">
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${width}%`, backgroundColor: color }} />
            </span>
            <span className="w-[86px] shrink-0 text-right font-semibold tabular-nums text-[#0F1F45]">
              {fmt(r.count)}
              {suffix}
              {share && <span className="font-normal text-[#64748B]">{share}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function TipBox({ active, payload, label, labelFormat, series }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#E4E8F0] bg-white px-3 py-2 text-[11.5px] shadow-lg">
      <p className="mb-1 font-semibold text-[#0F1F45]">{labelFormat ? labelFormat(label) : label}</p>
      {payload.map((p) => {
        const s = series.find((x) => x.key === p.dataKey);
        return (
          <p key={p.dataKey} className="flex items-center gap-2 text-[#334155]">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: p.color }} aria-hidden="true" />
            {s?.label || p.dataKey}: <span className="font-semibold tabular-nums">{fmt(p.value)}</span>
          </p>
        );
      })}
    </div>
  );
}

/**
 * Vertical bars over time or over buckets (one axis, thin bars, rounded tops, hover tooltip). `series` =
 * [{ key, label, color }]; with two series a legend is shown.
 */
export function TrendBars({ data, xKey, series, height = 210, xFormat, labelFormat }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -18 }} barGap={2} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey={xKey} tickFormatter={xFormat} tick={{ fontSize: 10, fill: '#666666' }} axisLine={{ stroke: AXIS }} tickLine={false} interval="preserveStartEnd" minTickGap={14} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#666666' }} axisLine={false} tickLine={false} width={44} />
          <Tooltip cursor={{ fill: 'rgba(37,125,224,0.08)' }} content={<TipBox series={series} labelFormat={labelFormat || xFormat} />} />
          {series.length > 1 && <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 11, color: INK_2 }} formatter={(v) => series.find((s) => s.key === v)?.label || v} />}
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Loading / error states shared by the insight panels. */
export function InsightState({ loading, error, onRetry, children }) {
  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-[12px] text-red-700">
        <span>{error}</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="rounded-lg border border-red-300 bg-white px-3 py-1 font-semibold cursor-pointer">
            Retry
          </button>
        )}
      </div>
    );
  }
  if (loading) return <p className="rounded-2xl border border-[#E4E8F0] bg-white px-5 py-6 text-center text-[12px] text-[#5B6B84]">Loading insights…</p>;
  return children;
}
