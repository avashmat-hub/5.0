interface ChapterRailProps {
  activeChapter: number;
  hidden?: boolean;
  onSelectChapter: (tau: number) => void;
}

const CHAPTERS = [
  { id: 0, label: '01 Дом', tau: 3.2 },
  { id: 1, label: '02 Форматы', tau: 5.4 },
  { id: 2, label: '03 Гастрономия', tau: 14.5 },
  { id: 3, label: '04 Поток', tau: 17.2 },
  { id: 4, label: '05 Студия', tau: 22.6 },
];

export function ChapterRail({ activeChapter, hidden = false, onSelectChapter }: ChapterRailProps) {
  return (
    <aside
      aria-label="Навигация по главам истории"
      className="fixed right-3 xl:right-5 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-end gap-2.5 transition-opacity duration-300"
      style={{
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
      }}
    >
      {CHAPTERS.map((ch) => {
        const active = ch.id === activeChapter;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSelectChapter(ch.tau)}
            aria-current={active ? 'step' : undefined}
            aria-label={ch.label}
            className="group flex items-center gap-2 py-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#e7bd64] rounded px-1"
          >
            <span className="text-[10px] uppercase tracking-[0.18em] px-2 py-0.5 rounded bg-[#0e0904]/85 text-[#f7e6c4] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              {ch.label}
            </span>
            <span
              className={`block h-[2px] rounded-full transition-all duration-300 ${
                active
                  ? 'w-6 bg-[#e7bd64]'
                  : 'w-2.5 bg-[#f5f4f7]/35 group-hover:w-5 group-hover:bg-[#f7e6c4]/80'
              }`}
            />
          </button>
        );
      })}
    </aside>
  );
}
