import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from '../lib/firestoreError';
import { StoryItem, StoryLike, UserProfile } from '../types';
import { sanitizeUsername } from '../utils/formatters';

const MAX_STORY_MEDIA_URL_LENGTH = 500_000;
const LOCAL_STORY_LIKES_KEY = 'hf_story_likes_local_v1';
let storyLikesBlockedByRules = false;
let loggedStoryLikeFallbackNotice = false;

function readAllLocalStoryLikes(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORY_LIKES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, string[]>;
  } catch {
    return {};
  }
}

export function getLocalLikedStoryIds(uid?: string | null): Set<string> {
  if (!uid) return new Set();
  const map = readAllLocalStoryLikes();
  const list = map[uid];
  return new Set(Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []);
}

function setLocalStoryLike(uid: string, storyId: string, liked: boolean): void {
  if (typeof window === 'undefined' || !uid || !storyId) return;
  try {
    const map = readAllLocalStoryLikes();
    const current = new Set(Array.isArray(map[uid]) ? map[uid] : []);
    if (liked) {
      current.add(storyId);
    } else {
      current.delete(storyId);
    }
    // Keep cache compact (latest 200 liked stories per user)
    map[uid] = Array.from(current).slice(-200);
    window.localStorage.setItem(LOCAL_STORY_LIKES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function noteStoryLikeFallbackOnce(): void {
  storyLikesBlockedByRules = true;
  if (!loggedStoryLikeFallbackNotice) {
    loggedStoryLikeFallbackNotice = true;
    console.warn(
      '[HostelFriend] Story likes are using device-local fallback until updated Firestore rules are published.'
    );
  }
}

function getPendingSafeMillis(ts?: { toMillis?: () => number } | null): number {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Number.MAX_SAFE_INTEGER;
}

function sanitizeStoryAuthor(author: UserProfile): {
  authorUsername: string;
  authorName: string;
  authorAvatarUrl: string;
} {
  const cleanedUsername = sanitizeUsername(author.username || author.fullName || 'member');
  const authorUsername = cleanedUsername.length >= 3 ? cleanedUsername : 'member';
  const authorName = (author.fullName || '').trim().slice(0, 64) || authorUsername;
  const authorAvatarUrl = (author.avatarUrl || '').slice(0, 32768);
  return { authorUsername, authorName, authorAvatarUrl };
}

export async function createStory(params: {
  author: UserProfile;
  mediaUrl: string;
  mediaType?: 'image';
  caption?: string;
}): Promise<StoryItem> {
  if (params.mediaType && params.mediaType !== 'image') {
    throw new Error('Video uploads are currently disabled. Please select a photo instead.');
  }

  const trimmedUrl = (params.mediaUrl || '').trim();
  if (!trimmedUrl) {
    throw new Error('Please choose a photo before sharing your story.');
  }
  if (trimmedUrl.length > MAX_STORY_MEDIA_URL_LENGTH) {
    throw new Error(
      'This photo is too large to save after compression. Please choose a smaller image.'
    );
  }

  const storyRef = doc(collection(db, 'stories'));
  const expiresAtDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const expiresAt = Timestamp.fromDate(expiresAtDate);
  const { authorUsername, authorName, authorAvatarUrl } = sanitizeStoryAuthor(params.author);

  const legacyPayload = {
    id: storyRef.id,
    authorId: params.author.uid,
    authorUsername,
    authorName,
    authorAvatarUrl,
    mediaUrl: trimmedUrl,
    mediaType: 'image' as const,
    caption: (params.caption || '').trim().slice(0, 280),
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
    expiresAt,
  };

  const fullPayload = {
    ...legacyPayload,
    likesCount: 0,
  };

  try {
    await setDoc(storyRef, fullPayload);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      // Retry with the exact 11-field legacy schema when live Firestore rules do not allow likesCount yet
      try {
        await setDoc(storyRef, legacyPayload);
      } catch (legacyError) {
        handleFirestoreError(legacyError, OperationType.WRITE, `stories/${storyRef.id}`);
      }
    } else {
      handleFirestoreError(error, OperationType.WRITE, `stories/${storyRef.id}`);
    }
  }

  return {
    ...fullPayload,
    createdAt: Timestamp.now(),
  };
}

export async function fetchActiveStories(maxCount = 50): Promise<StoryItem[]> {
  try {
    const q = query(
      collection(db, 'stories'),
      orderBy('createdAt', 'desc'),
      limit(Math.min(50, Math.max(1, maxCount)))
    );
    const snap = await getDocs(q);
    const nowMs = Date.now();
    return snap.docs
      .map((d) => ({ ...(d.data() as StoryItem), id: d.id }))
      .filter((story) => !story.expiresAt || story.expiresAt.toMillis() > nowMs)
      .sort((a, b) => getPendingSafeMillis(b.createdAt) - getPendingSafeMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stories');
  }
}

export function subscribeActiveStories(
  maxCount: number,
  callback: (stories: StoryItem[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'stories'),
    orderBy('createdAt', 'desc'),
    limit(Math.min(50, Math.max(1, maxCount)))
  );
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const items = snap.docs
        .map((d) => ({ ...(d.data() as StoryItem), id: d.id }))
        .filter((story) => !story.expiresAt || story.expiresAt.toMillis() > nowMs)
        .sort((a, b) => getPendingSafeMillis(b.createdAt) - getPendingSafeMillis(a.createdAt));
      callback(items);
    },
    (error) => {
      if (!isPermissionDeniedError(error)) {
        console.warn('Stories listener error:', error);
      }
    }
  );
}

export function subscribeUserLikedStoryIds(
  uid: string,
  callback: (likedIds: Set<string>) => void
): Unsubscribe {
  const localIds = getLocalLikedStoryIds(uid);
  if (storyLikesBlockedByRules) {
    callback(localIds);
    return () => {};
  }

  const q = query(collection(db, 'storyLikes'), where('userId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const merged = getLocalLikedStoryIds(uid);
      snap.docs.forEach((d) => {
        const sid = d.data().storyId;
        if (typeof sid === 'string' && sid) merged.add(sid);
      });
      callback(merged);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        noteStoryLikeFallbackOnce();
      } else {
        console.warn('Story likes listener error:', error);
      }
      callback(getLocalLikedStoryIds(uid));
    }
  );
}

