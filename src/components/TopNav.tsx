import type { StudioTabId } from '../data/maisonData';
import { BrandLogo } from './BrandLogo';

interface TopNavProps {
  visible: boolean;
  onJumpBeat: (tau: number, tab?: StudioTabId) => void;
}

export function TopNav({ visible, onJumpBeat }: TopNavProps) {
  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 transition-opacity duration-300 bg-gradient-to-b from-[#0e0904]/88 via-[#0e0904]/45 to-transparent"
      style={{
        height: 'clamp(64px, calc(92 * var(--u)), 96px)',
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <div className="h-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[71px] flex items-center justify-between gap-8">
        {/* Zone 1: Transparent SKY RIFT Logo */}
        <button
          type="button"
          onClick={() => onJumpBeat(3.2)}
          className="flex items-center text-left group whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64] rounded"
          aria-label="SKY RIFT — вернуться в начало"
        >
          <BrandLogo className="h-9 sm:h-11 w-auto transition-opacity group-hover:opacity-90" />
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-7 lg:gap-9 text-[#f5f4f7]/75"
        >
          <button
            type="button"
            onClick={() => onJumpBeat(5.4)}
            className="nav-link-text hover:text-[#f7e6c4] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            Форматы
          </button>
          <button
            type="button"
            onClick={() => onJumpBeat(22.6, 'chefs')}
            className="nav-link-text hover:text-[#f7e6c4] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            Личные повара
          </button>
          <button
            type="button"
            onClick={() => onJumpBeat(22.6, 'security')}
            className="nav-link-text hover:text-[#f7e6c4] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            Охрана
          </button>
          <button
            type="button"
            onClick={() => onJumpBeat(22.6, 'archive')}
            className="nav-link-text hover:text-[#f7e6c4] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            Архив
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA pill */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onJumpBeat(22.6, 'configurator')}
            className="nav-link-text px-5 py-2.5 rounded-full bg-[rgba(40,36,32,0.88)] border border-[#e7bd64]/35 text-[#f7e6c4] hover:border-[#f7e6c4]/70 hover:bg-[rgba(58,48,38,0.94)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
          >
            Запросить бриф
          </button>
        </div>
      </div>
    </header>
  );
}
