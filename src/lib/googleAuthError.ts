import { formatUserFriendlyError } from './firestoreError';

export interface AuthErrorDetails {
  code: string;
  message: string;
  lower: string;
}

export interface NativeGoogleAuthAttemptDiagnostic {
  stage: 'credential-manager' | 'legacy-google-signin' | 'firebase-credential';
  elapsedMs?: number;
  code: string;
  message: string;
}

export class GoogleAuthDiagnosticError extends Error {
  code?: string;
  diagnostics: NativeGoogleAuthAttemptDiagnostic[];

  constructor(
    message: string,
    code: string | undefined,
    diagnostics: NativeGoogleAuthAttemptDiagnostic[]
  ) {
    super(message);
    this.name = 'GoogleAuthDiagnosticError';
    if (code) {
      this.code = code;
    }
    this.diagnostics = diagnostics;
  }
}

export function extractAuthErrorDetails(err: unknown): AuthErrorDetails {
  const errObj = err as { code?: unknown; message?: unknown; errorMessage?: unknown } | null | undefined;
  const code = String(errObj?.code || '').trim();
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof errObj?.message === 'string'
        ? errObj.message
        : typeof errObj?.errorMessage === 'string'
          ? errObj.errorMessage
          : typeof err === 'string'
            ? err
            : '';
  const message = rawMessage.trim();
  return {
    code,
    message,
    lower: message.toLowerCase(),
  };
}

export function getGoogleAuthDiagnostics(err: unknown): NativeGoogleAuthAttemptDiagnostic[] {
  if (err instanceof GoogleAuthDiagnosticError) {
    return err.diagnostics;
  }
  const maybe = (err as { diagnostics?: unknown })?.diagnostics;
  return Array.isArray(maybe) ? (maybe as NativeGoogleAuthAttemptDiagnostic[]) : [];
}

export function formatDiagnosticSummary(diagnostics: NativeGoogleAuthAttemptDiagnostic[]): string {
  if (!diagnostics.length) return '';
  return diagnostics
    .map((d) => {
      const label =
        d.stage === 'credential-manager'
          ? 'CredentialManager'
          : d.stage === 'legacy-google-signin'
            ? 'GoogleSignIn'
            : 'FirebaseAuth';
      const detail = [d.code, d.message].filter(Boolean).join(': ') || 'unknown error';
      return `${label}: ${detail}`;
    })
    .join(' | ');
}

/**
 * Detects Google Play Services / Credential Manager configuration, cooldown,
 * or missing-credential errors that are NOT genuine user cancellations—even
 * when the underlying message contains words like "canceled" (e.g. "too many
 * canceled sign-in prompts") or status code 16.
 */
export function isPlayServicesConfigOrCooldownError(err: unknown): boolean {
  const { lower } = extractAuthErrorDetails(err);
  if (!lower) return false;

  return (
    lower.includes('will_be_overridden') ||
    lower.includes('default_web_client_id') ||
    lower.includes('developer') ||
    /(?:^|\D)10(?::|\b)/.test(lower) ||
    lower.includes('12500') ||
    lower.includes('12502') ||
    lower.includes('284') ||
    lower.includes('cannot find a matching credential') ||
    lower.includes('no credentials available') ||
    lower.includes('no credential') ||
    lower.includes('temporarily blocked') ||
    lower.includes('too many canceled') ||
    lower.includes('reauth') ||
    lower.includes('credential manager') ||
    lower.includes('provider') ||
    lower.includes('configuration') ||
    lower.includes('not available') ||
    lower.includes('unsupported') ||
    lower.includes('play services') ||
    lower.includes('interrupted') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('failed')
  );
}

/**
 * Returns true only for genuine user-initiated cancellations (web popup closed,
 * Play Services 12501 SIGN_IN_CANCELLED, or Credential Manager cancellation
 * without underlying configuration/cooldown error indicators).
 */
