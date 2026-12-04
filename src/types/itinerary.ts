/** 支援的顯示與輸入幣別 */
export type CurrencyCode = 'TWD' | 'HKD' | 'JPY' | 'USD' | 'VND';

/** 地理經緯度座標 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/** 前往下一站的交通方式 */
export type TransportMode =
  | 'walk'
  | 'grab'
  | 'private_car'
  | 'transit'
  | 'cruise'
  | 'flight'
  | 'none';

/** 景點與活動分類 */
export type ActivityCategory =
  | 'sightseeing'
  | 'food'
  | 'cafe'
  | 'stay'
  | 'transport'
  | 'relax';

/** 單一景點／活動卡片 */
export interface ItineraryItem {
  id: string;
  title: string;
  category: ActivityCategory;
  startTime: string;
  endTime: string;
  isTimePinned: boolean;
  durationMinutes: number;
  transportMode: TransportMode;
  travelMinutes: number;
  travelDistanceKm?: number;
  transportCost?: number;
  transportCostCurrency?: CurrencyCode;
  cost: number;
  costCurrency: CurrencyCode;
  address?: string;
  coordinates?: Coordinates;
  mapUrl?: string;
  thumbnailUrl?: string;
  isMustVisit?: boolean;
  notes: string;
}

export type ChecklistCategory = 'todo' | 'pretrip' | 'packing';

export interface ChecklistItem {
  id: string;
  category: ChecklistCategory;
  text: string;
  note?: string;
  checked: boolean;
}

export interface FlightLeg {
  id: string;
  direction: 'outbound' | 'inbound';
  label: string;
  dateText: string;
  flightNo: string;
  airline: string;
  departTime: string;
  departCode: string;
  departAirport: string;
  arriveTime: string;
  arriveCode: string;
  arriveAirport: string;
  durationText: string;
  note: string;
}

export interface AccommodationInfo {
  id: string;
  nightsLabel: string;
  dates: string;
  name: string;
  area: string;
  roomType: string;
  notes: string;
  mapUrl: string;
  accentColor: 'yellow' | 'sky' | 'green' | 'coral';
}

/** 單日行程容器 */
export interface DayPlan {
  id: string;
  dayNumber: number;
  date: string;
  title: string;
  dayStartTime: string;
  items: ItineraryItem[];
}

/** 整趟旅程根物件 */
export interface TripPlan {
  id: string;
  name: string;
  startDate: string;
  travelersCount: number;
  budgetLimit: number;
  baseCurrency: CurrencyCode;
  displayCurrency: CurrencyCode;
  exchangeRatesToUSD: Record<CurrencyCode, number>;
  days: DayPlan[];
  updatedAt: string;
}

/** 新增／編輯景點表單輸入型別 */
export type ItineraryItemInput = Omit<ItineraryItem, 'id' | 'endTime'>;
