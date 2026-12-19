import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  AdminAnalyticsSnapshot,
  fetchAdminAnalytics,
} from '../services/analyticsService';
import { formatCount } from '../utils/formatters';

interface AdminAnalyticsPanelProps {
  adminEmail: string;
  onOpenPost?: (postId: string) => void;
}

const RANGE_OPTIONS: Array<{ value: 7 | 14 | 30; label: string }> = [
  { value: 7, label: '7 Days' },
  { value: 14, label: '14 Days' },
  { value: 30, label: '30 Days' },
];

export function AdminAnalyticsPanel({ adminEmail, onOpenPost }: AdminAnalyticsPanelProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [data, setData] = useState<AdminAnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (days: 7 | 14 | 30) => {
    setLoading(true);
    setError(null);
    try {
      const snapshot = await fetchAdminAnalytics(days);
      setData(snapshot);
    } catch {
      setError('Could not load analytics right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(rangeDays);
  }, [rangeDays, load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-surface-2 border border-hairline animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-surface-2 border border-hairline animate-pulse" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-surface-2 border border-hairline rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm text-ink-muted">{error}</p>
        <button
          type="button"
          onClick={() => void load(rangeDays)}
          className="px-4 py-2 rounded-xl text-xs font-semibold border border-hairline text-ink hover:border-accent/45 inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { totals, timeline, topPages, topPosts, topHostels, trafficRulesPending } = data;
  const totalPlatformViews = totals.webViews + totals.androidViews;
  const webShare = totalPlatformViews > 0 ? Math.round((totals.webViews / totalPlatformViews) * 100) : 0;
  const androidShare =
    totalPlatformViews > 0 ? Math.max(0, 100 - webShare) : 0;
  const hasTraffic = timeline.some((d) => d.views > 0 || d.visits > 0);
  const maxPageViews = topPages[0]?.views || 1;
  const maxHostelMembers = topHostels[0]?.members || 1;

  return (
    <div className="space-y-5">
      {/* Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-ink">
            Traffic & Community Analytics
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Admin view for {adminEmail} · Last {rangeDays} days (UTC)
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-2 border border-hairline">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRangeDays(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  rangeDays === opt.value
                    ? 'bg-accent-strong text-accent-fg'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load(rangeDays)}
            disabled={loading}
            aria-label="Refresh analytics"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-surface-2 border border-hairline text-ink-muted hover:text-ink hover:border-accent/40 flex items-center justify-center transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {trafficRulesPending && (
        <div className="rounded-2xl bg-surface-2 border border-accent/30 px-4 py-3 text-xs text-ink-muted leading-relaxed">
          Page view and visit counters start recording once the updated{' '}
          <span className="font-mono text-ink">firestore.rules</span> file is published in Firebase
          Console. Member, post, comment, story, and reaction totals below are already live.
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">Total Views</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-ink tabular-nums">
            {formatCount(totals.views)}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
            {formatCount(totals.todayViews)} today
          </p>
        </div>

        <div className="bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">Visits</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-accent-strong tabular-nums">
            {formatCount(totals.visits)}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
            {formatCount(totals.uniqueVisitors)} daily unique · {formatCount(totals.todayVisits)} today
          </p>
        </div>

        <div className="bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">Total Members</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-ink tabular-nums">
            {formatCount(totals.totalUsers)}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
            +{formatCount(totals.newUsersInRange)} in {rangeDays}d
            {totals.suspendedUsers > 0 ? ` · ${totals.suspendedUsers} suspended` : ''}
          </p>
        </div>

        <div className="bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">Total Posts</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-ink tabular-nums">
            {formatCount(totals.totalPosts)}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
            +{formatCount(totals.newPostsInRange)} in {rangeDays}d · {totals.activeStories} active stories
          </p>
        </div>
      </div>

      {/* Secondary Inline Metrics */}
      <div className="bg-surface-2 border border-hairline rounded-2xl px-4 sm:px-5 py-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-3 gap-x-4">
        <div>
          <p className="text-[11px] text-ink-subtle">Post Views</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {formatCount(totals.postViews)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-subtle">Story Views</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {formatCount(totals.storyViews)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-subtle">Reactions</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {formatCount(totals.totalReactions)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-subtle">Comments</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {formatCount(totals.totalComments)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-subtle">Polls</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {formatCount(totals.totalPolls)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-subtle">Views / Visit</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
            {totals.avgViewsPerVisit > 0 ? totals.avgViewsPerVisit.toFixed(1) : '—'}
          </p>
        </div>
      </div>

      {/* Views & Visits Area Chart */}
      <div className="bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">
              Views & Visits Over Time
            </h3>
            <p className="text-xs text-ink-subtle mt-0.5">
              {hasTraffic
                ? 'Daily screen views, sessions, and unique active visitors'
                : 'Traffic curves populate automatically as verified members browse the app'}
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-accent inline-block" />
              Views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
              Visits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-sky-400 inline-block" />
              Unique
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="hfViewsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--hf-accent)" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="var(--hf-accent)" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="hfVisitsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--hf-hairline)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--hf-ink-subtle)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--hf-ink-subtle)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--hf-surface)',
                  borderColor: 'var(--hf-hairline-strong)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--hf-ink)',
                }}
              />
              <Area
                type="monotone"
                dataKey="views"
                name="Views"
                stroke="var(--hf-accent)"
                strokeWidth={2}
                fill="url(#hfViewsGrad)"
              />
              <Area
                type="monotone"
                dataKey="visits"
                name="Visits"
                stroke="#34D399"
                strokeWidth={2}
                fill="url(#hfVisitsGrad)"
              />
              <Area
                type="monotone"
                dataKey="uniqueVisitors"
                name="Unique Visitors"
                stroke="#38BDF8"
                strokeWidth={1.75}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Growth + Top Pages / Platform */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-ink">Community Activity</h3>
              <p className="text-xs text-ink-subtle mt-0.5 tabular-nums">
                {totals.newUsersInRange} signups · {totals.newPostsInRange} posts ·{' '}
                {totals.newCommentsInRange} comments
              </p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--hf-hairline)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--hf-ink-subtle)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--hf-ink-subtle)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--hf-surface)',
                    borderColor: 'var(--hf-hairline-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'var(--hf-ink)',
                  }}
                />
                <Bar dataKey="newUsers" name="New Members" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="newPosts" name="New Posts" fill="var(--hf-accent)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="newComments" name="Comments" fill="#34D399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-2 border border-hairline rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-ink">Top Pages</h3>
            {topPages.length === 0 ? (
              <p className="text-xs text-ink-subtle py-4">
                No page breakdown recorded yet for this range.
              </p>
            ) : (
              <div className="space-y-2.5">
                {topPages.map((page) => {
                  const pct = Math.max(4, Math.round((page.views / maxPageViews) * 100));
                  return (
                    <div key={page.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-2 truncate">{page.label}</span>
                        <span className="font-mono text-ink-muted tabular-nums shrink-0">
                          {formatCount(page.views)} · {page.share}%
                        </span>
                      </div>
                      <svg viewBox="0 0 100 4" className="w-full h-1.5" preserveAspectRatio="none">
                        <rect x="0" y="0" width="100" height="4" rx="2" className="fill-hover-tint" />
                        <rect x="0" y="0" width={pct} height="4" rx="2" className="fill-accent" />
                      </svg>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-hairline space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Platform Split</span>
              <span className="font-mono text-ink-muted tabular-nums">
                Web {webShare}% · Android {androidShare}%
              </span>
            </div>
            <svg viewBox="0 0 100 6" className="w-full h-2" preserveAspectRatio="none">
              <rect x="0" y="0" width="100" height="6" rx="3" className="fill-hover-tint" />
              {totalPlatformViews > 0 && (
                <>
                  <rect x="0" y="0" width={webShare} height="6" rx="3" className="fill-accent" />
                  {androidShare > 0 && (
                    <rect
                      x={webShare}
                      y="0"
                      width={androidShare}
                      height="6"
                      rx="3"
                      className="fill-emerald-400"
                    />
                  )}
                </>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Top Posts & Top Hostels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-surface-2 border border-hairline rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-hairline">
            <h3 className="font-display text-sm font-semibold text-ink">Most Engaged Posts</h3>
          </div>
          {topPosts.length === 0 ? (
            <p className="px-5 py-8 text-xs text-ink-subtle text-center">No posts recorded yet.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {topPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenPost?.(post.id)}
                  className="w-full px-4 sm:px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-hover-tint transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {post.mediaUrl && post.mediaType === 'image' ? (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption || `Post by ${post.authorName}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-hairline bg-canvas shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-canvas border border-hairline flex items-center justify-center text-[11px] font-semibold text-ink-muted shrink-0">
                        Text
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {post.caption?.trim() || 'Photo post'}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate">
                        @{post.authorUsername}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatCount(post.likesCount)} likes · {formatCount(post.commentsCount)} comments
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-ink-subtle" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-surface-2 border border-hairline rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-hairline">
            <h3 className="font-display text-sm font-semibold text-ink">Members by Hostel</h3>
          </div>
          {topHostels.length === 0 ? (
            <p className="px-5 py-8 text-xs text-ink-subtle text-center">No member data yet.</p>
          ) : (
            <div className="p-4 sm:p-5 space-y-3">
              {topHostels.map((item) => {
                const pct = Math.max(6, Math.round((item.members / maxHostelMembers) * 100));
                return (
                  <div key={item.hostel} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-ink-2 truncate">{item.hostel}</span>
                      <span className="font-mono text-ink-muted tabular-nums shrink-0">
                        {item.members} · {item.posts} posts
                      </span>
                    </div>
                    <svg viewBox="0 0 100 4" className="w-full h-1.5" preserveAspectRatio="none">
                      <rect x="0" y="0" width="100" height="4" rx="2" className="fill-hover-tint" />
                      <rect x="0" y="0" width={pct} height="4" rx="2" className="fill-sky-400" />
                    </svg>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
