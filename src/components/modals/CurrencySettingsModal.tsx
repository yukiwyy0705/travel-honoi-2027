import { RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CURRENCIES,
  CURRENCY_LIST,
  DEFAULT_EXCHANGE_RATES_TO_USD,
} from '../../constants/currencies';
import type { CurrencyCode, TripPlan } from '../../types/itinerary';

interface CurrencySettingsModalProps {
  isOpen: boolean;
  trip: TripPlan;
  onClose: () => void;
  onSave: (patch: {
    budgetLimit: number;
    baseCurrency: CurrencyCode;
    exchangeRatesToUSD: Record<CurrencyCode, number>;
  }) => void;
}

export function CurrencySettingsModal({
  isOpen,
  trip,
  onClose,
  onSave,
}: CurrencySettingsModalProps) {
  const [budgetLimit, setBudgetLimit] = useState(trip.budgetLimit);
  const [baseCurrency, setBaseCurrency] = useState<CurrencyCode>(trip.baseCurrency);
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(trip.exchangeRatesToUSD);

  useEffect(() => {
    if (!isOpen) return;
    setBudgetLimit(trip.budgetLimit);
    setBaseCurrency(trip.baseCurrency);
    setRates({ ...trip.exchangeRatesToUSD });
  }, [isOpen, trip]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      budgetLimit: Math.max(0, Number(budgetLimit) || 0),
      baseCurrency,
      exchangeRatesToUSD: rates,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">預算上限與匯率設定</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                整趟總預算上限
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">預算基準幣別</label>
              <select
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {CURRENCY_LIST.map((code) => (
                  <option key={code} value={code}>
                    {CURRENCIES[code].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                匯率換算（以 1 USD 兌換金額為基準）
              </span>
              <button
                type="button"
                onClick={() => setRates({ ...DEFAULT_EXCHANGE_RATES_TO_USD })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                重設預設匯率
              </button>
            </div>

            <div className="space-y-2">
              {CURRENCY_LIST.map((code) => (
                <div key={code} className="flex items-center justify-between gap-3">
                  <label className="text-xs font-semibold text-slate-600">
                    1 USD = ({code})
                  </label>
                  <input
                    type="number"
                    min={0.0001}
                    step="any"
                    disabled={code === 'USD'}
                    value={rates[code]}
                    onChange={(e) =>
                      setRates((prev) => ({
                        ...prev,
                        [code]: Math.max(0.0001, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-36 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 disabled:bg-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              儲存設定
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
