import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  MessageSquare,
  Reply,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ChatMessage, Conversation, UserProfile } from '../types';
import {
  getOrCreateConversation,
  markConversationRead,
  sendMessage,
  SendMessageReplyTarget,
  setConversationTyping,
  subscribeConversations,
  subscribeMessages,
} from '../services/socialService';
import { fetchDiscoverMembers } from '../services/userService';
import { Avatar } from '../components/Avatar';
import { formatUserFriendlyError, isPermissionDeniedError } from '../lib/firestoreError';
import { formatRelativeTime } from '../utils/formatters';
import { playSound } from '../utils/soundVfx';

const TYPING_TTL_MS = 8000;
const TYPING_IDLE_MS = 3500;
const TYPING_HEARTBEAT_MS = 3000;
const SWIPE_THRESHOLD = 50;
const SWIPE_MAX = 68;

const LEGACY_REPLY_PATTERN = /^↩ ([^\n:]{1,48}): "([^\n"]{0,100})"\n([\s\S]+)$/;
const LEGACY_VOICE_PATTERN =
  /^\[voice:\d+(?:\.\d+)?\](?:\/api\/media\/[a-zA-Z0-9._-]+|https:\/\/[^\s]+)$/;

function parseLegacyReplyText(text: string): {
  senderName: string;
  snippet: string;
  body: string;
} | null {
  const match = LEGACY_REPLY_PATTERN.exec(text);
  if (!match) return null;
  return {
    senderName: match[1].trim(),
    snippet: match[2].trim(),
    body: match[3],
  };
}

function isLegacyVoiceText(text: string): boolean {
  return LEGACY_VOICE_PATTERN.test(text.trim());
}

