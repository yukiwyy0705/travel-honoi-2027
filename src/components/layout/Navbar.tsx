import {
  Calendar,
  Download,
  MapPin,
  Printer,
  RotateCcw,
  Settings2,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { CURRENCIES, CURRENCY_LIST } from '../../constants/currencies';
import type { CurrencyCode, TripPlan } from '../../types/itinerary';

interface NavbarProps {
  trip: TripPlan;
  onUpdateMeta: (
    patch: Partial<Pick<TripPlan, 'name' | 'startDate' | 'travelersCount' | 'displayCurrency'>>
  ) => void;
  onOpenBudgetSettings: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onResetSample: () => void;
  onResetBlank: () => void;
  onEnterPrintMode: () => void;
}

export function Navbar({
  trip,
  onUpdateMeta,
  onOpenBudgetSettings,
  onExportJson,
  onImportJson,
  onResetSample,
  onResetBlank,
  onEnterPrintMode,
}: NavbarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showResetMenu, setShowResetMenu] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* 左側：品牌與旅程標題／日期／人數 */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={trip.name}
              onChange={(e) => onUpdateMeta({ name: e.target.value })}
              aria-label="旅程標題"
              className="w-full truncate rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-base font-bold text-slate-900 transition hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none sm:text-lg"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-3 px-1.5 text-xs text-slate-500">
              <label className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                <span>出發日：</span>
                <input
                  type="date"
                  value={trip.startDate}
                  onChange={(e) => onUpdateMeta({ startDate: e.target.value })}
                  aria-label="出發日期"
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-indigo-500" />
                <span>同行：</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={trip.travelersCount}
                  onChange={(e) =>
                    onUpdateMeta({
                      travelersCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  aria-label="同行人數"
                  className="w-12 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-center text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
                />
                <span>人</span>
              </label>
            </div>
          </div>
        </div>

        {/* 右側：幣別切換、設定、匯入匯出、列印 */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 幣別切換器 */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <span className="text-xs font-medium text-slate-500">顯示幣別</span>
            <select
              value={trip.displayCurrency}
              onChange={(e) => onUpdateMeta({ displayCurrency: e.target.value as CurrencyCode })}
              aria-label="切換顯示幣別"
              className="bg-transparent text-xs font-bold text-indigo-700 focus:outline-none"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCIES[code].symbol})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onOpenBudgetSettings}
              title="設定預算上限與自訂匯率"
              className="rounded-md p-1 text-slate-500 transition hover:bg-white hover:text-indigo-600"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 匯入 / 匯出 JSON */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">匯入 JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">匯出 JSON</span>
          </button>

          {/* 重置選單 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowResetMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
              title="重置或清空行程"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">重設</span>
            </button>
            {showResetMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowResetMenu(false)}
                />
                <div className="absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSample();
                      setShowResetMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    還原 2027 河內範例
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetBlank();
                      setShowResetMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    清空建立全新空白行程
                  </button>
                </div>
              </>
            )}
          </div>

          {/* 列印檢視 */}
          <button
            type="button"
            onClick={onEnterPrintMode}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-600"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>列印檢視</span>
          </button>
        </div>
      </div>
    </header>
  );
}
