import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { DocumentSnapshot } from 'firebase/firestore';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
import {
  extractAuthErrorDetails,
  GoogleAuthDiagnosticError,
  NativeGoogleAuthAttemptDiagnostic,
  shouldFallbackToLegacyGoogleSignIn,
} from '../lib/googleAuthError';
import { isNativePlatform } from '../lib/nativePlatform';
import {
  checkIsAdmin,
  createUserProfileAndSettings,
  ensureUserPrivateSettings,
  getUserPrivateSettings,
  getUserProfile,
  subscribeFollowingIds,
} from '../services/userService';
import { fetchPlatformSettings, subscribeConversations } from '../services/socialService';
import { formatUserFriendlyError } from '../lib/firestoreError';
import {
  fetchNotificationsPage,
  getDefaultNotificationPreferences,
  getOrInitNotificationPreferences,
  getTimestampMillisDesc,
  isNotificationEnabledForPreferences,
  normalizeNotificationType,
  subscribeAllFriendRequests,
  subscribeNotificationsFeed,
  updateNotificationPreferences,
} from '../services/notificationService';
import {
  getNotificationPermissionState,
  registerFcmTokenForUser,
  subscribeForegroundPushMessages,
  unregisterCurrentFcmToken,
} from '../services/fcmService';
import {
  FriendRequest,
  NotificationItem,
  NotificationPreferences,
  PlatformSettings,
  UserPrivateSettings,
  UserProfile,
} from '../types';
import { useToast } from './ToastContext';
import { playSound } from '../utils/soundVfx';

export interface PendingOnboardingDraft {
  fullName: string;
  username: string;
  hostel: string;
  avatarUrl: string;
  coverUrl?: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateSettings: UserPrivateSettings | null;
  notificationPreferences: NotificationPreferences | null;
  platformSettings: PlatformSettings;
  isAdmin: boolean;
  authReady: boolean;
  connectionOk: boolean;
  needsOnboarding: boolean;
  needsVerification: boolean;
  notifications: NotificationItem[];
  notificationsLoading: boolean;
  notificationsError: string | null;
  hasMoreNotifications: boolean;
  loadingMoreNotifications: boolean;
  friendRequests: FriendRequest[];
  incomingFriendRequests: FriendRequest[];
  followingIds: Set<string>;
  unreadNotifications: number;
  unreadMessages: number;
  pendingDraft: PendingOnboardingDraft | null;
  loadMoreNotifications: () => Promise<void>;
  refreshNotifications: () => void;
  setNotificationPreferences: React.Dispatch<React.SetStateAction<NotificationPreferences | null>>;
  enablePushNotifications: () => Promise<{ ok: boolean; reason?: string }>;
  signInWithGoogle: () => Promise<void>;
  linkGoogleAccount: () => Promise<void>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    hostel?: string;
    avatarUrl?: string;
    coverUrl?: string;
  }) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  completeOnboarding: (params: {
    fullName: string;
    username: string;
    hostel?: string;
    avatarUrl?: string;
    coverUrl?: string;
  }) => Promise<void>;
  refreshUserState: () => Promise<void>;
  refreshPlatformSettings: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  setPrivateSettings: React.Dispatch<React.SetStateAction<UserPrivateSettings | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DRAFT_KEY = 'hostelverse_onboarding_draft';
const CACHED_PROFILE_KEY = 'hf_cached_profile_v1';

interface CachedProfileSnapshot {
  uid: string;
  profile: UserProfile;
  isAdmin: boolean;
  savedAt: number;
}