export async function toggleLikeStory(
  story: StoryItem,
  actor: UserProfile,
  currentlyLiked: boolean
): Promise<void> {
  if (!story.id) {
    throw new Error('This story is no longer available.');
  }
  const nextLiked = !currentlyLiked;
  const likeId = `${story.id}_${actor.uid}`;

  // Save on this device immediately when live rules don't permit storyLikes writes yet
  if (storyLikesBlockedByRules) {
    setLocalStoryLike(actor.uid, story.id, nextLiked);
    return;
  }

  const likeRef = doc(db, 'storyLikes', likeId);
  const storyRef = doc(db, 'stories', story.id);
  const { authorUsername, authorName, authorAvatarUrl } = sanitizeStoryAuthor(actor);

  try {
    await runTransaction(db, async (tx) => {
      const [storySnap, likeSnap] = await Promise.all([tx.get(storyRef), tx.get(likeRef)]);
      if (!storySnap.exists()) {
        throw new Error('This story is no longer available.');
      }

      const storyData = storySnap.data() as Partial<StoryItem>;
      const existingLikes =
        typeof storyData.likesCount === 'number' && Number.isFinite(storyData.likesCount)
          ? Math.max(0, Math.floor(storyData.likesCount))
          : 0;
      const storyAuthorId =
        typeof storyData.authorId === 'string' && storyData.authorId.trim()
          ? storyData.authorId.trim()
          : story.authorId;

      if (currentlyLiked) {
        if (!likeSnap.exists()) return;
        tx.delete(likeRef);
        tx.update(storyRef, {
          likesCount: existingLikes >= 1 ? existingLikes - 1 : 0,
        });
      } else {
        if (likeSnap.exists()) return;
        tx.set(likeRef, {
          id: likeId,
          storyId: story.id,
          storyAuthorId,
          userId: actor.uid,
          userUsername: authorUsername,
          userName: authorName,
          userAvatarUrl: authorAvatarUrl,
          createdAt: serverTimestamp(),
        });
        tx.update(storyRef, {
          likesCount: existingLikes + 1,
        });
      }
    });
    // Keep device cache in sync so hearts never flicker back
    setLocalStoryLike(actor.uid, story.id, nextLiked);
  } catch (error) {
    if (error instanceof Error && error.message === 'This story is no longer available.') {
      throw error;
    }
    if (isPermissionDeniedError(error)) {
      noteStoryLikeFallbackOnce();
      setLocalStoryLike(actor.uid, story.id, nextLiked);
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, `storyLikes/${likeId}`);
  }
}

export async function fetchStoryLikers(
  storyId: string,
  storyAuthorId: string
): Promise<StoryLike[]> {
  if (storyLikesBlockedByRules) return [];
  try {
    const q = query(
      collection(db, 'storyLikes'),
      where('storyAuthorId', '==', storyAuthorId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as StoryLike), id: d.id }))
      .filter((item) => item.storyId === storyId)
      .sort((a, b) => getPendingSafeMillis(b.createdAt) - getPendingSafeMillis(a.createdAt));
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      noteStoryLikeFallbackOnce();
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'storyLikes');
  }
}

export async function deleteStory(storyId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}
