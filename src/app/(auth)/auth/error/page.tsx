import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  Configuration: "There is a server configuration issue with Google OAuth. Please contact the administrator.",
  AccessDenied: "Access was denied. Make sure your Google account has a verified email address.",
  Verification: "The verification link has expired or has already been used.",
  Default: "An unexpected authentication error occurred. Please try signing in again.",
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = (error && ERROR_MESSAGES[error]) || ERROR_MESSAGES.Default;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 text-center shadow-[var(--shadow-md)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold text-[var(--text-primary)]">
          Authentication Error
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{message}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--accent-primary)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            Try Again
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
