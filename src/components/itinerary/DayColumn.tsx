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

const DAY_PILL_BG = [
  'bg-[#A8D3E6]',
  'bg-[#F6D27A]',
  'bg-[#B9DAA5]',
  'bg-[#F2A497]',
  'bg-[#A8D3E6]',
  'bg-[#F6D27A]',
];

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
  const badgeBg = DAY_PILL_BG[(day.dayNumber - 1) % DAY_PILL_BG.length];

  return (
    <article
      id={`day-section-${day.id}`}
      onClick={onSelectDay}
      className="ehon-card animate-day-bounce bg-[#FFFCF6] p-4 sm:p-5"
    >
      {/* 單日標題列（手機與桌面皆自動換行不擠壓） */}
      <div className="space-y-2.5 border-b-2 border-dashed border-[#3E3A39]/25 pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border-2 border-[#3E3A39] px-3 py-0.5 text-xs font-bold text-[#3E3A39] ${badgeBg}`}
            >
              Day {day.dayNumber}
            </span>
            <span className="shrink-0 whitespace-nowrap text-xs font-bold text-[#3E3A39]/75">
              {formatDisplayDate(day.date)}
            </span>
            {isSelectedForMap && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#3E3A39] bg-[#B9DAA5] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39]">
                <Map className="h-3 w-3 shrink-0" />
                地圖顯示中
              </span>
            )}
          </div>

          {/* 出發時間、當日花費小計與刪除 */}
          <div
            className="flex flex-wrap items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <label className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold text-[#3E3A39]">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>出發</span>
              <input
                type="time"
                value={day.dayStartTime}
                onChange={(e) => onUpdateDay({ dayStartTime: e.target.value })}
                className="bg-transparent font-bold text-[#3E3A39] focus:outline-none"
              />
            </label>

            <div className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#3E3A39] bg-[#F6D27A] px-3 py-1 text-xs font-bold text-[#3E3A39]">
              當日 {formatCurrency(dayTotal, displayCurrency)}
            </div>

            {canDeleteDay && (
              <button
                type="button"
                onClick={onDeleteDay}
                title={`刪除 Day ${day.dayNumber}`}
                className="shrink-0 rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF] p-1.5 text-[#3E3A39] transition hover:bg-[#F2A497]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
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
          className="w-full rounded-xl border-2 border-transparent bg-transparent px-1.5 py-0.5 text-base font-bold text-[#3E3A39] hover:border-[#3E3A39]/30 focus:border-[#3E3A39] focus:bg-[#FFFFFF] focus:outline-none"
        />
      </div>

      {/* 可放置時間軸景點清單 */}
      <div
        ref={setNodeRef}
        className={`mt-4 min-h-[72px] space-y-2 rounded-2xl transition ${
          isOver ? 'border-2 border-dashed border-[#3E3A39] bg-[#F6D27A]/30 p-2' : ''
        }`}
      >
        <SortableContext
          items={day.items.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          {day.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#3E3A39]/35 bg-[#FFFFFF] py-8 text-center">
              <p className="text-xs font-bold text-[#3E3A39]/65">
                這一天尚未安排景點，可從其他天數拖曳過來或點擊下方新增
              </p>
            </div>
          ) : (
            day.items.map((item, idx) => {
              const nextStop =
                day.items[idx + 1] ||
                (idx === day.items.length - 1
                  ? day.items.find(
                      (candidate) => candidate.category === 'stay' && candidate.id !== item.id
                    )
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
      <div className="mt-4 pt-1" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => {
            onSelectDay();
            onAddItem();
          }}
          className="ehon-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#B9DAA5] py-2.5 text-xs font-bold text-[#3E3A39] hover:bg-[#a6cf8e]"
        >
          <Plus className="h-4 w-4" />
          新增景點到 Day {day.dayNumber}
        </button>
      </div>
    </article>
  );
}
