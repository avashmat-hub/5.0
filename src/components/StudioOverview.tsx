import { ArrowRight, Play } from 'lucide-react';
import {
  MEDIA_ASSETS,
  PRODUCTION_TIMELINE_BARS,
  type MediaAssetItem,
  type StudioTabId,
} from '../data/maisonData';
import { formatEur, type EstimateOutput } from '../utils/eventEstimator';

interface StudioOverviewProps {
  estimate: EstimateOutput;
  onSwitchTab: (tab: StudioTabId) => void;
  onOpenAsset: (asset: MediaAssetItem) => void;
}

export function StudioOverview({ estimate, onSwitchTab, onOpenAsset }: StudioOverviewProps) {
  const kpis = [
    { label: 'Закрытых событий / год', value: '140+', detail: '14 стран · 100% NDA' },
    { label: 'Шефов Michelin', value: '18', detail: 'Выезд и резиденции' },
    { label: 'Офицеров охраны CPO', value: '96', detail: 'Дипломатический класс' },
    { label: 'Уникальных локаций', value: '38', detail: 'Горы · Яхты · Дворцы' },
  ];

  const pillars: { tab: StudioTabId; title: string; metric: string; desc: string }[] = [
    {
      tab: 'formats',
      title: 'Показы мод',
      metric: '40–320 гостей',
      desc: 'Подиумы на скалах, ледниках и в закрытых особняках',
    },
    {
      tab: 'formats',
      title: 'Закрытые ужины',
      metric: '8–60 персон',
      desc: 'Black-tie подача на высоте 1 800 м и на суперъяхтах',
    },
    {
      tab: 'chefs',
      title: 'Личные повара',
      metric: '1–3★ Michelin',
      desc: 'Авторские дегустации, сомелье и постоянный шеф семьи',
    },
    {
      tab: 'security',
      title: 'Охрана и NDA',
      metric: '3 кольца защиты',
      desc: 'Личная охрана, анти-дрон периметр, проверка TSCM',
    },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="p-3.5 rounded-xl bg-[#1c1713] border border-white/[0.06]"
          >
            <div className="text-[11px] text-[#f5f4f7]/55 mb-1">{item.label}</div>
            <div className="text-xl sm:text-2xl font-medium text-[#f7e6c4] tabular-nums">{item.value}</div>
            <div className="text-[11px] text-[#f5f4f7]/45 mt-0.5">{item.detail}</div>
          </div>
        ))}
      </div>

      {/* Live Estimated Project Bar (echoes Energy Fibres Payout Bar) */}
      <div className="p-3.5 sm:px-5 rounded-xl bg-[#1c1713] border border-[#e7bd64]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.16em] text-[#e7bd64]">
            Текущая конфигурация · Команда {estimate.crewTotal} чел.
          </div>
          <div className="text-lg sm:text-xl font-medium text-[#f5f4f7] tabular-nums mt-0.5">
            <span>
              {formatEur(estimate.minEur)} — {formatEur(estimate.maxEur)}
            </span>
            <span className="block sm:inline text-xs font-normal text-[#f5f4f7]/55 sm:ml-2.5 mt-0.5 sm:mt-0">
              Подготовка от {estimate.leadDays} дн.
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSwitchTab('configurator')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#e7bd64] text-[#0e0904] hover:bg-[#f7e6c4] transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Настроить и оформить бриф</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Middle Grid: Descending 3D Gold Production Bars + Latest Case Studies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 p-4 rounded-xl bg-[#1c1713] border border-white/[0.06]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-medium text-[#f5f4f7]">Цикл подготовки события</h3>
              <p className="text-xs text-[#f5f4f7]/50 mt-0.5">
                Распределение инженерного и протокольного ресурса
              </p>
            </div>
            <span className="text-xs text-[#e7bd64] tabular-nums whitespace-nowrap">60 дней → Д-0</span>
          </div>

          <div className="grid grid-cols-5 gap-3 items-end h-[120px] pt-3">
            {PRODUCTION_TIMELINE_BARS.map((bar) => (
              <div key={bar.label} className="flex flex-col items-center h-full justify-end">
                <div className="text-[11px] text-[#f7e6c4] tabular-nums mb-1.5">{bar.pct}%</div>
                <div
                  className="w-full max-w-[54px] rounded-t-md gold-bar-3d transition-all duration-500"
                  style={{ height: `${bar.pct}%` }}
                  title={`${bar.stage}: ${bar.pct}%`}
                />
                <div className="text-[11px] text-[#f5f4f7]/60 mt-2 tabular-nums">{bar.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#f5f4f7]/50">
            {PRODUCTION_TIMELINE_BARS.map((b) => (
              <span key={b.label}>
                {b.label}: {b.stage}
              </span>
            ))}
          </div>
        </div>

        {/* Latest Real Archives */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-medium text-[#f5f4f7]">Избранные реализации</h3>
              <button
                type="button"
                onClick={() => onSwitchTab('archive')}
                className="text-xs text-[#e7bd64] hover:text-[#f7e6c4] cursor-pointer"
              >
                Весь архив →
              </button>
            </div>

            <div className="space-y-3">
              {[MEDIA_ASSETS[0], MEDIA_ASSETS[1]].map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => onOpenAsset(asset)}
                  className="w-full flex items-center gap-3.5 p-2.5 rounded-lg bg-[#151210] border border-white/[0.05] hover:border-[#e7bd64]/45 transition-colors text-left cursor-pointer group"
                >
                  <div className="relative w-16 h-16 rounded-md overflow-hidden shrink-0 bg-black">
                    <img
                      src={asset.poster || asset.src}
                      alt={asset.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {asset.type === 'video' && (
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <Play className="w-4 h-4 text-[#f7e6c4] fill-current" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#e7bd64] truncate">{asset.category}</div>
                    <div className="text-xs font-medium text-[#f5f4f7] truncate mt-0.5">
                      {asset.title}
                    </div>
                    <div className="text-[11px] text-[#f5f4f7]/50 truncate mt-0.5">
                      {asset.altitudeOrScale}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 4 Opportunity / Discipline Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {pillars.map((p) => (
          <button
            key={p.title}
            type="button"
            onClick={() => onSwitchTab(p.tab)}
            className="p-4 rounded-xl bg-[#1c1713] border border-white/[0.06] hover:border-[#e7bd64]/50 transition-colors text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-[#f5f4f7] group-hover:text-[#f7e6c4]">
                {p.title}
              </span>
              <span className="text-[11px] text-[#e7bd64] tabular-nums">{p.metric}</span>
            </div>
            <p className="text-[11px] text-[#f5f4f7]/55 leading-relaxed">{p.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
