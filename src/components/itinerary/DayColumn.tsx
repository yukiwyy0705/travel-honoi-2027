import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Clock, Map, Plus, Trash2 } from 'lucide-react';
import type { CurrencyCode, DayPlan, ItineraryItem } from '../../types/itinerary';
import { calculateDayTotal, formatCurrency } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/timeline';
import { ActivityCard } from './ActivityCard';

interface DayColumnProps {
  day: DayPlan;
  canDeleteDay: boolean;
  isSelectedForMap: boolean;
  displayCurrency: CurrencyCode;
  exchangeRatesToUSD: Record<CurrencyCode, number>;
  focusedItemId: string | null;
  onSelectDay: () => void;
  onUpdateDay: (patch: Partial<Pick<DayPlan, 'title' | 'dayStartTime'>>) => void;
  onDeleteDay: () => void;
  onAddItem: () => void;
  onEditItem: (item: ItineraryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onFocusItemOnMap: (itemId: string) => void;
}

export function DayColumn({
  day,
  canDeleteDay,
  isSelectedForMap,
  displayCurrency,
  exchangeRatesToUSD,
  focusedItemId,
  onSelectDay,
  onUpdateDay,
  onDeleteDay,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onFocusItemOnMap,
}: DayColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: day.id,
  });

  const dayTotal = calculateDayTotal(day, displayCurrency, exchangeRatesToUSD);

  return (
    <article
      id={`day-section-${day.id}`}
      onClick={onSelectDay}
      className={`rounded-2xl border bg-white p-4 transition sm:p-5 ${
        isSelectedForMap
          ? 'border-indigo-400 shadow-md ring-2 ring-indigo-100'
          : 'border-slate-200/90 shadow-xs hover:border-slate-300'
      }`}
    >
      {/* 單日標題列 */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                isSelectedForMap
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-white'
              }`}
            >
              Day {day.dayNumber}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {formatDisplayDate(day.date)}
            </span>
            {isSelectedForMap && (
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-700 border border-cyan-200">
                <Map className="h-3 w-3" />
                地圖路線顯示中
              </span>
            )}
          </div>

          <input
            type="text"
            value={day.title}
            onClick={(e) => {
              e.stopPropagation();
              onSelectDay();
            }}
            onChange={(e) => onUpdateDay({ title: e.target.value })}
            aria-label={`Day ${day.dayNumber} 主題`}
            className="mt-2 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-base font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none"
          />
        </div>

        {/* 右側出發時間、小計與刪除 */}
        <div
          className="flex flex-wrap items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            <span>出發</span>
            <input
              type="time"
              value={day.dayStartTime}
              onChange={(e) => onUpdateDay({ dayStartTime: e.target.value })}
              className="bg-transparent font-semibold text-slate-800 focus:outline-none"
            />
          </label>

          <div className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
            當日 {formatCurrency(dayTotal, displayCurrency)}
          </div>

          {canDeleteDay && (
            <button
              type="button"
              onClick={onDeleteDay}
              title={`刪除 Day ${day.dayNumber}`}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 可放置景點清單 */}
      <div
        ref={setNodeRef}
        className={`mt-3.5 min-h-[72px] space-y-2 rounded-xl transition ${
          isOver ? 'bg-indigo-50/70 p-2 ring-2 ring-dashed ring-indigo-300' : ''
        }`}
      >
        <SortableContext
          items={day.items.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          {day.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center">
              <p className="text-xs font-medium text-slate-500">
                這一天尚未安排景點，可從其他天數拖曳過來或點擊下方新增
              </p>
            </div>
          ) : (
            day.items.map((item, idx) => {
              const nextStop =
                day.items[idx + 1] ||
                (idx === day.items.length - 1
                  ? day.items.find((candidate) => candidate.category === 'stay' && candidate.id !== item.id)
                  : undefined);
              return (
                <ActivityCard
                  key={item.id}
                  item={item}
                  nextItem={nextStop}
                  index={idx}
                  isLast={idx === day.items.length - 1}
                  displayCurrency={displayCurrency}
                  exchangeRatesToUSD={exchangeRatesToUSD}
                  isFocused={focusedItemId === item.id}
                  onEdit={() => onEditItem(item)}
                  onDelete={() => onDeleteItem(item.id)}
                  onFocusOnMap={() => {
                    onSelectDay();
                    onFocusItemOnMap(item.id);
                  }}
                />
              );
            })
          )}
        </SortableContext>
      </div>

      {/* 新增景點按鈕 */}
      <div className="mt-3.5 pt-1" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => {
            onSelectDay();
            onAddItem();
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 py-2 text-xs font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"
        >
          <Plus className="h-4 w-4" />
          新增景點到 Day {day.dayNumber}
        </button>
      </div>
    </article>
  );
}
