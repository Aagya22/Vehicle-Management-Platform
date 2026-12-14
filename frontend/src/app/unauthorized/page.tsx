import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-bold">Access Denied</h1>
      <p>You don't have permission to access this page.</p>
      <Link href="/" className="text-blue-600 hover:underline">
        Go Home
      </Link>
    </main>
  );
}