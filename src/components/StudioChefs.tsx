import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CULINARY_DIVISIONS, TASTING_MENUS } from '../data/maisonData';

interface StudioChefsProps {
  onRequestChefBrief: () => void;
}

export function StudioChefs({ onRequestChefBrief }: StudioChefsProps) {
  const [selectedMenuId, setSelectedMenuId] = useState(TASTING_MENUS[0].id);
  const activeMenu = TASTING_MENUS.find((m) => m.id === selectedMenuId) || TASTING_MENUS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl sm:text-2xl text-[#f5f4f7]">
            Личные шеф-повара и высокая гастрономия
          </h3>
          <p className="text-xs sm:text-sm text-[#f5f4f7]/60 mt-1">
            Выездные команды 1–3★ Michelin, автономные горные кухни, винные погреба и постоянные
            шефы в частные резиденции.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestChefBrief}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e7bd64] text-[#0e0904] hover:bg-[#f7e6c4] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Подобрать шефа</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Culinary Divisions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CULINARY_DIVISIONS.map((div) => (
          <div
            key={div.id}
            className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] space-y-3"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#e7bd64]">
              <span className="tabular-nums">{div.number}. Гастрономия</span>
              <span className="text-[#f5f4f7]/50">{div.scope}</span>
            </div>
            <h4 className="text-base font-medium text-[#f5f4f7]">{div.title}</h4>
            <p className="text-xs text-[#f5f4f7]/68 leading-relaxed">{div.description}</p>
            <ul className="space-y-1.5 pt-1 text-xs text-[#f5f4f7]/78">
              {div.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#e7bd64]">—</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Interactive Tasting Menu Showcase */}
      <div className="p-5 sm:p-6 rounded-xl bg-[#1c1713] border border-[#e7bd64]/20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#e7bd64]">
              Примеры авторских сетов
            </div>
            <h4 className="text-base font-medium text-[#f5f4f7] mt-1">{activeMenu.occasion}</h4>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#151210] border border-white/[0.06] overflow-x-auto">
            {TASTING_MENUS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMenuId(m.id)}
                className={`px-3 py-1.5 rounded-md text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  m.id === activeMenu.id
                    ? 'bg-[#e7bd64] text-[#0e0904] font-semibold'
                    : 'text-[#f5f4f7]/65 hover:text-[#f7e6c4]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <p className="font-editorial italic text-base text-[#f7e6c4]/85 my-4">
          «{activeMenu.chefNote}»
        </p>

        <div className="divide-y divide-white/[0.06]">
          {activeMenu.courses.map((c) => (
            <div
              key={c.course}
              className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
            >
              <div className="md:col-span-3 text-xs uppercase tracking-[0.12em] text-[#e7bd64]">
                {c.course}
              </div>
              <div className="md:col-span-5 text-xs sm:text-sm text-[#f5f4f7]/90 leading-snug">
                {c.dish}
              </div>
              <div className="md:col-span-4 text-xs text-[#f5f4f7]/55 md:text-right">
                {c.pairing}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
