import { logEvent } from 'firebase/analytics';
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { analytics, auth, db } from '../lib/firebase';
import { isPermissionDeniedError } from '../lib/firestoreError';
import { isAndroidNative } from '../lib/nativePlatform';
import { AppView, CommentItem, DailyAnalytics, Post, StoryItem, UserProfile } from '../types';

const SESSION_KEY = 'hf_analytics_session_v1';
const VISITOR_DAY_KEY = 'hf_analytics_visitor_day_v1';

const COUNTER_FIELDS = [
  'views',
  'visits',
  'uniqueVisitors',
  'postViews',
  'storyViews',
  'webViews',
  'androidViews',
  'pageFeed',
  'pageExplore',
  'pageTrends',
  'pageMoments',
  'pageMessages',
  'pageNotifications',
  'pageProfile',
  'pageCreate',
  'pageSettings',
  'pageAdmin',
  'pageLanding',
] as const;

type CounterField = (typeof COUNTER_FIELDS)[number];

const VIEW_TO_COUNTER: Record<AppView, CounterField | null> = {
  feed: 'pageFeed',
  explore: 'pageExplore',
  trends: 'pageTrends',
  moments: 'pageMoments',
  messages: 'pageMessages',
  notifications: 'pageNotifications',
  profile: 'pageProfile',
  create: 'pageCreate',
  settings: 'pageSettings',
  admin: 'pageAdmin',
  landing: 'pageLanding',
  auth: null,
};

let trackingBlockedByRules = false;
let lastTrackedView = '';
let lastTrackedViewAt = 0;
const trackedPostIds = new Set<string>();
const trackedStoryIds = new Set<string>();

function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function scheduleIdle(task: () => void, delayMs = 900): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(task, { timeout: delayMs + 1500 });
  } else {
    window.setTimeout(task, delayMs);
  }
}

function canWriteAnalytics(): boolean {
  if (trackingBlockedByRules) return false;
  const user = auth.currentUser;
  if (!user) return false;
  return Boolean(user.emailVerified || user.phoneNumber);
}

async function bumpDailyCounters(deltas: Partial<Record<CounterField, number>>): Promise<void> {
  if (!canWriteAnalytics()) return;
  const dateKey = getUtcDateKey();
  const payload: Record<string, unknown> = {
    dateKey,
    updatedAt: serverTimestamp(),
  };

  let hasChange = false;
  for (const field of COUNTER_FIELDS) {
    const amount = deltas[field] === 1 ? 1 : 0;
    if (amount === 1) hasChange = true;
    payload[field] = increment(amount);
  }
  if (!hasChange) return;

  try {
    await setDoc(doc(db, 'analyticsDaily', dateKey), payload, { merge: true });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      trackingBlockedByRules = true;
    }
  }
}

export function trackPageView(view: AppView): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (view === lastTrackedView && now - lastTrackedViewAt < 1500) return;
  lastTrackedView = view;
  lastTrackedViewAt = now;

  scheduleIdle(() => {
    if (analytics) {
      try {
        logEvent(analytics, 'page_view', {
          page_title: view,
          page_location: window.location.href,
        });
      } catch {
        // Ignore analytics SDK errors
      }
    }

    if (!canWriteAnalytics()) return;

    const dateKey = getUtcDateKey();
    let isNewVisit = false;
    let isUniqueToday = false;

    try {
      if (!sessionStorage.getItem(SESSION_KEY)) {
        sessionStorage.setItem(SESSION_KEY, `${dateKey}_${now}`);
        isNewVisit = true;
      }
    } catch {
      // Ignore storage access restrictions
    }

    try {
      const visitorMarker = `${dateKey}_${auth.currentUser?.uid || 'member'}`;
      if (localStorage.getItem(VISITOR_DAY_KEY) !== visitorMarker) {
        localStorage.setItem(VISITOR_DAY_KEY, visitorMarker);
        isUniqueToday = true;
      }
    } catch {
      // Ignore storage access restrictions
    }

    const deltas: Partial<Record<CounterField, number>> = {
      views: 1,
      ...(isNewVisit ? { visits: 1 } : {}),
      ...(isUniqueToday ? { uniqueVisitors: 1 } : {}),
      ...(isAndroidNative() ? { androidViews: 1 } : { webViews: 1 }),
    };

    const pageField = VIEW_TO_COUNTER[view];
    if (pageField) {
      deltas[pageField] = 1;
    }

    void bumpDailyCounters(deltas);
  }, 1000);
}

export function trackPostView(postId: string): void {
  if (!postId || trackedPostIds.has(postId)) return;
  trackedPostIds.add(postId);
  scheduleIdle(() => {
    if (analytics) {
      try {
        logEvent(analytics, 'select_content', { content_type: 'post', item_id: postId });
      } catch {
        // Ignore analytics SDK errors
      }
    }
    void bumpDailyCounters({ postViews: 1 });
  }, 600);
}

