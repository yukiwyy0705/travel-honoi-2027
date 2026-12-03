import type { DayPlan } from '../types/itinerary';

/** 將 "HH:mm" 轉換為自當日 00:00 起算的總分鐘數 */
export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 9 * 60;
  const hours = Math.min(Math.max(Number(match[1]), 0), 23);
  const minutes = Math.min(Math.max(Number(match[2]), 0), 59);
  return hours * 60 + minutes;
}

/** 將總分鐘數轉換回 "HH:mm"（支援超過 24:00 時自動取模） */
export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** 計算單個景點是否跨越午夜（結束時間數值小於開始時間或總計 >= 1440） */
export function isOvernightSpan(startTime: string, durationMinutes: number): boolean {
  return parseTimeToMinutes(startTime) + Math.max(0, durationMinutes) >= 1440;
}

/** 格式化分鐘數為易讀時長 */
export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return '0 分鐘';
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs > 0 && mins > 0) return `${hrs} 小時 ${mins} 分鐘`;
  if (hrs > 0) return `${hrs} 小時`;
  return `${mins} 分鐘`;
}

/** 依順序重新計算單日所有景點的 startTime 與 endTime */
export function recalculateDayTimeline(day: DayPlan): DayPlan {
  let prevEndAbsolute = parseTimeToMinutes(day.dayStartTime || '09:00');
  let prevTravelMinutes = 0;

  const updatedItems = day.items.map((item, index) => {
    const duration = Math.max(0, Number(item.durationMinutes) || 0);
    const travel = Math.max(0, Number(item.travelMinutes) || 0);

    let startAbsolute: number;
    if (item.isTimePinned && item.startTime) {
      startAbsolute = parseTimeToMinutes(item.startTime);
    } else if (index === 0) {
      startAbsolute = parseTimeToMinutes(day.dayStartTime || '09:00');
    } else {
      startAbsolute = prevEndAbsolute + prevTravelMinutes;
    }

    const endAbsolute = startAbsolute + duration;
    prevEndAbsolute = endAbsolute;
    prevTravelMinutes = travel;

    return {
      ...item,
      startTime: formatMinutesToTime(startAbsolute),
      endTime: formatMinutesToTime(endAbsolute),
    };
  });

  return {
    ...day,
    items: updatedItems,
  };
}

/** 依 trip.startDate 重新計算每日 dayNumber (1..N) 與 date ("YYYY-MM-DD") */
export function recalculateTripDates(startDate: string, days: DayPlan[]): DayPlan[] {
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : '2027-03-24';
  const [year, month, day] = baseDate.split('-').map(Number);

  return days.map((dayPlan, index) => {
    const dt = new Date(Date.UTC(year, month - 1, day + index));
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return {
      ...dayPlan,
      dayNumber: index + 1,
      date: `${yyyy}-${mm}-${dd}`,
    };
  });
}

/** 將 YYYY-MM-DD 格式化為友善的 MM/DD (週X) */
export function formatDisplayDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const wd = weekdays[dt.getUTCDay()];
  return `${m}/${d} (週${wd})`;
}
