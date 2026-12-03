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
    <section className="no-print rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Coins className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">即時預算統計看板</h2>
            <p className="text-xs text-slate-500">
              自動依目前匯率換算為 <span className="font-semibold text-indigo-600">{displayCurrency}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenBudgetSettings}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          調整預算與匯率
        </button>
      </div>

      {/* 三張核心統計卡片 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* 總花費 */}
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>整趟旅程預估總花費</span>
            <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {formatCurrency(totalSpent, displayCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            共 {trip.days.length} 天 /{' '}
            {trip.days.reduce((acc, d) => acc + d.items.length, 0)} 個項目
            {totalTransportCost > 0 && (
              <span className="ml-1 font-medium text-teal-700">
                （含交通 {formatCurrency(totalTransportCost, displayCurrency)}）
              </span>
            )}
          </div>
        </div>

        {/* 人均花費 */}
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-cyan-50/40 to-white p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>平均每人花費（{travelersCount} 人）</span>
            <Users className="h-3.5 w-3.5 text-cyan-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tracking-tight text-cyan-700">
            {formatCurrency(perPersonSpent, displayCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            總預算上限人均：
            {formatCurrency(convertedBudgetLimit / Math.max(1, travelersCount), displayCurrency)}
          </div>
        </div>

        {/* 預算進度 */}
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-indigo-50/40 to-white p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>總預算使用率</span>
            {isOverBudget ? (
              <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            ) : (
              <PiggyBank className="h-3.5 w-3.5 text-emerald-600" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-extrabold tracking-tight ${
                isOverBudget ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {usageRatio.toFixed(0)}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              上限 {formatCurrency(convertedBudgetLimit, displayCurrency)}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isOverBudget
                  ? 'bg-rose-500'
                  : usageRatio > 85
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(usageRatio, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 每日花費長條圖（點擊可切換選中天數連動地圖） + 分類標籤 */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-3.5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>每日花費分佈（點擊柱狀可定位該日地圖路線）</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {dailyTotals.map(({ day, total }) => {
              const heightPct = Math.max(8, Math.round((total / maxDailyTotal) * 100));
              const isSelected = day.id === selectedDayId;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => onSelectDay(day.id)}
                  className={`group flex flex-col justify-end rounded-xl border p-2 text-left transition ${
                    isSelected
                      ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-300'
                      : 'border-slate-100 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="mb-1.5 flex h-10 w-full items-end">
                    <div
                      className={`w-full rounded-md transition-all ${
                        isSelected
                          ? 'bg-indigo-600'
                          : 'bg-indigo-300/80 group-hover:bg-indigo-400'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-slate-700">Day {day.dayNumber}</div>
                  <div className="truncate text-[11px] font-semibold text-indigo-700">
                    {formatCurrency(total, displayCurrency)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="mb-2 text-xs font-semibold text-slate-600">分類花費佔比</div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_LIST.map((cat) => {
              const amount = categoryTotals[cat.id];
              if (amount <= 0) return null;
              const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
              return (
                <div
                  key={cat.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${CATEGORIES[cat.id].badgeClass}`}
                >
                  <span className="font-semibold">{cat.label}</span>
                  <span className="font-bold">{formatCurrency(amount, displayCurrency)}</span>
                  <span className="opacity-75">({pct}%)</span>
                </div>
              );
            })}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs text-teal-700">
              <Car className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold">預計交通費用</span>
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
