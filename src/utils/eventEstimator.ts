export type EventFormatKey =
  | 'runway'
  | 'cliff_dinner'
  | 'private_gala'
  | 'summit'
  | 'wedding'
  | 'expedition';

export type LocationKey =
  | 'cliff_ledge'
  | 'palazzo'
  | 'private_villa'
  | 'superyacht'
  | 'glacier_desert';

export interface EventModules {
  michelinChef: boolean;
  sommelierVault: boolean;
  closeProtection: boolean;
  aviationLogistics: boolean;
  cinemaProduction: boolean;
  digitalSilenceNda: boolean;
}

export interface EstimatorInput {
  format: EventFormatKey;
  location: LocationKey;
  guests: number;
  modules: EventModules;
}

export interface EstimateOutput {
  minEur: number;
  maxEur: number;
  leadDays: number;
  crewTotal: number;
  culinaryStaff: number;
  securityOfficers: number;
  productionCrew: number;
}

export interface BriefFormInput {
  clientName: string;
  contact: string;
  preferredChannel: 'telegram' | 'whatsapp' | 'signal' | 'phone';
  eventDate: string;
  notes: string;
}

export interface BriefValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof BriefFormInput, string>>;
}

export interface SavedBrief extends BriefFormInput {
  id: string;
  createdAt: string;
  config: EstimatorInput;
  estimate: EstimateOutput;
}

const FORMAT_BASE_EUR: Record<EventFormatKey, number> = {
  runway: 185000,
  cliff_dinner: 92000,
  private_gala: 125000,
  summit: 110000,
  wedding: 210000,
  expedition: 165000,
};

const LOCATION_MULTIPLIER: Record<LocationKey, number> = {
  cliff_ledge: 1.38,
  palazzo: 1.15,
  private_villa: 1.0,
  superyacht: 1.32,
  glacier_desert: 1.48,
};

const LOCATION_LEAD_DAYS: Record<LocationKey, number> = {
  cliff_ledge: 45,
  palazzo: 30,
  private_villa: 21,
  superyacht: 35,
  glacier_desert: 60,
};

export function calculateEventEstimate(input: EstimatorInput): EstimateOutput {
  const guests = Math.max(8, Math.min(400, Math.round(input.guests)));
  const base = FORMAT_BASE_EUR[input.format] * LOCATION_MULTIPLIER[input.location];
  const guestCost = guests * 1150;

  let addons = 0;
  let culinaryStaff = Math.max(4, Math.ceil(guests / 6));
  let securityOfficers = Math.max(2, Math.ceil(guests / 18));
  let productionCrew = Math.max(8, Math.ceil(guests / 5));

  if (input.modules.michelinChef) {
    addons += 28000 + guests * 240;
    culinaryStaff += Math.max(5, Math.ceil(guests / 10));
  }
  if (input.modules.sommelierVault) {
    addons += 16000 + guests * 190;
    culinaryStaff += Math.max(2, Math.ceil(guests / 20));
  }
  if (input.modules.closeProtection) {
    addons += 34000 + guests * 140;
    securityOfficers += Math.max(6, Math.ceil(guests / 10));
  }
  if (input.modules.aviationLogistics) {
    addons += 48000;
    productionCrew += 6;
  }
  if (input.modules.cinemaProduction) {
    addons += 36000;
    productionCrew += 10;
  }
  if (input.modules.digitalSilenceNda) {
    addons += 19000;
    securityOfficers += 3;
  }

  const total = Math.round((base + guestCost + addons) / 1000) * 1000;
  const minEur = total;
  const maxEur = Math.round((total * 1.24) / 1000) * 1000;

  const extraDays =
    (input.modules.aviationLogistics ? 10 : 0) +
    (input.modules.closeProtection ? 7 : 0) +
    (guests > 120 ? 14 : 0);

  return {
    minEur,
    maxEur,
    leadDays: LOCATION_LEAD_DAYS[input.location] + extraDays,
    crewTotal: culinaryStaff + securityOfficers + productionCrew,
    culinaryStaff,
    securityOfficers,
    productionCrew,
  };
}

export function validateBriefForm(form: BriefFormInput): BriefValidationResult {
  const errors: Partial<Record<keyof BriefFormInput, string>> = {};
  const trimmedName = form.clientName.trim();
  const trimmedContact = form.contact.trim();

  if (trimmedName.length < 2) {
    errors.clientName = 'Укажите ваше имя или имя представителя (минимум 2 символа).';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = trimmedContact.replace(/\D/g, '');
  const isHandle = /^@[a-zA-Z0-9_]{4,}$/.test(trimmedContact);

  if (!trimmedContact) {
    errors.contact = 'Укажите телефон, email или защищённый контакт (@handle).';
  } else if (!emailRegex.test(trimmedContact) && phoneDigits.length < 7 && !isHandle) {
    errors.contact = 'Введите корректный номер телефона, email или @username.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateDossierCode(now = new Date()): string {
  const yr = String(now.getFullYear()).slice(-2);
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String((now.getTime() % 8999) + 1000);
  return `AP-${yr}${mo}-${seq}`;
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}
