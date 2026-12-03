import { DEFAULT_EXCHANGE_RATES_TO_USD } from '../constants/currencies';
import { createDefaultHanoiTrip } from '../data/defaultHanoiTrip';
import type { TripPlan } from '../types/itinerary';
import { buildGoogleMapsUrl, isCoordinateOnlyMapUrl } from './geocoding';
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

    const sample = createDefaultHanoiTrip();
    const sampleItemMap = new Map(
      sample.days.flatMap((d) => d.items.map((item) => [item.id, item] as const))
    );

    const needsTransportBackfill =
      normalized.id === 'trip-hanoi-2027' &&
      !normalized.days.some((d) => d.items.some((i) => i.transportCost !== undefined));
    const needsMapUrlUpgrade = normalized.days.some((d) =>
      d.items.some((i) => isCoordinateOnlyMapUrl(i.mapUrl))
    );
    const needsThumbnailBackfill =
      normalized.id === 'trip-hanoi-2027' &&
      normalized.days.some((d) => d.items.some((i) => !i.thumbnailUrl));

    if (needsTransportBackfill || needsMapUrlUpgrade || needsThumbnailBackfill) {
      return {
        ...normalized,
        days: normalized.days.map((day) => ({
          ...day,
          items: day.items.map((item) => {
            const ref = sampleItemMap.get(item.id);
            let nextItem = item;

            if (needsTransportBackfill && ref && ref.transportCost !== undefined) {
              const movedFromActivityCost =
                (item.id === 'd4-2' || item.id === 'd6-1') && item.cost === ref.transportCost;
              nextItem = {
                ...nextItem,
                cost: movedFromActivityCost ? 0 : nextItem.cost,
                transportCost: ref.transportCost,
                transportCostCurrency: ref.transportCostCurrency,
              };
            }

            if (isCoordinateOnlyMapUrl(nextItem.mapUrl)) {
              const upgradedUrl =
                ref?.mapUrl ||
                buildGoogleMapsUrl(
                  nextItem.coordinates,
                  nextItem.address ? `${nextItem.title}, ${nextItem.address}` : nextItem.title
                );
              nextItem = {
                ...nextItem,
                mapUrl: upgradedUrl,
              };
            }

            if (!nextItem.thumbnailUrl && ref?.thumbnailUrl) {
              nextItem = {
                ...nextItem,
                thumbnailUrl: ref.thumbnailUrl,
              };
            }

            return nextItem;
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
