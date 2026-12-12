import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SECURITY_DIVISIONS, SECURITY_TIERS } from '../data/maisonData';

interface StudioSecurityProps {
  onRequestSecurityBrief: () => void;
}

export function StudioSecurity({ onRequestSecurityBrief }: StudioSecurityProps) {
  const [tierId, setTierId] = useState(SECURITY_TIERS[2].id);
  const activeTier = SECURITY_TIERS.find((t) => t.id === tierId) || SECURITY_TIERS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl sm:text-2xl text-[#f5f4f7]">
            Личная охрана и дипломатический протокол
          </h3>
          <p className="text-xs sm:text-sm text-[#f5f4f7]/60 mt-1">
            Невидимое присутствие, эшелонированный периметр, анти-дрон защита и строгий NDA для
            первых лиц и их семей.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestSecurityBrief}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e7bd64] text-[#0e0904] hover:bg-[#f7e6c4] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Запросить аудит безопасности</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Interactive Security Protocol Tier Selector */}
      <div className="p-5 sm:p-6 rounded-xl bg-[#1c1713] border border-[#e7bd64]/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#e7bd64]">
              Уровни архитектуры безопасности
            </div>
            <h4 className="text-base font-medium text-[#f5f4f7] mt-1">{activeTier.subtitle}</h4>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#151210] border border-white/[0.06] overflow-x-auto">
            {SECURITY_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setTierId(tier.id)}
                className={`px-3 py-1.5 rounded-md text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tier.id === activeTier.id
                    ? 'bg-[#e7bd64] text-[#0e0904] font-semibold'
                    : 'text-[#f5f4f7]/65 hover:text-[#f7e6c4]'
                }`}
              >
                {tier.name}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#f5f4f7]/75 leading-relaxed my-4">
          {activeTier.summary}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg bg-[#151210] border border-white/[0.05]">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#e7bd64] mb-1">
              Личный состав
            </div>
            <div className="text-xs text-[#f5f4f7]/85 leading-relaxed">{activeTier.officers}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#151210] border border-white/[0.05]">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#e7bd64] mb-1">
              Периметр
            </div>
            <div className="text-xs text-[#f5f4f7]/85 leading-relaxed">{activeTier.perimeter}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#151210] border border-white/[0.05]">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#e7bd64] mb-1">
              Технические средства
            </div>
            <div className="text-xs text-[#f5f4f7]/85 leading-relaxed">{activeTier.tech}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#151210] border border-white/[0.05]">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#e7bd64] mb-1">
              Транспорт и медицина
            </div>
            <div className="text-xs text-[#f5f4f7]/85 leading-relaxed">{activeTier.evacuation}</div>
          </div>
        </div>
      </div>

      {/* 4 Security Divisions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SECURITY_DIVISIONS.map((div) => (
          <div
            key={div.id}
            className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] space-y-3"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#e7bd64]">
              <span className="tabular-nums">{div.number}. Протокол</span>
              <span className="text-[#f5f4f7]/50">{div.standard}</span>
            </div>
            <h4 className="text-base font-medium text-[#f5f4f7]">{div.title}</h4>
            <p className="text-xs text-[#f5f4f7]/68 leading-relaxed">{div.description}</p>
            <ul className="space-y-1.5 pt-1 text-xs text-[#f5f4f7]/78">
              {div.protocols.map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#e7bd64]">—</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