export function isGenuineGoogleCancelError(err: unknown): boolean {
  const { code, lower } = extractAuthErrorDetails(err);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return true;
  }

  if (isPlayServicesConfigOrCooldownError(err)) {
    return false;
  }

  return (
    lower.includes('12501') ||
    lower.includes('cancel') ||
    lower.includes('dismiss')
  );
}

/**
 * Always falls back from Android Credential Manager to the classic
 * GoogleSignInClient flow on failure because Play Services Credential Manager
 * frequently surfaces post-account-selection errors (SHA mismatch, OAuth
 * consent failure, or OEM provider aborts) as GetCredentialCancellationException.
 */
export function shouldFallbackToLegacyGoogleSignIn(_err: unknown, _elapsedMs?: number): boolean {
  return true;
}

export function formatGoogleAuthError(
  err: unknown,
  fallback = 'Google sign-in failed. Please try again.'
): string {
  const { code, lower, message } = extractAuthErrorDetails(err);
  const diagnostics = getGoogleAuthDiagnostics(err);
  const diagSummary = formatDiagnosticSummary(diagnostics);
  const codeOrMessage = [code, message].filter(Boolean).join(': ');
  const suffix = diagSummary ? ` (${diagSummary})` : codeOrMessage ? ` (${codeOrMessage})` : '';

  if (code === 'auth/popup-blocked') {
    return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completion.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email. Sign in with your existing method first, then connect Google in Settings.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google Sign-In is not authorized for ${host}. Add it under Firebase Console -> Authentication -> Settings -> Authorized domains.${suffix}`;
  }
  if (code === 'auth/operation-not-allowed') {
    return `Google Sign-In is not enabled in Firebase Console -> Authentication -> Sign-in method.${suffix}`;
  }
  if (code === 'auth/invalid-credential') {
    return `Google ID token could not be verified by Firebase. Verify default_web_client_id in google-services.json matches your Firebase project.${suffix}`;
  }

  if (isGenuineGoogleCancelError(err)) {
    if (diagnostics.length > 1) {
      return `Google sign-in did not complete after account selection. Verify APK SHA-1/SHA-256 and OAuth consent settings in Firebase Console${suffix}`;
    }
    return `Google sign-in was cancelled before completion${diagSummary ? suffix : '.'}`;
  }

  if (lower.includes('will_be_overridden') || lower.includes('default_web_client_id')) {
    return `Android Google Sign-In is missing its Web Client ID (default_web_client_id). Re-download google-services.json after enabling Google Sign-In in Firebase Console.${suffix}`;
  }

  if (lower.includes('developer') || /(?:^|\D)10(?::|\b)/.test(lower)) {
    return `Google Sign-In configuration mismatch (Error 10). Add the APK signing SHA-1 and SHA-256 fingerprints for com.hostelfriend.app in Firebase Console and update google-services.json.${suffix}`;
  }

  if (lower.includes('12500')) {
    return `Google Sign-In failed (Error 12500). Verify the OAuth consent screen support email and Web Client ID in Firebase Console.${suffix}`;
  }

  if (lower.includes('12502')) {
    return `A Google sign-in attempt is already in progress. Please wait a moment and try again.${suffix}`;
  }

  if (
    lower.includes('temporarily blocked') ||
    lower.includes('too many canceled') ||
    lower.includes('cannot find a matching credential') ||
    lower.includes('no credential')
  ) {
    return `No Google credential could be retrieved on this device. Ensure a Google account is signed in on your phone and verify Firebase SHA-1 fingerprints.${suffix}`;
  }

  if (code === 'auth/network-request-failed' || lower.includes('network') || /(?:^|\D)7(?::|\b)/.test(lower)) {
    return `Network error during Google Sign-In. Check your internet connection and try again.${suffix}`;
  }

  if (message) {
    const friendly = formatUserFriendlyError(err, fallback);
    return diagSummary && !friendly.includes(diagSummary) ? `${friendly}${suffix}` : friendly;
  }

  return `${fallback}${suffix}`;
}
