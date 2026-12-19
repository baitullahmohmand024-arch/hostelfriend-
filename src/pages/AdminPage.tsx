import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  ImageOff,
  Megaphone,
  Send,
  Shield,
  Sliders,
  Trash2,
  UserX,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ModerationReport, UserProfile } from '../types';
import {
  adminDeletePollById,
  adminDeletePostById,
  adminToggleUserSuspension,
  fetchAdminActivityOverview,
  fetchAllReports,
  fetchReportTargets,
  ReportTargetBundle,
  savePlatformSettings,
  updateReportStatus,
} from '../services/socialService';
import {
  APP_NOTIFICATION_LOGO_URL,
  APP_NOTIFICATION_SENDER_NAME,
  sendAdminAnnouncement,
} from '../services/notificationService';
import { formatUserFriendlyError } from '../lib/firestoreError';
import { Avatar } from '../components/Avatar';
import { formatCount, formatRelativeTime } from '../utils/formatters';

const AdminAnalyticsPanel = lazy(() =>
  import('../components/AdminAnalyticsPanel').then((m) => ({ default: m.AdminAnalyticsPanel }))
);

interface AdminPageProps {
  onOpenPost?: (postId: string, commentId?: string) => void;
  onOpenProfile?: (userId: string) => void;
}

type AdminTab = 'analytics' | 'reports' | 'members' | 'announcements' | 'settings';
type ReportFilter = 'all' | 'open' | 'resolved' | 'dismissed';

const EMPTY_TARGETS: ReportTargetBundle = {
  posts: {},
  polls: {},
  comments: {},
  users: {},
};

function ReportMediaThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-20 h-20 rounded-xl bg-surface-2 border border-hairline flex items-center justify-center text-ink-subtle shrink-0">
        <ImageOff className="w-5 h-5" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-20 h-20 rounded-xl object-cover border border-hairline bg-surface-2 shrink-0"
    />
  );
}

