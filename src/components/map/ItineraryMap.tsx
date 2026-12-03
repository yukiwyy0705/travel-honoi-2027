import L from 'leaflet';
import { Compass, MapPin, Navigation, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { CATEGORIES } from '../../constants/currencies';
import type { DayPlan, ItineraryItem } from '../../types/itinerary';
import { formatDisplayDate } from '../../utils/timeline';

interface ItineraryMapProps {
  days: DayPlan[];
  selectedDayId: string;
  focusedItemId: string | null;
  onSelectDay: (dayId: string) => void;
  onSelectItem?: (itemId: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function ItineraryMap({
  days,
  selectedDayId,
  focusedItemId,
  onSelectDay,
  onSelectItem,
}: ItineraryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Record<string, L.Marker>>({});

  const selectedDay = useMemo(
    () => days.find((d) => d.id === selectedDayId) || days[0],
    [days, selectedDayId]
  );

  const mappedItems = useMemo(() => {
    if (!selectedDay) return [];
    return selectedDay.items
      .map((item, idx) => ({ item, orderNumber: idx + 1 }))
      .filter(
        (entry): entry is { item: ItineraryItem & { coordinates: { lat: number; lng: number } }; orderNumber: number } =>
          Boolean(
            entry.item.coordinates &&
              Number.isFinite(entry.item.coordinates.lat) &&
              Number.isFinite(entry.item.coordinates.lng)
          )
      );
  }, [selectedDay]);

  const fitMapToDay = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (mappedItems.length === 0) {
      map.setView([21.0285, 105.8542], 12);
      return;
    }

    if (mappedItems.length === 1) {
      const { lat, lng } = mappedItems[0].item.coordinates;
      map.setView([lat, lng], 14, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(
      mappedItems.map((m) => [m.item.coordinates.lat, m.item.coordinates.lng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: true });
  }, [mappedItems]);

  // 初始化 Leaflet 地圖實例（兼容 React 19 StrictMode）
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [21.0285, 105.8542],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersByIdRef.current = {};
    };
  }, []);

  // 當切換天數或景點座標順序變更時，重繪圖釘與順序路線連線
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersByIdRef.current = {};

    if (mappedItems.length >= 2) {
      const latLngs: [number, number][] = mappedItems.map((m) => [
        m.item.coordinates.lat,
        m.item.coordinates.lng,
      ]);

      // 底層半透明實線 + 上層虛線營造路線感
      L.polyline(latLngs, {
        color: '#818cf8',
        weight: 6,
        opacity: 0.35,
      }).addTo(group);

      L.polyline(latLngs, {
        color: '#4f46e5',
        weight: 3,
        opacity: 0.9,
        dashArray: '8, 8',
      }).addTo(group);
    }

    for (const { item, orderNumber } of mappedItems) {
      const catColor = CATEGORIES[item.category].markerColor;
      const isFocused = focusedItemId === item.id;
      const size = isFocused ? 34 : 28;

      const icon = L.divIcon({
        className: 'custom-numbered-pin',
        html: `<div style="
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${catColor};
          color:#ffffff;
          border:${isFocused ? '3px solid #0f172a' : '2.5px solid #ffffff'};
          box-shadow:0 4px 10px rgba(15,23,42,0.28);
          display:flex;
          align-items:center;
          justify-content:center;
          font-weight:800;
          font-size:12px;
          font-family:system-ui,sans-serif;
        ">${orderNumber}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -size / 2],
      });

      const marker = L.marker([item.coordinates.lat, item.coordinates.lng], { icon }).addTo(group);

      const safeTitle = escapeHtml(item.title);
      const safeAddress = item.address ? escapeHtml(item.address) : '';
      const safeTime = `${escapeHtml(item.startTime)} – ${escapeHtml(item.endTime)}`;
      const mapLink = item.mapUrl
        ? `<a href="${escapeHtml(item.mapUrl)}" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;font-weight:600;text-decoration:underline;font-size:11px;">在 Google Maps 開啟 ↗</a>`
        : '';

      marker.bindPopup(
        `<div style="min-width:180px;font-family:system-ui,sans-serif;">
          <div style="font-size:11px;font-weight:700;color:#4f46e5;margin-bottom:2px;">#${orderNumber} · ${safeTime}</div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:4px;">${safeTitle}</div>
          ${safeAddress ? `<div style="font-size:11px;color:#64748b;margin-bottom:6px;">${safeAddress}</div>` : ''}
          ${mapLink}
        </div>`
      );

      marker.on('click', () => {
        onSelectItem?.(item.id);
      });

      markersByIdRef.current[item.id] = marker;
    }

    fitMapToDay();
  }, [mappedItems, focusedItemId, fitMapToDay, onSelectItem]);

  // 聚焦特定景點卡片時，自動平移與開啟彈窗
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedItemId) return;
    const marker = markersByIdRef.current[focusedItemId];
    if (marker) {
      map.panTo(marker.getLatLng(), { animate: true });
      marker.openPopup();
    }
  }, [focusedItemId]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      {/* 地圖頂部控制列 */}
      <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">互動路線地圖預覽</h3>
              <p className="text-[11px] text-slate-500">
                {selectedDay
                  ? `Day ${selectedDay.dayNumber}（${formatDisplayDate(selectedDay.date)}）· 已標記 ${mappedItems.length} 個地點`
                  : '請選擇天數'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fitMapToDay}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            title="縮放至當日全部景點"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設視角
          </button>
        </div>

        {/* 快速切換天數膠囊 */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {days.map((day) => {
            const active = day.id === selectedDay?.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => onSelectDay(day.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                D{day.dayNumber}
              </button>
            );
          })}
        </div>
      </div>

      {/* 地圖主體 */}
      <div className="relative min-h-[380px] flex-1 bg-slate-100">
        <div ref={containerRef} className="h-full w-full min-h-[380px]" />

        {mappedItems.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-white/95 px-3 py-2 text-xs text-amber-800 shadow-md">
            <MapPin className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Day {selectedDay?.dayNumber} 目前沒有含經緯度座標的景點。編輯景點時搜尋地點即可自動標記路線！
            </span>
          </div>
        )}

        {mappedItems.length >= 2 && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-xs">
            <Navigation className="h-3 w-3 text-indigo-600" />
            依序連接 {mappedItems.length} 站路線
          </div>
        )}
      </div>
    </div>
  );
}
