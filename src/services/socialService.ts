import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from '../lib/firestoreError';
import {
  ChatMessage,
  CommentItem,
  Conversation,
  ModerationReport,
  NotificationItem,
  PlatformSettings,
  Poll,
  Post,
  UserProfile,
} from '../types';
import { getConversationId } from '../utils/formatters';
import {
  createAppNotification,
  markAllNotificationsRead as markAllNotifsRead,
  markNotificationRead as markNotifRead,
} from './notificationService';

function getPendingSafeMillis(ts?: { toMillis?: () => number } | null): number {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Number.MAX_SAFE_INTEGER;
}

export function subscribeNotifications(
  uid: string,
  callback: (items: NotificationItem[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(80));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ ...(d.data() as NotificationItem), id: d.id }));
      items.sort((a, b) => getPendingSafeMillis(b.createdAt) - getPendingSafeMillis(a.createdAt));
      callback(items);
    },
    (error) => {
      console.error('Firestore listener error (notifications):', error);
      onError?.(error);
    }
  );
}

export const markNotificationRead = markNotifRead;
export const markAllNotificationsRead = markAllNotifsRead;

export function subscribeConversations(
  uid: string,
  callback: (items: Conversation[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'conversations'),
    where('participantIds', 'array-contains', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ ...(d.data() as Conversation), id: d.id }));
      items.sort(
        (a, b) => getPendingSafeMillis(b.lastMessageAt) - getPendingSafeMillis(a.lastMessageAt)
      );
      callback(items);
    },
    (error) => {
      console.error('Firestore listener error (conversations):', error);
      onError?.(error);
    }
  );
}