export function trackStoryView(storyId: string): void {
  if (!storyId || trackedStoryIds.has(storyId)) return;
  trackedStoryIds.add(storyId);
  scheduleIdle(() => {
    if (analytics) {
      try {
        logEvent(analytics, 'select_content', { content_type: 'story', item_id: storyId });
      } catch {
        // Ignore analytics SDK errors
      }
    }
    void bumpDailyCounters({ storyViews: 1 });
  }, 600);
}

export interface AnalyticsDayPoint {
  dateKey: string;
  label: string;
  views: number;
  visits: number;
  uniqueVisitors: number;
  postViews: number;
  storyViews: number;
  newUsers: number;
  newPosts: number;
  newComments: number;
}

export interface PageBreakdownItem {
  key: string;
  label: string;
  views: number;
  share: number;
}

export interface HostelBreakdownItem {
  hostel: string;
  members: number;
  posts: number;
}

export interface AdminAnalyticsSnapshot {
  rangeDays: 7 | 14 | 30;
  trafficRulesPending: boolean;
  totals: {
    views: number;
    todayViews: number;
    visits: number;
    todayVisits: number;
    uniqueVisitors: number;
    postViews: number;
    storyViews: number;
    webViews: number;
    androidViews: number;
    avgViewsPerVisit: number;
    totalUsers: number;
    newUsersInRange: number;
    suspendedUsers: number;
    totalPosts: number;
    newPostsInRange: number;
    totalComments: number;
    newCommentsInRange: number;
    totalReactions: number;
    activeStories: number;
    totalPolls: number;
    totalReports: number;
    openReports: number;
  };
  timeline: AnalyticsDayPoint[];
  topPages: PageBreakdownItem[];
  topPosts: Post[];
  topHostels: HostelBreakdownItem[];
}

function buildDateKeys(rangeDays: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset)
    );
    keys.push(getUtcDateKey(d));
  }
  return keys;
}

