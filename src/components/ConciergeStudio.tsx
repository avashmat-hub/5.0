import {
  LayoutGrid,
  Sparkles,
  UtensilsCrossed,
  ShieldCheck,
  Film,
  SlidersHorizontal,
} from 'lucide-react';
import type { StoryState } from '../engine/tracks';
import type { MediaAssetItem, StudioTabId } from '../data/maisonData';
import type {
  EstimateOutput,
  EstimatorInput,
  EventFormatKey,
  SavedBrief,
} from '../utils/eventEstimator';
import { StudioOverview } from './StudioOverview';
import { StudioFormats } from './StudioFormats';
import { StudioChefs } from './StudioChefs';
import { StudioSecurity } from './StudioSecurity';
import { StudioArchive } from './StudioArchive';
import { StudioConfigurator } from './StudioConfigurator';
import { BrandLogo } from './BrandLogo';

interface ConciergeStudioProps {
  story: StoryState;
  activeTab: StudioTabId;
  onSelectTab: (tab: StudioTabId) => void;
  config: EstimatorInput;
  estimate: EstimateOutput;
  savedBriefs: SavedBrief[];
  onChangeConfig: (next: EstimatorInput) => void;
  onSaveBrief: (brief: SavedBrief) => void;
  onDeleteBrief: (id: string) => void;
  onOpenAsset: (asset: MediaAssetItem) => void;
}

const SIDEBAR_ITEMS: { id: StudioTabId; label: string; shortLabel: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Обзор дома', shortLabel: 'Обзор', icon: LayoutGrid },
  { id: 'formats', label: 'Форматы событий', shortLabel: 'Форматы', icon: Sparkles },
  { id: 'chefs', label: 'Личные повара', shortLabel: 'Повара', icon: UtensilsCrossed },
  { id: 'security', label: 'Охрана и протокол', shortLabel: 'Охрана', icon: ShieldCheck },
  { id: 'archive', label: 'Медиаархив', shortLabel: 'Архив', icon: Film },
  { id: 'configurator', label: 'Конструктор и бриф', shortLabel: 'Бриф', icon: SlidersHorizontal },
];

export function ConciergeStudio({
  story,
  activeTab,
  onSelectTab,
  config,
  estimate,
  savedBriefs,
  onChangeConfig,
  onSaveBrief,
  onDeleteBrief,
  onOpenAsset,
}: ConciergeStudioProps) {
  if (story.dashboardOpacity <= 0.01) return null;

  const isInteractive = story.dashboardProgress > 0.72;

  const handleSelectFormat = (format: EventFormatKey) => {
    onChangeConfig({ ...config, format });
    onSelectTab('configurator');
  };

  const handleChefBrief = () => {
    onChangeConfig({
      ...config,
      modules: { ...config.modules, michelinChef: true, sommelierVault: true },
    });
    onSelectTab('configurator');
  };

  const handleSecurityBrief = () => {
    onChangeConfig({
      ...config,
      modules: { ...config.modules, closeProtection: true, digitalSilenceNda: true },
    });
    onSelectTab('configurator');
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[76px] sm:top-[92px] z-30 flex items-end sm:items-center justify-center px-3 sm:px-6 pb-[max(12px,env(safe-area-inset-bottom))] sm:pb-6"
      style={{
        pointerEvents: isInteractive ? 'auto' : 'none',
        perspective: '1400px',
      }}
    >
      <section
        aria-label="Консьерж-студия Aurelia Privé"
        data-testid="concierge-studio"
        className="w-full max-w-[1262px] h-[calc(100vh-96px)] h-[calc(100dvh-96px)] sm:h-[min(740px,calc(100dvh-118px))] rounded-[16px] bg-[#151210] border border-[#e7bd64]/22 shadow-[0_32px_90px_rgba(0,0,0,0.75)] flex flex-col lg:flex-row overflow-hidden"
        style={{
          opacity: story.dashboardOpacity,
          transformOrigin: 'top center',
          transform: `translate3d(0, ${story.dashboardOffsetVh}vh, 0) rotateX(${story.dashboardTiltDeg}deg)`,
          willChange: 'transform, opacity',
        }}
      >
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden lg:flex w-[240px] shrink-0 flex-col justify-between p-5 border-r border-white/[0.07] bg-[#120f0d]">
          <div>
            <div className="px-2 pb-4 mb-4 border-b border-white/[0.07]">
              <BrandLogo className="h-11 w-auto mb-2" />
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#e7bd64]">
                Консьерж-студия
              </div>
            </div>

            <nav aria-label="Разделы консьерж-студии" className="space-y-1.5">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                      active
                        ? 'sidebar-active-gold'
                        : 'text-[#f5f4f7]/65 hover:text-[#f7e6c4] hover:bg-white/[0.03] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3.5 rounded-lg bg-[#1c1713] border border-white/[0.06] text-[11px] text-[#f5f4f7]/55 leading-relaxed">
            <div className="text-[#f7e6c4] font-medium mb-1">Прямая линия 24/7</div>
            Москва · Женева · Дубай · Ницца. Ответ продюсера в течение 2 часов.
          </div>
        </aside>

        {/* Mobile / Tablet Top Tab Bar */}
        <div className="lg:hidden flex items-center gap-1.5 p-2.5 border-b border-white/[0.07] bg-[#120f0d] overflow-x-auto shrink-0">
          {SIDEBAR_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'sidebar-active-gold'
                    : 'text-[#f5f4f7]/65 hover:text-[#f7e6c4] border border-transparent'
                }`}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Main Studio Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="px-5 sm:px-7 py-4 border-b border-white/[0.07] flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#e7bd64]">
                Частное управление событиями
              </div>
              <h2 className="text-base sm:text-lg font-medium text-[#f5f4f7] truncate">
                {SIDEBAR_ITEMS.find((s) => s.id === activeTab)?.label}
              </h2>
            </div>

            <div className="hidden sm:flex items-center gap-4 text-xs text-[#f5f4f7]/60 shrink-0">
              <span className="tabular-nums text-[#f7e6c4]">99,8% приватность</span>
              <span aria-hidden="true">·</span>
              <span>Операционный центр</span>
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-7"
            onWheel={(e) => {
              // Keep internal studio scrolling smooth without snapping the window backwards
              const el = e.currentTarget;
              const atTop = el.scrollTop <= 0 && e.deltaY < 0;
              const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;
              if (!atTop && !atBottom) {
                e.stopPropagation();
              }
            }}
          >
            {activeTab === 'overview' && (
              <StudioOverview
                estimate={estimate}
                onSwitchTab={onSelectTab}
                onOpenAsset={onOpenAsset}
              />
            )}
            {activeTab === 'formats' && (
              <StudioFormats
                onSelectFormatForBrief={handleSelectFormat}
                onOpenAsset={onOpenAsset}
              />
            )}
            {activeTab === 'chefs' && <StudioChefs onRequestChefBrief={handleChefBrief} />}
            {activeTab === 'security' && (
              <StudioSecurity onRequestSecurityBrief={handleSecurityBrief} />
            )}
            {activeTab === 'archive' && <StudioArchive onOpenAsset={onOpenAsset} />}
            {activeTab === 'configurator' && (
              <StudioConfigurator
                config={config}
                estimate={estimate}
                savedBriefs={savedBriefs}
                onChangeConfig={onChangeConfig}
                onSaveBrief={onSaveBrief}
                onDeleteBrief={onDeleteBrief}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