export async function getOrCreateConversation(
  me: UserProfile,
  other: UserProfile
): Promise<Conversation> {
  const convId = getConversationId(me.uid, other.uid);
  const convRef = doc(db, 'conversations', convId);

  try {
    const existingSnap = await getDoc(convRef);
    if (existingSnap.exists()) {
      return { ...(existingSnap.data() as Conversation), id: existingSnap.id };
    }

    const [a, b] = [me, other].sort((x, y) => x.uid.localeCompare(y.uid));
    const payload = {
      id: convId,
      participantIds: [a.uid, b.uid],
      participantAId: a.uid,
      participantBId: b.uid,
      participantAUsername: a.username,
      participantAName: a.fullName,
      participantAAvatar: a.avatarUrl,
      participantBUsername: b.username,
      participantBName: b.fullName,
      participantBAvatar: b.avatarUrl,
      lastMessageText: '',
      lastMessageSenderId: '',
      unreadByA: 0,
      unreadByB: 0,
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(convRef, payload);
    const createdSnap = await getDoc(convRef);
    return { ...(createdSnap.data() as Conversation), id: createdSnap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
}

export function subscribeMessages(
  conversationId: string,
  uid: string,
  callback: (messages: ChatMessage[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    where('participantIds', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({ ...(d.data() as ChatMessage), id: d.id }));
      msgs.sort((a, b) => getPendingSafeMillis(a.createdAt) - getPendingSafeMillis(b.createdAt));
      callback(msgs);
    },
    (error) => {
      console.error(`Firestore listener error (conversations/${conversationId}/messages):`, error);
      onError?.(error);
    }
  );
}

let replyFieldsBlockedByRules = false;
let readAtBlockedByRules = false;

export interface SendMessageReplyTarget {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
}

export interface SendMessageOptions {
  replyTo?: SendMessageReplyTarget | null;
}

export async function sendMessage(
  conversation: Conversation,
  senderId: string,
  text: string,
  senderProfile?: UserProfile,
  options?: SendMessageOptions
): Promise<void> {
  const clean = text.trim().slice(0, 1000);
  if (!clean) return;

  const senderIsA = conversation.participantAId === senderId;
  const recipientId = senderIsA ? conversation.participantBId : conversation.participantAId;
  const recipientIsA = conversation.participantAId === recipientId;

  const msgRef = doc(collection(db, 'conversations', conversation.id, 'messages'));
  const convRef = doc(db, 'conversations', conversation.id);

  // Keep plain text messages (without reply) on the exact original 8 fields for compatibility
  const basePayload: Record<string, unknown> = {
    id: msgRef.id,
    conversationId: conversation.id,
    participantIds: conversation.participantIds,
    senderId,
    recipientId,
    text: clean,
    isRead: false,
    createdAt: serverTimestamp(),
  };

  const buildLegacyReplyPayload = (reply: SendMessageReplyTarget): Record<string, unknown> => {
    const replyName =
      (reply.senderName || 'Member').replace(/[\r\n:"]/g, ' ').trim().slice(0, 48) || 'Member';
    const snippet = (reply.text || 'Message')
      .replace(/[\r\n"]+/g, ' ')
      .trim()
      .slice(0, 80);
    const prefix = `↩ ${replyName}: "${snippet}"\n`;
    const remaining = Math.max(1, 1000 - prefix.length);
    return {
      ...basePayload,
      text: `${prefix}${clean.slice(0, remaining)}`,
      createdAt: serverTimestamp(),
    };
  };

  const commitWrite = async (payload: Record<string, unknown>) => {
    const batch = writeBatch(db);
    batch.set(msgRef, payload);
    batch.update(convRef, {
      lastMessageText: clean.slice(0, 500),
      lastMessageSenderId: senderId,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...(recipientIsA ? { unreadByA: increment(1) } : { unreadByB: increment(1) }),
    });
    await batch.commit();
  };

  const reply = options?.replyTo || null;
  let initialPayload: Record<string, unknown> = { ...basePayload };

  if (reply) {
    if (replyFieldsBlockedByRules) {
      initialPayload = buildLegacyReplyPayload(reply);
    } else {
      initialPayload.replyToMessageId = reply.id;
      initialPayload.replyToSenderId = reply.senderId;
      initialPayload.replyToSenderName = (reply.senderName || 'Member').trim().slice(0, 64);
      initialPayload.replyToText = reply.text.trim().slice(0, 200);
      initialPayload.replyToType = 'text';
    }
  }

  try {
    await commitWrite(initialPayload);
  } catch (error) {
    if (reply && !replyFieldsBlockedByRules && isPermissionDeniedError(error)) {
      // Retry text replies with the exact 8-field legacy schema when live rules do not allow replyTo* fields yet
      try {
        await commitWrite(buildLegacyReplyPayload(reply));
        replyFieldsBlockedByRules = true;
      } catch (legacyError) {
        handleFirestoreError(
          legacyError,
          OperationType.WRITE,
          `conversations/${conversation.id}/messages/${msgRef.id}`
        );
      }
    } else {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `conversations/${conversation.id}/messages/${msgRef.id}`
      );
    }
  }

  // Create recipient in-app notification for real-time bell & push routing
  if (recipientId && recipientId !== senderId) {
    const actor: UserProfile = senderProfile || {
      uid: senderId,
      username: senderIsA ? conversation.participantAUsername : conversation.participantBUsername,
      usernameLower: (senderIsA
        ? conversation.participantAUsername
        : conversation.participantBUsername
      ).toLowerCase(),
      fullName: senderIsA ? conversation.participantAName : conversation.participantBName,
      bio: '',
      hostel: '',
      avatarUrl: senderIsA ? conversation.participantAAvatar : conversation.participantBAvatar,
      coverUrl: '',
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isSuspended: false,
      createdAt: null,
      updatedAt: null,
    };

    void createAppNotification({
      recipientId,
      actor,
      type: 'NEW_MESSAGE',
      title: actor.fullName || 'Hostel Member',
      body: clean.slice(0, 140),
      message: `sent you a message: "${clean.slice(0, 80)}"`,
      relatedConversationId: conversation.id,
      relatedMessageId: msgRef.id,
      actionUrl: `/?view=messages&conversationId=${encodeURIComponent(conversation.id)}&uid=${encodeURIComponent(senderId)}`,
    }).catch((err) => {
      console.warn('Message notification skipped:', err);
    });
  }
}

export async function markConversationRead(
  conversation: Conversation,
  myUid: string,
  messages: ChatMessage[] = []
): Promise<void> {
  if (!conversation?.id || !myUid) return;
  const isA = conversation.participantAId === myUid;
  const unreadCount = Number(isA ? conversation.unreadByA : conversation.unreadByB) || 0;
  const unreadMsgs = messages.filter((m) => m?.id && m.recipientId === myUid && !m.isRead);

  if (unreadCount <= 0 && unreadMsgs.length === 0) return;

  const convRef = doc(db, 'conversations', conversation.id);
  const unreadResetPayload = {
    ...(isA ? { unreadByA: 0 } : { unreadByB: 0 }),
    updatedAt: serverTimestamp(),
  };

  const commitSlice = async (
    slice: ChatMessage[],
    clearConvUnread: boolean,
    includeReadAt: boolean
  ) => {
    const batch = writeBatch(db);
    for (const msg of slice) {
      batch.update(
        doc(db, 'conversations', conversation.id, 'messages', msg.id),
        includeReadAt ? { isRead: true, readAt: serverTimestamp() } : { isRead: true }
      );
    }
    if (clearConvUnread) {
      batch.update(convRef, unreadResetPayload);
    }
    await batch.commit();
  };

  try {
    if (unreadMsgs.length === 0) {
      await updateDoc(convRef, unreadResetPayload);
      return;
    }

    const chunkSize = 400;
    let firstUnresolvedPermissionError: unknown = null;

    for (let i = 0; i < unreadMsgs.length; i += chunkSize) {
      const slice = unreadMsgs.slice(i, i + chunkSize);
      const shouldClearUnread = i === 0 && unreadCount > 0;

      const commitLegacyFallback = async () => {
        try {
          await commitSlice(slice, shouldClearUnread, false);
          readAtBlockedByRules = true;
        } catch (legacyError) {
          if (!isPermissionDeniedError(legacyError)) {
            throw legacyError;
          }
          // Decouple conversation unread reset and individual message updates so one rejected doc does not block the thread
          if (shouldClearUnread) {
            try {
              await updateDoc(convRef, unreadResetPayload);
            } catch (convErr) {
              if (!firstUnresolvedPermissionError) firstUnresolvedPermissionError = convErr;
            }
          }
          const results = await Promise.allSettled(
            slice.map((msg) =>
              updateDoc(doc(db, 'conversations', conversation.id, 'messages', msg.id), {
                isRead: true,
              })
            )
          );
          const rejected = results.find(
            (r): r is PromiseRejectedResult => r.status === 'rejected'
          );
          if (rejected && !firstUnresolvedPermissionError) {
            firstUnresolvedPermissionError = rejected.reason;
          }
        }
      };

      if (readAtBlockedByRules) {
        await commitLegacyFallback();
        continue;
      }

      try {
        await commitSlice(slice, shouldClearUnread, true);
      } catch (error) {
        if (!isPermissionDeniedError(error)) {
          throw error;
        }
        // Retry with isRead-only for compatibility with older live rules that do not allow readAt yet
        await commitLegacyFallback();
      }
    }

    if (firstUnresolvedPermissionError) {
      throw firstUnresolvedPermissionError;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversation.id}`);
  }
}

export async function setConversationTyping(
  conversation: Pick<Conversation, 'id' | 'participantAId' | 'participantBId'>,
  myUid: string,
  isTyping: boolean
): Promise<void> {
  if (!conversation?.id || !myUid) return;
  const isA = conversation.participantAId === myUid;
  const isB = conversation.participantBId === myUid;
  if (!isA && !isB) return;

  try {
    await updateDoc(doc(db, 'conversations', conversation.id), {
      ...(isA
        ? { typingAAt: isTyping ? serverTimestamp() : null }
        : { typingBAt: isTyping ? serverTimestamp() : null }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-critical real-time indicator; never disrupt message delivery
  }
}

export async function createReport(params: {
  reporterId: string;
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  targetAuthorId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const reportRef = doc(collection(db, 'reports'));
  try {
    await setDoc(reportRef, {
      id: reportRef.id,
      reporterId: params.reporterId,
      targetType: params.targetType,
      targetId: params.targetId,
      targetAuthorId: params.targetAuthorId,
      reason: params.reason.trim().slice(0, 100),
      details: params.details.trim().slice(0, 600),
      status: 'open',
      reviewedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportRef.id}`);
  }
}

export async function fetchAllReports(): Promise<ModerationReport[]> {
  try {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ModerationReport), id: d.id }));
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
    if (code === 'failed-precondition') {
      try {
        const fallbackSnap = await getDocs(query(collection(db, 'reports'), limit(100)));
        return fallbackSnap.docs
          .map((d) => ({ ...(d.data() as ModerationReport), id: d.id }))
          .sort((a, b) => getPendingSafeMillis(b.createdAt) - getPendingSafeMillis(a.createdAt));
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, 'reports');
      }
    }
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export interface ReportTargetBundle {
  posts: Record<string, Post | null>;
  polls: Record<string, Poll | null>;
  comments: Record<string, CommentItem | null>;
  users: Record<string, UserProfile | null>;
}

export async function fetchReportTargets(reports: ModerationReport[]): Promise<ReportTargetBundle> {
  const postIds = new Set<string>();
  const commentIds = new Set<string>();
  const userIds = new Set<string>();

  for (const report of reports) {
    if (report.reporterId) userIds.add(report.reporterId);
    if (report.targetAuthorId) userIds.add(report.targetAuthorId);
    if (report.targetType === 'post' && report.targetId) {
      postIds.add(report.targetId);
    } else if (report.targetType === 'comment' && report.targetId) {
      commentIds.add(report.targetId);
    } else if (report.targetType === 'user' && report.targetId) {
      userIds.add(report.targetId);
    }
  }

  const posts: Record<string, Post | null> = {};
  const polls: Record<string, Poll | null> = {};
  const comments: Record<string, CommentItem | null> = {};
  const users: Record<string, UserProfile | null> = {};

  const tasks: Promise<void>[] = [];

  for (const postId of postIds) {
    tasks.push(
      getDoc(doc(db, 'posts', postId))
        .then(async (snap) => {
          if (snap.exists()) {
            posts[postId] = { ...(snap.data() as Post), id: snap.id };
            polls[postId] = null;
            return;
          }
          posts[postId] = null;
          // Legacy or poll reports may target /polls/{id}
          try {
            const pollSnap = await getDoc(doc(db, 'polls', postId));
            polls[postId] = pollSnap.exists()
              ? { ...(pollSnap.data() as Poll), id: pollSnap.id }
              : null;
          } catch {
            polls[postId] = null;
          }
        })
        .catch(() => {
          posts[postId] = null;
          polls[postId] = null;
        })
    );
  }

  for (const commentId of commentIds) {
    tasks.push(
      getDoc(doc(db, 'comments', commentId))
        .then((snap) => {
          comments[commentId] = snap.exists()
            ? { ...(snap.data() as CommentItem), id: snap.id }
            : null;
        })
        .catch(() => {
          comments[commentId] = null;
        })
    );
  }

  for (const uid of userIds) {
    tasks.push(
      getDoc(doc(db, 'users', uid))
        .then((snap) => {
          users[uid] = snap.exists() ? { ...(snap.data() as UserProfile), uid: snap.id } : null;
        })
        .catch(() => {
          users[uid] = null;
        })
    );
  }

  await Promise.allSettled(tasks);
  return { posts, polls, comments, users };
}

export async function updateReportStatus(
  reportId: string,
  status: 'resolved' | 'dismissed',
  adminUid: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      reviewedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminDeletePostById(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function adminDeletePollById(pollId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'polls', pollId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `polls/${pollId}`);
  }
}

export async function adminToggleUserSuspension(
  targetUid: string,
  isSuspended: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      isSuspended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const defaults: PlatformSettings = {
    maxUploadSizeMB: 25,
    allowNewRegistrations: true,
    maintenanceNotice: '',
    featuredHashtags: ['hostellife', 'latenightstudy', 'rooftop', 'campusfilm', 'coffeehour'],
    updatedBy: 'system',
    updatedAt: null,
  };
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'config'));
    if (!snap.exists()) return defaults;
    return snap.data() as PlatformSettings;
  } catch {
    return defaults;
  }
}

export async function savePlatformSettings(
  adminUid: string,
  settings: Omit<PlatformSettings, 'updatedBy' | 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'platformSettings', 'config'), {
      maxUploadSizeMB: Math.min(100, Math.max(1, Math.round(settings.maxUploadSizeMB))),
      allowNewRegistrations: settings.allowNewRegistrations,
      maintenanceNotice: settings.maintenanceNotice.trim().slice(0, 240),
      featuredHashtags: settings.featuredHashtags.slice(0, 10),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformSettings/config');
  }
}

export async function fetchAdminActivityOverview(options?: {
  skipReports?: boolean;
}): Promise<{
  users: UserProfile[];
  totalPostsSampled: number;
  openReports: number;
}> {
  try {
    const [usersSnap, postsSnap, reportsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50))),
      options?.skipReports
        ? Promise.resolve(null)
        : getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50))),
    ]);
    const users = usersSnap.docs.map((d) => d.data() as UserProfile);
    const openReports = reportsSnap
      ? reportsSnap.docs.filter((d) => d.data().status === 'open').length
      : 0;
    return {
      users,
      totalPostsSampled: postsSnap.size,
      openReports,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-overview');
  }
}
