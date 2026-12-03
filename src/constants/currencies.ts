import type { ActivityCategory, CurrencyCode, TransportMode } from '../types/itinerary';

export interface CurrencyMeta {
  code: CurrencyCode;
  label: string;
  symbol: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  HKD: { code: 'HKD', label: '港幣 HKD', symbol: 'HK$', decimals: 0 },
  TWD: { code: 'TWD', label: '台幣 TWD', symbol: 'NT$', decimals: 0 },
  JPY: { code: 'JPY', label: '日圓 JPY', symbol: '¥', decimals: 0 },
  USD: { code: 'USD', label: '美金 USD', symbol: 'US$', decimals: 1 },
  VND: { code: 'VND', label: '越南盾 VND', symbol: '₫', decimals: 0 },
};

export const CURRENCY_LIST: CurrencyCode[] = ['HKD', 'TWD', 'JPY', 'USD', 'VND'];

/** 1 USD 對各幣別預設匯率 */
export const DEFAULT_EXCHANGE_RATES_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  HKD: 7.8,
  TWD: 32.5,
  JPY: 150,
  VND: 25400,
};

export interface CategoryMeta {
  id: ActivityCategory;
  label: string;
  badgeClass: string;
  markerColor: string;
}

export const CATEGORIES: Record<ActivityCategory, CategoryMeta> = {
  sightseeing: {
    id: 'sightseeing',
    label: '景點觀光',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    markerColor: '#0284c7',
  },
  food: {
    id: 'food',
    label: '餐廳美食',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    markerColor: '#d97706',
  },
  cafe: {
    id: 'cafe',
    label: '咖啡酒吧',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    markerColor: '#e11d48',
  },
  stay: {
    id: 'stay',
    label: '住宿 Villa',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    markerColor: '#4f46e5',
  },
  transport: {
    id: 'transport',
    label: '航班接駁',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    markerColor: '#475569',
  },
  relax: {
    id: 'relax',
    label: 'Spa 放空',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    markerColor: '#059669',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export interface TransportMeta {
  id: TransportMode;
  label: string;
}

export const TRANSPORT_MODES: Record<TransportMode, TransportMeta> = {
  walk: { id: 'walk', label: '步行' },
  grab: { id: 'grab', label: 'Grab 叫車' },
  private_car: { id: 'private_car', label: '私人包車' },
  transit: { id: 'transit', label: '接駁車 / 大眾運輸' },
  cruise: { id: 'cruise', label: '郵輪 / 船隻' },
  flight: { id: 'flight', label: '飛機' },
  none: { id: 'none', label: '當日結束 / 無須移動' },
};

export const TRANSPORT_MODE_LIST: TransportMeta[] = Object.values(TRANSPORT_MODES);
