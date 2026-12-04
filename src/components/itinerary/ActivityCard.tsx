import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  Car,
  Crosshair,
  ExternalLink,
  Footprints,
  GripVertical,
  Lock,
  MapPin,
  Pencil,
  Plane,
  Ship,
  Star,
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
  const transportMeta = TRANSPORT_MODES[item.transportMode];
  const convertedCost = convertCurrency(
    item.cost,
    item.costCurrency,
    displayCurrency,
    exchangeRatesToUSD
  );
  const overnight = isOvernightSpan(item.startTime, item.durationMinutes);

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? 'opacity-45' : ''}>
      <div className="flex items-stretch gap-2.5 sm:gap-3">
        {/* 左側繪本時間軸（開始／結束時間 ＋ 彩色直條） */}
        <div className="flex w-12 shrink-0 flex-col items-center pt-1 sm:w-14">
          <span className="text-xs font-bold tabular-nums text-[#3E3A39]">{item.startTime}</span>
          <div className="my-1 flex flex-1 flex-col items-center">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#3E3A39] text-[10px] font-bold text-[#3E3A39]"
              style={{ backgroundColor: categoryMeta.railColor }}
              title={`站點 #${index + 1}`}
            >
              {index + 1}
            </span>
            <div
              className="mt-1 w-2 flex-1 rounded-full border-2 border-[#3E3A39]"
              style={{ backgroundColor: categoryMeta.railColor }}
            />
          </div>
          <span className="text-[11px] tabular-nums text-[#3E3A39]/70">
            {item.endTime}
            {overnight ? '+1' : ''}
          </span>
        </div>

        {/* 右側繪本粗框景點卡片 */}
        <div
          className={`min-w-0 flex-1 rounded-[22px] border-[3px] border-[#3E3A39] bg-[#FFFFFF] p-3.5 transition ${
            isFocused ? 'bg-[#FFF9E6]' : ''
          }`}
        >
          {/* 頂部：拖曳手把、必去標籤、分類標籤、花費 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                {...attributes}
                {...listeners}
                title="拖曳調整順序或跨天數移動"
                className="cursor-grab rounded-lg border-2 border-[#3E3A39]/25 bg-[#FFFCF6] p-0.5 text-[#3E3A39]/70 hover:border-[#3E3A39] hover:text-[#3E3A39] active:cursor-grabbing"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </button>

              {item.isMustVisit && (
                <span className="inline-flex items-center gap-0.5 rounded-full border-2 border-[#3E3A39] bg-[#F2A497] px-2 py-0.5 text-[11px] font-bold text-[#3E3A39]">
                  <Star className="h-3 w-3 fill-[#F6D27A] text-[#3E3A39]" />
                  必去
                </span>
              )}

              <span
                className={`inline-flex items-center rounded-full border-2 px-2 py-0.5 text-[11px] font-bold ${categoryMeta.badgeClass}`}
              >
                {categoryMeta.label}
              </span>

              {item.isTimePinned && (
                <span
                  className="inline-flex items-center gap-0.5 rounded-full border-2 border-[#3E3A39] bg-[#F6D27A] px-2 py-0.5 text-[10px] font-bold text-[#3E3A39]"
                  title="固定時間，不受拖曳順延影響"
                >
                  <Lock className="h-2.5 w-2.5" />
                  固定
                </span>
              )}
            </div>

            {item.cost > 0 && (
              <div className="text-right">
                <span className="text-sm font-bold text-[#3E3A39]">
                  {formatCurrency(convertedCost, displayCurrency)}
                </span>
                {item.costCurrency !== displayCurrency && (
                  <span className="ml-1 text-[11px] text-[#3E3A39]/60">
                    ({formatCurrency(item.cost, item.costCurrency)})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 標題、地址 ＋ 右側實景地方相片縮圖 */}
          <div className="mt-2 flex items-stretch justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-bold leading-snug text-[#3E3A39] sm:text-base">
                {item.title}
              </h4>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#3E3A39]/70">
                <span>
                  {item.startTime}–{item.endTime} · 停留 {formatDuration(item.durationMinutes)}
                </span>
              </div>

              {item.address && (
                <div className="mt-1 inline-flex max-w-full items-center gap-1 text-xs text-[#3E3A39]/70">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{item.address}</span>
                </div>
              )}
            </div>

            <PlaceThumbnail
              title={item.title}
              address={item.address}
              thumbnailUrl={item.thumbnailUrl}
              mapUrl={item.mapUrl}
            />
          </div>

          {/* 備註全寬左右對齊 */}
          {item.notes && (
            <p className="mt-2.5 w-full rounded-2xl border-2 border-[#3E3A39]/25 bg-[#FFFCF6] px-3 py-2 text-justify text-xs leading-relaxed text-[#3E3A39]/85">
              {item.notes}
            </p>
          )}

          {/* 底部操作列 */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#3E3A39]/20 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {item.mapUrl && (
                <a
                  href={item.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="ehon-btn inline-flex items-center gap-1 bg-[#FFFCF6] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] hover:bg-[#A8D3E6]"
                >
                  <MapPin className="h-3 w-3" />
                  Google Maps
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
              {item.coordinates && (
                <button
                  type="button"
                  onClick={onFocusOnMap}
                  className="ehon-btn inline-flex items-center gap-1 bg-[#A8D3E6]/50 px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] hover:bg-[#A8D3E6]"
                >
                  <Crosshair className="h-3 w-3" />
                  定位地圖
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1 rounded-full border-2 border-[#3E3A39] bg-[#FFFCF6] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] hover:bg-[#F6D27A]"
              >
                <Pencil className="h-3 w-3" />
                編輯
              </button>
              <button
                type="button"
                onClick={onDelete}
                aria-label="刪除景點"
                className="inline-flex items-center justify-center rounded-full border-2 border-[#3E3A39] bg-[#FFFCF6] p-1 text-[#3E3A39] hover:bg-[#F2A497]"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 彩色交通方式小標籤（附預計交通費 ＋ Google Maps 點對點路線連結） */}
      {item.transportMode !== 'none' && (!isLast || (item.transportCost || 0) > 0) && (() => {
        const tCost = item.transportCost || 0;
        const tCurrency = item.transportCostCurrency || item.costCurrency;
        const convertedTransportCost =
          tCost > 0
            ? convertCurrency(tCost, tCurrency, displayCurrency, exchangeRatesToUSD)
            : 0;
        const p2pUrl = buildPointToPointDirectionsUrl(item, nextItem);

        const pillInner = (
          <>
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#3E3A39] text-[#3E3A39] ${transportMeta.pillColorClass}`}
            >
              <TransportIcon mode={item.transportMode} />
            </span>
            <span className="font-bold text-[#3E3A39]">
              {isLast ? '回程 ' : ''}
              {transportMeta.label}
            </span>
            {item.travelDistanceKm !== undefined && item.travelDistanceKm > 0 && (
              <span className="font-bold text-[#3E3A39]/75">{item.travelDistanceKm} km</span>
            )}
            {item.travelMinutes > 0 && (
              <span className="font-bold text-[#3E3A39]/80">約 {item.travelMinutes} 分鐘</span>
            )}
            {tCost > 0 && (
              <>
                <span className="text-[#3E3A39]/35">·</span>
                <span className="rounded-full border border-[#3E3A39] bg-[#F6D27A] px-2 py-0.2 font-bold text-[#3E3A39]">
                  預計交通費 {formatCurrency(convertedTransportCost, displayCurrency)}
                </span>
                {tCurrency !== displayCurrency && (
                  <span className="text-[10px] text-[#3E3A39]/60">
                    ({formatCurrency(tCost, tCurrency)})
                  </span>
                )}
              </>
            )}
            {p2pUrl && (
              <>
                <span className="text-[#3E3A39]/35">·</span>
                <span className="inline-flex items-center gap-0.5 font-bold text-[#3E3A39] underline decoration-2 underline-offset-2">
                  點對點路線
                  <ExternalLink className="h-3 w-3" />
                </span>
              </>
            )}
          </>
        );

        return (
          <div className="my-2 flex items-center gap-2 pl-6 sm:pl-7">
            <div className="h-5 w-0 border-l-2 border-dotted border-[#3E3A39]/60" />
            {p2pUrl ? (
              <a
                href={p2pUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={`在 Google Maps 開啟點對點路線：${item.title} → ${nextItem?.title || ''}`}
                className="inline-flex flex-wrap items-center gap-1.5 rounded-full border-2 border-[#3E3A39] bg-[#FFFCF6] px-2.5 py-1 text-[11px] transition hover:bg-[#A8D3E6]/50"
              >
                {pillInner}
              </a>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border-2 border-[#3E3A39] bg-[#FFFCF6] px-2.5 py-1 text-[11px]">
                {pillInner}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
