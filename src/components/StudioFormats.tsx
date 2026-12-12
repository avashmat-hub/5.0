import { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { EVENT_FORMATS, MEDIA_ASSETS, type MediaAssetItem } from '../data/maisonData';
import type { EventFormatKey } from '../utils/eventEstimator';

interface StudioFormatsProps {
  onSelectFormatForBrief: (format: EventFormatKey) => void;
  onOpenAsset: (asset: MediaAssetItem) => void;
}

const FILTERS = [
  { id: 'all', label: 'Все форматы' },
  { id: 'fashion', label: 'Показы и арт' },
  { id: 'dining', label: 'Ужины и гала' },
  { id: 'private', label: 'Саммиты и экспедиции' },
] as const;

export function StudioFormats({ onSelectFormatForBrief, onOpenAsset }: StudioFormatsProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');

  const filtered = EVENT_FORMATS.filter((f) => {
    if (filter === 'all') return true;
    if (filter === 'fashion') return f.key === 'runway' || f.key === 'wedding';
    if (filter === 'dining') return f.key === 'cliff_dinner' || f.key === 'private_gala';
    return f.key === 'summit' || f.key === 'expedition';
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl sm:text-2xl text-[#f5f4f7]">
            Любые форматы частных и светских событий
          </h3>
          <p className="text-xs sm:text-sm text-[#f5f4f7]/60 mt-1">
            От закрытых ужинов на 8 персон до показов высокой моды и многодневных экспедиций.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1713] border border-white/[0.06] self-start sm:self-auto overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === f.id
                  ? 'bg-[#e7bd64] text-[#0e0904] font-semibold'
                  : 'text-[#f5f4f7]/65 hover:text-[#f7e6c4]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <article
            key={item.key}
            className="rounded-xl overflow-hidden bg-[#1c1713] border border-white/[0.07] flex flex-col justify-between"
          >
            <div>
              <div className="relative h-44 bg-[#0e0904] overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1713] via-[#0e0904]/35 to-transparent" />
                <div className="absolute top-3 left-3.5 text-xs text-[#f7e6c4] font-medium tabular-nums">
                  {item.number} · {item.category}
                </div>
                {item.video && (
                  <button
                    type="button"
                    onClick={() => onOpenAsset(MEDIA_ASSETS[0])}
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-[#0e0904]/85 border border-[#e7bd64]/45 text-[11px] text-[#f7e6c4] flex items-center gap-1.5 hover:border-[#f7e6c4] cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Смотреть показ</span>
                  </button>
                )}
              </div>

              <div className="p-5 pt-2">
                <h4 className="text-base font-medium text-[#f5f4f7]">{item.title}</h4>
                <div className="flex items-center gap-2 text-[11px] text-[#e7bd64] mt-1 mb-3 tabular-nums">
                  <span>{item.capacity}</span>
                  <span aria-hidden="true">·</span>
                  <span>Подготовка {item.leadTime}</span>
                </div>
                <p className="text-xs text-[#f5f4f7]/68 leading-relaxed mb-4">{item.summary}</p>
                <ul className="space-y-1.5 text-xs text-[#f5f4f7]/75">
                  {item.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#e7bd64]">—</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2">
              <button
                type="button"
                onClick={() => onSelectFormatForBrief(item.key)}
                className="w-full py-2.5 px-4 rounded-lg bg-[#151210] border border-[#e7bd64]/30 hover:border-[#e7bd64] text-xs font-medium text-[#f7e6c4] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Рассчитать этот формат</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