function readCachedProfileSnapshot(expectedUid: string): CachedProfileSnapshot | null {
  if (typeof window === 'undefined' || !expectedUid) return null;
  try {
    const raw = window.localStorage.getItem(CACHED_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedProfileSnapshot>;
    if (
      !parsed ||
      parsed.uid !== expectedUid ||
      !parsed.profile ||
      parsed.profile.uid !== expectedUid
    ) {
      return null;
    }
    return {
      uid: expectedUid,
      profile: {
        ...parsed.profile,
        // Never hydrate plain JSON objects where Firestore Timestamp methods may be expected
        createdAt: null,
        updatedAt: null,
      },
      isAdmin: Boolean(parsed.isAdmin),
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeCachedProfileSnapshot(uid: string, prof: UserProfile | null, adminFlag: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (!uid || !prof) {
      window.localStorage.removeItem(CACHED_PROFILE_KEY);
      return;
    }
    const payload: CachedProfileSnapshot = {
      uid,
      profile: {
        ...prof,
        createdAt: null,
        updatedAt: null,
      },
      isAdmin: adminFlag,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(CACHED_PROFILE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function clearCachedProfileSnapshot(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CACHED_PROFILE_KEY);
  } catch {
    // Ignore storage errors
  }
}

const DEFAULT_PLATFORM: PlatformSettings = {
  maxUploadSizeMB: 25,
  allowNewRegistrations: true,
  maintenanceNotice: '',
  featuredHashtags: ['hostellife', 'latenightstudy', 'rooftop', 'campusfilm', 'coffeehour'],
  updatedBy: 'system',
  updatedAt: null,
};

function isUserVerified(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified || user.phoneNumber);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateSettings, setPrivateSettings] = useState<UserPrivateSettings | null>(null);
  const [notificationPreferences, setNotificationPreferences] =
    useState<NotificationPreferences | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [connectionOk, setConnectionOk] = useState(true);

  // Shared real-time notification state (single Firestore listener per session)
  const [realtimeNotifications, setRealtimeNotifications] = useState<NotificationItem[]>([]);
  const [olderNotifications, setOlderNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLastDoc, setNotificationsLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMoreNotifications, setHasMoreNotifications] = useState(false);
  const [loadingMoreNotifications, setLoadingMoreNotifications] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);

  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [unreadMessages, setUnreadMessages] = useState(0);

  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const toastedNotifIdsRef = useRef<Set<string>>(new Set());
  const notifInitializedRef = useRef(false);
  const prevUnreadMsgsRef = useRef<number | null>(null);
  const prefsRef = useRef<NotificationPreferences | null>(null);
  prefsRef.current = notificationPreferences;
  const activeUid = firebaseUser?.uid || null;
  const hasProfile = Boolean(profile);

  const [pendingDraft, setPendingDraft] = useState<PendingOnboardingDraft | null>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved ? (JSON.parse(saved) as PendingOnboardingDraft) : null;
    } catch {
      return null;
    }
  });

  const refreshPlatformSettings = useCallback(async () => {
    const settings = await fetchPlatformSettings();
    setPlatformSettings(settings);
  }, []);

  const loadUserRecords = useCallback(async (user: User) => {
    const verified = isUserVerified(user);
    const [prof, adminFlag] = await Promise.all([
      getUserProfile(user.uid),
      checkIsAdmin(user.uid, user.email, user.emailVerified),
    ]);
    if (auth.currentUser?.uid !== user.uid) return prof;

    setProfile(prof);
    setIsAdmin(adminFlag);
    writeCachedProfileSnapshot(user.uid, prof, adminFlag);

    // Hydrate secondary settings and preferences without blocking initial render
    void Promise.all([
      getUserPrivateSettings(user.uid).catch(() => null),
      verified
        ? getOrInitNotificationPreferences(user.uid).catch(() =>
            getDefaultNotificationPreferences(user.uid)
          )
        : Promise.resolve(getDefaultNotificationPreferences(user.uid)),
    ]).then(async ([privInitial, notifPrefs]) => {
      if (auth.currentUser?.uid !== user.uid) return;
      let priv = privInitial;
      if (prof && !priv && verified) {
        try {
          priv = await ensureUserPrivateSettings(user.uid, user.email || '');
        } catch {
          priv = null;
        }
      }
      if (auth.currentUser?.uid !== user.uid) return;
      if (prof) {
        setPrivateSettings(priv);
        setNotificationPreferences(notifPrefs);
      } else {
        if (priv) setPrivateSettings(priv);
        setNotificationPreferences((prev) => prev ?? notifPrefs);
      }
    });

    return prof;
  }, []);

  useEffect(() => {
    testFirestoreConnection().then(setConnectionOk);
    refreshPlatformSettings();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        // Paint cached profile immediately when uid matches for instant startup feel
        const cached = readCachedProfileSnapshot(user.uid);
        if (cached) {
          setProfile(cached.profile);
          setIsAdmin(cached.isAdmin);
          setAuthReady(true);
        }

        try {
          const loadedProfile = await loadUserRecords(user);
          if (!loadedProfile && isUserVerified(user)) {
            const rawDraft = localStorage.getItem(DRAFT_KEY);
            if (rawDraft) {
              try {
                const draft = JSON.parse(rawDraft) as PendingOnboardingDraft;
                const created = await createUserProfileAndSettings({
                  uid: user.uid,
                  email: user.email || '',
                  fullName: draft.fullName,
                  username: draft.username,
                  hostel: draft.hostel,
                  avatarUrl: draft.avatarUrl,
                  coverUrl: draft.coverUrl,
                });
                setProfile(created.profile);
                setPrivateSettings(created.settings);
                writeCachedProfileSnapshot(user.uid, created.profile, false);
                const prefs = await getOrInitNotificationPreferences(user.uid);
                setNotificationPreferences(prefs);
                localStorage.removeItem(DRAFT_KEY);
                setPendingDraft(null);
              } catch {
                // Keep onboarding form open if username conflicted
              }
            }
          }
        } catch {
          // Keep cached shell intact if temporarily offline while refreshing
          if (!cached) {
            setProfile(null);
            setPrivateSettings(null);
            setNotificationPreferences(null);
          }
        }
      } else {
        clearCachedProfileSnapshot();
        setProfile(null);
        setPrivateSettings(null);
        setNotificationPreferences(null);
        setIsAdmin(false);
        setRealtimeNotifications([]);
        setOlderNotifications([]);
        setFriendRequests([]);
        setFollowingIds(new Set());
        setUnreadMessages(0);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, [loadUserRecords, refreshPlatformSettings]);

  // Real-time shared notification, friend request, and unread message listeners
  useEffect(() => {
    if (!authReady || !activeUid || !hasProfile) {
      seenNotifIdsRef.current.clear();
      toastedNotifIdsRef.current.clear();
      notifInitializedRef.current = false;
      prevUnreadMsgsRef.current = null;
      setRealtimeNotifications([]);
      setOlderNotifications([]);
      setFriendRequests([]);
      setFollowingIds(new Set());
      setNotificationsLoading(false);
      setNotificationsError(null);
      return;
    }

    seenNotifIdsRef.current.clear();
    toastedNotifIdsRef.current.clear();
    notifInitializedRef.current = false;
    prevUnreadMsgsRef.current = null;
    setNotificationsLoading(true);
    setNotificationsError(null);

    const PAGE_SIZE = 25;
    const unsubNotifs = subscribeNotificationsFeed(
      activeUid,
      PAGE_SIZE,
      (items, lastDoc, isOrdered) => {
        setRealtimeNotifications(items);
        setNotificationsLastDoc(lastDoc);
        setHasMoreNotifications(isOrdered !== false && items.length >= PAGE_SIZE);
        setNotificationsLoading(false);
        setNotificationsError(null);

        if (!notifInitializedRef.current) {
          items.forEach((n) => seenNotifIdsRef.current.add(n.id));
          notifInitializedRef.current = true;
          return;
        }

        const newUnread = items.filter(
          (n) =>
            !n.isRead &&
            !seenNotifIdsRef.current.has(n.id) &&
            isNotificationEnabledForPreferences(n.type, prefsRef.current)
        );
        items.forEach((n) => seenNotifIdsRef.current.add(n.id));

        if (newUnread.length > 0) {
          playSound('notification');
          const toToast = newUnread.filter((n) => !toastedNotifIdsRef.current.has(n.id));
          newUnread.forEach((n) => toastedNotifIdsRef.current.add(n.id));
          if (toastedNotifIdsRef.current.size > 500) {
            toastedNotifIdsRef.current.clear();
            newUnread.forEach((n) => toastedNotifIdsRef.current.add(n.id));
          }
          if (toToast.length > 0) {
            const newest = toToast[0];
            const canonical = normalizeNotificationType(newest.type);
            const title =
              canonical === 'IMPORTANT_APP_ANNOUNCEMENT'
                ? newest.title || 'Hostel Friend'
                : newest.actorName || newest.title || 'Hostel Friend';
            const rawBody = newest.body || newest.message || '';
            const description =
              toToast.length > 1
                ? `${rawBody || 'New notification'} (+${toToast.length - 1} more)`
                : rawBody;
            showToast({
              type: 'info',
              title,
              description: description || undefined,
            });
          }
        }
      },
      (err) => {
        setNotificationsLoading(false);
        setNotificationsError(
          formatUserFriendlyError(err, 'Unable to load notifications right now.')
        );
      }
    );

    const unsubFriendRequests = subscribeAllFriendRequests(activeUid, (requests) => {
      setFriendRequests(requests);
    });

    const unsubFollowing = subscribeFollowingIds(activeUid, (ids) => {
      setFollowingIds(new Set(ids));
    });

    const unsubConvs = subscribeConversations(activeUid, (convs) => {
      const totalUnread = convs.reduce((acc, c) => {
        const isA = c.participantAId === activeUid;
        return acc + (isA ? c.unreadByA : c.unreadByB);
      }, 0);
      setUnreadMessages(totalUnread);

      if (prevUnreadMsgsRef.current !== null && totalUnread > prevUnreadMsgsRef.current) {
        playSound('message');
      }
      prevUnreadMsgsRef.current = totalUnread;
    });

    return () => {
      unsubNotifs();
      unsubFriendRequests();
      unsubFollowing();
      unsubConvs();
    };
  }, [authReady, activeUid, hasProfile, notifRefreshTick, showToast]);

  // Register device FCM token & listen for foreground push payloads
  useEffect(() => {
    if (!authReady || !activeUid || !hasProfile) return;

    const syncTokenIfReady = async () => {
      const permission = await getNotificationPermissionState();
      if (permission === 'granted' && prefsRef.current?.pushEnabled === true) {
        void registerFcmTokenForUser(activeUid, false);
      }
    };

    void syncTokenIfReady();

    const onControllerChange = () => {
      void syncTokenIfReady();
    };
    const swContainer =
      !isNativePlatform() && typeof navigator !== 'undefined'
        ? navigator.serviceWorker
        : undefined;
    swContainer?.addEventListener?.('controllerchange', onControllerChange);

    let unsubFcm = () => {};
    let active = true;

    void subscribeForegroundPushMessages(
      (payload) => {
        if (!active) return;
        const notifId = payload.data?.notificationId;
        if (notifId) {
          if (toastedNotifIdsRef.current.has(notifId)) return;
          toastedNotifIdsRef.current.add(notifId);
        }
        const notifType = payload.data?.type;
        if (
          notifType &&
          !isNotificationEnabledForPreferences(
            notifType as NotificationItem['type'],
            prefsRef.current
          )
        ) {
          return;
        }
        const title = payload.notification?.title || payload.data?.title || 'Hostel Friend';
        const description = payload.notification?.body || payload.data?.body || '';
        showToast({
          type: 'info',
          title,
          description: description || undefined,
        });
      },
      activeUid
    ).then((unsub) => {
      if (active) {
        unsubFcm = unsub;
      } else {
        unsub();
      }
    });

    return () => {
      active = false;
      swContainer?.removeEventListener?.('controllerchange', onControllerChange);
      unsubFcm();
    };
  }, [authReady, activeUid, hasProfile, notificationPreferences?.pushEnabled, showToast]);

  const notifications = useMemo(() => {
    const mergedMap = new Map<string, NotificationItem>();
    for (const item of realtimeNotifications) {
      mergedMap.set(item.id, item);
    }
    for (const item of olderNotifications) {
      if (!mergedMap.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
    return Array.from(mergedMap.values()).sort(
      (a, b) => getTimestampMillisDesc(b.createdAt) - getTimestampMillisDesc(a.createdAt)
    );
  }, [realtimeNotifications, olderNotifications]);

  const incomingFriendRequests = useMemo(() => {
    if (!activeUid) return [];
    return friendRequests.filter((r) => r.recipientId === activeUid && r.status === 'pending');
  }, [friendRequests, activeUid]);

  const unreadNotifications = useMemo(() => {
    return notifications.filter(
      (n) => !n.isRead && isNotificationEnabledForPreferences(n.type, notificationPreferences)
    ).length;
  }, [notifications, notificationPreferences]);

  const loadMoreNotifications = useCallback(async () => {
    if (!activeUid || !notificationsLastDoc || loadingMoreNotifications) return;
    setLoadingMoreNotifications(true);
    try {
      const page = await fetchNotificationsPage(activeUid, notificationsLastDoc, 40);
      setOlderNotifications((prev) => [...prev, ...page.items]);
      setNotificationsLastDoc(page.lastDoc);
      setHasMoreNotifications(page.hasMore);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not load earlier notifications',
        description: formatUserFriendlyError(err),
      });
    } finally {
      setLoadingMoreNotifications(false);
    }
  }, [activeUid, notificationsLastDoc, loadingMoreNotifications, showToast]);

  const refreshNotifications = useCallback(() => {
    setOlderNotifications([]);
    setNotifRefreshTick((t) => t + 1);
  }, []);

  const enablePushNotifications = useCallback(async () => {
    if (!firebaseUser) return { ok: false, reason: 'Please sign in first.' };
    const result = await registerFcmTokenForUser(firebaseUser.uid, true);
    if (result.ok) {
      try {
        const updated = await updateNotificationPreferences(firebaseUser.uid, {
          pushEnabled: true,
        });
        setNotificationPreferences(updated);
      } catch {
        setNotificationPreferences((prev) =>
          prev ? { ...prev, pushEnabled: true } : prev
        );
      }
    }
    return result;
  }, [firebaseUser]);

  const acquireNativeGoogleIdToken = async (): Promise<string> => {
    const attemptSignIn = async (useCredentialManager: boolean) =>
      FirebaseAuthentication.signInWithGoogle({
        skipNativeAuth: true,
        useCredentialManager,
      });

    const diagnostics: NativeGoogleAuthAttemptDiagnostic[] = [];
    let nativeResult;
    let activeStage: 'credential-manager' | 'legacy-google-signin' = 'credential-manager';

    const credentialManagerStartedAt = Date.now();
    try {
      nativeResult = await attemptSignIn(true);
    } catch (err) {
      const elapsedMs = Date.now() - credentialManagerStartedAt;
      const cmDetails = extractAuthErrorDetails(err);
      diagnostics.push({
        stage: 'credential-manager',
        elapsedMs,
        code: cmDetails.code,
        message: cmDetails.message,
      });
      console.warn(
        '[HostelFriend][GoogleAuth] Credential Manager failed:',
        JSON.stringify({ stage: 'credential-manager', elapsedMs, ...cmDetails })
      );

      if (shouldFallbackToLegacyGoogleSignIn(err, elapsedMs)) {
        // Wait briefly for the dismissed Credential Manager sheet to return focus to MainActivity.
        await new Promise((resolve) => setTimeout(resolve, 150));
        activeStage = 'legacy-google-signin';
        const legacyStartedAt = Date.now();
        try {
          nativeResult = await attemptSignIn(false);
        } catch (legacyErr) {
          const legacyElapsedMs = Date.now() - legacyStartedAt;
          const legacyDetails = extractAuthErrorDetails(legacyErr);
          diagnostics.push({
            stage: 'legacy-google-signin',
            elapsedMs: legacyElapsedMs,
            code: legacyDetails.code,
            message: legacyDetails.message,
          });
          console.error(
            '[HostelFriend][GoogleAuth] Legacy GoogleSignInClient fallback failed:',
            JSON.stringify({ diagnostics })
          );
          throw new GoogleAuthDiagnosticError(
            legacyDetails.message || cmDetails.message || 'Native Google sign-in failed.',
            legacyDetails.code || cmDetails.code || undefined,
            diagnostics
          );
        }
      } else {
        throw new GoogleAuthDiagnosticError(
          cmDetails.message || 'Native Google sign-in failed.',
          cmDetails.code || undefined,
          diagnostics
        );
      }
    }

    const idToken = nativeResult?.credential?.idToken;
    if (!idToken) {
      const missingTokenMsg =
        'Google sign-in did not return an ID token. Verify default_web_client_id in google-services.json and SHA fingerprints in Firebase Console.';
      diagnostics.push({
        stage: activeStage,
        code: 'missing-id-token',
        message: missingTokenMsg,
      });
      console.error('[HostelFriend][GoogleAuth] Missing ID token:', JSON.stringify({ diagnostics }));
      throw new GoogleAuthDiagnosticError(missingTokenMsg, 'missing-id-token', diagnostics);
    }
    return idToken;
  };

  const signInWithGoogle = async () => {
    if (isNativePlatform()) {
      const idToken = await acquireNativeGoogleIdToken();
      try {
        const credential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, credential);
        await result.user.getIdToken(true);
        await loadUserRecords(result.user);
        return;
      } catch (err) {
        const details = extractAuthErrorDetails(err);
        const diagnostics: NativeGoogleAuthAttemptDiagnostic[] = [
          {
            stage: 'firebase-credential',
            code: details.code,
            message: details.message,
          },
        ];
        console.error(
          '[HostelFriend][GoogleAuth] Firebase signInWithCredential failed:',
          JSON.stringify({ stage: 'firebase-credential', ...details })
        );
        throw new GoogleAuthDiagnosticError(
          details.message || 'Firebase Google credential sign-in failed.',
          details.code || undefined,
          diagnostics
        );
      }
    }
    const result = await signInWithPopup(auth, googleProvider);
    await result.user.getIdToken(true);
    await loadUserRecords(result.user);
  };

  const linkGoogleAccount = async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    if (isNativePlatform()) {
      const idToken = await acquireNativeGoogleIdToken();
      try {
        const credential = GoogleAuthProvider.credential(idToken);
        const result = await linkWithCredential(auth.currentUser, credential);
        await result.user.getIdToken(true);
        setFirebaseUser({ ...result.user } as User);
        await loadUserRecords(result.user);
        return;
      } catch (err) {
        const details = extractAuthErrorDetails(err);
        const diagnostics: NativeGoogleAuthAttemptDiagnostic[] = [
          {
            stage: 'firebase-credential',
            code: details.code,
            message: details.message,
          },
        ];
        console.error(
          '[HostelFriend][GoogleAuth] Firebase linkWithCredential failed:',
          JSON.stringify({ stage: 'firebase-credential', ...details })
        );
        throw new GoogleAuthDiagnosticError(
          details.message || 'Firebase Google account linking failed.',
          details.code || undefined,
          diagnostics
        );
      }
    }
    const result = await linkWithPopup(auth.currentUser, googleProvider);
    await result.user.getIdToken(true);
    setFirebaseUser({ ...result.user } as User);
    await loadUserRecords(result.user);
  };

  const signUpWithEmail = async (params: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    hostel?: string;
    avatarUrl?: string;
    coverUrl?: string;
  }) => {
    if (!platformSettings.allowNewRegistrations) {
      throw new Error('New member registrations are temporarily paused by administrators.');
    }
    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    await updateProfile(cred.user, {
      displayName: params.fullName.trim(),
      photoURL: params.avatarUrl || undefined,
    });
    const draft: PendingOnboardingDraft = {
      fullName: params.fullName.trim(),
      username: params.username.trim(),
      hostel: (params.hostel || '').trim(),
      avatarUrl: params.avatarUrl || '',
      coverUrl: params.coverUrl || '',
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    setPendingDraft(draft);
    await sendEmailVerification(cred.user);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await loadUserRecords(cred.user);
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No active session found.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    const updatedUser = auth.currentUser;
    setFirebaseUser({ ...updatedUser } as User);
    if (updatedUser.emailVerified) {
      const existing = await loadUserRecords(updatedUser);
      if (!existing && pendingDraft) {
        const created = await createUserProfileAndSettings({
          uid: updatedUser.uid,
          email: updatedUser.email || '',
          fullName: pendingDraft.fullName,
          username: pendingDraft.username,
          hostel: pendingDraft.hostel,
          avatarUrl: pendingDraft.avatarUrl,
          coverUrl: pendingDraft.coverUrl,
        });
        setProfile(created.profile);
        setPrivateSettings(created.settings);
        const prefs = await getOrInitNotificationPreferences(updatedUser.uid);
        setNotificationPreferences(prefs);
        localStorage.removeItem(DRAFT_KEY);
        setPendingDraft(null);
      }
      return true;
    }
    return false;
  };

  const completeOnboarding = async (params: {
    fullName: string;
    username: string;
    hostel?: string;
    avatarUrl?: string;
    coverUrl?: string;
  }) => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    if (!platformSettings.allowNewRegistrations) {
      throw new Error('New member registrations are temporarily paused by administrators.');
    }
    const created = await createUserProfileAndSettings({
      uid: auth.currentUser.uid,
      email: auth.currentUser.email || '',
      fullName: params.fullName,
      username: params.username,
      hostel: params.hostel,
      avatarUrl: params.avatarUrl || auth.currentUser.photoURL || '',
      coverUrl: params.coverUrl || '',
    });
    setProfile(created.profile);
    setPrivateSettings(created.settings);
    const prefs = await getOrInitNotificationPreferences(auth.currentUser.uid);
    setNotificationPreferences(prefs);
    localStorage.removeItem(DRAFT_KEY);
    setPendingDraft(null);
  };

  const refreshUserState = async () => {
    if (!auth.currentUser) return;
    await loadUserRecords(auth.currentUser);
  };

  const logout = async () => {
    const uid = auth.currentUser?.uid || profile?.uid || '';
    if (uid) {
      await unregisterCurrentFcmToken(uid);
    }
    localStorage.removeItem(DRAFT_KEY);
    clearCachedProfileSnapshot();
    setPendingDraft(null);
    setRealtimeNotifications([]);
    setOlderNotifications([]);
    setFriendRequests([]);
    setFollowingIds(new Set());
    if (isNativePlatform()) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
    await signOut(auth);
  };

  const needsVerification = Boolean(firebaseUser && !isUserVerified(firebaseUser));
  const needsOnboarding = Boolean(firebaseUser && isUserVerified(firebaseUser) && !profile);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateSettings,
        notificationPreferences,
        platformSettings,
        isAdmin,
        authReady,
        connectionOk,
        needsOnboarding,
        needsVerification,
        notifications,
        notificationsLoading,
        notificationsError,
        hasMoreNotifications,
        loadingMoreNotifications,
        friendRequests,
        incomingFriendRequests,
        followingIds,
        unreadNotifications,
        unreadMessages,
        pendingDraft,
        loadMoreNotifications,
        refreshNotifications,
        setNotificationPreferences,
        enablePushNotifications,
        signInWithGoogle,
        linkGoogleAccount,
        signUpWithEmail,
        loginWithEmail,
        sendResetEmail,
        resendVerificationEmail,
        refreshVerificationStatus,
        completeOnboarding,
        refreshUserState,
        refreshPlatformSettings,
        setProfile,
        setPrivateSettings,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
