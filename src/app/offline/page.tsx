import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-4 text-center">
      <h1 className="text-xl font-semibold text-[var(--text-primary)]">
        You are offline
      </h1>
      <p className="mt-2 max-w-sm text-xs text-[var(--text-secondary)]">
        AlgoByte could not reach the server. Any unsaved local drafts remain safely stored in your browser until you reconnect.
      </p>
      <Link
        href="/dashboard"
        className="mt-5 inline-flex h-9 items-center rounded-md bg-[var(--accent-primary)] px-4 text-xs font-medium text-white"
      >
        Retry Dashboard
      </Link>
    </div>
  );
}
