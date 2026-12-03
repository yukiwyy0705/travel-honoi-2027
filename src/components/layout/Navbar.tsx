import {
  CalendarDays,
  CheckSquare,
  Map,
  SlidersHorizontal,
  Sun,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CURRENCIES, CURRENCY_LIST } from '../../constants/currencies';
import type { CurrencyCode, TripPlan } from '../../types/itinerary';

export type AppTab = 'home' | 'itinerary' | 'map' | 'checklists' | 'budget' | 'tools';

interface NavbarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  trip: TripPlan;
  onChangeCurrency: (currency: CurrencyCode) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Sun }> = [
  { id: 'home', label: '首頁', icon: Sun },
  { id: 'itinerary', label: '行程', icon: CalendarDays },
  { id: 'map', label: '地圖', icon: Map },
  { id: 'checklists', label: '清單', icon: CheckSquare },
  { id: 'budget', label: '預算', icon: Wallet },
  { id: 'tools', label: '工具', icon: SlidersHorizontal },
];

function getVietnamTimeText(): string {
  try {
    return new Intl.DateTimeFormat('zh-TW', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

export function Navbar({ activeTab, onTabChange, trip, onChangeCurrency }: NavbarProps) {
  const [vnTime, setVnTime] = useState<string>(() => getVietnamTimeText());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setVnTime(getVietnamTimeText());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || '首頁';

  return (
    <header className="no-print sticky top-0 z-30 border-b-[3px] border-[#3E3A39] bg-[#FFFCF6]">
      <div className="mx-auto max-w-[1380px] px-2.5 pt-2 pb-2 sm:px-5">
        {/* 頂端固定繪本圖示選單列 */}
        <nav aria-label="主導覽選單" className="grid grid-cols-6 gap-1 sm:mx-auto sm:max-w-xl sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center rounded-2xl py-1.5 transition ${
                  isActive
                    ? 'animate-pill-pop border-2 border-[#3E3A39] bg-[#F6D27A] text-[#3E3A39]'
                    : 'border-2 border-transparent text-[#3E3A39]/75 hover:bg-[#F6D27A]/30 hover:text-[#3E3A39]'
                }`}
              >
                <Icon className="h-5 w-5 stroke-[2.2]" />
                <span className="mt-0.5 text-[11px] font-bold leading-none sm:text-xs">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* 子列：目前頁面標題 ＋ 越南當地時間 ＋ 快速幣別切換 */}
        <div className="mt-2 flex items-center justify-between border-t-2 border-dashed border-[#3E3A39]/20 pt-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-[#3E3A39]">{currentLabel}</span>
            <span className="hidden rounded-full border-2 border-[#3E3A39] bg-[#A8D3E6] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] sm:inline-block">
              {trip.name}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#3E3A39]/80">
              越南時間 <span className="tabular-nums text-sm text-[#3E3A39]">{vnTime}</span>
            </span>

            <select
              value={trip.displayCurrency}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              aria-label="切換顯示幣別"
              className="rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF] px-2.5 py-0.5 text-xs font-bold text-[#3E3A39] focus:outline-none"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCIES[code].symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
