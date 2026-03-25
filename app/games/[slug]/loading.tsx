export default function GameLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#05060b] px-6 text-white">
      <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-white/10 bg-white/5 px-8 py-10 backdrop-blur-xl">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-cyan-300/20 border-t-cyan-300 border-r-fuchsia-400" />
        <div className="space-y-2 text-center">
          <p className="text-sm uppercase tracking-[0.32em] text-white/50">Loading Drill</p>
          <h1 className="text-2xl font-semibold">Preparing your neural workout...</h1>
        </div>
      </div>
    </main>
  );
}
