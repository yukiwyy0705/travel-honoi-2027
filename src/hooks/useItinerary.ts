import { arrayMove } from '@dnd-kit/sortable';
import { useCallback, useEffect, useState } from 'react';
import { createBlankTrip, createDefaultHanoiTrip } from '../data/defaultHanoiTrip';
import type { CurrencyCode, DayPlan, ItineraryItem, ItineraryItemInput, TripPlan } from '../types/itinerary';
import { loadTripFromStorage, saveTripToStorage } from '../utils/storage';
import { recalculateDayTimeline, recalculateTripDates } from '../utils/timeline';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useItinerary() {
  const [trip, setTrip] = useState<TripPlan>(() => loadTripFromStorage());
  const [selectedDayId, setSelectedDayId] = useState<string>(() => trip.days[0]?.id || 'day-1');
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [localMutationVersion, setLocalMutationVersion] = useState(0);

  const bumpLocalVersion = useCallback(() => {
    setLocalMutationVersion((v) => v + 1);
  }, []);

  // 自動防抖寫入 LocalStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveTripToStorage(trip);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [trip]);

  // 確保 selectedDayId 永遠指向存在的一天
  useEffect(() => {
    if (!trip.days.some((d) => d.id === selectedDayId) && trip.days.length > 0) {
      setSelectedDayId(trip.days[0].id);
    }
  }, [trip.days, selectedDayId]);

  const updateTripMeta = useCallback(
    (
      patch: Partial<
        Pick<
          TripPlan,
          'name' | 'startDate' | 'travelersCount' | 'budgetLimit' | 'baseCurrency' | 'displayCurrency' | 'exchangeRatesToUSD'
        >
      >
    ) => {
      setTrip((prev) => {
        const nextStartDate = patch.startDate ?? prev.startDate;
        const days =
          patch.startDate && patch.startDate !== prev.startDate
            ? recalculateTripDates(nextStartDate, prev.days)
            : prev.days;
        return {
          ...prev,
          ...patch,
          startDate: nextStartDate,
          days,
          updatedAt: new Date().toISOString(),
        };
      });
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const setDisplayCurrency = useCallback(
    (currency: CurrencyCode) => {
      setTrip((prev) => ({
        ...prev,
        displayCurrency: currency,
        updatedAt: new Date().toISOString(),
      }));
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const addDay = useCallback(() => {
    const newDayId = generateId('day');
    setTrip((prev) => {
      const nextNum = prev.days.length + 1;
      const newDay: DayPlan = {
        id: newDayId,
        dayNumber: nextNum,
        date: prev.startDate,
        title: `第 ${nextNum} 天自由探索`,
        dayStartTime: '09:00',
        items: [],
      };
      const updatedDays = recalculateTripDates(prev.startDate, [...prev.days, newDay]);
      return {
        ...prev,
        days: updatedDays,
        updatedAt: new Date().toISOString(),
      };
    });
    setSelectedDayId(newDayId);
    bumpLocalVersion();
  }, [bumpLocalVersion]);

  const deleteDay = useCallback(
    (dayId: string) => {
      setTrip((prev) => {
        if (prev.days.length <= 1) return prev;
        const filtered = prev.days.filter((d) => d.id !== dayId);
        const updatedDays = recalculateTripDates(prev.startDate, filtered);
        return {
          ...prev,
          days: updatedDays,
          updatedAt: new Date().toISOString(),
        };
      });
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const updateDay = useCallback(
    (dayId: string, patch: Partial<Pick<DayPlan, 'title' | 'dayStartTime'>>) => {
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((day) => {
          if (day.id !== dayId) return day;
          const merged = { ...day, ...patch };
          return patch.dayStartTime !== undefined ? recalculateDayTimeline(merged) : merged;
        }),
        updatedAt: new Date().toISOString(),
      }));
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const addItem = useCallback(
    (dayId: string, input: ItineraryItemInput) => {
      const newId = generateId('item');
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((day) => {
          if (day.id !== dayId) return day;
          const newItem: ItineraryItem = {
            ...input,
            id: newId,
            endTime: input.startTime,
          };
          return recalculateDayTimeline({
            ...day,
            items: [...day.items, newItem],
          });
        }),
        updatedAt: new Date().toISOString(),
      }));
      setSelectedDayId(dayId);
      setFocusedItemId(newId);
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const updateItem = useCallback(
    (dayId: string, itemId: string, input: ItineraryItemInput) => {
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((day) => {
          if (day.id !== dayId) return day;
          const updatedItems = day.items.map((item) =>
            item.id === itemId ? { ...input, id: item.id, endTime: input.startTime } : item
          );
          return recalculateDayTimeline({ ...day, items: updatedItems });
        }),
        updatedAt: new Date().toISOString(),
      }));
      setFocusedItemId(itemId);
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const deleteItem = useCallback(
    (dayId: string, itemId: string) => {
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((day) => {
          if (day.id !== dayId) return day;
          return recalculateDayTimeline({
            ...day,
            items: day.items.filter((item) => item.id !== itemId),
          });
        }),
        updatedAt: new Date().toISOString(),
      }));
      setFocusedItemId((prev) => (prev === itemId ? null : prev));
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  /** 支援同日拖曳排序及跨天數拖曳，並對涉及的天數重新計算時間軸 */
  const moveItem = useCallback((activeId: string, overId: string) => {
    if (activeId === overId) return;

    let destDayToSelect: string | null = null;

    setTrip((prev) => {
      const sourceDayIndex = prev.days.findIndex((d) => d.items.some((i) => i.id === activeId));
      if (sourceDayIndex === -1) return prev;

      const sourceDay = prev.days[sourceDayIndex];
      const activeItemIndex = sourceDay.items.findIndex((i) => i.id === activeId);
      const activeItem = sourceDay.items[activeItemIndex];

      // 判斷目標是某張卡片還是某個 DayColumn 容器
      let destDayIndex = prev.days.findIndex((d) => d.items.some((i) => i.id === overId));
      let destItemIndex = -1;

      if (destDayIndex !== -1) {
        destItemIndex = prev.days[destDayIndex].items.findIndex((i) => i.id === overId);
      } else {
        destDayIndex = prev.days.findIndex((d) => d.id === overId);
        if (destDayIndex !== -1) {
          destItemIndex = prev.days[destDayIndex].items.length;
        }
      }

      if (destDayIndex === -1) return prev;
      destDayToSelect = prev.days[destDayIndex].id;

      const nextDays = [...prev.days];

      if (sourceDayIndex === destDayIndex) {
        if (destItemIndex === -1 || activeItemIndex === destItemIndex) return prev;
        const reordered = arrayMove(sourceDay.items, activeItemIndex, destItemIndex);
        nextDays[sourceDayIndex] = recalculateDayTimeline({
          ...sourceDay,
          items: reordered,
        });
      } else {
        const destDay = prev.days[destDayIndex];
        const nextSourceItems = sourceDay.items.filter((i) => i.id !== activeId);
        const nextDestItems = [...destDay.items];
        const insertIndex = destItemIndex >= 0 ? destItemIndex : nextDestItems.length;
        nextDestItems.splice(insertIndex, 0, activeItem);

        nextDays[sourceDayIndex] = recalculateDayTimeline({
          ...sourceDay,
          items: nextSourceItems,
        });
        nextDays[destDayIndex] = recalculateDayTimeline({
          ...destDay,
          items: nextDestItems,
        });
      }

      return {
        ...prev,
        days: nextDays,
        updatedAt: new Date().toISOString(),
      };
    });

    if (destDayToSelect) {
      setSelectedDayId(destDayToSelect);
    }
    bumpLocalVersion();
  }, [bumpLocalVersion]);

  const importTrip = useCallback(
    (newTrip: TripPlan) => {
      setTrip(newTrip);
      setSelectedDayId(newTrip.days[0]?.id || 'day-1');
      setFocusedItemId(null);
      bumpLocalVersion();
    },
    [bumpLocalVersion]
  );

  const replaceTripFromCloud = useCallback((remoteTrip: TripPlan) => {
    setTrip(remoteTrip);
  }, []);

  const resetToSampleTrip = useCallback(() => {
    const sample = createDefaultHanoiTrip();
    setTrip(sample);
    setSelectedDayId(sample.days[0]?.id || 'day-1');
    setFocusedItemId(null);
    bumpLocalVersion();
  }, [bumpLocalVersion]);

  const resetToBlankTrip = useCallback(() => {
    const blank = createBlankTrip();
    setTrip(blank);
    setSelectedDayId(blank.days[0]?.id || 'day-1');
    setFocusedItemId(null);
    bumpLocalVersion();
  }, [bumpLocalVersion]);

  return {
    trip,
    localMutationVersion,
    selectedDayId,
    setSelectedDayId,
    focusedItemId,
    setFocusedItemId,
    updateTripMeta,
    setDisplayCurrency,
    addDay,
    deleteDay,
    updateDay,
    addItem,
    updateItem,
    deleteItem,
    moveItem,
    importTrip,
    replaceTripFromCloud,
    resetToSampleTrip,
    resetToBlankTrip,
  };
}
