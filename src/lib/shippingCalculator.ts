export type ParcelCategory = 'fahrrad' | 'elektroscooter' | 'zubehoer';

export interface ParcelRate {
  standard: number;
  express: number;
  freeAbove: number | null;
}

export interface CountryShippingConfig {
  code: string;
  name: string;
  flag: string;
  deliveryDaysStd: string;
  deliveryDaysExp: string;
  isActive: boolean;
  rates: {
    zubehoer: ParcelRate;
    elektroscooter: ParcelRate;
    fahrrad: ParcelRate;
  };
}

export const SHIPPING_CALCULATOR_SETTING_KEY = 'SHIPPING_CALCULATOR_MATRIX';

export const PARCEL_CATEGORY_META: Record<
  ParcelCategory,
  { label: string; icon: string; carrier: string; description: string }
> = {
  fahrrad: {
    label: 'Fahrräder & E-Bikes',
    icon: '🚲',
    carrier: 'Fahrrad-Spedition (montiert & fahrbereit)',
    description: 'E-Bikes, Mountainbikes, Gravel-, Trekking-, City- & Kinderräder',
  },
  elektroscooter: {
    label: 'Elektroscooter',
    icon: '🛴',
    carrier: 'Paketdienst / Gefahrgut-Versand (UN3481)',
    description: 'Segway-Ninebot E-Scooter & E-Roller',
  },
  zubehoer: {
    label: 'Zubehör & Teile',
    icon: '📦',
    carrier: 'DHL Paket Standard / Express',
    description: 'Helme, Schlösser, Pedale, Schutzbleche, Akkus & Zubehör',
  },
};

