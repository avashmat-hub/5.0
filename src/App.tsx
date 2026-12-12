import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FibreRenderer } from './engine/fibreRenderer';
import { Canvas2DFibreFallback } from './engine/canvas2dFallback';
import {
  SCROLL_K_RATIO,
  STORY_MAX_S,
  evaluateStoryState,
  mapScrollToTau,
  mapTauToScroll,
  smoothScroll,
  type StoryState,
} from './engine/tracks';
import type { MediaAssetItem, StudioTabId } from './data/maisonData';
import {
  calculateEventEstimate,
  type EstimatorInput,
  type SavedBrief,
} from './utils/eventEstimator';
import { TopNav } from './components/TopNav';
import { ChapterRail } from './components/ChapterRail';
import { StoryStages } from './components/StoryStages';
import { ConciergeStudio } from './components/ConciergeStudio';
import { MediaLightbox } from './components/MediaLightbox';

const STORAGE_KEY = 'aurelia_prive_briefs_v1';

type RenderMode = 'webgl' | 'canvas2d' | 'css';

const DEFAULT_CONFIG: EstimatorInput = {
  format: 'cliff_dinner',
  location: 'cliff_ledge',
  guests: 36,
  modules: {
    michelinChef: true,
    sommelierVault: true,
    closeProtection: true,
    aviationLogistics: false,
    cinemaProduction: true,
    digitalSilenceNda: true,
  },
};

function getViewportSize(): { w: number; h: number } {
  if (typeof window === 'undefined') return { w: 1440, h: 900 };
  const vv = window.visualViewport;
  const w = Math.max(320, Math.round(vv?.width || window.innerWidth || 1440));
  const h = Math.max(400, Math.round(vv?.height || window.innerHeight || 900));
  return { w, h };
}

function getPrefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  } catch {
    return false;
  }
}

