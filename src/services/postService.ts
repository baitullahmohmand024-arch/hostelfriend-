import {
  collection,
  deleteDoc,
  doc,
  DocumentSnapshot,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from '../lib/firestoreError';
import {
  AspectRatioType,
  CommentItem,
  MediaType,
  Post,
  PostReaction,
  ReactionCounts,
  ReactionType,
  UserProfile,
} from '../types';
import {
  computeNextReactionState,
  formatReactionNotificationAction,
  normalizePostReactionCounts,
  normalizeReactionType,
} from '../utils/reactions';
import { sanitizeUsername } from '../utils/formatters';
import { createAppNotification } from './notificationService';
import { isLegacyVoteCommentText } from './pollService';

const REACTION_KEYS: ReadonlyArray<ReactionType> = ['like', 'love', 'haha', 'wow', 'sad', 'care'];
const LOCAL_POST_REACTIONS_KEY = 'hf_post_reactions_local_v1';
let reactionsBlockedByLegacyRules = false;
let loggedReactionFallbackNotice = false;

function readAllLocalPostReactions(): Record<string, Record<string, ReactionType>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_POST_REACTIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, Record<string, ReactionType>>;
  } catch {
    return {};
  }
}

function getLocalPostReactionsMap(uid?: string | null): Map<string, ReactionType> {
  const result = new Map<string, ReactionType>();
  if (!uid) return result;
  const all = readAllLocalPostReactions();
  const userMap = all[uid];
  if (!userMap || typeof userMap !== 'object' || Array.isArray(userMap)) return result;
  Object.entries(userMap).forEach(([postId, rawType]) => {
    if (postId && typeof rawType === 'string' && REACTION_KEYS.includes(rawType as ReactionType)) {
      result.set(postId, rawType as ReactionType);
    }
  });
  return result;
}

