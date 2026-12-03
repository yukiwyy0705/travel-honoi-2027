import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  Car,
  Clock,
  Crosshair,
  ExternalLink,
  Footprints,
  GripVertical,
  Lock,
  MapPin,
  Pencil,
  Plane,
  Ship,
  Train,
  Trash2,
} from 'lucide-react';
import { CATEGORIES, TRANSPORT_MODES } from '../../constants/currencies';
import type { CurrencyCode, ItineraryItem, TransportMode } from '../../types/itinerary';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { buildPointToPointDirectionsUrl } from '../../utils/routing';
import { formatDuration, isOvernightSpan } from '../../utils/timeline';
import { PlaceThumbnail } from '../map/PlaceThumbnail';

interface ActivityCardProps {
  item: ItineraryItem;
  nextItem?: ItineraryItem;
  index: number;
  isLast: boolean;
  displayCurrency: CurrencyCode;
  exchangeRatesToUSD: Record<CurrencyCode, number>;
  isFocused: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onFocusOnMap: () => void;
}

function TransportIcon({ mode }: { mode: TransportMode }) {
  switch (mode) {
    case 'walk':
      return <Footprints className="h-3.5 w-3.5" />;
    case 'grab':
    case 'private_car':
      return <Car className="h-3.5 w-3.5" />;
    case 'transit':
      return <Train className="h-3.5 w-3.5" />;
    case 'cruise':
      return <Ship className="h-3.5 w-3.5" />;
    case 'flight':
      return <Plane className="h-3.5 w-3.5" />;
    default:
      return <ArrowDown className="h-3.5 w-3.5" />;
  }
}

export function ActivityCard({
  item,
  nextItem,
  index,
  isLast,
  displayCurrency,
  exchangeRatesToUSD,
  isFocused,
  onEdit,
  onDelete,
  onFocusOnMap,
}: ActivityCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const categoryMeta = CATEGORIES[item.category];
  const convertedCost = convertCurrency(
    item.cost,
    item.costCurrency,
    displayCurrency,
    exchangeRatesToUSD
  );
  const overnight = isOvernightSpan(item.startTime, item.durationMinutes);

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? 'opacity-40' : ''}>
      <div
        className={`group relative rounded-xl border bg-white p-3.5 shadow-2xs transition ${
          isFocused
            ? 'border-indigo-500 ring-2 ring-indigo-200'
            : 'border-slate-200/90 hover:border-indigo-300 hover:shadow-sm'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {/* 拖曳手把與圖釘編號 */}
          <div className="flex flex-col items-center gap-1.5 pt-0.5">
            <button
              type="button"
              {...attributes}
              {...listeners}
              title="拖曳調整順序或移動至其他天數"
              className="cursor-grab rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-2xs"
              style={{ backgroundColor: categoryMeta.markerColor }}
              title={`地圖編號 #${index + 1}`}
            >
              {index + 1}
            </span>
          </div>

          {/* 卡片主體內容 */}
          <div className="min-w-0 flex-1">
            {/* 頂部時間與分類 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                  <Clock className="h-3 w-3 text-cyan-300" />
                  {item.startTime} – {item.endTime}
                  {overnight && (
                    <span className="ml-0.5 rounded bg-amber-500/30 px-1 text-[10px] text-amber-200">
                      +1d
                    </span>
                  )}
                </span>
                {item.isTimePinned && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200"
                    title="已鎖定開始時間，拖曳前後項目時不會被順延覆蓋"
                  >
                    <Lock className="h-2.5 w-2.5" />
                    固定時間
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${categoryMeta.badgeClass}`}
                >
                  {categoryMeta.label}
                </span>
              </div>

              {/* 花費顯示 */}
              {item.cost > 0 && (
                <div className="text-right">
                  <span className="text-sm font-bold text-slate-900">
                    {formatCurrency(convertedCost, displayCurrency)}
                  </span>
                  {item.costCurrency !== displayCurrency && (
                    <span className="ml-1 text-[11px] text-slate-400">
                      ({formatCurrency(item.cost, item.costCurrency)})
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 景點標題、地址、備註 + 右側 Google Maps 地方縮圖 */}
            <div className="mt-1.5 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-slate-900 sm:text-base">{item.title}</h4>

                {(item.address || item.coordinates) && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {item.address && (
                      <span className="inline-flex max-w-full items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{item.address}</span>
                      </span>
                    )}
                    {item.coordinates && (
                      <span className="font-mono text-[11px] text-slate-400">
                        ({item.coordinates.lat.toFixed(4)}, {item.coordinates.lng.toFixed(4)})
                      </span>
                    )}
                  </div>
                )}

                {item.notes && (
                  <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-600">
                    {item.notes}
                  </p>
                )}
              </div>

              <PlaceThumbnail
                title={item.title}
                address={item.address}
                thumbnailUrl={item.thumbnailUrl}
                mapUrl={item.mapUrl}
              />
            </div>

            {/* 底部資訊與操作按鈕 */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>停留 {formatDuration(item.durationMinutes)}</span>
                {item.mapUrl && (
                  <a
                    href={item.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Google Maps
                  </a>
                )}
              </div>

              <div className="flex items-center gap-1">
                {item.coordinates && (
                  <button
                    type="button"
                    onClick={onFocusOnMap}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-cyan-700 hover:bg-cyan-50"
                    title="於右側地圖聚焦此景點"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>定位地圖</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onEdit}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>編輯</span>
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 往下一站的交通連線（點擊直接開啟 Google Maps 點對點路線） */}
      {item.transportMode !== 'none' && (!isLast || (item.transportCost || 0) > 0) && (() => {
        const tCost = item.transportCost || 0;
        const tCurrency = item.transportCostCurrency || item.costCurrency;
        const convertedTransportCost =
          tCost > 0
            ? convertCurrency(tCost, tCurrency, displayCurrency, exchangeRatesToUSD)
            : 0;
        const p2pUrl = buildPointToPointDirectionsUrl(item, nextItem);
        const pillContent = (
          <>
            <TransportIcon mode={item.transportMode} />
            <span>
              {isLast ? '回程 ' : ''}
              {TRANSPORT_MODES[item.transportMode].label}
            </span>
            {item.travelMinutes > 0 && (
              <span className="font-semibold text-indigo-600">約 {item.travelMinutes} 分鐘</span>
            )}
            {tCost > 0 && (
              <>
                <span className="text-slate-300">·</span>
                <span className="font-bold text-emerald-700">
                  預計交通費 {formatCurrency(convertedTransportCost, displayCurrency)}
                </span>
                {tCurrency !== displayCurrency && (
                  <span className="text-[10px] text-slate-400">
                    ({formatCurrency(tCost, tCurrency)})
                  </span>
                )}
              </>
            )}
            {p2pUrl && (
              <>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-blue-600 group-hover/route:underline">
                  點對點路線
                  <ExternalLink className="h-3 w-3" />
                </span>
              </>
            )}
          </>
        );

        return (
          <div className="my-1.5 flex items-center gap-2 pl-7 text-xs text-slate-500">
            <div className="h-4 w-px bg-indigo-200" />
            {p2pUrl ? (
              <a
                href={p2pUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={`在 Google Maps 開啟點對點路線：${item.title} → ${nextItem?.title || ''}`}
                className="group/route inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-slate-800"
              >
                {pillContent}
              </a>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                {pillContent}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
