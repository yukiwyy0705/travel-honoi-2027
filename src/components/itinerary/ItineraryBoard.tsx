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
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { DayPlan, ItineraryItem, TripPlan } from '../../types/itinerary';
import { formatDisplayDate } from '../../utils/timeline';
import { DayColumn } from './DayColumn';

interface ItineraryBoardProps {
  trip: TripPlan;
  selectedDayId: string;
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

  const handleDayJump = (dayId: string) => {
    onSelectDay(dayId);
    const el = document.getElementById(`day-section-${dayId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="space-y-4">
      {/* 天數快速切換列（同時切換右側地圖顯示天數） */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {trip.days.map((day) => {
            const isSelected = day.id === selectedDayId;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => handleDayJump(day.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Day {day.dayNumber}{' '}
                <span className="font-normal opacity-80">
                  {formatDisplayDate(day.date).split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddDay}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" />
          新增天數
        </button>
      </div>

      {/* 拖曳時間軸清單 */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="space-y-4">
          {trip.days.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              canDeleteDay={trip.days.length > 1}
              isSelectedForMap={day.id === selectedDayId}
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
            <div className="rounded-xl border-2 border-indigo-500 bg-white/95 p-3.5 shadow-xl backdrop-blur-xs">
              <div className="text-xs font-bold text-indigo-600">
                {activeItem.startTime} – {activeItem.endTime}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">{activeItem.title}</div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
