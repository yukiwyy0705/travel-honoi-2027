import { CURRENCIES } from '../constants/currencies';
import type { ActivityCategory, CurrencyCode, DayPlan, TripPlan } from '../types/itinerary';

/** 透過 USD 基準匯率將金額由來源幣別換算至目標幣別 */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  ratesToUSD: Record<CurrencyCode, number>
): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (from === to) return safeAmount;
  const fromRate = ratesToUSD[from] || 1;
  const toRate = ratesToUSD[to] || 1;
  return (safeAmount / fromRate) * toRate;
}

/** 依幣別規則格式化顯示金額 */
export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency];
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(safeAmount);
  return `${meta.symbol}${formatted}`;
}

/** 計算單日總花費（包含景點花費與各段交通／叫車費，換算至指定目標幣別） */
export function calculateDayTotal(
  day: DayPlan,
  targetCurrency: CurrencyCode,
  ratesToUSD: Record<CurrencyCode, number>
): number {
  return day.items.reduce((sum, item) => {
    const activitySpent = convertCurrency(item.cost, item.costCurrency, targetCurrency, ratesToUSD);
    const transportSpent =
      item.transportMode !== 'none' && (item.transportCost || 0) > 0
        ? convertCurrency(
            item.transportCost || 0,
            item.transportCostCurrency || item.costCurrency,
            targetCurrency,
            ratesToUSD
          )
        : 0;
    return sum + activitySpent + transportSpent;
  }, 0);
}

/** 計算整趟旅程總花費 */
export function calculateTripTotal(trip: TripPlan, targetCurrency: CurrencyCode): number {
  return trip.days.reduce(
    (sum, day) => sum + calculateDayTotal(day, targetCurrency, trip.exchangeRatesToUSD),
    0
  );
}

/** 計算整趟旅程所有行程段的「預計交通費用」（含 Grab 叫車、私人包車與接駁） */
export function calculateTotalTransportCost(
  trip: TripPlan,
  targetCurrency: CurrencyCode
): number {
  let total = 0;
  for (const day of trip.days) {
    for (const item of day.items) {
      if (item.transportMode !== 'none' && (item.transportCost || 0) > 0) {
        total += convertCurrency(
          item.transportCost || 0,
          item.transportCostCurrency || item.costCurrency,
          targetCurrency,
          trip.exchangeRatesToUSD
        );
      }
    }
  }
  return total;
}

/** 計算各分類景點花費總額（各段交通／叫車費改由 calculateTotalTransportCost 獨立統計） */
export function calculateCategoryBreakdown(
  trip: TripPlan,
  targetCurrency: CurrencyCode
): Record<ActivityCategory, number> {
  const breakdown: Record<ActivityCategory, number> = {
    sightseeing: 0,
    food: 0,
    cafe: 0,
    stay: 0,
    transport: 0,
    relax: 0,
  };

  for (const day of trip.days) {
    for (const item of day.items) {
      breakdown[item.category] += convertCurrency(
        item.cost,
        item.costCurrency,
        targetCurrency,
        trip.exchangeRatesToUSD
      );
    }
  }

  return breakdown;
}