function loadSavedBriefs(): SavedBrief[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafTickedRef = useRef(false);

  const [renderMode, setRenderMode] = useState<RenderMode>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('fallback2d') === '1') return 'canvas2d';
      }
    } catch {
      // ignore URL parsing errors
    }
    return 'webgl';
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => getPrefersReducedMotion());
  const [viewportH, setViewportH] = useState<number>(() => getViewportSize().h);
  const [isPortrait, setIsPortrait] = useState<boolean>(() => {
    const { w, h } = getViewportSize();
    return w <= 820 || w < h;
  });

  const [activeTab, setActiveTab] = useState<StudioTabId>('overview');
  const [config, setConfig] = useState<EstimatorInput>(DEFAULT_CONFIG);
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>(() => loadSavedBriefs());
  const [lightboxAsset, setLightboxAsset] = useState<MediaAssetItem | null>(null);

  const [uiSnapshot, setUiSnapshot] = useState<{
    story: StoryState;
    introElapsed: number;
    secBElapsed: number;
    secCElapsed: number;
  }>(() => ({
    story: evaluateStoryState(3.2, 0.4, false, false),
    introElapsed: 0.4,
    secBElapsed: 0,
    secCElapsed: 0,
  }));

  const estimate = useMemo(() => calculateEventEstimate(config), [config]);

  const handleSaveBrief = useCallback((brief: SavedBrief) => {
    setSavedBriefs((prev) => {
      const next = [brief, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleDeleteBrief = useCallback((id: string) => {
    setSavedBriefs((prev) => {
      const next = prev.filter((b) => b.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const jumpToBeat = useCallback((tau: number, tab?: StudioTabId) => {
    if (tab) setActiveTab(tab);
    const s = mapTauToScroll(tau);
    const k = SCROLL_K_RATIO * getViewportSize().h;
    try {
      window.scrollTo({
        top: s * k,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    } catch {
      window.scrollTo(0, s * k);
    }
  }, [reducedMotion]);

  // Respect prefers-reduced-motion safely (iOS < 14 + WebViews) + support ?autostart=1 or ?beat=<tau>
  useEffect(() => {
    let mq: MediaQueryList | null = null;
    const updateRm = () => setReducedMotion(getPrefersReducedMotion());

    try {
      if (typeof window.matchMedia === 'function') {
        mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        updateRm();
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', updateRm);
        } else if (typeof mq.addListener === 'function') {
          mq.addListener(updateRm);
        }
      }
    } catch {
      // Ignore unsupported matchMedia environments
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const vh = getViewportSize().h;
      if (params.get('autostart') === '1') {
        const tabParam = params.get('tab') as StudioTabId | null;
        if (tabParam) setActiveTab(tabParam);
        const s = mapTauToScroll(22.6);
        window.scrollTo(0, s * SCROLL_K_RATIO * vh);
      } else if (params.get('beat')) {
        const targetTau = Number(params.get('beat'));
        if (!Number.isNaN(targetTau)) {
          const s = mapTauToScroll(targetTau);
          window.scrollTo(0, s * SCROLL_K_RATIO * vh);
        }
      }
    } catch {
      // Ignore query parsing errors
    }

    // Safety timer: guarantee Hero copy/buttons are fully visible even if rAF is throttled
    const safetyTimer = window.setTimeout(() => {
      if (!rafTickedRef.current) {
        const { w, h } = getViewportSize();
        const portraitNow = w <= 820 || w < h;
        setUiSnapshot((prev) => ({
          ...prev,
          story: evaluateStoryState(prev.story.tau, 2.5, portraitNow, true),
          introElapsed: Math.max(prev.introElapsed, 2.5),
        }));
      }
    }, 500);

    return () => {
      window.clearTimeout(safetyTimer);
      try {
        if (mq) {
          if (typeof mq.removeEventListener === 'function') {
            mq.removeEventListener('change', updateRm);
          } else if (typeof mq.removeListener === 'function') {
            mq.removeListener(updateRm);
          }
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  // Mount WebGL2 FibreRenderer (or pristine Canvas2D fallback) and run resilient rAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    let webglRenderer: FibreRenderer | null = null;
    let canvas2dRenderer: Canvas2DFibreFallback | null = null;
    let contextLost = false;

    if (canvas && renderMode === 'webgl') {
      try {
        webglRenderer = new FibreRenderer(canvas);
      } catch {
        setRenderMode('canvas2d');
        return;
      }
    } else if (canvas && renderMode === 'canvas2d') {
      try {
        canvas2dRenderer = new Canvas2DFibreFallback(canvas);
      } catch {
        setRenderMode('css');
        return;
      }
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      webglRenderer?.dispose();
      webglRenderer = null;
      setRenderMode('canvas2d');
    };

    if (canvas && renderMode === 'webgl') {
      canvas.addEventListener('webglcontextlost', handleContextLost, false);
    }

    const onResize = () => {
      const { w, h } = getViewportSize();
      setViewportH(h);
      setIsPortrait(w <= 820 || w < h);
      try {
        webglRenderer?.resize(w, h);
        canvas2dRenderer?.resize(w, h);
      } catch {
        if (renderMode === 'webgl') setRenderMode('canvas2d');
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', onResize);

    let rafId = 0;
    let timerId = 0;
    let lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const startTime = lastTime;
    const initialVh = getViewportSize().h;
    let sSm = (window.scrollY || 0) / Math.max(1, SCROLL_K_RATIO * initialVh);
    let secBStart: number | null = null;
    let secCStart: number | null = null;
    let lastUiCommit = 0;

    const frame = (now: number) => {
      if (contextLost) return;
      rafTickedRef.current = true;

      const dtMs = Math.min(Math.max(0, now - lastTime), 100);
      lastTime = now;

      const rm = getPrefersReducedMotion();
      const { w, h } = getViewportSize();
      const k = Math.max(1, SCROLL_K_RATIO * h);
      const scrollTop = window.scrollY ?? window.pageYOffset ?? 0;
      const targetS = Math.max(0, Math.min(STORY_MAX_S, scrollTop / k));
      sSm = smoothScroll(sSm, targetS, dtMs, rm);

      const tau = mapScrollToTau(sSm);
      const introElapsed = Math.max(0.4, (now - startTime) / 1000 + 0.35);
      const portraitNow = w <= 820 || w < h;
      const story = evaluateStoryState(tau, introElapsed, portraitNow, rm);

      if (story.sectionBActive) {
        if (secBStart === null) secBStart = now;
      } else {
        secBStart = null;
      }

      if (story.sectionCActive) {
        if (secCStart === null) secCStart = now;
      } else {
        secCStart = null;
      }

      const secBElapsed = secBStart !== null ? (now - secBStart) / 1000 : 0;
      const secCElapsed = secCStart !== null ? (now - secCStart) / 1000 : 0;

      // Render active gold fibre engine with strict runtime protection
      try {
        if (webglRenderer) {
          webglRenderer.render(story, introElapsed, sSm);
        } else if (canvas2dRenderer) {
          canvas2dRenderer.render(story, introElapsed);
        }
      } catch {
        if (renderMode === 'webgl') {
          contextLost = true;
          webglRenderer?.dispose();
          webglRenderer = null;
          setRenderMode('canvas2d');
          return;
        } else if (renderMode === 'canvas2d') {
          canvas2dRenderer = null;
          setRenderMode('css');
          return;
        }
      }

      // Expose state attributes for deterministic verification
      document.body.dataset.storyTau = tau.toFixed(2);
      document.body.dataset.chapter = String(story.activeChapter);
      document.body.dataset.renderMode = renderMode;

      // Commit React UI overlay updates smoothly
      const isSlowPath = Boolean(webglRenderer?.isSoftwareGl || renderMode !== 'webgl');
      const uiInterval = isSlowPath ? 50 : 16;
      if (now - lastUiCommit >= uiInterval) {
        lastUiCommit = now;
        setUiSnapshot({
          story,
          introElapsed,
          secBElapsed,
          secCElapsed,
        });
      }

      if (isSlowPath) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(frame);
        }, 32);
      } else {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      contextLost = true;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      vv?.removeEventListener('resize', onResize);
      if (canvas && renderMode === 'webgl') {
        canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      }
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      webglRenderer?.dispose();
      canvas2dRenderer?.dispose();
    };
  }, [renderMode]);

  const trackHeightPx = Math.round(STORY_MAX_S * SCROLL_K_RATIO * viewportH + viewportH);

  return (
    <div className="relative bg-[#0e0904] text-[#f5f4f7] min-h-screen min-h-[100dvh]">
      {/* Scroll length track */}
      <div id="track" style={{ height: `${trackHeightPx}px` }} aria-hidden="true" />

      {/* Fixed Stage (WebGL2 -> pristine Canvas2D -> CSS radial gold fallback) */}
      <div id="stage" className="fixed inset-0 z-10 overflow-hidden bg-[#0e0904]">
        {renderMode !== 'css' && (
          <canvas
            key={renderMode}
            ref={canvasRef}
            data-testid="fibre-canvas"
            data-render-mode={renderMode}
            className="block w-full h-full"
            aria-hidden="true"
          />
        )}
        {renderMode === 'css' && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 78% 48%, rgba(247,230,196,0.22) 0%, rgba(231,189,100,0.16) 24%, rgba(165,110,54,0.08) 46%, rgba(14,9,4,1) 76%)',
            }}
          />
        )}
      </div>

      {/* Fixed Navigation — always immediately visible to avoid any blank screen */}
      <TopNav visible={true} onJumpBeat={jumpToBeat} />

      {/* Right-edge Story Chapter Rail */}
      <ChapterRail
        activeChapter={uiSnapshot.story.activeChapter}
        hidden={uiSnapshot.story.dashboardOpacity > 0.35}
        onSelectChapter={(tau) => jumpToBeat(tau)}
      />

      {/* Scroll-Driven Story Overlays (Hero, Philosophy & Showcases, Gastronomy & Security) */}
      <main>
        <StoryStages
          story={uiSnapshot.story}
          introElapsed={uiSnapshot.introElapsed}
          secBElapsed={uiSnapshot.secBElapsed}
          secCElapsed={uiSnapshot.secCElapsed}
          isPortrait={isPortrait}
          reducedMotion={reducedMotion}
          onJumpBeat={jumpToBeat}
          onOpenAsset={setLightboxAsset}
        />

        {/* Rising 3D-Tilted Private Concierge Studio */}
        <ConciergeStudio
          story={uiSnapshot.story}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          config={config}
          estimate={estimate}
          savedBriefs={savedBriefs}
          onChangeConfig={setConfig}
          onSaveBrief={handleSaveBrief}
          onDeleteBrief={handleDeleteBrief}
          onOpenAsset={setLightboxAsset}
        />
      </main>

      {/* Scroll cue at initial Hero beat */}
      {uiSnapshot.story.heroOpacity > 0.7 && !isPortrait && (
        <div
          aria-hidden="true"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#f5f4f7]/45"
        >
          <span>Листайте вниз</span>
          <span className="w-[1px] h-7 bg-gradient-to-b from-[#e7bd64]/80 to-transparent" />
        </div>
      )}

      {/* Cinema Lightbox for Attached Photos & Runway Film */}
      <MediaLightbox
        asset={lightboxAsset}
        onClose={() => setLightboxAsset(null)}
        onRequestSimilar={() => jumpToBeat(22.6, 'configurator')}
      />
    </div>
  );
}
