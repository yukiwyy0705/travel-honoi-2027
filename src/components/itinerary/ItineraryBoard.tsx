import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Layers, Plus } from 'lucide-react';
import { useState } from 'react';
import type { DayPlan, ItineraryItem, TripPlan } from '../../types/itinerary';
import { formatDisplayDate } from '../../utils/timeline';
import { DayColumn } from './DayColumn';

interface ItineraryBoardProps {
  trip: TripPlan;
  selectedDayId: string;
  activeMapDayId: string;
  focusedItemId: string | null;
  onSelectDay: (dayId: string) => void;
  onAddDay: () => void;
  onDeleteDay: (dayId: string) => void;
  onUpdateDay: (dayId: string, patch: Partial<Pick<DayPlan, 'title' | 'dayStartTime'>>) => void;
  onAddItemClick: (dayId: string) => void;
  onEditItemClick: (dayId: string, item: ItineraryItem) => void;
  onDeleteItem: (dayId: string, itemId: string) => void;
  onMoveItem: (activeId: string, overId: string) => void;
  onFocusItemOnMap: (itemId: string) => void;
}

export function ItineraryBoard({
  trip,
  selectedDayId,
  activeMapDayId,
  focusedItemId,
  onSelectDay,
  onAddDay,
  onDeleteDay,
  onUpdateDay,
  onAddItemClick,
  onEditItemClick,
  onDeleteItem,
  onMoveItem,
  onFocusItemOnMap,
}: ItineraryBoardProps) {
  const [activeItem, setActiveItem] = useState<ItineraryItem | null>(null);
  const [showAllDaysList, setShowAllDaysList] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    for (const day of trip.days) {
      const found = day.items.find((i) => i.id === id);
      if (found) {
        setActiveItem(found);
        break;
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveItem(null);
    const { active, over } = event;
    if (!over) return;
    onMoveItem(String(active.id), String(over.id));
  };

  const visibleDays = showAllDaysList
    ? trip.days
    : trip.days.filter((d) => d.id === selectedDayId);

  return (
    <div className="space-y-4">
      {/* 上方日期切換列（點擊有彈跳效果，並可切換全部展開以跨日拖曳） */}
      <div className="ehon-card bg-[#FFFCF6] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {trip.days.map((day) => {
              const isSelected = !showAllDaysList && day.id === selectedDayId;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => {
                    setShowAllDaysList(false);
                    onSelectDay(day.id);
                  }}
                  className={`shrink-0 rounded-2xl border-2 border-[#3E3A39] px-3 py-1.5 text-xs font-bold transition ${
                    isSelected
                      ? 'animate-pill-pop bg-[#F6D27A] text-[#3E3A39]'
                      : 'bg-[#FFFFFF] text-[#3E3A39]/80 hover:bg-[#F6D27A]/40'
                  }`}
                >
                  <div>Day {day.dayNumber}</div>
                  <div className="text-[10px] font-normal text-[#3E3A39]/75">
                    {formatDisplayDate(day.date).split(' ')[0]}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAllDaysList((v) => !v)}
              className={`ehon-btn inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#3E3A39] ${
                showAllDaysList ? 'bg-[#A8D3E6]' : 'bg-[#FFFFFF] hover:bg-[#A8D3E6]/40'
              }`}
              title="展開全部天數以跨日拖曳景點"
            >
              <Layers className="h-3.5 w-3.5" />
              {showAllDaysList ? '返回單日' : '全部展開／跨日拖曳'}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAllDaysList(false);
                onAddDay();
              }}
              className="ehon-btn inline-flex items-center gap-1 bg-[#B9DAA5] px-3 py-1.5 text-xs font-bold text-[#3E3A39] hover:bg-[#a6cf8e]"
            >
              <Plus className="h-3.5 w-3.5" />
              新增天數
            </button>
          </div>
        </div>
      </div>

      {/* 拖曳時間軸清單 */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="space-y-4">
          {visibleDays.map((day) => (
            <DayColumn
              key={`${day.id}-${showAllDaysList ? 'all' : 'single'}`}
              day={day}
              canDeleteDay={trip.days.length > 1}
              isSelectedForMap={day.id === activeMapDayId}
              displayCurrency={trip.displayCurrency}
              exchangeRatesToUSD={trip.exchangeRatesToUSD}
              focusedItemId={focusedItemId}
              onSelectDay={() => onSelectDay(day.id)}
              onUpdateDay={(patch) => onUpdateDay(day.id, patch)}
              onDeleteDay={() => onDeleteDay(day.id)}
              onAddItem={() => onAddItemClick(day.id)}
              onEditItem={(item) => onEditItemClick(day.id, item)}
              onDeleteItem={(itemId) => onDeleteItem(day.id, itemId)}
              onFocusItemOnMap={onFocusItemOnMap}
            />
          ))}
        </div>

        <DragOverlay>
          {activeItem ? (
            <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#F6D27A] p-3.5">
              <div className="text-xs font-bold text-[#3E3A39]">
                {activeItem.startTime} – {activeItem.endTime}
              </div>
              <div className="mt-1 text-sm font-bold text-[#3E3A39]">{activeItem.title}</div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
