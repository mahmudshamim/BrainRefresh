'use client';

const items = [
  { id: 'home', label: 'Home', symbol: '⬢' },
  { id: 'scores', label: 'Scores', symbol: '⌁' },
  { id: 'settings', label: 'Settings', symbol: '⚙' },
];

export function MobileNav() {
  const handleJump = (id: string) => {
    if (typeof document === 'undefined') {
      return;
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+0.85rem)] pt-3 xl:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-3 gap-2 rounded-[2.2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(30,24,34,0.94),rgba(36,24,22,0.92))] p-3 shadow-[0_-14px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        {items.map((item, index) => {
          const active = index === 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJump(item.id)}
              onTouchStart={() => undefined}
              onTouchEnd={() => undefined}
              className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-2xl px-3 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition active:scale-95"
            >
              <span
                className={
                  active
                    ? 'flex h-16 w-16 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] text-xl text-white shadow-[0_0_18px_rgba(54,201,239,0.18)]'
                    : 'flex h-16 w-16 items-center justify-center rounded-full bg-[#2b2933] text-xl text-white/72'
                }
              >
                {item.symbol}
              </span>
              <span className={active ? 'text-white' : 'text-white/62'}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
