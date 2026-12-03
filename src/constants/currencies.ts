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
  railColor: string;
  markerColor: string;
}

export const CATEGORIES: Record<ActivityCategory, CategoryMeta> = {
  sightseeing: {
    id: 'sightseeing',
    label: '景點觀光',
    badgeClass: 'bg-[#A8D3E6] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#A8D3E6',
    markerColor: '#4A96B8',
  },
  food: {
    id: 'food',
    label: '餐廳美食',
    badgeClass: 'bg-[#F6D27A] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#F6D27A',
    markerColor: '#D49B27',
  },
  cafe: {
    id: 'cafe',
    label: '咖啡酒吧',
    badgeClass: 'bg-[#F2A497] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#F2A497',
    markerColor: '#D96B59',
  },
  stay: {
    id: 'stay',
    label: '住宿 Villa',
    badgeClass: 'bg-[#A8D3E6] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#A8D3E6',
    markerColor: '#3D82A8',
  },
  transport: {
    id: 'transport',
    label: '航班接駁',
    badgeClass: 'bg-[#B9DAA5] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#B9DAA5',
    markerColor: '#6EA052',
  },
  relax: {
    id: 'relax',
    label: 'Spa 放空',
    badgeClass: 'bg-[#B9DAA5] text-[#3E3A39] border-[#3E3A39]',
    railColor: '#B9DAA5',
    markerColor: '#5B9440',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export interface TransportMeta {
  id: TransportMode;
  label: string;
  pillColorClass: string;
}

export const TRANSPORT_MODES: Record<TransportMode, TransportMeta> = {
  walk: { id: 'walk', label: '步行', pillColorClass: 'bg-[#B9DAA5]' },
  grab: { id: 'grab', label: 'Grab 叫車', pillColorClass: 'bg-[#F6D27A]' },
  private_car: { id: 'private_car', label: '私人包車', pillColorClass: 'bg-[#A8D3E6]' },
  transit: { id: 'transit', label: '接駁車', pillColorClass: 'bg-[#B9DAA5]' },
  cruise: { id: 'cruise', label: '郵輪', pillColorClass: 'bg-[#A8D3E6]' },
  flight: { id: 'flight', label: '飛機', pillColorClass: 'bg-[#F2A497]' },
  none: { id: 'none', label: '當日結束', pillColorClass: 'bg-[#FFFCF6]' },
};

export const TRANSPORT_MODE_LIST: TransportMeta[] = Object.values(TRANSPORT_MODES);
