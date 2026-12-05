/**
 * Breakdowns and weekly trends for the admin dashboard sections (consultations, users, newsletter, blogs), worked out
 * from already-fetched rows as a pure function so it can be tested without a database. Only counts leave this
 * function: no name, email, phone or message is ever part of the result.
 */
const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

/** Counts per value, biggest first; values past `top` are folded into "Other". Blank values count as "Not given". */
export function countBy(rows, pick, { top = 0, known = [] } = {}) {
  const counts = new Map(known.map((k) => [k, 0]));
  rows.forEach((r) => {
    const raw = pick(r);
    const key = raw === undefined || raw === null || String(raw).trim() === '' ? 'Not given' : String(raw).trim();
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  let list = [...counts.entries()].map(([label, count]) => ({ label, count }));
  if (!known.length) list.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  if (top && list.length > top) {
    const rest = list.slice(top).reduce((sum, x) => sum + x.count, 0);
    list = [...list.slice(0, top), { label: 'Other', count: rest }];
  }
  return list;
}

/** Monday 00:00 UTC of the week that holds `date`. */
export function weekStart(date) {
  const d = new Date(date);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - day * DAY;
}

/** How many rows fall in each of the last `weeks` weeks (oldest first), by the date `pick` returns. */
export function weekly(rows, pick, now = new Date(), weeks = 12) {
  const last = weekStart(now);
  const series = Array.from({ length: weeks }, (_, i) => ({ week: new Date(last - (weeks - 1 - i) * WEEK).toISOString().slice(0, 10), count: 0 }));
  const index = Object.fromEntries(series.map((s, i) => [s.week, i]));
  rows.forEach((r) => {
    const value = pick(r);
    if (!value) return;
    const i = index[new Date(weekStart(value)).toISOString().slice(0, 10)];
    if (i !== undefined) series[i].count += 1;
  });
  return series;
}

export const CONSULTATION_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

export function buildAdminAnalytics({ consultations = [], users = [], subscribers = [], blogs = [] } = {}, now = new Date(), weeks = 12) {
  const recent = (d, days) => d && now - new Date(d) <= days * DAY;
  const completed = consultations.filter((c) => c.status === 'Completed').length;
  const cancelled = consultations.filter((c) => c.status === 'Cancelled').length;
  const subscribed = subscribers.filter((s) => (s.status || 'subscribed') === 'subscribed').length;
  const published = blogs.filter((b) => (b.status || (b.isPublished ? 'published' : 'draft')) === 'published').length;

  return {
    weeks,
    consultations: {
      total: consultations.length,
      last30: consultations.filter((c) => recent(c.createdAt, 30)).length,
      completionRate: pct(completed, consultations.length),
      cancellationRate: pct(cancelled, consultations.length),
      byStatus: countBy(consultations, (c) => c.status, { known: CONSULTATION_STATUSES }),
      byGoal: countBy(consultations, (c) => c.goal, { top: 8 }),
      byMode: countBy(consultations, (c) => c.consultationMode, { top: 6 }),
      byTime: countBy(consultations, (c) => c.preferredTime, { top: 6 }),
      byCity: countBy(consultations, (c) => c.city, { top: 8 }),
      weekly: weekly(consultations, (c) => c.createdAt, now, weeks),
    },
    users: {
      total: users.length,
      last30: users.filter((u) => recent(u.createdAt, 30)).length,
      activeLast30: users.filter((u) => recent(u.lastLogin, 30)).length,
      verified: users.filter((u) => u.isVerified).length,
      disabled: users.filter((u) => u.isActive === false).length,
      byRole: countBy(users, (u) => u.role, { known: ['user', 'advisor', 'admin'] }),
      byCity: countBy(users, (u) => u.city, { top: 8 }),
      weekly: weekly(users, (u) => u.createdAt, now, weeks),
    },
    newsletter: {
      total: subscribers.length,
      subscribed,
      unsubscribed: subscribers.length - subscribed,
      last30: subscribers.filter((s) => recent(s.createdAt, 30)).length,
      bySource: countBy(subscribers, (s) => s.source, { top: 6 }),
      weekly: weekly(subscribers, (s) => s.createdAt, now, weeks),
    },
    blogs: {
      total: blogs.length,
      published,
      drafts: blogs.length - published,
      byCategory: countBy(blogs, (b) => b.category, { top: 8 }),
      weekly: weekly(blogs, (b) => b.publishedAt || b.createdAt, now, weeks),
    },
  };
}