export function AdminPage({ onOpenPost, onOpenProfile }: AdminPageProps) {
  const { firebaseUser, profile, isAdmin, platformSettings, refreshPlatformSettings } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('all');
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [reportTargets, setReportTargets] = useState<ReportTargetBundle>(EMPTY_TARGETS);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [postsSampled, setPostsSampled] = useState(0);
  const [loading, setLoading] = useState(true);

  // Announcement broadcast form
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // Platform config form
  const [maxUploadSizeMB, setMaxUploadSizeMB] = useState(platformSettings.maxUploadSizeMB);
  const [allowNewRegistrations, setAllowNewRegistrations] = useState(
    platformSettings.allowNewRegistrations
  );
  const [maintenanceNotice, setMaintenanceNotice] = useState(platformSettings.maintenanceNotice);
  const [hashtagsCsv, setHashtagsCsv] = useState(platformSettings.featuredHashtags.join(', '));
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [reportsRes, overviewRes] = await Promise.allSettled([
        fetchAllReports(),
        fetchAdminActivityOverview({ skipReports: true }),
      ]);

      if (overviewRes.status === 'fulfilled') {
        setMembers(overviewRes.value.users);
        setPostsSampled(overviewRes.value.totalPostsSampled);
      }

      if (reportsRes.status === 'fulfilled') {
        const reportList = reportsRes.value;
        setReports(reportList);
        if (reportList.length > 0) {
          setTargetsLoading(true);
          fetchReportTargets(reportList)
            .then((bundle) => setReportTargets(bundle))
            .catch(() => setReportTargets(EMPTY_TARGETS))
            .finally(() => setTargetsLoading(false));
        } else {
          setReportTargets(EMPTY_TARGETS);
        }
      } else {
        showToast({
          type: 'error',
          title: 'Could not load reports',
          description: formatUserFriendlyError(reportsRes.reason, 'Please try again.'),
        });
      }

      if (reportsRes.status === 'rejected' && overviewRes.status === 'rejected') {
        showToast({
          type: 'error',
          title: 'Could not load moderation console',
          description: formatUserFriendlyError(overviewRes.reason, 'Please try again.'),
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    setMaxUploadSizeMB(platformSettings.maxUploadSizeMB);
    setAllowNewRegistrations(platformSettings.allowNewRegistrations);
    setMaintenanceNotice(platformSettings.maintenanceNotice);
    setHashtagsCsv(platformSettings.featuredHashtags.join(', '));
  }, [platformSettings]);

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-surface-2 border border-hairline rounded-2xl p-10 text-center">
        <Shield className="w-8 h-8 text-rose-400 mx-auto" />
        <h1 className="mt-3 font-display text-xl font-bold text-ink-2">Access Restricted</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Administrator privileges are required to view community moderation tools.
        </p>
      </div>
    );
  }

  const adminEmail = firebaseUser?.email || 'baitullahmohmand024@gmail.com';

  const handleResolveReport = async (report: ModerationReport, removeTargetPost: boolean) => {
    if (!profile) return;
    try {
      if (removeTargetPost && report.targetType === 'post') {
        const hasPoll = !reportTargets.posts[report.targetId] && Boolean(reportTargets.polls[report.targetId]);
        if (hasPoll) {
          await adminDeletePollById(report.targetId);
          setReportTargets((prev) => ({
            ...prev,
            polls: { ...prev.polls, [report.targetId]: null },
          }));
        } else {
          await adminDeletePostById(report.targetId);
          setReportTargets((prev) => ({
            ...prev,
            posts: { ...prev.posts, [report.targetId]: null },
          }));
        }
      }
      await updateReportStatus(report.id, 'resolved', profile.uid);
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id ? { ...r, status: 'resolved', reviewedBy: profile.uid } : r
        )
      );
      showToast({
        type: 'success',
        title: removeTargetPost ? 'Content removed & report resolved' : 'Report marked resolved',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        description: formatUserFriendlyError(err, 'Please try again.'),
      });
    }
  };

  const handleDismissReport = async (report: ModerationReport) => {
    if (!profile) return;
    try {
      await updateReportStatus(report.id, 'dismissed', profile.uid);
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id ? { ...r, status: 'dismissed', reviewedBy: profile.uid } : r
        )
      );
      showToast({ type: 'info', title: 'Report dismissed' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not dismiss report',
        description: formatUserFriendlyError(err, 'Please try again.'),
      });
    }
  };

  const handleToggleSuspend = async (member: UserProfile) => {
    const nextSuspended = !member.isSuspended;
    try {
      await adminToggleUserSuspension(member.uid, nextSuspended);
      setMembers((prev) =>
        prev.map((m) => (m.uid === member.uid ? { ...m, isSuspended: nextSuspended } : m))
      );
      showToast({
        type: 'success',
        title: nextSuspended ? `@${member.username} suspended` : `@${member.username} reinstated`,
      });
    } catch {
      showToast({ type: 'error', title: 'Could not update suspension state' });
    }
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingSettings(true);
    try {
      const tags = hashtagsCsv
        .split(',')
        .map((t) => t.trim().replace(/^#/, '').toLowerCase())
        .filter(Boolean)
        .slice(0, 10);
      await savePlatformSettings(profile.uid, {
        maxUploadSizeMB,
        allowNewRegistrations,
        maintenanceNotice,
        featuredHashtags: tags,
      });
      await refreshPlatformSettings();
      showToast({ type: 'success', title: 'Platform settings saved' });
    } catch {
      showToast({ type: 'error', title: 'Could not save platform settings' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || sendingAnnouncement) return;
    setSendingAnnouncement(true);
    try {
      const count = await sendAdminAnnouncement({
        adminProfile: profile,
        title: announcementTitle,
        body: announcementBody,
      });
      setAnnouncementTitle('');
      setAnnouncementBody('');
      showToast({
        type: 'success',
        title: 'Announcement published',
        description:
          count > 0
            ? `Delivered in-app notification to ${count} active member${count === 1 ? '' : 's'}.`
            : 'No active recipient accounts found yet.',
      });
    } catch {
      showToast({ type: 'error', title: 'Could not send announcement' });
    } finally {
      setSendingAnnouncement(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-2">
            Admin Console
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Analytics, moderation reports, member access, and platform controls ·{' '}
            <span className="text-ink-subtle">{adminEmail}</span>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-surface-2 rounded-xl border border-hairline overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'analytics', label: 'Analytics' },
            {
              id: 'reports',
              label: openReportsCount > 0 ? `Reported Content (${openReportsCount})` : 'Reported Content',
            },
            { id: 'members', label: 'Member Activity' },
            { id: 'announcements', label: 'Announcements' },
            { id: 'settings', label: 'Platform Settings' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-accent-strong text-accent-fg'
                : 'text-ink-muted hover:text-ink-2'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Summary Row for non-analytics management tabs */}
      {tab !== 'analytics' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface-2 border border-hairline rounded-2xl p-5">
            <p className="text-xs text-ink-muted">Open Reports</p>
            <p className="mt-1 font-mono text-2xl font-bold text-accent-strong tabular-nums">
              {openReportsCount}
            </p>
          </div>
          <div className="bg-surface-2 border border-hairline rounded-2xl p-5">
            <p className="text-xs text-ink-muted">Active Members Sampled</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink-2 tabular-nums">
              {members.length}
            </p>
          </div>
          <div className="bg-surface-2 border border-hairline rounded-2xl p-5">
            <p className="text-xs text-ink-muted">Recent Posts Indexed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink-2 tabular-nums">
              {postsSampled}
            </p>
          </div>
        </div>
      )}

      {tab === 'analytics' ? (
        <Suspense
          fallback={<div className="min-h-[320px] rounded-2xl bg-surface-2 border border-hairline" />}
        >
          <AdminAnalyticsPanel
            adminEmail={adminEmail}
            onOpenPost={(postId) => onOpenPost?.(postId)}
          />
        </Suspense>
      ) : loading ? (
        <div className="h-48 rounded-2xl bg-surface-2 border border-hairline animate-pulse" />
      ) : tab === 'reports' ? (
        <div className="space-y-4">
          {/* Report status filter */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-2 border border-hairline overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: `All (${reports.length})` },
                { id: 'open', label: `Open (${openReportsCount})` },
                {
                  id: 'resolved',
                  label: `Resolved (${reports.filter((r) => r.status === 'resolved').length})`,
                },
                {
                  id: 'dismissed',
                  label: `Dismissed (${reports.filter((r) => r.status === 'dismissed').length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReportFilter(f.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  reportFilter === f.id
                    ? 'bg-canvas-alt text-ink-2 border border-hairline'
                    : 'text-ink-muted hover:text-ink-2'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <div className="bg-surface-2 border border-hairline rounded-2xl p-10 text-center">
              <p className="text-sm text-ink-muted">
                {reports.length === 0
                  ? 'No moderation reports have been filed.'
                  : `No ${reportFilter} reports right now.`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((report) => {
                const reporter = report.reporterId ? reportTargets.users[report.reporterId] : null;
                const reportedPost =
                  report.targetType === 'post' ? reportTargets.posts[report.targetId] : null;
                const reportedPoll =
                  report.targetType === 'post' ? reportTargets.polls[report.targetId] : null;
                const reportedComment =
                  report.targetType === 'comment' ? reportTargets.comments[report.targetId] : null;
                const reportedUser =
                  report.targetType === 'user'
                    ? reportTargets.users[report.targetId] ||
                      (report.targetAuthorId ? reportTargets.users[report.targetAuthorId] : null)
                    : null;
                const targetExists = Boolean(reportedPost || reportedPoll);
                const statusColor =
                  report.status === 'open'
                    ? 'text-accent-strong'
                    : report.status === 'resolved'
                    ? 'text-emerald-400'
                    : 'text-ink-subtle';

                return (
                  <div
                    key={report.id}
                    className="bg-surface-2 border border-hairline rounded-2xl p-5 space-y-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-semibold text-ink-2">
                          {report.reason}{' '}
                          <span className={`text-xs font-semibold capitalize ${statusColor}`}>
                            · {report.status}
                          </span>{' '}
                          <span className="text-xs font-normal text-ink-subtle">
                            · {formatRelativeTime(report.createdAt)}
                          </span>
                        </p>
                        <p className="text-xs text-ink-muted">
                          Reported by{' '}
                          {reporter ? (
                            <button
                              type="button"
                              onClick={() => onOpenProfile?.(reporter.uid)}
                              className="font-medium text-ink-2 hover:text-accent-strong"
                            >
                              {reporter.fullName} (@{reporter.username})
                            </button>
                          ) : (
                            <span>Member</span>
                          )}
                          {' · '}
                          <span className="capitalize">{report.targetType}</span>
                        </p>
                        {report.details && (
                          <p className="text-xs text-ink-2 leading-relaxed pt-0.5">
                            {report.details}
                          </p>
                        )}
                      </div>

                      {report.status === 'open' && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {report.targetType === 'post' && targetExists && (
                            <button
                              type="button"
                              onClick={() => handleResolveReport(report, true)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{reportedPoll && !reportedPost ? 'Remove Poll' : 'Remove Post'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleResolveReport(report, false)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-accent-strong/40 text-accent-strong hover:bg-accent-strong/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Resolve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissReport(report)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-hairline text-ink-muted hover:text-ink-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Dismiss</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Exact Reported Target Preview */}
                    <div className="rounded-xl bg-canvas-alt border border-hairline p-3.5">
                      {targetsLoading &&
                      !reportedPost &&
                      !reportedPoll &&
                      !reportedComment &&
                      !reportedUser ? (
                        <p className="text-xs text-ink-subtle">Loading reported content...</p>
                      ) : report.targetType === 'post' ? (
                        reportedPost ? (
                          <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
                            {reportedPost.mediaType === 'image' && reportedPost.mediaUrl ? (
                              <ReportMediaThumb
                                src={reportedPost.mediaUrl}
                                alt={reportedPost.caption || 'Reported post'}
                              />
                            ) : reportedPost.mediaType === 'video' ? (
                              <div className="w-20 h-20 rounded-xl bg-surface-2 border border-hairline flex flex-col items-center justify-center gap-1 text-ink-muted shrink-0">
                                <Video className="w-5 h-5" />
                                <span className="text-[10px]">Video</span>
                              </div>
                            ) : null}

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenProfile?.(reportedPost.authorId)}
                                  className="flex items-center gap-2 text-left min-w-0 group"
                                >
                                  <Avatar
                                    src={reportedPost.authorAvatarUrl}
                                    name={reportedPost.authorName}
                                    size="xs"
                                  />
                                  <p className="text-xs font-semibold text-ink-2 group-hover:text-accent-strong truncate">
                                    {reportedPost.authorName}{' '}
                                    <span className="font-normal text-ink-muted">
                                      @{reportedPost.authorUsername}
                                    </span>
                                  </p>
                                </button>
                                <span className="text-[11px] text-ink-subtle shrink-0">
                                  {formatRelativeTime(reportedPost.createdAt)}
                                </span>
                              </div>

                              <p className="text-xs text-ink-2 leading-relaxed line-clamp-3 break-words">
                                {reportedPost.caption || 'Photo post without caption'}
                              </p>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <span className="text-[11px] text-ink-subtle font-mono tabular-nums">
                                  {formatCount(reportedPost.likesCount || 0)} likes ·{' '}
                                  {formatCount(reportedPost.commentsCount || 0)} comments
                                </span>
                                {onOpenPost && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenPost(reportedPost.id)}
                                    className="text-xs font-semibold text-accent-strong hover:text-accent inline-flex items-center gap-1"
                                  >
                                    <span>View Post</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : reportedPoll ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenProfile?.(reportedPoll.authorId)}
                                className="flex items-center gap-2 text-left min-w-0 group"
                              >
                                <Avatar
                                  src={reportedPoll.authorAvatarUrl}
                                  name={reportedPoll.authorName}
                                  size="xs"
                                />
                                <p className="text-xs font-semibold text-ink-2 group-hover:text-accent-strong truncate">
                                  {reportedPoll.authorName}{' '}
                                  <span className="font-normal text-ink-muted">
                                    @{reportedPoll.authorUsername} · Poll
                                  </span>
                                </p>
                              </button>
                              <span className="text-[11px] text-ink-subtle font-mono tabular-nums shrink-0">
                                {formatCount(reportedPoll.totalVotes || 0)} votes
                              </span>
                            </div>
                            <p className="text-xs text-ink-2 leading-relaxed break-words">
                              {reportedPoll.question}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-ink-muted">
                            This post is no longer available (it may have already been removed).
                          </p>
                        )
                      ) : report.targetType === 'comment' ? (
                        reportedComment ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenProfile?.(reportedComment.authorId)}
                                className="flex items-center gap-2 text-left min-w-0 group"
                              >
                                <Avatar
                                  src={reportedComment.authorAvatarUrl}
                                  name={reportedComment.authorName}
                                  size="xs"
                                />
                                <p className="text-xs font-semibold text-ink-2 group-hover:text-accent-strong truncate">
                                  {reportedComment.authorName}{' '}
                                  <span className="font-normal text-ink-muted">
                                    @{reportedComment.authorUsername}
                                  </span>
                                </p>
                              </button>
                              {onOpenPost && reportedComment.postId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPost(reportedComment.postId, reportedComment.id)
                                  }
                                  className="text-xs font-semibold text-accent-strong hover:text-accent inline-flex items-center gap-1 shrink-0"
                                >
                                  <span>View in Post</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-ink-2 leading-relaxed break-words">
                              {reportedComment.text}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-ink-muted">
                            This comment is no longer available.
                          </p>
                        )
                      ) : reportedUser ? (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              src={reportedUser.avatarUrl}
                              name={reportedUser.fullName}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-ink-2 truncate">
                                {reportedUser.fullName}{' '}
                                <span className="font-normal text-ink-muted">
                                  @{reportedUser.username}
                                </span>
                              </p>
                              <p className="text-[11px] text-ink-subtle truncate">
                                {reportedUser.hostel || 'No hostel listed'} ·{' '}
                                {reportedUser.isSuspended ? 'Suspended' : 'Active'}
                              </p>
                            </div>
                          </div>
                          {onOpenProfile && (
                            <button
                              type="button"
                              onClick={() => onOpenProfile(reportedUser.uid)}
                              className="text-xs font-semibold text-accent-strong hover:text-accent inline-flex items-center gap-1 shrink-0"
                            >
                              <span>View Profile</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          This account profile is no longer available.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'members' ? (
        <div className="bg-surface-2 border border-hairline rounded-2xl divide-y divide-hairline overflow-hidden">
          {members.map((m) => (
            <div
              key={m.uid}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <button
                type="button"
                onClick={() => onOpenProfile?.(m.uid)}
                className="flex items-center gap-3 min-w-0 text-left group"
              >
                <Avatar src={m.avatarUrl} name={m.fullName} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-2 group-hover:text-accent-strong truncate">
                    {m.fullName}{' '}
                    <span className="text-xs font-normal text-ink-muted">@{m.username}</span>
                  </p>
                  <p className="text-xs text-ink-subtle font-mono tabular-nums">
                    {m.postsCount} posts · {m.followersCount} followers ·{' '}
                    {m.isSuspended ? 'Suspended' : 'Active'}
                  </p>
                </div>
              </button>

              {m.uid !== profile?.uid && (
                <button
                  type="button"
                  onClick={() => handleToggleSuspend(m)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto ${
                    m.isSuspended
                      ? 'border border-accent-strong/40 text-accent-strong hover:bg-accent-strong/10'
                      : 'bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  }`}
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>{m.isSuspended ? 'Reinstate' : 'Suspend'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      ) : tab === 'announcements' ? (
        <form
          onSubmit={handleSendAnnouncement}
          className="bg-surface-2 border border-hairline rounded-2xl p-6 space-y-5 max-w-xl"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-hairline">
            <img
              src={APP_NOTIFICATION_LOGO_URL}
              alt={APP_NOTIFICATION_SENDER_NAME}
              className="w-10 h-10 rounded-xl object-cover border border-accent/45 bg-canvas shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-ink-2">
                Official App Notification
              </h2>
              <p className="text-xs text-ink-muted">
                Sent from <span className="text-accent font-semibold">{APP_NOTIFICATION_SENDER_NAME}</span> with the app logo — never your personal profile photo
              </p>
            </div>
          </div>

          <label className="block text-xs font-medium text-ink-muted">
            Notification Title
            <input
              type="text"
              required
              maxLength={120}
              value={announcementTitle}
              onChange={(e) => setAnnouncementTitle(e.target.value)}
              placeholder="e.g., Campus Photography Contest This Friday"
              className="mt-1.5 w-full rounded-xl bg-canvas-alt border border-hairline px-3.5 py-2.5 text-sm text-ink-2 placeholder:text-ink-subtle focus:outline-none focus:border-accent-strong"
            />
          </label>

          <label className="block text-xs font-medium text-ink-muted">
            Notification Message
            <textarea
              rows={4}
              required
              maxLength={260}
              value={announcementBody}
              onChange={(e) => setAnnouncementBody(e.target.value)}
              placeholder="Write a clear, helpful message from Hostel Friend..."
              className="mt-1.5 w-full rounded-xl bg-canvas-alt border border-hairline px-3.5 py-2.5 text-sm text-ink-2 placeholder:text-ink-subtle focus:outline-none focus:border-accent-strong resize-none"
            />
          </label>

          {/* Live Member Inbox Preview */}
          <div className="rounded-xl bg-canvas-alt border border-hairline p-3.5 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle">
              Member Inbox Preview
            </p>
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <img
                  src={APP_NOTIFICATION_LOGO_URL}
                  alt={APP_NOTIFICATION_SENDER_NAME}
                  className="w-10 h-10 rounded-xl object-cover border border-accent/45 bg-surface-2"
                />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-accent-soft to-accent-deep flex items-center justify-center shadow-sm">
                  <Megaphone className="w-3 h-3 text-accent-fg" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-accent flex flex-wrap items-center gap-1.5">
                  <span>{APP_NOTIFICATION_SENDER_NAME}</span>
                  {announcementTitle.trim() && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="normal-case tracking-normal font-semibold text-ink-2">
                        {announcementTitle.trim()}
                      </span>
                    </>
                  )}
                </p>
                <p className="text-xs text-ink-muted mt-0.5 leading-relaxed break-words">
                  {announcementBody.trim() ||
                    'Your notification message will appear here under the Hostel Friend app logo.'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={sendingAnnouncement || !announcementTitle.trim() || !announcementBody.trim()}
            className="gold-gradient-btn px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendingAnnouncement ? 'Sending...' : 'Send App Notification'}</span>
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleSavePlatformSettings}
          className="bg-surface-2 border border-hairline rounded-2xl p-6 space-y-5 max-w-xl"
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-hairline">
            <Sliders className="w-4 h-4 text-accent-strong" />
            <h2 className="font-display text-base font-semibold text-ink-2">
              Global Platform Settings
            </h2>
          </div>

          <label className="block text-xs font-medium text-ink-muted">
            Max Upload Size (MB, 1–100)
            <input
              type="number"
              min={1}
              max={100}
              value={maxUploadSizeMB}
              onChange={(e) => setMaxUploadSizeMB(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl bg-canvas-alt border border-hairline px-3.5 py-2.5 text-sm text-ink-2 focus:outline-none focus:border-accent-strong"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer py-1">
            <span className="text-sm text-ink-2">Allow New Member Registrations</span>
            <input
              type="checkbox"
              checked={allowNewRegistrations}
              onChange={(e) => setAllowNewRegistrations(e.target.checked)}
              className="w-4 h-4 accent-accent-strong"
            />
          </label>

          <label className="block text-xs font-medium text-ink-muted">
            Community Announcement Banner (optional)
            <input
              type="text"
              maxLength={240}
              value={maintenanceNotice}
              onChange={(e) => setMaintenanceNotice(e.target.value)}
              placeholder="Leave blank to hide banner"
              className="mt-1.5 w-full rounded-xl bg-canvas-alt border border-hairline px-3.5 py-2.5 text-sm text-ink-2 focus:outline-none focus:border-accent-strong"
            />
          </label>

          <label className="block text-xs font-medium text-ink-muted">
            Featured Hashtags (comma separated)
            <input
              type="text"
              value={hashtagsCsv}
              onChange={(e) => setHashtagsCsv(e.target.value)}
              className="mt-1.5 w-full rounded-xl bg-canvas-alt border border-hairline px-3.5 py-2.5 text-sm text-ink-2 focus:outline-none focus:border-accent-strong"
            />
          </label>

          <button
            type="submit"
            disabled={savingSettings}
            className="gold-gradient-btn px-5 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50"
          >
            {savingSettings ? 'Saving...' : 'Save Platform Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
