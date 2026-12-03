import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Plane,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_ACCOMMODATIONS, DEFAULT_FLIGHTS } from '../../data/defaultHanoiTrip';
import type { ChecklistItem, TripPlan } from '../../types/itinerary';
import { calculateTripTotal, formatCurrency } from '../../utils/currency';
import { HanoiHeroSvg } from '../illustrations/HanoiHeroSvg';

interface HomeDashboardProps {
  trip: TripPlan;
  checklists: ChecklistItem[];
  onGoToItinerary: () => void;
  onGoToChecklists: () => void;
  onGoToBudget: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getCountdown(targetIso: string): CountdownParts {
  const target = new Date(targetIso).getTime();
  const diff = target - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

const STAY_BG: Record<'yellow' | 'sky' | 'green' | 'coral', string> = {
  yellow: 'bg-[#F6D27A]',
  sky: 'bg-[#A8D3E6]',
  green: 'bg-[#B9DAA5]',
  coral: 'bg-[#F2A497]',
};

export function HomeDashboard({
  trip,
  checklists,
  onGoToItinerary,
  onGoToChecklists,
  onGoToBudget,
}: HomeDashboardProps) {
  const departureIso = `${trip.startDate}T07:35:00+08:00`;
  const [countdown, setCountdown] = useState<CountdownParts>(() => getCountdown(departureIso));

  useEffect(() => {
    setCountdown(getCountdown(departureIso));
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(departureIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [departureIso]);

  const endDate = trip.days[trip.days.length - 1]?.date || trip.startDate;
  const totalSpent = calculateTripTotal(trip, trip.displayCurrency);
  const perPerson = totalSpent / Math.max(1, trip.travelersCount);

  const doneCount = checklists.filter((c) => c.checked).length;

  return (
    <div className="space-y-6">
      {/* 首頁主卡片：手繪插圖 ＋ 標題 ＋ 出發倒數 */}
      <section className="ehon-card overflow-hidden bg-[#FFFCF6]">
        <div className="border-b-[3px] border-[#3E3A39] bg-[#A8D3E6]">
          <HanoiHeroSvg />
        </div>

        <div className="p-5 sm:p-6">
          {/* 目的地與成員彩色膠囊標籤 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border-2 border-[#3E3A39] bg-[#F2A497] px-3 py-0.5 text-xs font-bold text-[#3E3A39]">
              河內・下龍灣・朔山 Villa
            </span>
            <span className="inline-flex items-center rounded-full border-2 border-[#3E3A39] bg-[#B9DAA5] px-3 py-0.5 text-xs font-bold text-[#3E3A39]">
              {trip.travelersCount} 人同行（2女1男）
            </span>
            <span className="inline-flex items-center rounded-full border-2 border-[#3E3A39] bg-[#A8D3E6] px-3 py-0.5 text-xs font-bold text-[#3E3A39]">
              Chill 風景美食團
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#3E3A39] sm:text-3xl">
            {trip.name}
          </h1>
          <p className="mt-1 text-sm text-[#3E3A39]/75">
            {trip.startDate.replace(/-/g, '.')} — {endDate.replace(/-/g, '.')} · 共{' '}
            {trip.days.length} 天 {Math.max(0, trip.days.length - 1)} 夜
          </p>

          {/* 4 格出發倒數計時器（首格山吹黃 #F6D27A，完全呼應繪本參考圖） */}
          <div className="mt-4 grid grid-cols-4 gap-2.5 sm:max-w-lg sm:gap-3">
            <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#F6D27A] py-3 text-center">
              <div className="text-2xl font-bold tabular-nums text-[#3E3A39] sm:text-3xl">
                {String(countdown.days).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#3E3A39]">天</div>
            </div>
            <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#FFFCF6] py-3 text-center">
              <div className="text-2xl font-bold tabular-nums text-[#3E3A39] sm:text-3xl">
                {String(countdown.hours).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-xs text-[#3E3A39]/80">時</div>
            </div>
            <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#FFFCF6] py-3 text-center">
              <div className="text-2xl font-bold tabular-nums text-[#3E3A39] sm:text-3xl">
                {String(countdown.minutes).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-xs text-[#3E3A39]/80">分</div>
            </div>
            <div className="rounded-2xl border-[3px] border-[#3E3A39] bg-[#FFFCF6] py-3 text-center">
              <div className="text-2xl font-bold tabular-nums text-[#3E3A39] sm:text-3xl">
                {String(countdown.seconds).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-xs text-[#3E3A39]/80">秒</div>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-[#3E3A39]/70">
            {countdown.isPast
              ? '旅程已經出發！祝旅途愉快！'
              : `距離 UO540 香港起飛（${trip.startDate} 07:35 HKG → 08:50 HAN）`}
          </p>

          {/* 快速跳轉按鈕 */}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onGoToItinerary}
              className="ehon-btn inline-flex items-center gap-1.5 bg-[#F6D27A] px-4 py-2 text-sm font-bold text-[#3E3A39] hover:bg-[#f2c65e]"
            >
              <Sparkles className="h-4 w-4" />
              查看每日行程時間軸
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onGoToBudget}
              className="ehon-btn inline-flex items-center gap-1.5 bg-[#FFFCF6] px-4 py-2 text-sm font-bold text-[#3E3A39] hover:bg-[#F6D27A]/30"
            >
              預算總計：{formatCurrency(totalSpent, trip.displayCurrency)}（人均{' '}
              {formatCurrency(perPerson, trip.displayCurrency)}）
            </button>
          </div>
        </div>
      </section>

      {/* 航班資訊卡片 */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#3E3A39] bg-[#F2A497] text-[#3E3A39]">
            <Plane className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-[#3E3A39]">航班資訊</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DEFAULT_FLIGHTS.map((flight) => {
            const isOutbound = flight.direction === 'outbound';
            return (
              <div
                key={flight.id}
                className={`ehon-card p-4 sm:p-5 ${
                  isOutbound ? 'bg-[#FDF1EE]' : 'bg-[#EEF7FB]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border-2 border-[#3E3A39] px-3 py-0.5 text-xs font-bold text-[#3E3A39] ${
                        isOutbound ? 'bg-[#F2A497]' : 'bg-[#A8D3E6]'
                      }`}
                    >
                      <Plane className="h-3 w-3" />
                      {flight.label}
                    </span>
                    <span className="text-sm font-bold text-[#3E3A39]">{flight.dateText}</span>
                  </div>
                  <span className="rounded-lg border-2 border-[#3E3A39] bg-[#FFFCF6] px-2.5 py-0.5 text-xs font-bold text-[#3E3A39]">
                    {flight.flightNo}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-3xl font-bold tabular-nums text-[#3E3A39]">
                      {flight.departTime}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#3E3A39]">
                      {flight.departCode}
                    </div>
                    <div className="text-xs text-[#3E3A39]/75">{flight.departAirport}</div>
                  </div>

                  <div className="flex flex-col items-center text-center">
                    <Plane className="h-4 w-4 text-[#3E3A39]" />
                    <div className="my-1 h-[2px] w-16 border-t-2 border-dashed border-[#3E3A39]" />
                    <span className="text-xs font-bold text-[#3E3A39]/80">
                      {flight.durationText}
                    </span>
                  </div>

                  <div className="text-right">
                    <div className="text-3xl font-bold tabular-nums text-[#3E3A39]">
                      {flight.arriveTime}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#3E3A39]">
                      {flight.arriveCode}
                    </div>
                    <div className="text-xs text-[#3E3A39]/75">{flight.arriveAirport}</div>
                  </div>
                </div>

                <p className="mt-3 rounded-xl border-2 border-[#3E3A39] bg-[#FFFCF6] px-3 py-2 text-xs text-[#3E3A39]/85">
                  {flight.airline} · {flight.note}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 住宿資訊卡片（主打 2 房私隱＋泳池 Villa） */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#3E3A39] bg-[#A8D3E6] text-[#3E3A39]">
            <BedDouble className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-[#3E3A39]">住宿資訊（2 房 Villa / 露台房）</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {DEFAULT_ACCOMMODATIONS.map((stay) => (
            <div key={stay.id} className="ehon-card flex flex-col justify-between bg-[#FFFCF6] p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`rounded-full border-2 border-[#3E3A39] px-2.5 py-0.5 text-xs font-bold text-[#3E3A39] ${
                      STAY_BG[stay.accentColor]
                    }`}
                  >
                    {stay.nightsLabel}
                  </span>
                  <span className="text-xs font-bold text-[#3E3A39]/70">{stay.dates}</span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-[#3E3A39]">{stay.name}</h3>
                <p className="mt-1 text-xs font-bold text-[#3E3A39]/75">{stay.area}</p>
                <p className="mt-1.5 rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#3E3A39]">
                  房型：{stay.roomType}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#3E3A39]/80">{stay.notes}</p>
              </div>

              <div className="mt-3 pt-2">
                <a
                  href={stay.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ehon-btn inline-flex items-center gap-1 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#3E3A39] hover:bg-[#A8D3E6]"
                >
                  Google Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 待辦與出發前清單快速入口 */}
      <section className="ehon-card bg-[#FFFCF6] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-[#3E3A39] bg-[#B9DAA5] text-[#3E3A39]">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#3E3A39]">
                待辦・出發前・行李清單進度
              </h2>
              <p className="text-xs text-[#3E3A39]/75">
                已完成 {doneCount} / {checklists.length} 項，點這裡打勾管理
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToChecklists}
            className="ehon-btn inline-flex items-center gap-1.5 bg-[#B9DAA5] px-4 py-2 text-xs font-bold text-[#3E3A39] hover:bg-[#a6cf8e]"
          >
            <CheckCircle2 className="h-4 w-4" />
            前往打勾清單
          </button>
        </div>
      </section>
    </div>
  );
}
