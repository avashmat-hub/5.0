import { Play, Expand } from 'lucide-react';
import { MEDIA_ASSETS, type MediaAssetItem } from '../data/maisonData';

interface StudioArchiveProps {
  onOpenAsset: (asset: MediaAssetItem) => void;
}

export function StudioArchive({ onOpenAsset }: StudioArchiveProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-xl sm:text-2xl text-[#f5f4f7]">
          Закрытый медиаархив реализованных проектов
        </h3>
        <p className="text-xs sm:text-sm text-[#f5f4f7]/60 mt-1">
          Документальные кадры и фрагмент дефиле с разрешения владельцев проектов. Нажмите на любой
          кадр для просмотра в полном формате с техническим досье.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MEDIA_ASSETS.map((asset) => (
          <button
            key={asset.id}
            type="button"
            onClick={() => onOpenAsset(asset)}
            className="group relative rounded-xl overflow-hidden bg-[#1c1713] border border-white/[0.08] hover:border-[#e7bd64]/60 transition-all text-left flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7bd64]"
          >
            <div className="relative aspect-[3/4] w-full bg-[#0e0904] overflow-hidden">
              {asset.type === 'video' ? (
                <video
                  src={asset.src}
                  poster={asset.poster}
                  muted
                  loop
                  playsInline
                  autoPlay
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <img
                  src={asset.src}
                  alt={asset.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e0904]/90 via-[#0e0904]/25 to-transparent" />
              <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#0e0904]/80 border border-[#e7bd64]/45 flex items-center justify-center text-[#f7e6c4]">
                {asset.type === 'video' ? (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                ) : (
                  <Expand className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#e7bd64]">
                  {asset.category} · {asset.altitudeOrScale}
                </div>
                <div className="text-sm font-medium text-[#f5f4f7] mt-1 leading-snug">
                  {asset.title}
                </div>
                <div className="text-[11px] text-[#f5f4f7]/60 mt-1">{asset.guests}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