function formatShortDay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function safeNum(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function getDocDateKey(ts?: { toMillis?: () => number } | null): string | null {
  if (!ts || typeof ts.toMillis !== 'function') return null;
  const ms = ts.toMillis();
  if (!Number.isFinite(ms)) return null;
  return getUtcDateKey(new Date(ms));
}

async function safeCount(collectionName: string): Promise<number | null> {
  try {
    const snap = await getCountFromServer(collection(db, collectionName));
    return snap.data().count;
  } catch {
    return null;
  }
}

export async function fetchAdminAnalytics(
  rangeDays: 7 | 14 | 30 = 14
): Promise<AdminAnalyticsSnapshot> {
  let trafficRulesPending = false;

  const dailyPromise = getDocs(
    query(collection(db, 'analyticsDaily'), orderBy('dateKey', 'desc'), limit(rangeDays))
  )
    .then((snap) => snap.docs.map((d) => d.data() as Partial<DailyAnalytics>))
    .catch((err) => {
      if (isPermissionDeniedError(err)) {
        trafficRulesPending = true;
      }
      return [] as Partial<DailyAnalytics>[];
    });

  const [
    dailyDocs,
    usersSnap,
    postsSnap,
    commentsSnap,
    storiesSnap,
    pollsSnap,
    reportsSnap,
    usersCount,
    postsCount,
    commentsCount,
    likesCount,
    pollsCount,
    reportsCount,
  ] = await Promise.all([
    dailyPromise,
    getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(200))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(200))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'stories'), orderBy('createdAt', 'desc'), limit(50))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'polls'), orderBy('createdAt', 'desc'), limit(50))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(200))).catch(
      () => null
    ),
    safeCount('users'),
    safeCount('posts'),
    safeCount('comments'),
    safeCount('likes'),
    safeCount('polls'),
    safeCount('reports'),
  ]);

  const users = usersSnap ? usersSnap.docs.map((d) => d.data() as UserProfile) : [];
  const posts = postsSnap ? postsSnap.docs.map((d) => d.data() as Post) : [];
  const comments = commentsSnap ? commentsSnap.docs.map((d) => d.data() as CommentItem) : [];
  const stories = storiesSnap ? storiesSnap.docs.map((d) => d.data() as StoryItem) : [];
  const reports = reportsSnap ? reportsSnap.docs.map((d) => d.data() as { status?: string }) : [];

  const dateKeys = buildDateKeys(rangeDays);
  const dailyMap = new Map<string, Partial<DailyAnalytics>>();
  for (const item of dailyDocs) {
    if (typeof item.dateKey === 'string') {
      dailyMap.set(item.dateKey, item);
    }
  }

  const timelineMap = new Map<string, AnalyticsDayPoint>();
  for (const dateKey of dateKeys) {
    const raw = dailyMap.get(dateKey);
    timelineMap.set(dateKey, {
      dateKey,
      label: formatShortDay(dateKey),
      views: safeNum(raw?.views),
      visits: safeNum(raw?.visits),
      uniqueVisitors: safeNum(raw?.uniqueVisitors),
      postViews: safeNum(raw?.postViews),
      storyViews: safeNum(raw?.storyViews),
      newUsers: 0,
      newPosts: 0,
      newComments: 0,
    });
  }

  for (const user of users) {
    const key = getDocDateKey(user.createdAt);
    const point = key ? timelineMap.get(key) : undefined;
    if (point) point.newUsers += 1;
  }
  for (const post of posts) {
    const key = getDocDateKey(post.createdAt);
    const point = key ? timelineMap.get(key) : undefined;
    if (point) point.newPosts += 1;
  }
  for (const comment of comments) {
    const key = getDocDateKey(comment.createdAt);
    const point = key ? timelineMap.get(key) : undefined;
    if (point) point.newComments += 1;
  }

  const timeline = dateKeys.map((k) => timelineMap.get(k)!);
  const todayKey = dateKeys[dateKeys.length - 1];
  const todayPoint = timelineMap.get(todayKey);

  let views = 0;
  let visits = 0;
  let uniqueVisitors = 0;
  let postViews = 0;
  let storyViews = 0;
  let webViews = 0;
  let androidViews = 0;
  let newUsersInRange = 0;
  let newPostsInRange = 0;
  let newCommentsInRange = 0;

  const pageLabels: Array<{ field: CounterField; label: string }> = [
    { field: 'pageFeed', label: 'Home Feed' },
    { field: 'pageExplore', label: 'Explore' },
    { field: 'pageMoments', label: 'Moments' },
    { field: 'pageMessages', label: 'Messages' },
    { field: 'pageProfile', label: 'Profiles' },
    { field: 'pageTrends', label: 'Trends' },
    { field: 'pageNotifications', label: 'Notifications' },
    { field: 'pageCreate', label: 'Create Post' },
    { field: 'pageSettings', label: 'Settings' },
    { field: 'pageAdmin', label: 'Admin Console' },
  ];
  const pageTotals = new Map<CounterField, number>();

  for (const key of dateKeys) {
    const point = timelineMap.get(key)!;
    const raw = dailyMap.get(key);
    views += point.views;
    visits += point.visits;
    uniqueVisitors += point.uniqueVisitors;
    postViews += point.postViews;
    storyViews += point.storyViews;
    webViews += safeNum(raw?.webViews);
    androidViews += safeNum(raw?.androidViews);
    newUsersInRange += point.newUsers;
    newPostsInRange += point.newPosts;
    newCommentsInRange += point.newComments;

    for (const p of pageLabels) {
      pageTotals.set(p.field, (pageTotals.get(p.field) || 0) + safeNum(raw?.[p.field]));
    }
  }

  const totalPageViews = Array.from(pageTotals.values()).reduce((sum, n) => sum + n, 0);
  const topPages: PageBreakdownItem[] = pageLabels
    .map((p) => {
      const count = pageTotals.get(p.field) || 0;
      return {
        key: p.field,
        label: p.label,
        views: count,
        share: totalPageViews > 0 ? Math.round((count / totalPageViews) * 100) : 0,
      };
    })
    .filter((p) => p.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const nowMs = Date.now();
  const activeStories = stories.filter(
    (s) => !s.expiresAt || s.expiresAt.toMillis() > nowMs
  ).length;
  const suspendedUsers = users.filter((u) => u.isSuspended).length;
  const openReports = reports.filter((r) => r.status === 'open').length;

  const summedLikes = posts.reduce((sum, p) => sum + safeNum(p.likesCount), 0);
  const topPosts = [...posts]
    .sort((a, b) => {
      const scoreA = safeNum(a.likesCount) * 2 + safeNum(a.commentsCount) * 3;
      const scoreB = safeNum(b.likesCount) * 2 + safeNum(b.commentsCount) * 3;
      return scoreB - scoreA;
    })
    .slice(0, 5);

  const hostelMap = new Map<string, { members: number; posts: number }>();
  for (const user of users) {
    const label = (user.hostel || '').trim() || 'Unspecified';
    const current = hostelMap.get(label) || { members: 0, posts: 0 };
    current.members += 1;
    current.posts += safeNum(user.postsCount);
    hostelMap.set(label, current);
  }
  const topHostels: HostelBreakdownItem[] = Array.from(hostelMap.entries())
    .map(([hostel, stats]) => ({ hostel, ...stats }))
    .sort((a, b) => b.members - a.members || b.posts - a.posts)
    .slice(0, 6);

  return {
    rangeDays,
    trafficRulesPending,
    totals: {
      views,
      todayViews: todayPoint?.views || 0,
      visits,
      todayVisits: todayPoint?.visits || 0,
      uniqueVisitors,
      postViews,
      storyViews,
      webViews,
      androidViews,
      avgViewsPerVisit: visits > 0 ? Number((views / visits).toFixed(1)) : 0,
      totalUsers: usersCount ?? users.length,
      newUsersInRange,
      suspendedUsers,
      totalPosts: postsCount ?? posts.length,
      newPostsInRange,
      totalComments: commentsCount ?? comments.length,
      newCommentsInRange,
      totalReactions: likesCount ?? summedLikes,
      activeStories,
      totalPolls: pollsCount ?? (pollsSnap?.size || 0),
      totalReports: reportsCount ?? reports.length,
      openReports,
    },
    timeline,
    topPages,
    topPosts,
    topHostels,
  };
}
