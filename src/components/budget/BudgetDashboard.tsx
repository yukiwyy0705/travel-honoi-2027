import { AlertTriangle, Car, Coins, PiggyBank, SlidersHorizontal, TrendingUp, Users } from 'lucide-react';
import { CATEGORIES, CATEGORY_LIST } from '../../constants/currencies';
import type { DayPlan, TripPlan } from '../../types/itinerary';
import {
  calculateCategoryBreakdown,
  calculateDayTotal,
  calculateTotalTransportCost,
  calculateTripTotal,
  convertCurrency,
  formatCurrency,
} from '../../utils/currency';

interface BudgetDashboardProps {
  trip: TripPlan;
  selectedDayId: string;
  onSelectDay: (dayId: string) => void;
  onOpenBudgetSettings: () => void;
}

export function BudgetDashboard({
  trip,
  selectedDayId,
  onSelectDay,
  onOpenBudgetSettings,
}: BudgetDashboardProps) {
  const { displayCurrency, baseCurrency, budgetLimit, travelersCount, exchangeRatesToUSD } = trip;

  const totalSpent = calculateTripTotal(trip, displayCurrency);
  const perPersonSpent = totalSpent / Math.max(1, travelersCount);
  const convertedBudgetLimit = convertCurrency(
    budgetLimit,
    baseCurrency,
    displayCurrency,
    exchangeRatesToUSD
  );

  const usageRatio = convertedBudgetLimit > 0 ? (totalSpent / convertedBudgetLimit) * 100 : 0;
  const isOverBudget = convertedBudgetLimit > 0 && totalSpent > convertedBudgetLimit;

  const dailyTotals = trip.days.map((day: DayPlan) => ({
    day,
    total: calculateDayTotal(day, displayCurrency, exchangeRatesToUSD),
  }));
  const maxDailyTotal = Math.max(...dailyTotals.map((d) => d.total), 1);

  const categoryTotals = calculateCategoryBreakdown(trip, displayCurrency);
  const totalTransportCost = calculateTotalTransportCost(trip, displayCurrency);
  const transportPct = totalSpent > 0 ? Math.round((totalTransportCost / totalSpent) * 100) : 0;

  return (
    <section className="no-print ehon-card bg-[#FFFCF6] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-[#3E3A39] bg-[#F6D27A] text-[#3E3A39]">
            <Coins className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#3E3A39]">即時預算統計看板</h2>
            <p className="text-xs text-[#3E3A39]/75">
              自動依目前匯率換算為 <span className="font-bold text-[#3E3A39]">{displayCurrency}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenBudgetSettings}
          className="ehon-btn inline-flex items-center gap-1.5 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#3E3A39] hover:bg-[#F6D27A]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          調整預算與匯率
        </button>
      </div>

      {/* 三張平塗粗框統計卡片 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#FFFFFF] p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#3E3A39]/75">
            <span>整趟旅程預估總花費</span>
            <TrendingUp className="h-4 w-4 text-[#3E3A39]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#3E3A39]">
            {formatCurrency(totalSpent, displayCurrency)}
          </div>
          <div className="mt-1 text-xs text-[#3E3A39]/75">
            共 {trip.days.length} 天 /{' '}
            {trip.days.reduce((acc, d) => acc + d.items.length, 0)} 個項目
            {totalTransportCost > 0 && (
              <span className="ml-1 inline-block rounded-full border border-[#3E3A39] bg-[#B9DAA5] px-1.5 py-0.2 text-[11px] font-bold text-[#3E3A39]">
                含交通 {formatCurrency(totalTransportCost, displayCurrency)}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#A8D3E6]/45 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#3E3A39]/80">
            <span>平均每人花費（{travelersCount} 人）</span>
            <Users className="h-4 w-4 text-[#3E3A39]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#3E3A39]">
            {formatCurrency(perPersonSpent, displayCurrency)}
          </div>
          <div className="mt-1 text-xs text-[#3E3A39]/75">
            總預算上限人均：
            {formatCurrency(convertedBudgetLimit / Math.max(1, travelersCount), displayCurrency)}
          </div>
        </div>

        <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#F6D27A]/40 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#3E3A39]/80">
            <span>總預算使用率</span>
            {isOverBudget ? (
              <AlertTriangle className="h-4 w-4 text-[#3E3A39]" />
            ) : (
              <PiggyBank className="h-4 w-4 text-[#3E3A39]" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tabular-nums text-[#3E3A39]">
              {usageRatio.toFixed(0)}%
            </span>
            <span className="text-xs font-bold text-[#3E3A39]/75">
              上限 {formatCurrency(convertedBudgetLimit, displayCurrency)}
            </span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF]">
            <div
              className={`h-full transition-all duration-300 ${
                isOverBudget
                  ? 'bg-[#F2A497]'
                  : usageRatio > 85
                  ? 'bg-[#F6D27A]'
                  : 'bg-[#B9DAA5]'
              }`}
              style={{ width: `${Math.min(usageRatio, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 每日花費分佈 + 分類花費佔比 */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t-2 border-dashed border-[#3E3A39]/25 pt-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-2 text-xs font-bold text-[#3E3A39]">
            每日花費分佈（點擊柱狀可切換該日行程與地圖）
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {dailyTotals.map(({ day, total }) => {
              const heightPct = Math.max(12, Math.round((total / maxDailyTotal) * 100));
              const isSelected = day.id === selectedDayId;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => onSelectDay(day.id)}
                  className={`flex flex-col justify-end rounded-2xl border-2 border-[#3E3A39] p-2 text-left transition ${
                    isSelected ? 'bg-[#F6D27A]' : 'bg-[#FFFFFF] hover:bg-[#F6D27A]/40'
                  }`}
                >
                  <div className="mb-1.5 flex h-10 w-full items-end">
                    <div
                      className={`w-full rounded-md border-2 border-[#3E3A39] transition-all ${
                        isSelected ? 'bg-[#F2A497]' : 'bg-[#A8D3E6]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-[#3E3A39]">Day {day.dayNumber}</div>
                  <div className="truncate text-[11px] font-bold text-[#3E3A39]/80">
                    {formatCurrency(total, displayCurrency)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="mb-2 text-xs font-bold text-[#3E3A39]">分類花費佔比</div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_LIST.map((cat) => {
              const amount = categoryTotals[cat.id];
              if (amount <= 0) return null;
              const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
              return (
                <div
                  key={cat.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs ${CATEGORIES[cat.id].badgeClass}`}
                >
                  <span className="font-bold">{cat.label}</span>
                  <span className="font-bold">{formatCurrency(amount, displayCurrency)}</span>
                  <span className="opacity-75">({pct}%)</span>
                </div>
              );
            })}
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#3E3A39] bg-[#F2A497] px-2.5 py-1 text-xs text-[#3E3A39]">
              <Car className="h-3.5 w-3.5 shrink-0" />
              <span className="font-bold">預計交通費用</span>
              <span className="font-bold">
                {formatCurrency(totalTransportCost, displayCurrency)}
              </span>
              <span className="opacity-75">({transportPct}%)</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
