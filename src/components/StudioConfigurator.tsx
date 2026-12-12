import { useState, type FormEvent } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { FORMAT_LABELS, LOCATION_LABELS } from '../data/maisonData';
import {
  formatEur,
  generateDossierCode,
  validateBriefForm,
  type BriefFormInput,
  type EstimateOutput,
  type EstimatorInput,
  type EventFormatKey,
  type EventModules,
  type LocationKey,
  type SavedBrief,
} from '../utils/eventEstimator';

interface StudioConfiguratorProps {
  config: EstimatorInput;
  estimate: EstimateOutput;
  savedBriefs: SavedBrief[];
  onChangeConfig: (next: EstimatorInput) => void;
  onSaveBrief: (brief: SavedBrief) => void;
  onDeleteBrief: (id: string) => void;
}

const MODULE_OPTIONS: { key: keyof EventModules; title: string; detail: string }[] = [
  {
    key: 'michelinChef',
    title: 'Личный шеф-повар (1–3★ Michelin)',
    detail: 'Авторское меню, выездная термокухня, команда су-шефов и батлеров',
  },
  {
    key: 'sommelierVault',
    title: 'Сомелье и редкие винтажи',
    detail: 'Аллокации из закрытых погребов, хрусталь Zalto и климат-доставка',
  },
  {
    key: 'closeProtection',
    title: 'Личная охрана и эшелонированный периметр',
    detail: 'Офицеры CPO в black-tie, 3 кольца доступа, анти-дрон защита',
  },
  {
    key: 'aviationLogistics',
    title: 'Частная авиация и кортежи B6/B7',
    detail: 'Вертолётные трансферы гостей, Maybach Guard, резервный борт',
  },
  {
    key: 'cinemaProduction',
    title: 'Режиссура света, звука и кинопродакшн',
    detail: 'Сценография, направленная акустика, закрытая съёмка 8K RAW',
  },
  {
    key: 'digitalSilenceNda',
    title: 'Полный NDA и цифровая тишина (TSCM)',
    detail: 'Проверка локации на прослушку, защита связи и аккредитация',
  },
];

