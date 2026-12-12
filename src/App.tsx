import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FibreRenderer } from './engine/fibreRenderer';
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
  const rendererRef = useRef<FibreRenderer | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportH, setViewportH] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 900
  );
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 820 || window.innerWidth < window.innerHeight : false
  );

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
    story: evaluateStoryState(3.2, 0, false, false),
    introElapsed: 0,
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
    const k = SCROLL_K_RATIO * window.innerHeight;
    window.scrollTo({
      top: s * k,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  // Respect prefers-reduced-motion + support ?autostart=1 or ?beat=<tau> for instant jumps
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateRm = () => setReducedMotion(mq.matches);
    updateRm();
    mq.addEventListener('change', updateRm);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const tabParam = params.get('tab') as StudioTabId | null;
      if (tabParam) setActiveTab(tabParam);
      const s = mapTauToScroll(22.6);
      window.scrollTo({ top: s * SCROLL_K_RATIO * window.innerHeight, behavior: 'auto' });
    } else if (params.get('beat')) {
      const targetTau = Number(params.get('beat'));
      if (!Number.isNaN(targetTau)) {
        const s = mapTauToScroll(targetTau);
        window.scrollTo({ top: s * SCROLL_K_RATIO * window.innerHeight, behavior: 'auto' });
      }
    }

    return () => mq.removeEventListener('change', updateRm);
  }, []);

  // Mount WebGL2 FibreRenderer once and run single rAF choreography loop
  useEffect(() => {
    const canvas = canvasRef.current;
    let renderer: FibreRenderer | null = null;
    if (canvas) {
      try {
        renderer = new FibreRenderer(canvas);
        rendererRef.current = renderer;
      } catch {
        setWebglUnavailable(true);
      }
    }

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewportH(h);
      setIsPortrait(w <= 820 || w < h);
      renderer?.resize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let sSm = window.scrollY / Math.max(1, SCROLL_K_RATIO * window.innerHeight);
    let secBStart: number | null = null;
    let secCStart: number | null = null;
    let lastUiCommit = 0;

    const frame = (now: number) => {
      const dtMs = Math.min(now - lastTime, 100);
      lastTime = now;

      const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const k = Math.max(1, SCROLL_K_RATIO * window.innerHeight);
      const targetS = Math.max(0, Math.min(STORY_MAX_S, window.scrollY / k));
      sSm = smoothScroll(sSm, targetS, dtMs, rm);

      const tau = mapScrollToTau(sSm);
      const introElapsed = (now - startTime) / 1000;
      const portraitNow = window.innerWidth <= 820 || window.innerWidth < window.innerHeight;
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

      // Render WebGL2 gold fibres
      renderer?.render(story, introElapsed, sSm);

      // Expose state attribute for deterministic verification
      document.body.dataset.storyTau = tau.toFixed(2);
      document.body.dataset.chapter = String(story.activeChapter);

      // Commit React UI overlay updates smoothly (throttled lightly on software GL)
      const uiInterval = renderer?.isSoftwareGl ? 60 : 16;
      if (now - lastUiCommit >= uiInterval) {
        lastUiCommit = now;
        setUiSnapshot({
          story,
          introElapsed,
          secBElapsed,
          secCElapsed,
        });
      }

      if (renderer?.isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(frame);
        }, 32);
      } else {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  const trackHeightPx = Math.round(STORY_MAX_S * SCROLL_K_RATIO * viewportH + viewportH);
  const navVisible = reducedMotion || uiSnapshot.introElapsed >= 0.067;

  return (
    <div className="relative bg-[#0e0904] text-[#f5f4f7] min-h-screen">
      {/* Scroll length track */}
      <div id="track" style={{ height: `${trackHeightPx}px` }} aria-hidden="true" />

      {/* Fixed WebGL2 Stage */}
      <div id="stage" className="fixed inset-0 z-10 overflow-hidden bg-[#0e0904]">
        <canvas
          ref={canvasRef}
          data-testid="fibre-canvas"
          className="block w-full h-full"
          aria-hidden="true"
        />
        {webglUnavailable && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 80% 50%, rgba(231,189,100,0.22) 0%, rgba(165,110,54,0.08) 38%, rgba(14,9,4,1) 75%)',
            }}
          />
        )}
      </div>

      {/* Fixed Navigation */}
      <TopNav visible={navVisible} onJumpBeat={jumpToBeat} />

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
