import L from 'leaflet';
import { Compass, ExternalLink, Layers, MapPin, Navigation, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../../constants/currencies';
import type { DayPlan } from '../../types/itinerary';
import {
  buildGoogleMapsDirectionsUrl,
  fetchDayRouteSegments,
  getDayRouteColor,
  getImmediateDaySegments,
  getMappedStops,
  type RouteSegment,
} from '../../utils/routing';
import { formatDisplayDate } from '../../utils/timeline';

interface ItineraryMapProps {
  days: DayPlan[];
  selectedDayId: string;
  isAllDaysMode: boolean;
  focusedItemId: string | null;
  onToggleAllDays: (allDays: boolean) => void;
  onSelectDay: (dayId: string) => void;
  onSelectItem?: (itemId: string) => void;
}

type GoogleLayerType = 'roadmap' | 'hybrid';

const GOOGLE_TILE_URLS: Record<GoogleLayerType, { url: string; attribution: string }> = {
  roadmap: {
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=zh-TW',
    attribution: 'Map data &copy; Google',
  },
  hybrid: {
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=zh-TW',
    attribution: 'Imagery &copy; Google',
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSegmentsToLayer(
  group: L.LayerGroup,
  segments: RouteSegment[],
  color: string,
  weightScale = 1
) {
  for (const seg of segments) {
    // 白色外框提升路線在 Google 地圖上的辨識度
    L.polyline(seg.positions, {
      color: '#ffffff',
      weight: 7 * weightScale,
      opacity: 0.92,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);

    L.polyline(seg.positions, {
      color,
      weight: 4.5 * weightScale,
      opacity: 0.95,
      dashArray: seg.isDashed ? '8, 8' : undefined,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);
  }
}

export function ItineraryMap({
  days,
  selectedDayId,
  isAllDaysMode,
  focusedItemId,
  onToggleAllDays,
  onSelectDay,
  onSelectItem,
}: ItineraryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Record<string, L.Marker>>({});

  const [layerType, setLayerType] = useState<GoogleLayerType>('roadmap');

  const selectedDay = useMemo(
    () => days.find((d) => d.id === selectedDayId) || days[0],
    [days, selectedDayId]
  );

  const visibleDays = useMemo(
    () => (isAllDaysMode ? days : selectedDay ? [selectedDay] : []),
    [isAllDaysMode, days, selectedDay]
  );

  const allVisibleStops = useMemo(
    () =>
      visibleDays.flatMap((day) =>
        getMappedStops(day.items).map((stop) => ({
          ...stop,
          dayNumber: day.dayNumber,
          dayId: day.id,
        }))
      ),
    [visibleDays]
  );

  const singleDayMappedStops = useMemo(
    () => (selectedDay ? getMappedStops(selectedDay.items) : []),
    [selectedDay]
  );

  const directionsUrl = useMemo(
    () => (selectedDay ? buildGoogleMapsDirectionsUrl(selectedDay.items) : ''),
    [selectedDay]
  );

  const fitMapToVisible = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (allVisibleStops.length === 0) {
      map.setView([21.0285, 105.8542], 12);
      return;
    }

    if (allVisibleStops.length === 1) {
      const { lat, lng } = allVisibleStops[0].item.coordinates;
      map.setView([lat, lng], 14, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(
      allVisibleStops.map(
        (s) => [s.item.coordinates.lat, s.item.coordinates.lng] as [number, number]
      )
    );
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: true });
  }, [allVisibleStops]);

  // 初始化地圖實例
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [21.0285, 105.8542],
      zoom: 12,
      zoomControl: true,
    });

    const initialMeta = GOOGLE_TILE_URLS.roadmap;
    const tileLayer = L.tileLayer(initialMeta.url, {
      attribution: initialMeta.attribution,
      maxZoom: 20,
    }).addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    routeLayerGroupRef.current = routeGroup;
    markerLayerGroupRef.current = markerGroup;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeLayerGroupRef.current = null;
      markerLayerGroupRef.current = null;
      markersByIdRef.current = {};
    };
  }, []);

  // 切換 Google 地圖圖層（標準地圖 / 衛星混合）
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const meta = GOOGLE_TILE_URLS[layerType];
    tileLayerRef.current = L.tileLayer(meta.url, {
      attribution: meta.attribution,
      maxZoom: 20,
    }).addTo(map);
  }, [layerType]);

  // 繪製標記與路線（先畫即時路線，再非同步升級為實際道路幾何）
  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerGroupRef.current;
    const markerGroup = markerLayerGroupRef.current;
    if (!map || !routeGroup || !markerGroup) return;

    routeGroup.clearLayers();
    markerGroup.clearLayers();
    markersByIdRef.current = {};

    // 1. 立即繪製直線預覽，確保零延遲
    for (const day of visibleDays) {
      const color = getDayRouteColor(day.dayNumber);
      const immediate = getImmediateDaySegments(day.items);
      renderSegmentsToLayer(routeGroup, immediate, color, isAllDaysMode ? 0.85 : 1);
    }

    // 2. 繪製所有標記圖釘
    for (const day of visibleDays) {
      const dayColor = getDayRouteColor(day.dayNumber);
      const stops = getMappedStops(day.items);

      for (const { item, orderNumber } of stops) {
        const isFocused = focusedItemId === item.id;
        const pinColor = isAllDaysMode ? dayColor : CATEGORIES[item.category].markerColor;
        const label = isAllDaysMode ? `${day.dayNumber}.${orderNumber}` : `${orderNumber}`;
        const width = isAllDaysMode ? (isFocused ? 36 : 30) : isFocused ? 34 : 28;
        const height = isFocused ? 34 : 28;

        const icon = L.divIcon({
          className: 'custom-numbered-pin',
          html: `<div style="
            min-width:${width}px;
            height:${height}px;
            padding:0 5px;
            border-radius:9999px;
            background:${pinColor};
            color:#ffffff;
            border:${isFocused ? '3px solid #0f172a' : '2.5px solid #ffffff'};
            box-shadow:0 4px 10px rgba(15,23,42,0.3);
            display:flex;
            align-items:center;
            justify-content:center;
            font-weight:800;
            font-size:${isAllDaysMode ? '10px' : '12px'};
            font-family:system-ui,sans-serif;
          ">${label}</div>`,
          iconSize: [width, height],
          iconAnchor: [width / 2, height / 2],
          popupAnchor: [0, -height / 2],
        });

        const marker = L.marker([item.coordinates.lat, item.coordinates.lng], { icon }).addTo(
          markerGroup
        );

        const safeTitle = escapeHtml(item.title);
        const safeAddress = item.address ? escapeHtml(item.address) : '';
        const safeTime = `${escapeHtml(item.startTime)} – ${escapeHtml(item.endTime)}`;
        const mapLink = item.mapUrl
          ? `<a href="${escapeHtml(item.mapUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;font-weight:600;text-decoration:underline;font-size:11px;">在 Google Maps 開啟 ↗</a>`
          : '';

        marker.bindPopup(
          `<div style="min-width:190px;font-family:system-ui,sans-serif;">
            <div style="font-size:11px;font-weight:700;color:${dayColor};margin-bottom:2px;">
              Day ${day.dayNumber} · #${orderNumber} · ${safeTime}
            </div>
            <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:4px;">${safeTitle}</div>
            ${safeAddress ? `<div style="font-size:11px;color:#64748b;margin-bottom:6px;">${safeAddress}</div>` : ''}
            ${mapLink}
          </div>`
        );

        marker.on('click', () => {
          if (isAllDaysMode) {
            onSelectDay(day.id);
          }
          onSelectItem?.(item.id);
        });

        markersByIdRef.current[item.id] = marker;
      }
    }

    fitMapToVisible();

    // 3. 非同步取得實際道路幾何路線並平滑替換
    const controller = new AbortController();
    Promise.all(
      visibleDays.map(async (day) => ({
        dayNumber: day.dayNumber,
        segments: await fetchDayRouteSegments(day.items, controller.signal),
      }))
    ).then((resolved) => {
      if (controller.signal.aborted) return;
      routeGroup.clearLayers();
      for (const entry of resolved) {
        const color = getDayRouteColor(entry.dayNumber);
        renderSegmentsToLayer(routeGroup, entry.segments, color, isAllDaysMode ? 0.85 : 1);
      }
    });

    return () => {
      controller.abort();
    };
  }, [visibleDays, isAllDaysMode, focusedItemId, fitMapToVisible, onSelectDay, onSelectItem]);

  // 聚焦特定景點卡片時平移並開啟彈窗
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
    <div className="ehon-card flex h-full flex-col overflow-hidden bg-[#FFFCF6]">
      {/* 頂部 Google Maps 控制列 */}
      <div className="border-b-[3px] border-[#3E3A39] bg-[#FFFCF6] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#3E3A39] bg-[#A8D3E6] text-[#3E3A39]">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#3E3A39]">Google Maps 行程路線</h3>
              <p className="text-[11px] text-[#3E3A39]/75">
                {isAllDaysMode
                  ? `全覽 ${days.length} 天路線 · 共 ${allVisibleStops.length} 個地點`
                  : selectedDay
                  ? `Day ${selectedDay.dayNumber}（${formatDisplayDate(selectedDay.date)}）· ${singleDayMappedStops.length} 站路線`
                  : '請選擇天數'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* 地圖 / 衛星切換 */}
            <div className="inline-flex rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF] p-0.5">
              <button
                type="button"
                onClick={() => setLayerType('roadmap')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                  layerType === 'roadmap'
                    ? 'bg-[#F6D27A] text-[#3E3A39]'
                    : 'text-[#3E3A39]/70 hover:bg-[#F6D27A]/30'
                }`}
              >
                <Layers className="h-3 w-3" />
                地圖
              </button>
              <button
                type="button"
                onClick={() => setLayerType('hybrid')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                  layerType === 'hybrid'
                    ? 'bg-[#F6D27A] text-[#3E3A39]'
                    : 'text-[#3E3A39]/70 hover:bg-[#F6D27A]/30'
                }`}
              >
                衛星
              </button>
            </div>

            <button
              type="button"
              onClick={fitMapToVisible}
              className="ehon-btn inline-flex items-center gap-1 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-bold text-[#3E3A39] hover:bg-[#A8D3E6]"
              title="縮放至顯示範圍內全部景點"
            >
              <RotateCcw className="h-3 w-3" />
              重設視角
            </button>
          </div>
        </div>

        {/* 全部天數 + 各天切換鈕 */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleAllDays(true)}
              className={`rounded-full border-2 border-[#3E3A39] px-2.5 py-0.5 text-[11px] font-bold transition ${
                isAllDaysMode
                  ? 'bg-[#F6D27A] text-[#3E3A39]'
                  : 'bg-[#FFFFFF] text-[#3E3A39]/75 hover:bg-[#F6D27A]/40'
              }`}
            >
              全部天數
            </button>
            {days.map((day) => {
              const active = !isAllDaysMode && day.id === selectedDay?.id;
              const dayColor = getDayRouteColor(day.dayNumber);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => {
                    onToggleAllDays(false);
                    onSelectDay(day.id);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border-2 border-[#3E3A39] px-2.5 py-0.5 text-[11px] font-bold transition ${
                    active
                      ? 'text-white'
                      : 'bg-[#FFFFFF] text-[#3E3A39] hover:bg-[#A8D3E6]/40'
                  }`}
                  style={active ? { backgroundColor: dayColor } : undefined}
                >
                  <span
                    className="h-2 w-2 rounded-full border border-[#3E3A39]/40"
                    style={{ backgroundColor: active ? '#ffffff' : dayColor }}
                  />
                  D{day.dayNumber}
                </button>
              );
            })}
          </div>

          {!isAllDaysMode && selectedDay && singleDayMappedStops.length > 0 && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ehon-btn inline-flex items-center gap-1 bg-[#B9DAA5] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] hover:bg-[#a6cf8e]"
            >
              <Navigation className="h-3 w-3" />
              Google Maps 導航
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>

        {/* 單日模式：顯示可點擊的當日路線站點順序列 */}
        {!isAllDaysMode && singleDayMappedStops.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
            {singleDayMappedStops.map(({ item, orderNumber }, idx) => (
              <div key={item.id} className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectItem?.(item.id)}
                  className={`inline-flex items-center gap-1 rounded-full border-2 border-[#3E3A39] px-2 py-0.5 font-bold transition ${
                    focusedItemId === item.id
                      ? 'bg-[#F6D27A] text-[#3E3A39]'
                      : 'bg-[#FFFFFF] text-[#3E3A39] hover:bg-[#A8D3E6]/50'
                  }`}
                >
                  <span>{orderNumber}.</span>
                  <span className="max-w-[96px] truncate">{item.title}</span>
                </button>
                {idx < singleDayMappedStops.length - 1 && (
                  <span className="font-bold text-[#3E3A39]/50">→</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 地圖畫布 */}
      <div className="relative min-h-[380px] flex-1 bg-[#A8D3E6]/30">
        <div ref={containerRef} className="h-full w-full min-h-[380px]" />

        {allVisibleStops.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[400] flex items-center gap-2 rounded-2xl border-2 border-[#3E3A39] bg-[#FFFCF6] px-3 py-2 text-xs font-bold text-[#3E3A39]">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>目前篩選範圍尚無含經緯度座標的景點，新增或編輯景點即可標記路線。</span>
          </div>
        )}

        {/* 全部天數圖例 */}
        {isAllDaysMode && days.length > 0 && (
          <div className="absolute right-3 bottom-3 left-3 z-[400] flex flex-wrap items-center gap-1.5 rounded-2xl border-2 border-[#3E3A39] bg-[#FFFCF6]/95 px-2.5 py-2">
            <span className="mr-1 text-[10px] font-bold text-[#3E3A39]/75">各天路線：</span>
            {days.map((day) => {
              const color = getDayRouteColor(day.dayNumber);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => {
                    onToggleAllDays(false);
                    onSelectDay(day.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3E3A39]/40 bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-bold text-[#3E3A39] transition hover:bg-[#F6D27A]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  Day {day.dayNumber}
                </button>
              );
            })}
          </div>
        )}

        {!isAllDaysMode && singleDayMappedStops.length >= 2 && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 rounded-full border-2 border-[#3E3A39] bg-[#FFFCF6]/95 px-3 py-1 text-[11px] font-bold text-[#3E3A39]">
            <Navigation className="h-3 w-3" />
            依序連接 {singleDayMappedStops.length} 站路線（實線：陸路｜虛線：郵輪／航班）
          </div>
        )}
      </div>
    </div>
  );
}
