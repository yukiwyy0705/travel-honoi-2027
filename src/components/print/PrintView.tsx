import { ArrowLeft, Printer } from 'lucide-react';
import { CATEGORIES, TRANSPORT_MODES } from '../../constants/currencies';
import type { TripPlan } from '../../types/itinerary';
import {
  calculateDayTotal,
  calculateTotalTransportCost,
  calculateTripTotal,
  convertCurrency,
  formatCurrency,
} from '../../utils/currency';
import { formatDisplayDate, formatDuration } from '../../utils/timeline';

interface PrintViewProps {
  trip: TripPlan;
  onExitPrintMode: () => void;
}

export function PrintView({ trip, onExitPrintMode }: PrintViewProps) {
  const totalSpent = calculateTripTotal(trip, trip.displayCurrency);
  const totalTransport = calculateTotalTransportCost(trip, trip.displayCurrency);
  const perPerson = totalSpent / Math.max(1, trip.travelersCount);

  return (
    <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
      {/* 工具列（列印時自動隱藏） */}
      <div className="no-print mx-auto mb-5 flex max-w-4xl items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
        <button
          type="button"
          onClick={onExitPrintMode}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          返回編輯模式
        </button>
        <div className="text-xs text-slate-500">
          列印友善 A4 預覽（可直接列印或另存為 PDF）
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Printer className="h-4 w-4" />
          立即列印 / 儲存 PDF
        </button>
      </div>

      {/* A4 文件紙張主體 */}
      <main className="print-only-page mx-auto max-w-4xl rounded-2xl bg-white p-8 shadow-md print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        {/* 旅程表頭與預算摘要 */}
        <div className="border-b-2 border-slate-900 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-indigo-600 uppercase">
                Travel Itinerary Summary
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">{trip.name}</h1>
              <p className="mt-1 text-sm text-slate-600">
                出發日期：{trip.startDate} ｜ 共 {trip.days.length} 天 ｜ 同行 {trip.travelersCount} 人
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
              <div className="text-xs text-slate-500">
                預估總花費（顯示幣別：{trip.displayCurrency}）
              </div>
              <div className="text-xl font-extrabold text-slate-900">
                {formatCurrency(totalSpent, trip.displayCurrency)}
              </div>
              <div className="text-xs font-medium text-slate-600">
                平均每人 {formatCurrency(perPerson, trip.displayCurrency)}
              </div>
              {totalTransport > 0 && (
                <div className="mt-0.5 text-[11px] font-medium text-teal-700">
                  含預計交通費用 {formatCurrency(totalTransport, trip.displayCurrency)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 逐日時間表 */}
        <div className="mt-6 space-y-6">
          {trip.days.map((day) => {
            const dayTotal = calculateDayTotal(
              day,
              trip.displayCurrency,
              trip.exchangeRatesToUSD
            );
            return (
              <section key={day.id} className="break-inside-avoid-page">
                <div className="mb-2.5 flex items-baseline justify-between border-b border-slate-300 pb-1.5">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Day {day.dayNumber} · {formatDisplayDate(day.date)} — {day.title}
                  </h2>
                  <span className="text-xs font-bold text-slate-700">
                    當日小計：{formatCurrency(dayTotal, trip.displayCurrency)}
                  </span>
                </div>

                {day.items.length === 0 ? (
                  <p className="py-2 text-xs text-slate-400">（當日未安排景點）</p>
                ) : (
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="w-24 px-2 py-1.5 font-bold">時間</th>
                        <th className="px-2 py-1.5 font-bold">地點與備註</th>
                        <th className="w-28 px-2 py-1.5 font-bold">停留 / 交通</th>
                        <th className="w-24 px-2 py-1.5 text-right font-bold">預估花費</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {day.items.map((item, idx) => {
                        const converted = convertCurrency(
                          item.cost,
                          item.costCurrency,
                          trip.displayCurrency,
                          trip.exchangeRatesToUSD
                        );
                        const tCost = item.transportCost || 0;
                        const convertedTransport =
                          item.transportMode !== 'none' && tCost > 0
                            ? convertCurrency(
                                tCost,
                                item.transportCostCurrency || item.costCurrency,
                                trip.displayCurrency,
                                trip.exchangeRatesToUSD
                              )
                            : 0;
                        return (
                          <tr key={item.id} className="align-top">
                            <td className="px-2 py-2 font-mono font-bold text-slate-800">
                              {item.startTime}–{item.endTime}
                            </td>
                            <td className="px-2 py-2">
                              <div className="font-bold text-slate-900">
                                {idx + 1}. {item.title}{' '}
                                <span className="ml-1 font-normal text-slate-500">
                                  [{CATEGORIES[item.category].label}]
                                </span>
                              </div>
                              {item.address && (
                                <div className="mt-0.5 text-[11px] text-slate-500">
                                  地址：{item.address}
                                </div>
                              )}
                              {item.notes && (
                                <div className="mt-0.5 text-[11px] text-slate-600">
                                  備註：{item.notes}
                                </div>
                              )}
                            </td>
                            <td className="px-2 py-2 text-[11px] text-slate-600">
                              <div>停留 {formatDuration(item.durationMinutes)}</div>
                              {item.transportMode !== 'none' &&
                                (idx < day.items.length - 1 || tCost > 0) && (
                                  <div className="mt-0.5 text-slate-500">
                                    → {TRANSPORT_MODES[item.transportMode].label}{' '}
                                    {item.travelMinutes > 0 ? `${item.travelMinutes}m` : ''}
                                    {convertedTransport > 0 && (
                                      <span className="ml-1 font-semibold text-emerald-700">
                                        ({formatCurrency(convertedTransport, trip.displayCurrency)})
                                      </span>
                                    )}
                                  </div>
                                )}
                            </td>
                            <td className="px-2 py-2 text-right font-semibold text-slate-900">
                              {item.cost > 0
                                ? formatCurrency(converted, trip.displayCurrency)
                                : '—'}
                              {convertedTransport > 0 && (
                                <div className="text-[10px] font-normal text-emerald-700">
                                  +交通 {formatCurrency(convertedTransport, trip.displayCurrency)}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
