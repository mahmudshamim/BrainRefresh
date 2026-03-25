import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#05060b] px-6 text-center text-white">
      <p className="text-sm uppercase tracking-[0.36em] text-cyan-300/80">404</p>
      <h1 className="text-4xl font-semibold">That brain drill is missing.</h1>
      <p className="max-w-md text-white/65">The route could not be found, but the main hub is ready whenever you want to jump back in.</p>
      <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white">
        Return Home
      </Link>
    </main>
  );
}