export const DEFAULT_SHIPPING_MATRIX: CountryShippingConfig[] = [
  {
    code: 'DE',
    name: 'Deutschland',
    flag: '🇩🇪',
    deliveryDaysStd: '3–5 Werktage',
    deliveryDaysExp: '1–2 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 7.0, express: 14.9, freeAbove: null },
      elektroscooter: { standard: 15.99, express: 49.9, freeAbove: 150 },
      fahrrad: { standard: 15.99, express: 57.89, freeAbove: 150 },
    },
  },
  {
    code: 'AT',
    name: 'Österreich',
    flag: '🇦🇹',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 14.9, express: 29.9, freeAbove: null },
      elektroscooter: { standard: 24.9, express: 59.9, freeAbove: null },
      fahrrad: { standard: 54.8, express: 166.9, freeAbove: null },
    },
  },
  {
    code: 'CH',
    name: 'Schweiz',
    flag: '🇨🇭',
    deliveryDaysStd: '5–7 Werktage',
    deliveryDaysExp: '2–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 22.9, express: 44.9, freeAbove: null },
      elektroscooter: { standard: 34.9, express: 79.9, freeAbove: null },
      fahrrad: { standard: 55.8, express: 170.89, freeAbove: null },
    },
  },
  {
    code: 'BE',
    name: 'Belgien',
    flag: '🇧🇪',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 14.9, express: 29.9, freeAbove: null },
      elektroscooter: { standard: 24.9, express: 59.9, freeAbove: null },
      fahrrad: { standard: 51.8, express: 120.98, freeAbove: null },
    },
  },
  {
    code: 'NL',
    name: 'Niederlande',
    flag: '🇳🇱',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 14.9, express: 29.9, freeAbove: null },
      elektroscooter: { standard: 24.9, express: 59.9, freeAbove: null },
      fahrrad: { standard: 51.8, express: 121.94, freeAbove: null },
    },
  },
  {
    code: 'IT',
    name: 'Italien',
    flag: '🇮🇹',
    deliveryDaysStd: '5–7 Werktage',
    deliveryDaysExp: '2–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 17.9, express: 36.9, freeAbove: null },
      elektroscooter: { standard: 32.9, express: 74.9, freeAbove: null },
      fahrrad: { standard: 69.64, express: 139.64, freeAbove: null },
    },
  },
  {
    code: 'ES',
    name: 'Spanien',
    flag: '🇪🇸',
    deliveryDaysStd: '5–8 Werktage',
    deliveryDaysExp: '3–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 18.9, express: 39.9, freeAbove: null },
      elektroscooter: { standard: 34.9, express: 79.9, freeAbove: null },
      fahrrad: { standard: 72.9, express: 169.9, freeAbove: null },
    },
  },
  {
    code: 'PT',
    name: 'Portugal',
    flag: '🇵🇹',
    deliveryDaysStd: '6–8 Werktage',
    deliveryDaysExp: '3–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 19.9, express: 42.9, freeAbove: null },
      elektroscooter: { standard: 36.9, express: 84.9, freeAbove: null },
      fahrrad: { standard: 74.9, express: 179.9, freeAbove: null },
    },
  },
  {
    code: 'CZ',
    name: 'Tschechien',
    flag: '🇨🇿',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 15.9, express: 32.9, freeAbove: null },
      elektroscooter: { standard: 29.9, express: 69.9, freeAbove: null },
      fahrrad: { standard: 62.88, express: 183.93, freeAbove: null },
    },
  },
  {
    code: 'SK',
    name: 'Slowakei',
    flag: '🇸🇰',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 16.9, express: 34.9, freeAbove: null },
      elektroscooter: { standard: 29.9, express: 69.9, freeAbove: null },
      fahrrad: { standard: 64.9, express: 179.9, freeAbove: null },
    },
  },
  {
    code: 'SI',
    name: 'Slowenien',
    flag: '🇸🇮',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 16.9, express: 34.9, freeAbove: null },
      elektroscooter: { standard: 29.9, express: 69.9, freeAbove: null },
      fahrrad: { standard: 61.8, express: 173.8, freeAbove: null },
    },
  },
  {
    code: 'HU',
    name: 'Ungarn',
    flag: '🇭🇺',
    deliveryDaysStd: '5–7 Werktage',
    deliveryDaysExp: '2–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 17.9, express: 36.9, freeAbove: null },
      elektroscooter: { standard: 32.9, express: 74.9, freeAbove: null },
      fahrrad: { standard: 68.9, express: 174.9, freeAbove: null },
    },
  },
  {
    code: 'FI',
    name: 'Finnland',
    flag: '🇫🇮',
    deliveryDaysStd: '6–9 Werktage',
    deliveryDaysExp: '3–5 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 21.9, express: 44.9, freeAbove: null },
      elektroscooter: { standard: 39.9, express: 89.9, freeAbove: null },
      fahrrad: { standard: 79.9, express: 189.9, freeAbove: null },
    },
  },
  {
    code: 'FR',
    name: 'Frankreich',
    flag: '🇫🇷',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 15.9, express: 32.9, freeAbove: null },
      elektroscooter: { standard: 26.9, express: 64.9, freeAbove: null },
      fahrrad: { standard: 51.8, express: 171.8, freeAbove: null },
    },
  },
  {
    code: 'DK',
    name: 'Dänemark',
    flag: '🇩🇰',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 15.9, express: 32.9, freeAbove: null },
      elektroscooter: { standard: 26.9, express: 64.9, freeAbove: null },
      fahrrad: { standard: 51.8, express: 101.8, freeAbove: null },
    },
  },
  {
    code: 'LU',
    name: 'Luxemburg',
    flag: '🇱🇺',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 14.9, express: 29.9, freeAbove: null },
      elektroscooter: { standard: 24.9, express: 59.9, freeAbove: null },
      fahrrad: { standard: 51.8, express: 141.8, freeAbove: null },
    },
  },
  {
    code: 'PL',
    name: 'Polen',
    flag: '🇵🇱',
    deliveryDaysStd: '4–6 Werktage',
    deliveryDaysExp: '2–3 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 15.9, express: 32.9, freeAbove: null },
      elektroscooter: { standard: 29.9, express: 69.9, freeAbove: null },
      fahrrad: { standard: 68.91, express: 169.98, freeAbove: null },
    },
  },
  {
    code: 'HR',
    name: 'Kroatien',
    flag: '🇭🇷',
    deliveryDaysStd: '5–7 Werktage',
    deliveryDaysExp: '2–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 17.9, express: 36.9, freeAbove: null },
      elektroscooter: { standard: 32.9, express: 74.9, freeAbove: null },
      fahrrad: { standard: 69.67, express: 132.95, freeAbove: null },
    },
  },
  {
    code: 'GR',
    name: 'Griechenland',
    flag: '🇬🇷',
    deliveryDaysStd: '6–9 Werktage',
    deliveryDaysExp: '3–5 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 19.9, express: 42.9, freeAbove: null },
      elektroscooter: { standard: 36.9, express: 84.9, freeAbove: null },
      fahrrad: { standard: 69.97, express: 172.64, freeAbove: null },
    },
  },
  {
    code: 'RO',
    name: 'Rumänien',
    flag: '🇷🇴',
    deliveryDaysStd: '5–8 Werktage',
    deliveryDaysExp: '3–4 Werktage',
    isActive: true,
    rates: {
      zubehoer: { standard: 18.9, express: 39.9, freeAbove: null },
      elektroscooter: { standard: 34.9, express: 79.9, freeAbove: null },
      fahrrad: { standard: 73.75, express: 159.95, freeAbove: null },
    },
  },
];

export function parseShippingMatrix(raw?: string | null): CountryShippingConfig[] {
  if (!raw) return DEFAULT_SHIPPING_MATRIX;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_SHIPPING_MATRIX;
}

export function calculateShippingCost(
  country: CountryShippingConfig,
  category: ParcelCategory,
  subtotal: number
) {
  const rate = country.rates[category];
  const isFreeStandard = rate.freeAbove !== null && subtotal >= rate.freeAbove;
  const standardCost = isFreeStandard ? 0 : rate.standard;
  const expressCost = rate.express;
  const amountToFree =
    rate.freeAbove !== null && subtotal < rate.freeAbove
      ? Math.max(0, Number((rate.freeAbove - subtotal).toFixed(2)))
      : 0;

  return {
    standardCost,
    expressCost,
    isFreeStandard,
    freeAbove: rate.freeAbove,
    amountToFree,
    deliveryDaysStd: country.deliveryDaysStd,
    deliveryDaysExp: country.deliveryDaysExp,
    carrier: PARCEL_CATEGORY_META[category].carrier,
  };
}