function getSafeTimestampMillis(ts: unknown): number | null {
  if (!ts || typeof ts !== 'object') return null;
  if ('toMillis' in ts && typeof (ts as { toMillis?: unknown }).toMillis === 'function') {
    const ms = (ts as { toMillis: () => number }).toMillis();
    return Number.isFinite(ms) ? ms : null;
  }
  if ('seconds' in ts && typeof (ts as { seconds?: unknown }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return null;
}

function getConversationPreview(rawText: unknown): string {
  const safe = typeof rawText === 'string' ? rawText : '';
  if (!safe) return '';
  const reply = parseLegacyReplyText(safe);
  const body = reply ? reply.body : safe;
  if (safe === 'Voice message' || isLegacyVoiceText(body)) {
    return 'Voice message';
  }
  return body;
}

function isOtherTypingInConv(
  conv: Conversation,
  myUid: string | undefined,
  nowMs: number
): boolean {
  if (!myUid) return false;
  const isA = conv.participantAId === myUid;
  const otherUid = isA ? conv.participantBId : conv.participantAId;
  const otherTypingTs = isA ? conv.typingBAt : conv.typingAAt;
  const typingMs = getSafeTimestampMillis(otherTypingTs);
  if (typingMs === null) return false;
  if (nowMs - typingMs > TYPING_TTL_MS) return false;
  const lastMsgMs = getSafeTimestampMillis(conv.lastMessageAt);
  if (conv.lastMessageSenderId === otherUid && lastMsgMs !== null && lastMsgMs > typingMs) {
    return false;
  }
  return true;
}

interface SwipeableMessageRowProps {
  msgId: string;
  mine: boolean;
  highlighted: boolean;
  onReply: () => void;
  registerNode: (id: string, el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}

function SwipeableMessageRow({
  msgId,
  mine,
  highlighted,
  onReply,
  registerNode,
  children,
}: SwipeableMessageRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const rowAnimRef = useRef<Animation | null>(null);
  const hintAnimRef = useRef<Animation | null>(null);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    locked: 'h' | 'v' | null;
    offset: number;
    crossed: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      rowAnimRef.current?.cancel();
      hintAnimRef.current?.cancel();
    };
  }, []);

  const applyDragTransform = (offsetPx: number) => {
    const rowEl = rowRef.current;
    const hintEl = hintRef.current;
    const progress = Math.min(1, Math.abs(offsetPx) / SWIPE_THRESHOLD);

    if (rowEl && typeof rowEl.animate === 'function') {
      rowAnimRef.current?.cancel();
      rowAnimRef.current = rowEl.animate([{ transform: `translateX(${offsetPx}px)` }], {
        duration: 0,
        fill: 'forwards',
      });
    }
    if (hintEl && typeof hintEl.animate === 'function') {
      hintAnimRef.current?.cancel();
      hintAnimRef.current = hintEl.animate(
        [
          {
            opacity: progress,
            transform: `translateY(-50%) scale(${0.75 + 0.25 * progress})`,
          },
        ],
        { duration: 0, fill: 'forwards' }
      );
    }
  };

  const resetTransform = (fromOffset: number) => {
    const rowEl = rowRef.current;
    const hintEl = hintRef.current;
    const startProgress = Math.min(1, Math.abs(fromOffset) / SWIPE_THRESHOLD);

    rowAnimRef.current?.cancel();
    hintAnimRef.current?.cancel();

    if (fromOffset === 0) return;

    if (rowEl && typeof rowEl.animate === 'function') {
      const anim = rowEl.animate(
        [{ transform: `translateX(${fromOffset}px)` }, { transform: 'translateX(0px)' }],
        { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      rowAnimRef.current = anim;
      anim.onfinish = () => {
        anim.cancel();
        if (rowAnimRef.current === anim) rowAnimRef.current = null;
      };
    }

    if (hintEl && typeof hintEl.animate === 'function') {
      const anim = hintEl.animate(
        [
          {
            opacity: startProgress,
            transform: `translateY(-50%) scale(${0.75 + 0.25 * startProgress})`,
          },
          { opacity: 0, transform: 'translateY(-50%) scale(0.75)' },
        ],
        { duration: 160, easing: 'ease-out' }
      );
      hintAnimRef.current = anim;
      anim.onfinish = () => {
        anim.cancel();
        if (hintAnimRef.current === anim) hintAnimRef.current = null;
      };
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    gestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      locked: null,
      offset: 0,
      crossed: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = gestureRef.current;
    if (!state || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (state.locked === null) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        state.locked = 'v';
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        state.locked = 'h';
      } else {
        return;
      }
    }

    if (state.locked !== 'h') return;

    // Swipe right on received messages, swipe left on sent messages
    const clamped = mine
      ? Math.max(-SWIPE_MAX, Math.min(0, dx * 0.85))
      : Math.min(SWIPE_MAX, Math.max(0, dx * 0.85));

    if (clamped === state.offset) return;
    state.offset = clamped;
    applyDragTransform(clamped);

    const absOffset = Math.abs(clamped);
    if (!state.crossed && absOffset >= SWIPE_THRESHOLD) {
      state.crossed = true;
      try {
        navigator.vibrate?.(12);
      } catch {
        // Ignore haptics errors on unsupported devices
      }
    } else if (state.crossed && absOffset < SWIPE_THRESHOLD - 8) {
      state.crossed = false;
    }
  };

  const finishTouch = (cancelled: boolean) => {
    const state = gestureRef.current;
    gestureRef.current = null;
    if (!state) return;
    const shouldReply = !cancelled && state.locked === 'h' && Math.abs(state.offset) >= SWIPE_THRESHOLD;
    resetTransform(state.offset);
    if (shouldReply) {
      onReply();
    }
  };

  return (
    <div
      ref={(el) => registerNode(msgId, el)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => finishTouch(false)}
      onTouchCancel={() => finishTouch(true)}
      className={`relative group touch-pan-y select-text rounded-2xl transition-shadow duration-300 ${
        highlighted ? 'ring-2 ring-accent/70 ring-offset-2 ring-offset-canvas-alt' : ''
      }`}
    >
      <div
        ref={hintRef}
        aria-hidden="true"
        className={`pointer-events-none opacity-0 absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface-2 border border-hairline text-accent-strong flex items-center justify-center ${
          mine ? 'right-1' : 'left-1'
        }`}
      >
        <Reply className="w-4 h-4" />
      </div>
      <div ref={rowRef} className={`flex flex-col will-change-transform ${mine ? 'items-end' : 'items-start'}`}>
        {children}
      </div>
    </div>
  );
}

interface MessagesPageProps {
  initialTargetUser?: UserProfile | null;
  initialConversationId?: string | null;
  onClearInitialTarget?: () => void;
  onClearInitialConversation?: () => void;
  onOpenProfile: (userId: string) => void;
}

export function MessagesPage({
  initialTargetUser,
  initialConversationId,
  onClearInitialTarget,
  onClearInitialConversation,
  onOpenProfile,
}: MessagesPageProps) {
  const { profile, privateSettings } = useAuth();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [allMembers, setAllMembers] = useState<UserProfile[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [replyingTo, setReplyingTo] = useState<SendMessageReplyTarget | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messageNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const highlightTimerRef = useRef<number | null>(null);
  const membersLoadedRef = useRef(false);
  const prevMsgCountRef = useRef<number | null>(null);
  const markingReadIdsRef = useRef<Set<string>>(new Set());
  const inFlightReadConvRef = useRef<Set<string>>(new Set());
  const readReceiptBlockedConvRef = useRef<Set<string>>(new Set());
  const readReceiptRetryAfterRef = useRef<Map<string, number>>(new Map());
  const latestMessagesRef = useRef<ChatMessage[]>([]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const typingActiveRef = useRef(false);
  const lastTypingSentAtRef = useRef(0);
  const typingIdleTimerRef = useRef<number | null>(null);

  const selectedConvId = selectedConv?.id || null;
  const activeConversation = useMemo(
    () =>
      selectedConvId
        ? conversations.find((c) => c.id === selectedConvId) || selectedConv
        : null,
    [conversations, selectedConv, selectedConvId]
  );
  const activeConversationRef = useRef<Conversation | null>(activeConversation);
  activeConversationRef.current = activeConversation;

  const blockedSet = useMemo(
    () => new Set(privateSettings?.blockedUserIds || []),
    [privateSettings]
  );

  const clearMyTyping = useCallback(
    (targetConv?: Conversation | null) => {
      if (typingIdleTimerRef.current !== null) {
        window.clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }
      const conv = targetConv ?? activeConversationRef.current;
      if (typingActiveRef.current && conv && profile) {
        typingActiveRef.current = false;
        lastTypingSentAtRef.current = 0;
        void setConversationTyping(conv, profile.uid, false);
      } else {
        typingActiveRef.current = false;
      }
    },
    [profile]
  );

  // Load conversations list in real time
  useEffect(() => {
    if (!profile) return;
    membersLoadedRef.current = false;
    readReceiptBlockedConvRef.current.clear();
    readReceiptRetryAfterRef.current.clear();
    setAllMembers([]);
    setLoadingConvs(true);
    const unsub = subscribeConversations(
      profile.uid,
      (list) => {
        setConversations(list);
        setLoadingConvs(false);
      },
      () => {
        setLoadingConvs(false);
      }
    );
    return () => unsub();
  }, [profile]);

  // Defer member directory fetch until the user actually searches for someone
  useEffect(() => {
    if (!profile || membersLoadedRef.current || !memberSearch.trim()) return;
    membersLoadedRef.current = true;
    fetchDiscoverMembers(40)
      .then((m) => setAllMembers(m.filter((u) => u.uid !== profile.uid)))
      .catch(() => {
        membersLoadedRef.current = false;
      });
  }, [profile, memberSearch]);

  // Open target user conversation if navigated from a Profile
  useEffect(() => {
    if (!profile || !initialTargetUser) return;
    if (blockedSet.has(initialTargetUser.uid)) {
      showToast({ type: 'error', title: 'Cannot message a blocked member' });
      onClearInitialTarget?.();
      return;
    }
    getOrCreateConversation(profile, initialTargetUser)
      .then((conv) => {
        setSelectedConv(conv);
        onClearInitialTarget?.();
      })
      .catch(() => {
        showToast({ type: 'error', title: 'Could not start conversation' });
      });
  }, [profile, initialTargetUser, blockedSet, onClearInitialTarget, showToast]);

  // Open specific conversation when navigated from a NEW_MESSAGE notification
  useEffect(() => {
    if (!initialConversationId || conversations.length === 0) return;
    const match = conversations.find((c) => c.id === initialConversationId);
    if (match) {
      setSelectedConv(match);
      onClearInitialConversation?.();
    }
  }, [initialConversationId, conversations, onClearInitialConversation]);

  const syncReadReceipts = useCallback(
    (msgs: ChatMessage[]) => {
      const conv = activeConversationRef.current;
      if (!profile || !conv?.id) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (
        readReceiptBlockedConvRef.current.has(conv.id) ||
        inFlightReadConvRef.current.has(conv.id)
      ) {
        return;
      }
      const retryAfter = readReceiptRetryAfterRef.current.get(conv.id) || 0;
      if (retryAfter > Date.now()) return;

      const pendingUnread = msgs.filter(
        (m) =>
          m?.id &&
          m.recipientId === profile.uid &&
          !m.isRead &&
          !markingReadIdsRef.current.has(m.id)
      );
      const isA = conv.participantAId === profile.uid;
      const unreadCount = Number(isA ? conv.unreadByA : conv.unreadByB) || 0;

      if (pendingUnread.length === 0 && unreadCount <= 0) return;

      const targetConvId = conv.id;
      inFlightReadConvRef.current.add(targetConvId);
      pendingUnread.forEach((m) => markingReadIdsRef.current.add(m.id));
      markConversationRead(conv, profile.uid, pendingUnread)
        .then(() => {
          readReceiptRetryAfterRef.current.delete(targetConvId);
          inFlightReadConvRef.current.delete(targetConvId);
          const hasMorePending =
            activeConversationRef.current?.id === targetConvId &&
            latestMessagesRef.current.some(
              (m) =>
                m?.id &&
                m.recipientId === profile.uid &&
                !m.isRead &&
                !markingReadIdsRef.current.has(m.id)
            );
          if (hasMorePending) {
            syncReadReceipts(latestMessagesRef.current);
          }
        })
        .catch((err) => {
          inFlightReadConvRef.current.delete(targetConvId);
          if (isPermissionDeniedError(err)) {
            readReceiptBlockedConvRef.current.add(targetConvId);
          } else {
            pendingUnread.forEach((m) => markingReadIdsRef.current.delete(m.id));
            readReceiptRetryAfterRef.current.set(targetConvId, Date.now() + 15000);
          }
        });
    },
    [profile]
  );

  // Subscribe to messages for selected conversation
  useEffect(() => {
    markingReadIdsRef.current.clear();
    latestMessagesRef.current = [];
    if (!profile || !selectedConvId) {
      setMessages([]);
      prevMsgCountRef.current = null;
      return;
    }
    prevMsgCountRef.current = null;
    const unsub = subscribeMessages(
      selectedConvId,
      profile.uid,
      (msgs) => {
        const wasInitialLoad = prevMsgCountRef.current === null;
        latestMessagesRef.current = msgs;
        setMessages(msgs);
        if (
          !wasInitialLoad &&
          msgs.length > prevMsgCountRef.current! &&
          msgs[msgs.length - 1]?.senderId !== profile.uid
        ) {
          playSound('message');
        }
        prevMsgCountRef.current = msgs.length;
        syncReadReceipts(msgs);
        window.setTimeout(
          () => bottomRef.current?.scrollIntoView({ behavior: wasInitialLoad ? 'auto' : 'smooth' }),
          wasInitialLoad ? 20 : 60
        );
      },
      () => {
        // Listener error already logged; keep UI stable without crashing the chat view
      }
    );

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncReadReceipts(latestMessagesRef.current);
      } else {
        clearMyTyping();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      unsub();
      clearMyTyping();
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [profile, selectedConvId, syncReadReceipts, clearMyTyping]);

  // Keep conversation unread counter cleared when new messages arrive in the active thread
  useEffect(() => {
    if (!selectedConvId || prevMsgCountRef.current === null) return;
    syncReadReceipts(latestMessagesRef.current);
  }, [
    selectedConvId,
    activeConversation?.unreadByA,
    activeConversation?.unreadByB,
    syncReadReceipts,
  ]);

  // Lightweight expiry ticker while any conversation has a recent typing timestamp
  const hasAnyActiveTyping = useMemo(() => {
    if (!profile) return false;
    return conversations.some((conv) => isOtherTypingInConv(conv, profile.uid, nowMs));
  }, [conversations, profile, nowMs]);

  useEffect(() => {
    if (!hasAnyActiveTyping) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasAnyActiveTyping]);

  useEffect(() => {
    setNowMs(Date.now());
  }, [conversations]);

  const getOtherParticipant = (conv: Conversation) => {
    if (!profile) {
      return {
        uid: conv.participantBId,
        name: conv.participantBName,
        username: conv.participantBUsername,
        avatar: conv.participantBAvatar,
        unread: 0,
      };
    }
    const isA = conv.participantAId === profile.uid;
    return {
      uid: isA ? conv.participantBId : conv.participantAId,
      name: isA ? conv.participantBName : conv.participantAName,
      username: isA ? conv.participantBUsername : conv.participantAUsername,
      avatar: isA ? conv.participantBAvatar : conv.participantAAvatar,
      unread: isA ? conv.unreadByA : conv.unreadByB,
    };
  };

  const handleStartChatWithMember = async (member: UserProfile) => {
    if (!profile) return;
    try {
      const conv = await getOrCreateConversation(profile, member);
      setSelectedConv(conv);
      setMemberSearch('');
    } catch {
      showToast({ type: 'error', title: 'Could not open conversation' });
    }
  };

  const handleMessageInputChange = (nextValue: string) => {
    setMessageText(nextValue);
    const conv = activeConversationRef.current;
    if (!profile || !conv) return;

    if (!nextValue.trim()) {
      clearMyTyping(conv);
      return;
    }

    const now = Date.now();
    if (!typingActiveRef.current || now - lastTypingSentAtRef.current >= TYPING_HEARTBEAT_MS) {
      typingActiveRef.current = true;
      lastTypingSentAtRef.current = now;
      void setConversationTyping(conv, profile.uid, true);
    }

    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current);
    }
    typingIdleTimerRef.current = window.setTimeout(() => {
      clearMyTyping(conv);
    }, TYPING_IDLE_MS);
  };

  // Clear reply target when switching conversations
  useEffect(() => {
    setReplyingTo(null);
    setHighlightedMsgId(null);
  }, [selectedConvId]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const registerMessageNode = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      messageNodesRef.current.set(id, el);
    } else {
      messageNodesRef.current.delete(id);
    }
  }, []);

  const scrollToMessage = useCallback(
    (targetId: string) => {
      const node = messageNodesRef.current.get(targetId);
      if (!node) {
        showToast({ type: 'info', title: 'Original message is not loaded in view' });
        return;
      }
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(targetId);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedMsgId((curr) => (curr === targetId ? null : curr));
      }, 1600);
    },
    [showToast]
  );

  const handleSelectReply = useCallback(
    (msg: ChatMessage, otherName: string) => {
      const isMine = msg.senderId === profile?.uid;
      const safeText = typeof msg.text === 'string' ? msg.text : '';
      const legacyParsed =
        msg.messageType !== 'voice' && !msg.replyToMessageId
          ? parseLegacyReplyText(safeText)
          : null;
      const rawBody = legacyParsed ? legacyParsed.body : safeText;
      const isVoiceMsg = msg.messageType === 'voice' || isLegacyVoiceText(rawBody);
      setReplyingTo({
        id: msg.id,
        senderId: msg.senderId,
        senderName: isMine
          ? profile?.fullName || profile?.username || 'Member'
          : otherName,
        text: isVoiceMsg ? 'Voice message' : rawBody,
      });
      window.setTimeout(() => inputRef.current?.focus(), 30);
    },
    [profile?.fullName, profile?.uid, profile?.username]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const conv = activeConversationRef.current || selectedConv;
    if (sending || !profile || !conv) return;
    if (!messageText.trim()) return;
    const other = getOtherParticipant(conv);
    if (blockedSet.has(other.uid)) {
      showToast({ type: 'error', title: 'Unblock this member before sending messages' });
      return;
    }
    clearMyTyping(conv);
    setSending(true);
    const outgoing = messageText;
    const replySnapshot = replyingTo;
    setMessageText('');
    setReplyingTo(null);
    try {
      await sendMessage(
        conv,
        profile.uid,
        outgoing,
        profile,
        replySnapshot ? { replyTo: replySnapshot } : undefined
      );
      playSound('message-sent');
    } catch (err) {
      setMessageText(outgoing);
      setReplyingTo(replySnapshot);
      showToast({
        type: 'error',
        title: 'Failed to send message',
        description: formatUserFriendlyError(err, 'Please try again.'),
      });
    } finally {
      setSending(false);
    }
  };

  const matchingMembers = memberSearch.trim()
    ? allMembers
        .filter((m) => !blockedSet.has(m.uid))
        .filter(
          (m) =>
            m.usernameLower.includes(memberSearch.trim().toLowerCase().replace(/^@/, '')) ||
            m.fullName.toLowerCase().includes(memberSearch.trim().toLowerCase())
        )
        .slice(0, 5)
    : [];

  const activeOther = activeConversation ? getOtherParticipant(activeConversation) : null;
  const isActiveOtherTyping = activeConversation
    ? isOtherTypingInConv(activeConversation, profile?.uid, nowMs)
    : false;

  useEffect(() => {
    if (isActiveOtherTyping) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [isActiveOtherTyping]);

  const { lastMyMessageId, lastSeenMessageId } = useMemo(() => {
    let lastMine = '';
    let lastSeen = '';
    for (const msg of messages) {
      if (msg.senderId === profile?.uid) {
        lastMine = msg.id;
        if (msg.isRead) {
          lastSeen = msg.id;
        }
      }
    }
    return { lastMyMessageId: lastMine, lastSeenMessageId: lastSeen };
  }, [messages, profile?.uid]);

  return (
    <div className="glass-card rounded-2xl overflow-hidden h-[calc(100vh-11rem)] md:h-[calc(100vh-5rem)] grid grid-cols-1 md:grid-cols-12">
      {/* Left Conversation List */}
      <div
        className={`md:col-span-4 border-r border-hairline flex flex-col min-h-0 ${
          selectedConv ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-hairline space-y-3">
          <h1 className="font-display text-lg font-bold text-ink-2">Messages</h1>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Start chat with @member..."
              className="w-full rounded-xl bg-canvas-alt border border-hairline pl-9 pr-3 py-2 text-xs text-ink-2 placeholder:text-ink-subtle focus:outline-none focus:border-accent-strong"
            />
          </div>

          {matchingMembers.length > 0 && (
            <div className="rounded-xl glass-popover hf-popover-enter divide-y divide-hairline overflow-hidden">
              {matchingMembers.map((m) => (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => handleStartChatWithMember(m)}
                  className="w-full px-3 py-2.5 text-left flex items-center gap-2.5 hover:bg-hover-tint"
                >
                  <Avatar src={m.avatarUrl} name={m.fullName} size="xs" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-2 truncate">{m.fullName}</p>
                    <p className="text-[11px] text-ink-muted truncate">@{m.username}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
          {loadingConvs ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-hover-tint animate-pulse" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="w-7 h-7 text-accent-strong mx-auto" />
              <p className="mt-3 text-xs font-medium text-ink-2">No conversations yet</p>
              <p className="mt-1 text-[11px] text-ink-subtle">
                Search for a hostel member above or tap Message on their profile.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const other = getOtherParticipant(conv);
              const isSelected = selectedConv?.id === conv.id;
              const isTyping = isOtherTypingInConv(conv, profile?.uid, nowMs);
              const preview = getConversationPreview(conv.lastMessageText);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConv(conv)}
                  className={`w-full px-4 py-3.5 text-left flex items-center gap-3 hf-press ${
                    isSelected ? 'bg-accent-strong/12' : 'hover:bg-hover-tint'
                  }`}
                >
                  <Avatar src={other.avatar} name={other.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-2 truncate">{other.name}</p>
                      <span className="text-[11px] text-ink-subtle shrink-0">
                        {formatRelativeTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      {isTyping ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
                            <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:0ms]" />
                            <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:150ms]" />
                            <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:300ms]" />
                          </span>
                          <p className="text-xs font-medium text-accent truncate">typing...</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 min-w-0">
                          {conv.lastMessageText && profile && conv.lastMessageSenderId === profile.uid && (
                            (conv.participantAId === profile.uid ? conv.unreadByB : conv.unreadByA) === 0 ? (
                              <CheckCheck
                                className="w-3.5 h-3.5 text-accent-strong shrink-0"
                                aria-label="Seen"
                              />
                            ) : (
                              <Check
                                className="w-3.5 h-3.5 text-ink-subtle shrink-0"
                                aria-label="Sent"
                              />
                            )
                          )}
                          <p className="text-xs text-ink-muted truncate">
                            {preview || `@${other.username}`}
                          </p>
                        </div>
                      )}
                      {other.unread > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-accent-strong shrink-0">
                          {other.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Thread */}
      <div
        className={`md:col-span-8 flex flex-col min-h-0 ${
          selectedConv ? 'flex' : 'hidden md:flex'
        }`}
      >
        {selectedConv && activeOther ? (
          <>
            <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedConv(null)}
                  aria-label="Back to conversations"
                  className="md:hidden p-1.5 rounded-lg text-ink-muted hover:text-ink-2"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(activeOther.uid)}
                  className="flex items-center gap-3 text-left group min-w-0"
                >
                  <Avatar src={activeOther.avatar} name={activeOther.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-2 group-hover:text-accent-strong truncate">
                      {activeOther.name}
                    </p>
                    {isActiveOtherTyping ? (
                      <p className="text-xs font-medium text-accent flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                          <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:0ms]" />
                          <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:150ms]" />
                          <span className="w-1 h-1 rounded-full bg-accent animate-bounce [animation-delay:300ms]" />
                        </span>
                        <span>typing...</span>
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted truncate">@{activeOther.username}</p>
                    )}
                  </div>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-canvas-alt/40">
              {messages.length === 0 ? (
                <p className="text-xs text-ink-subtle text-center py-10">
                  Say hello to @{activeOther.username}. Messages are private between you two.
                </p>
              ) : (
                messages.map((msg) => {
                  const mine = msg.senderId === profile?.uid;
                  const isLatestSeen = msg.id === lastSeenMessageId;
                  const isLatestMine = msg.id === lastMyMessageId;
                  const safeText = typeof msg.text === 'string' ? msg.text : '';
                  const legacyReply =
                    msg.messageType !== 'voice' && !msg.replyToMessageId
                      ? parseLegacyReplyText(safeText)
                      : null;
                  const bodyText = legacyReply ? legacyReply.body : safeText;
                  const isOldVoiceMsg =
                    msg.messageType === 'voice' || isLegacyVoiceText(bodyText);
                  const replySenderLabel =
                    msg.replyToSenderId === profile?.uid
                      ? 'You'
                      : msg.replyToSenderName || activeOther.name;
                  const legacyReplySenderLabel = legacyReply
                    ? legacyReply.senderName === profile?.fullName ||
                      legacyReply.senderName === profile?.username
                      ? 'You'
                      : legacyReply.senderName
                    : '';

                  return (
                    <SwipeableMessageRow
                      key={msg.id}
                      msgId={msg.id}
                      mine={mine}
                      highlighted={highlightedMsgId === msg.id}
                      onReply={() => handleSelectReply(msg, activeOther.name)}
                      registerNode={registerMessageNode}
                    >
                      <div
                        className={`flex items-center gap-1.5 max-w-full ${
                          mine ? 'flex-row-reverse justify-start' : 'flex-row justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[78%] sm:max-w-[72%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                            mine
                              ? 'bg-accent-strong text-accent-fg font-medium'
                              : 'bg-surface-2 border border-hairline text-ink-2'
                          }`}
                        >
                          {msg.replyToMessageId ? (
                            <button
                              type="button"
                              onClick={() => scrollToMessage(msg.replyToMessageId!)}
                              className={`w-full text-left rounded-xl px-2.5 py-1.5 mb-2 transition-colors ${
                                mine
                                  ? 'bg-black/15 hover:bg-black/20 text-accent-fg'
                                  : 'bg-hover-tint hover:bg-surface-hover border border-hairline text-ink-2'
                              }`}
                            >
                              <p className="text-[11px] font-semibold inline-flex items-center gap-1 max-w-full truncate">
                                <Reply className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
                                <span className="truncate">{replySenderLabel}</span>
                              </p>
                              <p
                                className={`text-[11px] mt-0.5 truncate ${
                                  mine ? 'text-accent-fg/80' : 'text-ink-muted'
                                }`}
                              >
                                {msg.replyToText ||
                                  (msg.replyToType === 'voice' ? 'Voice message' : '')}
                              </p>
                            </button>
                          ) : legacyReply ? (
                            <div
                              className={`w-full text-left rounded-xl px-2.5 py-1.5 mb-2 ${
                                mine
                                  ? 'bg-black/15 text-accent-fg'
                                  : 'bg-hover-tint border border-hairline text-ink-2'
                              }`}
                            >
                              <p className="text-[11px] font-semibold inline-flex items-center gap-1 max-w-full truncate">
                                <Reply className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
                                <span className="truncate">{legacyReplySenderLabel}</span>
                              </p>
                              <p
                                className={`text-[11px] mt-0.5 truncate ${
                                  mine ? 'text-accent-fg/80' : 'text-ink-muted'
                                }`}
                              >
                                {legacyReply.snippet}
                              </p>
                            </div>
                          ) : null}

                          {isOldVoiceMsg ? (
                            <span
                              className={`text-xs italic ${
                                mine ? 'text-accent-fg/75' : 'text-ink-muted'
                              }`}
                            >
                              Voice message
                            </span>
                          ) : (
                            <span className="whitespace-pre-wrap">{bodyText}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectReply(msg, activeOther.name)}
                          aria-label="Reply to message"
                          title="Reply"
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-ink-subtle hover:text-ink-2 hover:bg-hover-tint transition-opacity shrink-0"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-1 px-1 flex items-center gap-1.5 text-[10px] text-ink-subtle">
                        <span>
                          {msg.createdAt ? formatRelativeTime(msg.createdAt) : 'Sending...'}
                        </span>
                        {mine && msg.createdAt && (
                          msg.isRead ? (
                            <span
                              className="inline-flex items-center gap-1 text-accent-strong"
                              title={
                                msg.readAt
                                  ? `Seen ${formatRelativeTime(msg.readAt)}`
                                  : 'Seen'
                              }
                            >
                              <CheckCheck className="w-3.5 h-3.5" aria-label="Seen" />
                              {isLatestSeen && (
                                <span className="font-medium">
                                  {msg.readAt ? `Seen · ${formatRelativeTime(msg.readAt)}` : 'Seen'}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-ink-subtle"
                              title="Sent"
                            >
                              <Check className="w-3.5 h-3.5" aria-label="Sent" />
                              {isLatestMine && <span>Sent</span>}
                            </span>
                          )
                        )}
                      </div>
                    </SwipeableMessageRow>
                  );
                })
              )}
              {isActiveOtherTyping && (
                <div className="flex items-start" role="status" aria-live="polite">
                  <div className="rounded-2xl px-4 py-3 bg-surface-2 border border-accent/25 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:300ms]" />
                    </span>
                    <span className="sr-only">{activeOther.name} is typing</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {replyingTo && (
              <div className="px-4 py-2.5 border-t border-hairline bg-canvas-alt flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-start gap-2">
                  <Reply className="w-3.5 h-3.5 text-accent-strong shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-2 truncate">
                      Replying to{' '}
                      {replyingTo.senderId === profile?.uid ? 'You' : replyingTo.senderName}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {replyingTo.text}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  aria-label="Cancel reply"
                  className="p-1.5 rounded-lg text-ink-subtle hover:text-ink-2 hover:bg-hover-tint shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="p-3.5 sm:p-4 border-t border-hairline flex items-center gap-2 bg-surface-2"
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={1000}
                value={messageText}
                onChange={(e) => handleMessageInputChange(e.target.value)}
                onBlur={() => clearMyTyping()}
                placeholder={`Message @${activeOther.username}...`}
                className="flex-1 min-w-0 rounded-xl bg-canvas-alt border border-hairline px-4 py-2.5 text-sm text-ink-2 placeholder:text-ink-subtle focus:outline-none focus:border-accent-strong"
              />
              <button
                type="submit"
                disabled={sending || !messageText.trim()}
                aria-label="Send message"
                className="gold-gradient-btn px-4 py-2.5 rounded-xl flex items-center justify-center disabled:opacity-40 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-10 h-10 text-accent-strong" />
            <h2 className="mt-4 font-display text-lg font-semibold text-ink-2">
              Private Hostel Messaging
            </h2>
            <p className="mt-1.5 text-xs text-ink-muted max-w-sm">
              Select a conversation from the left or search for a member to start a direct chat.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
