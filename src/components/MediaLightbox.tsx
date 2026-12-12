import { useEffect, useRef, useState } from 'react';
import { X, Volume2, VolumeX, Play, Pause, MapPin, Users, Mountain } from 'lucide-react';
import type { MediaAssetItem } from '../data/maisonData';

interface MediaLightboxProps {
  asset: MediaAssetItem | null;
  onClose: () => void;
  onRequestSimilar: () => void;
}

export function MediaLightbox({ asset, onClose, onRequestSimilar }: MediaLightboxProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!asset) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [asset, onClose]);

  if (!asset) return null;

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={asset.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl bg-[#151210] border border-[#e7bd64]/25 grid grid-cols-1 lg:grid-cols-12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#0e0904]/85 border border-[#e7bd64]/30 text-[#f7e6c4] hover:border-[#f7e6c4] flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Media Stage */}
        <div className="lg:col-span-7 relative bg-[#0e0904] flex items-center justify-center min-h-[300px] lg:min-h-[540px] max-h-[55vh] lg:max-h-[85vh] overflow-hidden">
          {asset.type === 'video' ? (
            <>
              <video
                ref={videoRef}
                src={asset.src}
                poster={asset.poster}
                autoPlay
                loop
                muted={muted}
                playsInline
                className="w-full h-full object-contain max-h-[85vh]"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Пауза' : 'Воспроизвести'}
                    className="px-3.5 py-2 rounded-full bg-[#0e0904]/85 border border-[#e7bd64]/35 text-xs text-[#f7e6c4] flex items-center gap-1.5 cursor-pointer hover:border-[#f7e6c4]"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing ? 'Пауза' : 'Смотреть'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Включить звук' : 'Выключить звук'}
                    className="px-3.5 py-2 rounded-full bg-[#0e0904]/85 border border-[#e7bd64]/35 text-xs text-[#f7e6c4] flex items-center gap-1.5 cursor-pointer hover:border-[#f7e6c4]"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{muted ? 'Звук выкл.' : 'Звук вкл.'}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <img
              src={asset.src}
              alt={asset.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain max-h-[85vh]"
            />
          )}
        </div>

        {/* Dossier Sidebar */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto studio-scroll max-h-[45vh] lg:max-h-[85vh]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#e7bd64] uppercase tracking-[0.2em] mb-3">
              <span>{asset.category}</span>
              <span aria-hidden="true">·</span>
              <span>Архив Aurelia Privé</span>
            </div>
            <h3 className="font-display text-2xl sm:text-[28px] text-[#f5f4f7] mb-2">
              {asset.title}
            </h3>
            <p className="text-sm text-[#f5f4f7]/65 mb-6 leading-relaxed">
              {asset.description}
            </p>

            <div className="space-y-2.5 border-y border-white/10 py-4 mb-5 text-xs text-[#f5f4f7]/80">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#e7bd64] shrink-0" />
                <span>{asset.location}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mountain className="w-3.5 h-3.5 text-[#e7bd64] shrink-0" />
                <span>{asset.altitudeOrScale}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Users className="w-3.5 h-3.5 text-[#e7bd64] shrink-0" />
                <span>{asset.guests}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#f7e6c4]/70">
                Инженерия и протокол
              </div>
              <ul className="space-y-2 text-xs text-[#f5f4f7]/72 leading-relaxed">
                {asset.specs.map((spec, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#e7bd64] mt-0.5">—</span>
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestSimilar();
              }}
              className="w-full py-3 px-5 rounded-full bg-[#f5f4f7] text-[#0e0904] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#f7e6c4] transition-colors cursor-pointer"
            >
              Запросить аналогичный проект
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
