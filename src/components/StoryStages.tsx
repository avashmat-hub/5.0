import { ArrowUpRight, Play } from 'lucide-react';
import { ScrambleText } from './ScrambleText';
import { MEDIA_ASSETS, type MediaAssetItem, type StudioTabId } from '../data/maisonData';
import type { StoryState } from '../engine/tracks';

interface StoryStagesProps {
  story: StoryState;
  introElapsed: number;
  secBElapsed: number;
  secCElapsed: number;
  isPortrait: boolean;
  reducedMotion: boolean;
  onJumpBeat: (tau: number, tab?: StudioTabId) => void;
  onOpenAsset: (asset: MediaAssetItem) => void;
}

function GoldRingIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="7" cy="7" r="5.5" stroke="#e7bd64" strokeWidth="1.3" />
      <circle cx="7" cy="7" r="2" fill="#f7e6c4" />
    </svg>
  );
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function StoryStages({
  story,
  introElapsed,
  secBElapsed,
  secCElapsed,
  isPortrait,
  reducedMotion,
  onJumpBeat,
  onOpenAsset,
}: StoryStagesProps) {
  const introT = reducedMotion ? 10 : Math.max(0.4, introElapsed);
  const heroScrambleElapsed = Math.max(0.15, introT - 0.08);
  const pillWipe = reducedMotion ? 1 : Math.max(0.15, easeOutCubic((introT - 0.35) / 0.35));
  const heroParaAlpha = reducedMotion ? 1 : Math.max(0.12, Math.min(1, (introT - 0.4) / 0.35));
  const secondaryCtaAlpha = reducedMotion ? 1 : Math.max(0.12, Math.min(1, (introT - 0.55) / 0.25));

  const dinnerAsset = MEDIA_ASSETS[1]; // IMG_9200
  const runwayAsset = MEDIA_ASSETS[0]; // IMG_9209.MP4 with IMG_9208 poster

  const secBParaAlpha = reducedMotion ? 1 : Math.max(0, Math.min(1, (secBElapsed - 0.25) / 0.35));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* BEAT 1: HERO */}
      {story.heroOpacity > 0.01 && (
        <section
          aria-label="Вступление Aurelia Privé"
          className={`absolute inset-x-0 max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[71px] ${
            isPortrait ? 'bottom-[7vh]' : 'top-1/2'
          }`}
          style={{
            opacity: story.heroOpacity,
            transform: isPortrait
              ? `translate3d(0, ${story.heroOffsetVh}vh, 0)`
              : `translate3d(0, calc(-50% - min(10vh, calc(72 * var(--u))) + ${story.heroOffsetVh}vh), 0)`,
            pointerEvents: story.heroOpacity > 0.4 ? 'auto' : 'none',
          }}
        >
          <div
            className="max-w-[590px] rounded-2xl p-4 sm:p-0 -mx-4 sm:mx-0"
            style={
              isPortrait
                ? {
                    background:
                      'linear-gradient(180deg, rgba(14,9,4,0) 0%, rgba(14,9,4,0.82) 22%, rgba(14,9,4,0.92) 100%)',
                  }
                : undefined
            }
          >
            <div className="flex items-center gap-2.5 mb-4 sm:mb-5">
              <GoldRingIcon />
              <span className="eyebrow-label">
                <ScrambleText
                  text="Частный дом люксовых событий"
                  elapsedSec={heroScrambleElapsed}
                  reducedMotion={reducedMotion}
                  stepSec={0.022}
                />
              </span>
            </div>

            <h1 className="font-display text-[34px] sm:text-[46px] lg:text-[54px] text-[#f5f4f7] mb-4 sm:mb-5">
              <span className="block">
                <ScrambleText
                  text="События высокой"
                  elapsedSec={heroScrambleElapsed}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span className="block text-[#f7e6c4]">
                <ScrambleText
                  text="режиссуры и тишины"
                  elapsedSec={Math.max(0, heroScrambleElapsed - 0.27)}
                  reducedMotion={reducedMotion}
                />
              </span>
            </h1>

            <p
              className="text-[14px] sm:text-[16px] leading-[1.62] text-[#f5f4f7]/76 max-w-[490px] mb-6 sm:mb-8"
              style={{ opacity: heroParaAlpha }}
            >
              Показы высокой моды на горных карнизах, закрытые гала-ужины, личные шеф-повара
              1–3★ Michelin и дипломатическая охрана. Организуем события любого масштаба в любой
              точке мира — под полным NDA.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onJumpBeat(22.6, 'configurator')}
                className="group inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-[#f5f4f7] text-[#0e0904] hover:bg-[#f7e6c4] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
                style={{
                  clipPath: `inset(0 ${(1 - pillWipe) * 100}% 0 0 round 999px)`,
                }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                  Создать бриф
                </span>
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#0e0904] font-semibold text-base transition-transform group-hover:scale-105"
                  style={{
                    background: 'radial-gradient(circle at 35% 35%, #f7e6c4 0%, #e7bd64 62%, #a56e36 100%)',
                  }}
                >
                  +
                </span>
              </button>

              <button
                type="button"
                onClick={() => onJumpBeat(22.6, 'archive')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[rgba(40,36,32,0.88)] border border-white/15 text-[#f5f4f7] hover:border-[#e7bd64]/60 hover:text-[#f7e6c4] transition-colors text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
                style={{ opacity: secondaryCtaAlpha }}
              >
                <span>Смотреть архив</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#e7bd64]" />
              </button>
            </div>

            <div
              className="mt-8 sm:mt-10 hidden sm:flex items-center gap-5 text-xs text-[#f5f4f7]/55"
              style={{ opacity: secondaryCtaAlpha }}
            >
              <span>Показы мод</span>
              <span aria-hidden="true">·</span>
              <span>Частные ужины</span>
              <span aria-hidden="true">·</span>
              <span>Личные повара</span>
              <span aria-hidden="true">·</span>
              <span>Личная охрана</span>
            </div>
          </div>
        </section>
      )}

      {/* BEAT 2 / SECTION B: PLATFORM & REAL CLIFFSIDE SHOWCASES */}
      {story.sectionBOpacity > 0.01 && (
        <section
          aria-label="О доме Aurelia Privé и форматах"
          className={`absolute inset-x-0 max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[71px] ${
            isPortrait ? 'bottom-[7vh]' : 'top-1/2'
          }`}
          style={{
            opacity: story.sectionBOpacity,
            transform: isPortrait
              ? `translate3d(0, ${story.sectionBOffsetVh}vh, 0)`
              : `translate3d(0, calc(-46% + ${story.sectionBOffsetVh}vh), 0)`,
            pointerEvents: story.sectionBOpacity > 0.4 ? 'auto' : 'none',
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div
              className="lg:col-span-6 p-6 sm:p-7 rounded-2xl border border-[#e7bd64]/15"
              style={{
                background:
                  'linear-gradient(135deg, rgba(14,9,4,0.88) 0%, rgba(21,18,16,0.78) 100%)',
              }}
            >
              <div className="flex items-center gap-2.5 mb-4">
                <GoldRingIcon />
                <span className="eyebrow-label">
                  <ScrambleText
                    text="Философия дома"
                    elapsedSec={secBElapsed}
                    reducedMotion={reducedMotion}
                  />
                </span>
              </div>

              <h2 className="font-display text-[30px] sm:text-[38px] lg:text-[42px] text-[#f5f4f7] mb-5">
                <span className="block">
                  <ScrambleText
                    text="Один Дом."
                    elapsedSec={secBElapsed}
                    reducedMotion={reducedMotion}
                  />
                </span>
                <span className="block text-[#f7e6c4]">
                  <ScrambleText
                    text="Любая точка мира."
                    elapsedSec={Math.max(0, secBElapsed - 0.27)}
                    reducedMotion={reducedMotion}
                  />
                </span>
              </h2>

              <p
                className="text-[15px] sm:text-[16px] leading-[1.65] text-[#f5f4f7]/78 max-w-[500px] mb-6"
                style={{ opacity: secBParaAlpha }}
              >
                Мы объединяем архитектурную режиссуру, выездную мишленовскую гастрономию,
                дипломатическую охрану и частную авиацию в едином управлении — чтобы вы жили
                моментом, не касаясь сложной логистики.
              </p>

              <div className="flex flex-wrap items-center gap-3" style={{ opacity: secBParaAlpha }}>
                <button
                  type="button"
                  onClick={() => onJumpBeat(22.6, 'formats')}
                  className="px-5 py-2.5 rounded-full bg-[#e7bd64] text-[#0e0904] hover:bg-[#f7e6c4] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Все 6 форматов событий →
                </button>
              </div>
            </div>

            {/* Real Attached Cliffside Showcases */}
            <div className="lg:col-span-6 hidden sm:grid grid-cols-2 gap-4 lg:pr-4">
              <button
                type="button"
                onClick={() => onOpenAsset(runwayAsset)}
                className="group relative rounded-xl overflow-hidden bg-[#151210] border border-[#e7bd64]/28 text-left aspect-[4/5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
              >
                <img
                  src={runwayAsset.poster}
                  alt={runwayAsset.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0904]/92 via-[#0e0904]/30 to-transparent" />
                <div className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#0e0904]/85 border border-[#e7bd64]/55 flex items-center justify-center text-[#f7e6c4]">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-[#e7bd64] mb-1">
                    Видео показа · 1 680 м
                  </div>
                  <div className="text-sm font-medium text-[#f5f4f7] leading-snug">
                    Показ Haute Couture на скальном карнизе
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenAsset(dinnerAsset)}
                className="group relative rounded-xl overflow-hidden bg-[#151210] border border-[#e7bd64]/28 text-left aspect-[4/5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
              >
                <img
                  src={dinnerAsset.src}
                  alt={dinnerAsset.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0904]/92 via-[#0e0904]/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-[#e7bd64] mb-1">
                    Закрытый ужин · Охрана VIP
                  </div>
                  <div className="text-sm font-medium text-[#f5f4f7] leading-snug">
                    Black-Tie ужин с личным шефом на обрыве
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* BEAT 3 / SECTION C: GASTRONOMY & SECURITY OVER THE HOURGLASS */}
      {story.sectionCOpacity > 0.01 && (
        <section
          aria-label="Гастрономия и протокольная охрана"
          className={`absolute inset-x-0 max-w-3xl mx-auto px-5 text-center ${
            isPortrait ? 'bottom-[7vh]' : 'top-1/2'
          }`}
          style={{
            opacity: story.sectionCOpacity,
            transform: isPortrait
              ? `translate3d(0, ${story.sectionCOffsetVh}vh, 0)`
              : `translate3d(0, calc(-18% + ${story.sectionCOffsetVh}vh), 0)`,
            pointerEvents: story.sectionCOpacity > 0.4 ? 'auto' : 'none',
          }}
        >
          <div
            className="inline-block px-7 py-5 rounded-2xl mb-5"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(14,9,4,0.88) 0%, rgba(14,9,4,0.68) 65%, rgba(14,9,4,0) 100%)',
            }}
          >
            <div className="inline-flex items-center gap-2.5 mb-3">
              <GoldRingIcon />
              <span className="eyebrow-label">
                <ScrambleText
                  text="Гастрономия и безопасность"
                  elapsedSec={secCElapsed}
                  reducedMotion={reducedMotion}
                />
              </span>
            </div>

            <h2 className="font-display text-[28px] sm:text-[36px] lg:text-[42px] text-[#f5f4f7]">
              <span className="block">
                <ScrambleText
                  text="Безупречный вкус."
                  elapsedSec={secCElapsed}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span className="block text-[#f7e6c4]">
                <ScrambleText
                  text="Абсолютная защита."
                  elapsedSec={Math.max(0, secCElapsed - 0.27)}
                  reducedMotion={reducedMotion}
                />
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto text-left">
            <button
              type="button"
              onClick={() => onJumpBeat(22.6, 'chefs')}
              className="p-5 rounded-xl bg-[rgba(21,18,16,0.94)] border border-[#e7bd64]/30 hover:border-[#e7bd64]/75 transition-colors cursor-pointer"
            >
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#e7bd64] mb-1.5">
                01. Личные шеф-повара
              </div>
              <div className="text-sm text-[#f5f4f7]/85 leading-relaxed">
                18 шефов Michelin, выездные термокухни в горах и винные погреба редких винтажей.
              </div>
            </button>

            <button
              type="button"
              onClick={() => onJumpBeat(22.6, 'security')}
              className="p-5 rounded-xl bg-[rgba(21,18,16,0.94)] border border-[#e7bd64]/30 hover:border-[#e7bd64]/75 transition-colors cursor-pointer"
            >
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#e7bd64] mb-1.5">
                02. Протокольная охрана
              </div>
              <div className="text-sm text-[#f5f4f7]/85 leading-relaxed">
                Офицеры CPO в black-tie, 3 кольца периметра, анти-дрон купол и TSCM-тишина.
              </div>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
