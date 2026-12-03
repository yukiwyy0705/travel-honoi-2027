import { Briefcase, Check, ClipboardList, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ChecklistCategory, ChecklistItem } from '../../types/itinerary';

interface ChecklistPanelProps {
  items: ChecklistItem[];
  onToggle: (id: string) => void;
  onAdd: (category: ChecklistCategory, text: string) => void;
  onDelete: (id: string) => void;
}

const SECTIONS: Array<{
  id: ChecklistCategory;
  title: string;
  subtitle: string;
  accentBg: string;
  icon: typeof ClipboardList;
}> = [
  {
    id: 'todo',
    title: '待辦清單',
    subtitle: '餐廳訂位、郵輪與 Villa 預約確認',
    accentBg: 'bg-[#F6D27A]',
    icon: ClipboardList,
  },
  {
    id: 'pretrip',
    title: '出發前清單',
    subtitle: '簽證、App、網卡、換匯與保險',
    accentBg: 'bg-[#B9DAA5]',
    icon: ShieldCheck,
  },
  {
    id: 'packing',
    title: '行李清單',
    subtitle: '3 月北越春季衣物、泳具與必備小物',
    accentBg: 'bg-[#A8D3E6]',
    icon: Briefcase,
  },
];

export function ChecklistPanel({ items, onToggle, onAdd, onDelete }: ChecklistPanelProps) {
  const [draftByCat, setDraftByCat] = useState<Record<ChecklistCategory, string>>({
    todo: '',
    pretrip: '',
    packing: '',
  });

  const handleAdd = (e: React.FormEvent, cat: ChecklistCategory) => {
    e.preventDefault();
    const text = draftByCat[cat].trim();
    if (!text) return;
    onAdd(cat, text);
    setDraftByCat((prev) => ({ ...prev, [cat]: '' }));
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const catItems = items.filter((i) => i.category === sec.id);
          const doneCount = catItems.filter((i) => i.checked).length;
          const pct = catItems.length > 0 ? Math.round((doneCount / catItems.length) * 100) : 0;

          return (
            <section key={sec.id} className="ehon-card flex flex-col bg-[#FFFCF6] p-4 sm:p-5">
              {/* 區塊標題與進度 */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-[#3E3A39] text-[#3E3A39] ${sec.accentBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#3E3A39]">{sec.title}</h2>
                    <p className="text-xs text-[#3E3A39]/70">{sec.subtitle}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full border-2 border-[#3E3A39] px-2.5 py-0.5 text-xs font-bold text-[#3E3A39] ${sec.accentBg}`}
                >
                  {doneCount}/{catItems.length}
                </span>
              </div>

              {/* 平塗粗框進度條 */}
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF]">
                <div
                  className={`h-full transition-all duration-300 ${sec.accentBg}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* 清單項目 */}
              <ul className="mt-4 flex-1 space-y-2">
                {catItems.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-start gap-2.5 rounded-2xl border-2 border-[#3E3A39] px-3 py-2.5 transition ${
                      item.checked ? 'bg-[#B9DAA5]/45' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggle(item.id)}
                      aria-label={`切換完成狀態：${item.text}`}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[#3E3A39] transition ${
                        item.checked ? 'bg-[#B9DAA5] text-[#3E3A39]' : 'bg-[#FFFCF6]'
                      }`}
                    >
                      {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>

                    <div
                      onClick={() => onToggle(item.id)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <div
                        className={`text-sm font-bold leading-snug ${
                          item.checked ? 'text-[#3E3A39]/55 line-through' : 'text-[#3E3A39]'
                        }`}
                      >
                        {item.text}
                      </div>
                      {item.note && (
                        <div className="mt-0.5 text-xs text-[#3E3A39]/70">{item.note}</div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`刪除項目：${item.text}`}
                      className="rounded-lg p-1 text-[#3E3A39]/45 transition hover:bg-[#F2A497]/40 hover:text-[#3E3A39]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* 新增項目表單 */}
              <form
                onSubmit={(e) => handleAdd(e, sec.id)}
                className="mt-3.5 flex items-center gap-2 border-t-2 border-dashed border-[#3E3A39]/25 pt-3"
              >
                <input
                  type="text"
                  value={draftByCat[sec.id]}
                  onChange={(e) =>
                    setDraftByCat((prev) => ({ ...prev, [sec.id]: e.target.value }))
                  }
                  placeholder={`新增${sec.title}項目...`}
                  className="min-w-0 flex-1 rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#3E3A39] placeholder:text-[#3E3A39]/45 focus:outline-none"
                />
                <button
                  type="submit"
                  className={`ehon-btn inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#3E3A39] ${sec.accentBg}`}
                  title="新增項目"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
}
