import { auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatUserFriendlyError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!(error instanceof Error)) return fallback;
  const raw = error.message || '';

  const technicalPattern = /firestore|firebaseerror|security rules|firestore\.rules/i;

  // Parse structured FirestoreErrorInfo JSON thrown by handleFirestoreError
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      const inner = parsed.error || '';
      const innerLower = inner.toLowerCase();
      if (innerLower.includes('permission') || innerLower.includes('insufficient')) {
        const hasPhoneProvider = Boolean(
          parsed.authInfo?.providerInfo?.some((p) => p.providerId === 'phone')
        );
        if (
          Boolean(parsed.authInfo?.email) &&
          parsed.authInfo?.emailVerified === false &&
          !hasPhoneProvider
        ) {
          return 'Please verify your email address and try again.';
        }
        return 'Unable to complete this right now. Please try again in a moment.';
      }
      if (innerLower.includes('failed-precondition') || innerLower.includes('requires an index')) {
        return 'This is getting ready. Please try again in a moment.';
      }
      if (
        innerLower.includes('unavailable') ||
        innerLower.includes('offline') ||
        innerLower.includes('network')
      ) {
        return 'Please check your internet connection and try again.';
      }
      if (inner && !technicalPattern.test(inner)) return inner;
      return fallback;
    } catch {
      // Fall through to standard message checks
    }
  }

  const rawLower = raw.toLowerCase();
  if (
    rawLower.includes('missing or insufficient permissions') ||
    rawLower.includes('permission-denied')
  ) {
    return 'Unable to complete this right now. Please try again in a moment.';
  }
  if (rawLower.includes('failed-precondition') || rawLower.includes('requires an index')) {
    return 'This is getting ready. Please try again in a moment.';
  }
  if (
    rawLower.includes('unavailable') ||
    rawLower.includes('client is offline') ||
    rawLower.includes('failed to get document because the client is offline')
  ) {
    return 'Please check your internet connection and try again.';
  }

  if (!raw || technicalPattern.test(raw)) return fallback;
  return raw;
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === 'permission-denied' || code === 'firestore/permission-denied') {
    return true;
  }
  const message =
    error instanceof Error
      ? error.message
      : typeof (error as { message?: unknown }).message === 'string'
        ? String((error as { message?: unknown }).message)
        : '';
  const lower = message.toLowerCase();
  return (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission denied')
  );
}