export function StudioConfigurator({
  config,
  estimate,
  savedBriefs,
  onChangeConfig,
  onSaveBrief,
  onDeleteBrief,
}: StudioConfiguratorProps) {
  const [form, setForm] = useState<BriefFormInput>({
    clientName: '',
    contact: '',
    preferredChannel: 'telegram',
    eventDate: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof BriefFormInput, string>>>({});
  const [lastSubmitted, setLastSubmitted] = useState<SavedBrief | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleModule = (key: keyof EventModules) => {
    onChangeConfig({
      ...config,
      modules: {
        ...config.modules,
        [key]: !config.modules[key],
      },
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateBriefForm(form);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    const newBrief: SavedBrief = {
      ...form,
      clientName: form.clientName.trim(),
      contact: form.contact.trim(),
      notes: form.notes.trim(),
      id: generateDossierCode(),
      createdAt: new Date().toLocaleDateString('ru-RU'),
      config,
      estimate,
    };

    onSaveBrief(newBrief);
    setLastSubmitted(newBrief);
    setErrors({});
    setForm({
      clientName: '',
      contact: '',
      preferredChannel: 'telegram',
      eventDate: '',
      notes: '',
    });
  };

  const handleCopy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(id);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xl sm:text-2xl text-[#f5f4f7]">
          Конструктор события и закрытый бриф
        </h3>
        <p className="text-xs sm:text-sm text-[#f5f4f7]/60 mt-1">
          Соберите архитектуру вашего мероприятия — система мгновенно рассчитает состав команды,
          срок подготовки и бюджетный коридор.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive Event Builder */}
        <div className="lg:col-span-7 space-y-5">
          {/* Format & Location */}
          <div className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="event-format-select"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#e7bd64] mb-2"
                >
                  Формат события
                </label>
                <select
                  id="event-format-select"
                  value={config.format}
                  onChange={(e) =>
                    onChangeConfig({ ...config, format: e.target.value as EventFormatKey })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-sm text-[#f5f4f7] focus:outline-none focus:border-[#e7bd64]"
                >
                  {(Object.keys(FORMAT_LABELS) as EventFormatKey[]).map((key) => (
                    <option key={key} value={key} className="bg-[#151210] text-[#f5f4f7]">
                      {FORMAT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="event-location-select"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#e7bd64] mb-2"
                >
                  Тип локации
                </label>
                <select
                  id="event-location-select"
                  value={config.location}
                  onChange={(e) =>
                    onChangeConfig({ ...config, location: e.target.value as LocationKey })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-sm text-[#f5f4f7] focus:outline-none focus:border-[#e7bd64]"
                >
                  {(Object.keys(LOCATION_LABELS) as LocationKey[]).map((key) => (
                    <option key={key} value={key} className="bg-[#151210] text-[#f5f4f7]">
                      {LOCATION_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Guest count slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label
                  htmlFor="guest-count-range"
                  className="uppercase tracking-[0.16em] text-[#e7bd64] text-[11px]"
                >
                  Количество гостей
                </label>
                <span className="text-sm font-medium text-[#f7e6c4] tabular-nums">
                  {config.guests} персон
                </span>
              </div>
              <input
                id="guest-count-range"
                type="range"
                min={10}
                max={320}
                step={2}
                value={config.guests}
                onChange={(e) => onChangeConfig({ ...config, guests: Number(e.target.value) })}
                className="w-full accent-[#e7bd64] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#f5f4f7]/40 tabular-nums mt-1">
                <span>10 · Камерно</span>
                <span>120 · Гала</span>
                <span>320 · Масштабный показ</span>
              </div>
            </div>
          </div>

          {/* Bespoke Service Modules */}
          <div className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] space-y-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#e7bd64]">
              Персональные модули дома
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MODULE_OPTIONS.map((mod) => {
                const active = config.modules[mod.key];
                return (
                  <button
                    key={mod.key}
                    type="button"
                    role="switch"
                    aria-checked={active}
                    onClick={() => toggleModule(mod.key)}
                    className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e7bd64]/12 border-[#e7bd64]/55 text-[#f7e6c4]'
                        : 'bg-[#151210] border-white/[0.07] text-[#f5f4f7]/70 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium">{mod.title}</span>
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          active
                            ? 'bg-[#e7bd64] border-[#e7bd64] text-[#0e0904]'
                            : 'border-white/25'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#f5f4f7]/50 leading-snug">{mod.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Estimate Summary + Private Concierge Form */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-xl bg-[#1c1713] border border-[#e7bd64]/30">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#e7bd64]">
              Операционный расчёт
            </div>
            <div className="text-2xl font-medium text-[#f7e6c4] tabular-nums mt-1.5">
              {formatEur(estimate.minEur)} — {formatEur(estimate.maxEur)}
            </div>
            <div className="grid grid-cols-2 gap-2.5 mt-4 pt-4 border-t border-white/[0.07] text-xs">
              <div>
                <div className="text-[#f5f4f7]/45 text-[11px]">Срок подготовки</div>
                <div className="text-[#f5f4f7] font-medium tabular-nums mt-0.5">
                  от {estimate.leadDays} дней
                </div>
              </div>
              <div>
                <div className="text-[#f5f4f7]/45 text-[11px]">Всего на площадке</div>
                <div className="text-[#f5f4f7] font-medium tabular-nums mt-0.5">
                  {estimate.crewTotal} специалистов
                </div>
              </div>
              <div>
                <div className="text-[#f5f4f7]/45 text-[11px]">Шефы и сервис</div>
                <div className="text-[#f5f4f7] tabular-nums mt-0.5">
                  {estimate.culinaryStaff} чел.
                </div>
              </div>
              <div>
                <div className="text-[#f5f4f7]/45 text-[11px]">Охрана CPO и периметр</div>
                <div className="text-[#f5f4f7] tabular-nums mt-0.5">
                  {estimate.securityOfficers} офицеров
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.08] space-y-3.5"
          >
            <div className="text-sm font-medium text-[#f5f4f7]">
              Открыть конфиденциальное досье
            </div>

            <div>
              <label htmlFor="brief-name" className="block text-xs text-[#f5f4f7]/70 mb-1">
                Имя или представитель *
              </label>
              <input
                id="brief-name"
                type="text"
                value={form.clientName}
                onChange={(e) => {
                  setForm({ ...form, clientName: e.target.value });
                  if (errors.clientName) setErrors({ ...errors, clientName: undefined });
                }}
                placeholder="Например, Александр Орлов"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-sm text-[#f5f4f7] placeholder:text-[#f5f4f7]/30 focus:outline-none focus:border-[#e7bd64]"
              />
              {errors.clientName && (
                <p role="alert" className="text-xs text-[#f59e0b] mt-1">
                  {errors.clientName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="brief-contact" className="block text-xs text-[#f5f4f7]/70 mb-1">
                Телефон, email или @handle *
              </label>
              <input
                id="brief-contact"
                type="text"
                value={form.contact}
                onChange={(e) => {
                  setForm({ ...form, contact: e.target.value });
                  if (errors.contact) setErrors({ ...errors, contact: undefined });
                }}
                placeholder="+7 (999) 000-00-00 или office@family.ch"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-sm text-[#f5f4f7] placeholder:text-[#f5f4f7]/30 focus:outline-none focus:border-[#e7bd64]"
              />
              {errors.contact && (
                <p role="alert" className="text-xs text-[#f59e0b] mt-1">
                  {errors.contact}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="brief-channel" className="block text-xs text-[#f5f4f7]/70 mb-1">
                  Канал связи
                </label>
                <select
                  id="brief-channel"
                  value={form.preferredChannel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      preferredChannel: e.target.value as BriefFormInput['preferredChannel'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-xs text-[#f5f4f7] focus:outline-none focus:border-[#e7bd64]"
                >
                  <option value="telegram" className="bg-[#151210]">Telegram</option>
                  <option value="whatsapp" className="bg-[#151210]">WhatsApp</option>
                  <option value="signal" className="bg-[#151210]">Signal (шифр.)</option>
                  <option value="phone" className="bg-[#151210]">Прямой звонок</option>
                </select>
              </div>
              <div>
                <label htmlFor="brief-date" className="block text-xs text-[#f5f4f7]/70 mb-1">
                  Ориентир даты
                </label>
                <input
                  id="brief-date"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#151210] border border-white/15 text-xs text-[#f5f4f7] focus:outline-none focus:border-[#e7bd64]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="brief-notes" className="block text-xs text-[#f5f4f7]/70 mb-1">
                Пожелания по локации, кухне или охране
              </label>
              <textarea
                id="brief-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Страна, особые требования к приватности, любимые винтажи..."
                className="w-full px-3.5 py-2 rounded-lg bg-[#151210] border border-white/15 text-xs text-[#f5f4f7] placeholder:text-[#f5f4f7]/30 focus:outline-none focus:border-[#e7bd64] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-full bg-[#f5f4f7] text-[#0e0904] hover:bg-[#f7e6c4] transition-colors text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              Сформировать закрытое досье
            </button>
          </form>

          {lastSubmitted && (
            <div
              role="status"
              className="p-4 rounded-xl bg-[#e7bd64]/12 border border-[#e7bd64]/45 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#f7e6c4]">
                  Досье {lastSubmitted.id} зарегистрировано
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(lastSubmitted.id)}
                  className="text-[11px] text-[#e7bd64] hover:text-[#f7e6c4] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedId === lastSubmitted.id ? 'Скопировано' : 'Код'}</span>
                </button>
              </div>
              <p className="text-xs text-[#f5f4f7]/75">
                Персональный продюсер Aurelia Privé свяжется по каналу {lastSubmitted.preferredChannel} в течение 2 часов.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Persisted Saved Briefs List */}
      {savedBriefs.length > 0 && (
        <div className="p-5 rounded-xl bg-[#1c1713] border border-white/[0.06] space-y-3">
          <div className="text-xs uppercase tracking-[0.16em] text-[#e7bd64]">
            Сохранённые досье ({savedBriefs.length})
          </div>
          <div className="divide-y divide-white/[0.06]">
            {savedBriefs.map((b) => (
              <div
                key={b.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-medium text-[#f7e6c4] tabular-nums">{b.id}</span>
                  <span className="text-[#f5f4f7]/45 mx-2">·</span>
                  <span className="text-[#f5f4f7]">{b.clientName}</span>
                  <span className="text-[#f5f4f7]/45 mx-2">·</span>
                  <span className="text-[#f5f4f7]/70">
                    {FORMAT_LABELS[b.config.format]} ({b.config.guests} перс.)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#e7bd64] tabular-nums">
                    {formatEur(b.estimate.minEur)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteBrief(b.id)}
                    aria-label={`Удалить досье ${b.id}`}
                    className="p-1.5 rounded text-[#f5f4f7]/45 hover:text-[#f5f4f7] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
