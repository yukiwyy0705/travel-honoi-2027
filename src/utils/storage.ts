import { DEFAULT_EXCHANGE_RATES_TO_USD } from '../constants/currencies';
import { createDefaultHanoiTrip } from '../data/defaultHanoiTrip';
import type { TripPlan } from '../types/itinerary';
import { recalculateDayTimeline, recalculateTripDates } from './timeline';

const STORAGE_KEY = 'travel_planner_hanoi_2027_v1';

/** 驗證並正規化載入的 TripPlan，確保時間軸與匯率欄位完整 */
export function normalizeTripPlan(raw: unknown): TripPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<TripPlan>;
  if (!Array.isArray(candidate.days) || candidate.days.length === 0) return null;

  const baseRates = {
    ...DEFAULT_EXCHANGE_RATES_TO_USD,
    ...(candidate.exchangeRatesToUSD || {}),
  };

  const normalizedDays = recalculateTripDates(
    candidate.startDate || '2027-03-24',
    candidate.days.map((day, idx) =>
      recalculateDayTimeline({
        id: day.id || `day-${idx + 1}`,
        dayNumber: idx + 1,
        date: day.date || '2027-03-24',
        title: day.title || `Day ${idx + 1}`,
        dayStartTime: day.dayStartTime || '09:00',
        items: Array.isArray(day.items) ? day.items : [],
      })
    )
  );

  return {
    id: candidate.id || 'trip-hanoi-2027',
    name: candidate.name || '我的旅遊行程',
    startDate: candidate.startDate || '2027-03-24',
    travelersCount: Math.max(1, Number(candidate.travelersCount) || 1),
    budgetLimit: Math.max(0, Number(candidate.budgetLimit) || 10000),
    baseCurrency: candidate.baseCurrency || 'HKD',
    displayCurrency: candidate.displayCurrency || 'HKD',
    exchangeRatesToUSD: baseRates,
    days: normalizedDays,
    updatedAt: candidate.updatedAt || new Date().toISOString(),
  };
}

export function loadTripFromStorage(): TripPlan {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) return createDefaultHanoiTrip();
    const parsed = JSON.parse(serialized);
    const normalized = normalizeTripPlan(parsed);
    if (!normalized) return createDefaultHanoiTrip();

    // 若使用者先前已儲存預設河內行程（尚未含各段交通費欄位），自動補齊預設交通費且保留其餘自訂內容
    if (
      normalized.id === 'trip-hanoi-2027' &&
      !normalized.days.some((d) => d.items.some((i) => i.transportCost !== undefined))
    ) {
      const sample = createDefaultHanoiTrip();
      const sampleItemMap = new Map(
        sample.days.flatMap((d) => d.items.map((item) => [item.id, item] as const))
      );
      return {
        ...normalized,
        days: normalized.days.map((day) => ({
          ...day,
          items: day.items.map((item) => {
            const ref = sampleItemMap.get(item.id);
            if (!ref || ref.transportCost === undefined) return item;
            const movedFromActivityCost =
              (item.id === 'd4-2' || item.id === 'd6-1') && item.cost === ref.transportCost;
            return {
              ...item,
              cost: movedFromActivityCost ? 0 : item.cost,
              transportCost: ref.transportCost,
              transportCostCurrency: ref.transportCostCurrency,
            };
          }),
        })),
      };
    }

    return normalized;
  } catch {
    return createDefaultHanoiTrip();
  }
}

export function saveTripToStorage(trip: TripPlan): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
  } catch {
    // 忽略儲存配額或隱私模式錯誤
  }
}

export function exportTripAsJson(trip: TripPlan): void {
  const blob = new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = trip.name.replace(/[^\w\u4e00-\u9fff-]+/g, '_');
  link.href = url;
  link.download = `${safeName || 'itinerary'}_${trip.startDate}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedTripJson(text: string): TripPlan | null {
  try {
    const parsed = JSON.parse(text);
    return normalizeTripPlan(parsed);
  } catch {
    return null;
  }
}