function setLocalPostReaction(uid: string, postId: string, reaction: ReactionType | null): void {
  if (typeof window === 'undefined' || !uid || !postId) return;
  try {
    const all = readAllLocalPostReactions();
    const userMap: Record<string, ReactionType> =
      all[uid] && typeof all[uid] === 'object' && !Array.isArray(all[uid]) ? { ...all[uid] } : {};
    if (reaction) {
      userMap[postId] = reaction;
    } else {
      delete userMap[postId];
    }
    // Cap stored entries per user to keep localStorage lightweight
    const entries = Object.entries(userMap);
    all[uid] =
      entries.length > 400 ? Object.fromEntries(entries.slice(entries.length - 400)) : userMap;
    window.localStorage.setItem(LOCAL_POST_REACTIONS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

function noteReactionLegacyFallbackOnce(): void {
  reactionsBlockedByLegacyRules = true;
  if (!loggedReactionFallbackNotice) {
    loggedReactionFallbackNotice = true;
    console.warn(
      '[HostelFriend] Using legacy-rules reaction fallback; all 6 reaction types are saved locally until updated Firestore rules are published.'
    );
  }
}

function sanitizePostAuthor(author: UserProfile): {
  authorUsername: string;
  authorName: string;
  authorAvatarUrl: string;
} {
  const cleaned = sanitizeUsername(author.username || '');
  const authorUsername = cleaned.length >= 3 ? cleaned : 'member';
  const authorName = (author.fullName || authorUsername).trim().slice(0, 64) || authorUsername;
  const authorAvatarUrl = (author.avatarUrl || '').slice(0, 32768);
  return { authorUsername, authorName, authorAvatarUrl };
}

function reconcileReactionCountsToTotal(
  counts: Partial<Record<ReactionType, number>>,
  targetTotal: number,
  preferredType: ReactionType = 'like'
): Record<ReactionType, number> {
  const safeTarget = Math.max(0, Math.floor(Number(targetTotal) || 0));
  const next: Record<ReactionType, number> = {
    like: Math.max(0, Math.floor(Number(counts.like) || 0)),
    love: Math.max(0, Math.floor(Number(counts.love) || 0)),
    haha: Math.max(0, Math.floor(Number(counts.haha) || 0)),
    wow: Math.max(0, Math.floor(Number(counts.wow) || 0)),
    sad: Math.max(0, Math.floor(Number(counts.sad) || 0)),
    care: Math.max(0, Math.floor(Number(counts.care) || 0)),
  };

  const sum = next.like + next.love + next.haha + next.wow + next.sad + next.care;
  if (sum < safeTarget) {
    next[preferredType] += safeTarget - sum;
  } else if (sum > safeTarget) {
    let excess = sum - safeTarget;
    for (const key of REACTION_KEYS) {
      if (key === preferredType || excess <= 0) continue;
      const take = Math.min(next[key], excess);
      next[key] -= take;
      excess -= take;
    }
    if (excess > 0) {
      next[preferredType] = Math.max(0, next[preferredType] - excess);
    }
  }

  return next;
}

export async function createPost(params: {
  author: UserProfile;
  mediaUrl: string;
  thumbnailUrl?: string;
  mediaType: MediaType;
  aspectRatio: AspectRatioType;
  caption: string;
  hashtags: string[];
}): Promise<string> {
  if (params.mediaType === 'video') {
    throw new Error('Video uploads are currently disabled. Please upload a photo instead.');
  }

  const trimmedMediaUrl = params.mediaType === 'text' ? '' : (params.mediaUrl || '').trim();
  if (params.mediaType === 'image') {
    if (!trimmedMediaUrl) {
      throw new Error('Photo upload did not produce a valid image URL. Please try again.');
    }
    if (trimmedMediaUrl.length > 500_000) {
      throw new Error('This photo is still too large to publish. Please try a smaller photo.');
    }
  }

  const safeAuthor = sanitizePostAuthor(params.author);
  const postRef = doc(collection(db, 'posts'));
  const batch = writeBatch(db);

  const basePostPayload = {
    id: postRef.id,
    authorId: params.author.uid,
    authorUsername: safeAuthor.authorUsername,
    authorName: safeAuthor.authorName,
    authorAvatarUrl: safeAuthor.authorAvatarUrl,
    mediaUrl: trimmedMediaUrl,
    ...(params.thumbnailUrl ? { thumbnailUrl: params.thumbnailUrl.slice(0, 100000) } : {}),
    mediaType: params.mediaType,
    aspectRatio: params.aspectRatio,
    caption: params.caption.trim().slice(0, 1000),
    hashtags: params.hashtags.slice(0, 10),
    visibility: 'public' as const,
    likesCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(postRef, {
    ...basePostPayload,
    reactionCounts: {
      like: 0,
      love: 0,
      haha: 0,
      wow: 0,
      sad: 0,
      care: 0,
    },
  });

  batch.update(doc(db, 'users', params.author.uid), {
    postsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      const legacyBatch = writeBatch(db);
      legacyBatch.set(postRef, basePostPayload);
      legacyBatch.update(doc(db, 'users', params.author.uid), {
        postsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      try {
        await legacyBatch.commit();
      } catch (legacyError) {
        handleFirestoreError(legacyError, OperationType.CREATE, `posts/${postRef.id}`);
      }
    } else {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postRef.id}`);
    }
  }

  // Send @mention notifications in the background so post publishing returns immediately
  const mentionMatches = Array.from(
    new Set((params.caption.match(/@([a-zA-Z0-9_]{3,24})/g) || []).map((m) => m.slice(1).toLowerCase()))
  ).slice(0, 5);

  if (mentionMatches.length > 0) {
    void Promise.all(
      mentionMatches
        .filter((handle) => handle !== params.author.usernameLower)
        .map(async (handle) => {
          try {
            const uq = query(collection(db, 'users'), where('usernameLower', '==', handle), limit(1));
            const uSnap = await getDocs(uq);
            if (!uSnap.empty) {
              const target = uSnap.docs[0].data() as UserProfile;
              await createAppNotification({
                recipientId: target.uid,
                actor: params.author,
                type: 'USER_MENTION',
                title: 'New Mention',
                body: `${params.author.fullName} mentioned you in a post.`,
                message: 'mentioned you in a post.',
                postId: postRef.id,
                relatedPostId: postRef.id,
              });
            }
          } catch {
            // Ignore non-critical mention notification failures
          }
        })
    );
  }

  return postRef.id;
}

export async function fetchPostById(postId: string): Promise<Post | null> {
  if (!postId) return null;
  try {
    const snap = await getDoc(doc(db, 'posts', postId));
    return snap.exists() ? (snap.data() as Post) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `posts/${postId}`);
  }
}

export async function deletePost(post: Post, isOwnerDelete: boolean): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', post.id));
  if (isOwnerDelete) {
    batch.update(doc(db, 'users', post.authorId), {
      postsCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
  }
}

export async function fetchPostsPage(
  lastSnapshot: DocumentSnapshot | null = null,
  pageSize = 12
): Promise<{ posts: Post[]; lastDoc: DocumentSnapshot | null; hasMore: boolean }> {
  try {
    const q = lastSnapshot
      ? query(collection(db, 'posts'), orderBy('createdAt', 'desc'), startAfter(lastSnapshot), limit(pageSize))
      : query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(pageSize));
    const snap = await getDocs(q);
    const posts = snap.docs.map((d) => d.data() as Post);
    const nextLast = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return {
      posts,
      lastDoc: nextLast,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchPostsByAuthor(authorId: string): Promise<Post[]> {
  try {
    const q = query(collection(db, 'posts'), where('authorId', '==', authorId), limit(50));
    const snap = await getDocs(q);
    const posts = snap.docs.map((d) => d.data() as Post);
    return posts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchVideoMoments(): Promise<Post[]> {
  try {
    const q = query(collection(db, 'posts'), where('mediaType', '==', 'video'), limit(40));
    const snap = await getDocs(q);
    const posts = snap.docs.map((d) => d.data() as Post);
    return posts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchVideoMomentsPage(options: {
  lastSnapshot?: DocumentSnapshot | null;
  pageSize?: number;
} = {}): Promise<{ videos: Post[]; lastDoc: DocumentSnapshot | null; hasMore: boolean }> {
  const pageSize = Math.min(20, Math.max(4, Math.round(options.pageSize ?? 8)));
  const batchLimit = 25;
  const maxScanBatches = 3;

  try {
    let cursor = options.lastSnapshot ?? null;
    const collected: Post[] = [];
    const seenIds = new Set<string>();
    let exhausted = false;

    for (let batch = 0; batch < maxScanBatches; batch++) {
      const q = cursor
        ? query(
            collection(db, 'posts'),
            orderBy('createdAt', 'desc'),
            startAfter(cursor),
            limit(batchLimit)
          )
        : query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(batchLimit));

      const snap = await getDocs(q);
      if (snap.empty) {
        exhausted = true;
        break;
      }

      cursor = snap.docs[snap.docs.length - 1];
      for (const docSnap of snap.docs) {
        const post = docSnap.data() as Post;
        if (post.mediaType === 'video' && !seenIds.has(post.id)) {
          seenIds.add(post.id);
          collected.push(post);
        }
      }

      if (snap.docs.length < batchLimit) {
        exhausted = true;
        break;
      }
      if (collected.length >= pageSize) {
        break;
      }
    }

    // If initial chronological scan found fewer than pageSize videos (e.g. many text/image posts),
    // supplement once via the single-field mediaType index so older clips still appear cleanly.
    if (!options.lastSnapshot && collected.length < pageSize) {
      const videoQuery = query(
        collection(db, 'posts'),
        where('mediaType', '==', 'video'),
        limit(24)
      );
      const videoSnap = await getDocs(videoQuery);
      for (const docSnap of videoSnap.docs) {
        const post = docSnap.data() as Post;
        if (!seenIds.has(post.id)) {
          seenIds.add(post.id);
          collected.push(post);
        }
      }
      collected.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
    }

    return {
      videos: collected,
      lastDoc: cursor,
      hasMore: !exhausted && cursor !== null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchPostsByMediaType(
  mediaType: 'image' | 'video',
  maxCount = 36
): Promise<Post[]> {
  const safeLimit = Math.min(100, Math.max(1, Math.round(maxCount)));
  try {
    const q = query(collection(db, 'posts'), where('mediaType', '==', mediaType), limit(safeLimit));
    const snap = await getDocs(q);
    const posts = snap.docs.map((d) => d.data() as Post);
    return posts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchPostsByHashtag(tag: string): Promise<Post[]> {
  const cleanTag = tag.replace(/^#/, '').toLowerCase();
  if (!cleanTag) return [];
  try {
    const q = query(collection(db, 'posts'), where('hashtags', 'array-contains', cleanTag), limit(40));
    const snap = await getDocs(q);
    const posts = snap.docs.map((d) => d.data() as Post);
    return posts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchTrendsSample(sampleSize = 100): Promise<Post[]> {
  const safeLimit = Math.min(100, Math.max(1, Math.round(sampleSize)));
  try {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(safeLimit));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Post);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function getUserPostReactions(uid: string): Promise<Map<string, ReactionType>> {
  try {
    const q = query(collection(db, 'likes'), where('userId', '==', uid), limit(500));
    const snap = await getDocs(q);
    const localReactions = getLocalPostReactionsMap(uid);
    const reactions = new Map<string, ReactionType>();
    snap.docs.forEach((docSnap) => {
      const data = docSnap.data() as { postId?: string; reactionType?: string };
      if (!data.postId) return;
      const hasServerType =
        typeof data.reactionType === 'string' &&
        REACTION_KEYS.includes(data.reactionType as ReactionType);
      const localChoice = localReactions.get(data.postId);
      // Prefer server reactionType when present; otherwise preserve user's locally chosen emoji
      if (hasServerType && !reactionsBlockedByLegacyRules) {
        reactions.set(data.postId, normalizeReactionType(data.reactionType));
      } else if (localChoice) {
        reactions.set(data.postId, localChoice);
      } else {
        reactions.set(data.postId, normalizeReactionType(data.reactionType));
      }
    });
    return reactions;
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return getLocalPostReactionsMap(uid);
    }
    handleFirestoreError(error, OperationType.LIST, 'likes');
  }
}

export async function getUserLikedPostIds(uid: string): Promise<Set<string>> {
  const reactions = await getUserPostReactions(uid);
  return new Set(reactions.keys());
}

export interface ReactToPostResult {
  previousReaction: ReactionType | null;
  nextReaction: ReactionType | null;
  nextLikesCount: number;
  nextReactionCounts: ReactionCounts;
}

export async function reactToPost(
  post: Post,
  actor: UserProfile,
  targetReaction: ReactionType | null
): Promise<ReactToPostResult> {
  const likeId = `${post.id}_${actor.uid}`;
  const likeRef = doc(db, 'likes', likeId);
  const postRef = doc(db, 'posts', post.id);
  const safeAuthor = sanitizePostAuthor(actor);
  const safeAvatar = safeAuthor.authorAvatarUrl;
  const safeUsername = safeAuthor.authorUsername;
  const safeName = safeAuthor.authorName;

  const runLegacyReactionTransaction = async (): Promise<ReactToPostResult> => {
    const localMap = getLocalPostReactionsMap(actor.uid);
    const localPrevious = localMap.get(post.id) || null;

    const legacyOutcome = await runTransaction(db, async (transaction) => {
      const [postSnap, likeSnap] = await Promise.all([
        transaction.get(postRef),
        transaction.get(likeRef),
      ]);

      if (!postSnap.exists()) {
        throw new Error('This post is no longer available.');
      }

      const livePost = postSnap.data() as Post;
      const existingLikes = Math.max(0, Math.floor(Number(livePost.likesCount) || 0));
      const serverData = likeSnap.exists()
        ? (likeSnap.data() as { reactionType?: string })
        : null;
      const serverHasType =
        serverData &&
        typeof serverData.reactionType === 'string' &&
        REACTION_KEYS.includes(serverData.reactionType as ReactionType);
      const previousReaction: ReactionType | null = likeSnap.exists()
        ? localPrevious || (serverHasType ? normalizeReactionType(serverData.reactionType) : 'like')
        : null;

      // Removing reaction
      if (targetReaction === null || targetReaction === previousReaction) {
        if (!likeSnap.exists()) {
          return {
            result: {
              previousReaction: null,
              nextReaction: null,
              nextLikesCount: existingLikes,
              nextReactionCounts: reconcileReactionCountsToTotal(
                normalizePostReactionCounts(livePost),
                existingLikes,
                'like'
              ),
            },
            notify: null as { recipientId: string; reactionType: ReactionType } | null,
          };
        }
        const nextLikes = existingLikes >= 1 ? existingLikes - 1 : 0;
        const computed = computeNextReactionState(livePost, previousReaction, null);
        transaction.delete(likeRef);
        transaction.update(postRef, {
          likesCount: nextLikes,
          updatedAt: serverTimestamp(),
        });
        return {
          result: {
            previousReaction,
            nextReaction: null,
            nextLikesCount: nextLikes,
            nextReactionCounts: reconcileReactionCountsToTotal(
              computed.nextReactionCounts,
              nextLikes,
              'like'
            ),
          },
          notify: null as { recipientId: string; reactionType: ReactionType } | null,
        };
      }

      const chosenReaction: ReactionType = REACTION_KEYS.includes(targetReaction)
        ? targetReaction
        : 'like';

      // Switching reaction on an already-reacted post (keep server count, update chosen emoji locally!)
      if (likeSnap.exists()) {
        const baseCounts = normalizePostReactionCounts({
          likesCount: existingLikes,
          reactionCounts: post.reactionCounts || livePost.reactionCounts,
        });
        if (previousReaction && baseCounts[previousReaction] > 0) {
          baseCounts[previousReaction] -= 1;
        }
        baseCounts[chosenReaction] = (baseCounts[chosenReaction] || 0) + 1;
        return {
          result: {
            previousReaction,
            nextReaction: chosenReaction,
            nextLikesCount: existingLikes,
            nextReactionCounts: reconcileReactionCountsToTotal(
              baseCounts,
              existingLikes,
              chosenReaction
            ),
          },
          notify: null as { recipientId: string; reactionType: ReactionType } | null,
        };
      }

      // Adding a new reaction (write real 4-field like doc + likesCount to Firestore, keep exact emoji locally!)
      const nextLikes = existingLikes + 1;
      const computed = computeNextReactionState(livePost, null, chosenReaction);
      transaction.set(likeRef, {
        id: likeId,
        postId: post.id,
        userId: actor.uid,
        createdAt: serverTimestamp(),
      });
      transaction.update(postRef, {
        likesCount: nextLikes,
        updatedAt: serverTimestamp(),
      });

      return {
        result: {
          previousReaction: null,
          nextReaction: chosenReaction,
          nextLikesCount: nextLikes,
          nextReactionCounts: reconcileReactionCountsToTotal(
            computed.nextReactionCounts,
            nextLikes,
            chosenReaction
          ),
        },
        notify:
          livePost.authorId !== actor.uid
            ? { recipientId: livePost.authorId, reactionType: chosenReaction }
            : null,
      };
    });

    // Save the user's exact reaction emoji locally so refreshes & switches never revert to 👍
    setLocalPostReaction(actor.uid, post.id, legacyOutcome.result.nextReaction);

    if (legacyOutcome.notify) {
      const { title, actionPhrase } = formatReactionNotificationAction(
        legacyOutcome.notify.reactionType
      );
      void createAppNotification({
        recipientId: legacyOutcome.notify.recipientId,
        actor,
        type: 'POST_LIKE',
        title,
        body: `${safeName} ${actionPhrase}`,
        message: actionPhrase,
        postId: post.id,
        relatedPostId: post.id,
        dedupeKey: `like:${actor.uid}:${post.id}`,
      }).catch((err) => {
        console.warn('Legacy reaction notification skipped:', err);
      });
    }

    return legacyOutcome.result;
  };

  if (reactionsBlockedByLegacyRules) {
    try {
      return await runLegacyReactionTransaction();
    } catch (legacyError) {
      handleFirestoreError(legacyError, OperationType.WRITE, `likes/${likeId}`);
    }
  }

  try {
    const outcome = await runTransaction(db, async (transaction) => {
      const [postSnap, likeSnap] = await Promise.all([
        transaction.get(postRef),
        transaction.get(likeRef),
      ]);

      if (!postSnap.exists()) {
        throw new Error('This post is no longer available.');
      }

      const livePost = postSnap.data() as Post;
      const existingLikes = Math.max(0, Math.floor(Number(livePost.likesCount) || 0));
      const previousReaction = likeSnap.exists()
        ? normalizeReactionType((likeSnap.data() as { reactionType?: string }).reactionType)
        : null;

      const computed = computeNextReactionState(livePost, previousReaction, targetReaction);

      if (previousReaction === computed.nextReaction) {
        return {
          result: {
            previousReaction,
            nextReaction: computed.nextReaction,
            nextLikesCount: existingLikes,
            nextReactionCounts: reconcileReactionCountsToTotal(
              normalizePostReactionCounts(livePost),
              existingLikes,
              previousReaction || 'like'
            ),
          },
          notify: null as { recipientId: string; reactionType: ReactionType } | null,
        };
      }

      if (computed.nextReaction === null && previousReaction !== null) {
        const nextLikesCount = existingLikes >= 1 ? existingLikes - 1 : 0;
        const nextReactionCounts = reconcileReactionCountsToTotal(
          computed.nextReactionCounts,
          nextLikesCount,
          'like'
        );
        transaction.delete(likeRef);
        transaction.update(postRef, {
          likesCount: nextLikesCount,
          reactionCounts: nextReactionCounts,
          updatedAt: serverTimestamp(),
        });
        return {
          result: {
            previousReaction,
            nextReaction: null,
            nextLikesCount,
            nextReactionCounts,
          },
          notify: null as { recipientId: string; reactionType: ReactionType } | null,
        };
      }

      if (previousReaction === null && computed.nextReaction !== null) {
        const nextLikesCount = existingLikes + 1;
        const nextReactionCounts = reconcileReactionCountsToTotal(
          computed.nextReactionCounts,
          nextLikesCount,
          computed.nextReaction
        );
        transaction.set(likeRef, {
          id: likeId,
          postId: post.id,
          userId: actor.uid,
          reactionType: computed.nextReaction,
          userUsername: safeUsername,
          userName: safeName,
          userAvatarUrl: safeAvatar,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transaction.update(postRef, {
          likesCount: nextLikesCount,
          reactionCounts: nextReactionCounts,
          updatedAt: serverTimestamp(),
        });

        return {
          result: {
            previousReaction: null,
            nextReaction: computed.nextReaction,
            nextLikesCount,
            nextReactionCounts,
          },
          notify:
            livePost.authorId !== actor.uid
              ? { recipientId: livePost.authorId, reactionType: computed.nextReaction }
              : null,
        };
      }

      const switchedReaction = computed.nextReaction as ReactionType;
      const nextLikesCount = existingLikes;
      const nextReactionCounts = reconcileReactionCountsToTotal(
        computed.nextReactionCounts,
        nextLikesCount,
        switchedReaction
      );
      transaction.update(likeRef, {
        reactionType: switchedReaction,
        userUsername: safeUsername,
        userName: safeName,
        userAvatarUrl: safeAvatar,
        updatedAt: serverTimestamp(),
      });
      transaction.update(postRef, {
        reactionCounts: nextReactionCounts,
        updatedAt: serverTimestamp(),
      });

      return {
        result: {
          previousReaction,
          nextReaction: switchedReaction,
          nextLikesCount,
          nextReactionCounts,
        },
        notify: null as { recipientId: string; reactionType: ReactionType } | null,
      };
    });

    setLocalPostReaction(actor.uid, post.id, outcome.result.nextReaction);

    if (outcome.notify) {
      const { title, actionPhrase } = formatReactionNotificationAction(outcome.notify.reactionType);
      void createAppNotification({
        recipientId: outcome.notify.recipientId,
        actor,
        type: 'POST_LIKE',
        title,
        body: `${safeName} ${actionPhrase}`,
        message: actionPhrase,
        postId: post.id,
        relatedPostId: post.id,
        dedupeKey: `like:${actor.uid}:${post.id}`,
      }).catch((err) => {
        console.warn('Reaction notification skipped:', err);
      });
    }

    return outcome.result;
  } catch (error) {
    if (!isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.WRITE, `likes/${likeId}`);
    }

    noteReactionLegacyFallbackOnce();

    try {
      return await runLegacyReactionTransaction();
    } catch (legacyError) {
      handleFirestoreError(legacyError, OperationType.WRITE, `likes/${likeId}`);
    }
  }
}

export async function toggleLikePost(
  post: Post,
  actor: UserProfile,
  currentlyLiked: boolean
): Promise<void> {
  await reactToPost(post, actor, currentlyLiked ? null : 'like');
}

export async function fetchPostReactions(
  postId: string,
  maxCount = 80
): Promise<PostReaction[]> {
  if (!postId) return [];
  const safeLimit = Math.min(100, Math.max(1, Math.round(maxCount)));
  try {
    const q = query(collection(db, 'likes'), where('postId', '==', postId), limit(safeLimit));
    const snap = await getDocs(q);
    const currentUid = auth.currentUser?.uid;
    const localReactions = getLocalPostReactionsMap(currentUid);
    const records: PostReaction[] = snap.docs.map((docSnap) => {
      const data = docSnap.data() as Partial<PostReaction>;
      const hasServerType =
        typeof data.reactionType === 'string' &&
        REACTION_KEYS.includes(data.reactionType as ReactionType);
      const localOverride =
        currentUid && data.userId === currentUid ? localReactions.get(data.postId || postId) : null;
      return {
        id: data.id || docSnap.id,
        postId: data.postId || postId,
        userId: data.userId || '',
        reactionType:
          !hasServerType && localOverride
            ? localOverride
            : reactionsBlockedByLegacyRules && localOverride
              ? localOverride
              : normalizeReactionType(data.reactionType),
        userUsername: data.userUsername,
        userName: data.userName,
        userAvatarUrl: data.userAvatarUrl,
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
      };
    });

    // Hydrate profile details for legacy /likes docs that predate snapshot fields
    const missingProfileUids = Array.from(
      new Set(
        records
          .filter((item) => item.userId && (!item.userName || !item.userUsername))
          .map((item) => item.userId)
      )
    ).slice(0, 30);

    if (missingProfileUids.length > 0) {
      const profileEntries = await Promise.all(
        missingProfileUids.map(async (uid) => {
          try {
            const uSnap = await getDoc(doc(db, 'users', uid));
            return uSnap.exists() ? ([uid, uSnap.data() as UserProfile] as const) : null;
          } catch {
            return null;
          }
        })
      );
      const profileMap = new Map<string, UserProfile>();
      profileEntries.forEach((entry) => {
        if (entry) profileMap.set(entry[0], entry[1]);
      });

      records.forEach((item) => {
        const user = profileMap.get(item.userId);
        if (user) {
          item.userName = item.userName || user.fullName;
          item.userUsername = item.userUsername || user.username;
          item.userAvatarUrl = item.userAvatarUrl ?? user.avatarUrl;
        }
      });
    }

    return records.sort((a, b) => {
      const aTime = (a.updatedAt || a.createdAt)?.toMillis() || 0;
      const bTime = (b.updatedAt || b.createdAt)?.toMillis() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new Error(
        'Publish the updated firestore.rules to Firebase (hostelify-ddc5a) to view everyone who reacted to this post.'
      );
    }
    handleFirestoreError(error, OperationType.LIST, 'likes');
  }
}

export async function getUserSavedPostIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(collection(db, 'savedPosts'), where('userId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.data().postId as string));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedPosts');
  }
}

export async function toggleSavePost(
  postId: string,
  uid: string,
  currentlySaved: boolean
): Promise<void> {
  const saveId = `${uid}_${postId}`;
  const saveRef = doc(db, 'savedPosts', saveId);
  try {
    if (currentlySaved) {
      await deleteDoc(saveRef);
    } else {
      await setDoc(saveRef, {
        id: saveId,
        userId: uid,
        postId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savedPosts/${saveId}`);
  }
}

export async function fetchComments(postId: string): Promise<CommentItem[]> {
  try {
    const q = query(collection(db, 'comments'), where('postId', '==', postId), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs
      .map((d) => d.data() as CommentItem)
      .filter((c) => isLegacyVoteCommentText(c.text) === null);
    return list.sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'comments');
  }
}

export async function addComment(
  post: Post,
  actor: UserProfile,
  text: string,
  replyTo?: {
    parentCommentId: string;
    replyToUserId: string;
    replyToUsername: string;
  }
): Promise<CommentItem> {
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText) throw new Error('Comment cannot be empty.');

  const safeAuthor = sanitizePostAuthor(actor);
  const commentRef = doc(collection(db, 'comments'));
  const batch = writeBatch(db);

  const baseCommentData = {
    id: commentRef.id,
    postId: post.id,
    postAuthorId: post.authorId,
    authorId: actor.uid,
    authorUsername: safeAuthor.authorUsername,
    authorName: safeAuthor.authorName,
    authorAvatarUrl: safeAuthor.authorAvatarUrl,
    text: cleanText,
    isPublic: true,
    createdAt: serverTimestamp(),
  };

  let savedCommentData: typeof baseCommentData & {
    parentCommentId?: string;
    replyToUserId?: string;
    replyToUsername?: string;
  } = {
    ...baseCommentData,
    ...(replyTo
      ? {
          parentCommentId: replyTo.parentCommentId.slice(0, 128),
          replyToUserId: replyTo.replyToUserId.slice(0, 128),
          replyToUsername: (sanitizeUsername(replyTo.replyToUsername || '') || 'member').slice(0, 24),
        }
      : {}),
  };

  batch.set(commentRef, savedCommentData);
  batch.update(doc(db, 'posts', post.id), {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error) && replyTo) {
      const replyHandle = (sanitizeUsername(replyTo.replyToUsername || '') || 'member').slice(0, 24);
      const alreadyPrefixed = cleanText.toLowerCase().startsWith(`@${replyHandle.toLowerCase()}`);
      const legacyText = alreadyPrefixed
        ? cleanText
        : `@${replyHandle} ${cleanText}`.slice(0, 500);
      savedCommentData = {
        ...baseCommentData,
        text: legacyText,
      };
      const legacyBatch = writeBatch(db);
      legacyBatch.set(commentRef, savedCommentData);
      legacyBatch.update(doc(db, 'posts', post.id), {
        commentsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      try {
        await legacyBatch.commit();
      } catch (legacyError) {
        handleFirestoreError(legacyError, OperationType.WRITE, `comments/${commentRef.id}`);
      }
    } else {
      handleFirestoreError(error, OperationType.WRITE, `comments/${commentRef.id}`);
    }
  }

  // Send reply, comment, and @mention notifications in the background after the comment commits
  const notifiedUids = new Set<string>([actor.uid]);

  if (replyTo && replyTo.replyToUserId && !notifiedUids.has(replyTo.replyToUserId)) {
    notifiedUids.add(replyTo.replyToUserId);
    void createAppNotification({
      recipientId: replyTo.replyToUserId,
      actor,
      type: 'COMMENT_REPLY',
      title: 'New Reply',
      body: `${safeAuthor.authorName} replied to your comment.`,
      message: `replied to your comment: "${cleanText.slice(0, 60)}"`,
      postId: post.id,
      relatedPostId: post.id,
      relatedCommentId: commentRef.id,
    }).catch((err) => {
      console.warn('Reply notification skipped:', err);
    });
  }

  if (post.authorId !== actor.uid && !notifiedUids.has(post.authorId)) {
    notifiedUids.add(post.authorId);
    void createAppNotification({
      recipientId: post.authorId,
      actor,
      type: 'POST_COMMENT',
      title: 'New Comment',
      body: `${safeAuthor.authorName} commented on your post.`,
      message: `commented on your post: "${cleanText.slice(0, 60)}"`,
      postId: post.id,
      relatedPostId: post.id,
      relatedCommentId: commentRef.id,
    }).catch((err) => {
      console.warn('Comment notification skipped:', err);
    });
  }

  const mentionMatches = Array.from(
    new Set((cleanText.match(/@([a-zA-Z0-9_]{3,24})/g) || []).map((m) => m.slice(1).toLowerCase()))
  ).slice(0, 5);

  if (mentionMatches.length > 0) {
    void Promise.all(
      mentionMatches
        .filter((handle) => handle !== actor.usernameLower)
        .map(async (handle) => {
          try {
            const uq = query(collection(db, 'users'), where('usernameLower', '==', handle), limit(1));
            const uSnap = await getDocs(uq);
            if (!uSnap.empty) {
              const target = uSnap.docs[0].data() as UserProfile;
              if (!notifiedUids.has(target.uid)) {
                notifiedUids.add(target.uid);
                await createAppNotification({
                  recipientId: target.uid,
                  actor,
                  type: 'USER_MENTION',
                  title: 'Mentioned in Comment',
                  body: `${safeAuthor.authorName} mentioned you in a comment.`,
                  message: `mentioned you in a comment: "${cleanText.slice(0, 60)}"`,
                  postId: post.id,
                  relatedPostId: post.id,
                  relatedCommentId: commentRef.id,
                });
              }
            }
          } catch {
            // Ignore non-critical mention notification failures
          }
        })
    );
  }

  return {
    ...savedCommentData,
    createdAt: null,
  };
}

export async function deleteComment(comment: CommentItem): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'comments', comment.id));
  batch.update(doc(db, 'posts', comment.postId), {
    commentsCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `comments/${comment.id}`);
  }
}
