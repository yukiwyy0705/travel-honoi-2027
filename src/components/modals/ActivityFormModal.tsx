import { Calculator, Loader2, Lock, MapPin, Search, Star, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  CATEGORY_LIST,
  CURRENCY_LIST,
  TRANSPORT_MODE_LIST,
} from '../../constants/currencies';
import type {
  ActivityCategory,
  CurrencyCode,
  ItineraryItem,
  ItineraryItemInput,
  TransportMode,
} from '../../types/itinerary';
import {
  buildGoogleMapsUrl,
  searchLocations,
  type GeocodingSuggestion,
} from '../../utils/geocoding';
import { estimateGrabRouteAndFare, type GrabFareEstimate } from '../../utils/routing';

interface ActivityFormModalProps {
  isOpen: boolean;
  dayNumber: number;
  initialItem?: ItineraryItem | null;
  nextItem?: ItineraryItem;
  defaultCurrency: CurrencyCode;
  onClose: () => void;
  onSave: (input: ItineraryItemInput) => void;
}

export function ActivityFormModal({
  isOpen,
  dayNumber,
  initialItem,
  nextItem,
  defaultCurrency,
  onClose,
  onSave,
}: ActivityFormModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('sightseeing');
  const [isMustVisit, setIsMustVisit] = useState(false);
  const [isTimePinned, setIsTimePinned] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [transportMode, setTransportMode] = useState<TransportMode>('grab');
  const [travelMinutes, setTravelMinutes] = useState(15);
  const [travelDistanceKm, setTravelDistanceKm] = useState<number | undefined>(undefined);
  const [transportCost, setTransportCost] = useState(0);
  const [transportCostCurrency, setTransportCostCurrency] = useState<CurrencyCode>('VND');
  const [isEstimatingGrab, setIsEstimatingGrab] = useState(false);
  const [grabEstimateInfo, setGrabEstimateInfo] = useState<GrabFareEstimate | null>(null);
  const [cost, setCost] = useState(0);
  const [costCurrency, setCostCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [address, setAddress] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [notes, setNotes] = useState('');

  // 地點搜尋自動完成狀態
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);

    if (initialItem) {
      setTitle(initialItem.title);
      setCategory(initialItem.category);
      setIsMustVisit(Boolean(initialItem.isMustVisit));
      setIsTimePinned(initialItem.isTimePinned);
      setStartTime(initialItem.startTime);
      setDurationMinutes(initialItem.durationMinutes);
      setTransportMode(initialItem.transportMode);
      setTravelMinutes(initialItem.travelMinutes);
      setTravelDistanceKm(initialItem.travelDistanceKm);
      setTransportCost(initialItem.transportCost || 0);
      setTransportCostCurrency(initialItem.transportCostCurrency || initialItem.costCurrency);
      setGrabEstimateInfo(null);
      setCost(initialItem.cost);
      setCostCurrency(initialItem.costCurrency);
      setAddress(initialItem.address || '');
      setLatStr(initialItem.coordinates ? String(initialItem.coordinates.lat) : '');
      setLngStr(initialItem.coordinates ? String(initialItem.coordinates.lng) : '');
      setMapUrl(initialItem.mapUrl || '');
      setThumbnailUrl(initialItem.thumbnailUrl || '');
      setNotes(initialItem.notes || '');
    } else {
      setTitle('');
      setCategory('sightseeing');
      setIsMustVisit(false);
      setIsTimePinned(false);
      setStartTime('09:00');
      setDurationMinutes(60);
      setTransportMode('grab');
      setTravelMinutes(15);
      setTravelDistanceKm(undefined);
      setTransportCost(0);
      setTransportCostCurrency(defaultCurrency);
      setGrabEstimateInfo(null);
      setCost(0);
      setCostCurrency(defaultCurrency);
      setAddress('');
      setLatStr('');
      setLngStr('');
      setMapUrl('');
      setThumbnailUrl('');
      setNotes('');
    }
  }, [isOpen, initialItem, defaultCurrency]);

  // 防抖呼叫地點搜尋
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchLocations(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setIsSearching(false);
        setShowSuggestions(true);
      }
    }, 320);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const runGrabCalculation = useCallback(
    async (latVal: number, lngVal: number) => {
      if (!nextItem?.coordinates) return;
      setIsEstimatingGrab(true);
      try {
        const result = await estimateGrabRouteAndFare(
          { lat: latVal, lng: lngVal },
          nextItem.coordinates
        );
        setTravelDistanceKm(result.distanceKm);
        setTravelMinutes(result.durationMinutes);
        setTransportCost(result.fareVnd);
        setTransportCostCurrency('VND');
        setGrabEstimateInfo(result);
      } finally {
        setIsEstimatingGrab(false);
      }
    },
    [nextItem]
  );

  const handleTransportModeChange = (nextMode: TransportMode) => {
    setTransportMode(nextMode);
    if (nextMode !== 'grab') {
      setGrabEstimateInfo(null);
      return;
    }
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (
      latStr.trim() !== '' &&
      lngStr.trim() !== '' &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      nextItem?.coordinates
    ) {
      void runGrabCalculation(lat, lng);
    }
  };

  if (!isOpen) return null;

  const handleSelectSuggestion = (item: GeocodingSuggestion) => {
    if (!title.trim()) {
      setTitle(item.name);
    }
    setAddress(item.address);
    setLatStr(String(item.lat));
    setLngStr(String(item.lng));
    setMapUrl(item.mapUrl);
    setSearchQuery(item.name);
    setShowSuggestions(false);
  };

  const handleClearCoords = () => {
    setLatStr('');
    setLngStr('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('請輸入景點或活動名稱');
      return;
    }

    let coordinates: { lat: number; lng: number } | undefined;
    if (latStr.trim() !== '' || lngStr.trim() !== '') {
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        setFormError('經緯度格式不正確（緯度需介於 -90 ~ 90，經度需介於 -180 ~ 180）');
        return;
      }
      coordinates = { lat, lng };
    }

    const placeQuery = address.trim()
      ? `${title.trim()}, ${address.trim()}`
      : title.trim();
    const finalMapUrl = mapUrl.trim() || buildGoogleMapsUrl(coordinates, placeQuery);

    onSave({
      title: title.trim(),
      category,
      isMustVisit,
      isTimePinned,
      startTime,
      durationMinutes: Math.max(0, Number(durationMinutes) || 0),
      transportMode,
      travelMinutes: transportMode === 'none' ? 0 : Math.max(0, Number(travelMinutes) || 0),
      travelDistanceKm:
        transportMode === 'none' || transportMode === 'walk' ? undefined : travelDistanceKm,
      transportCost:
        transportMode === 'none' || transportMode === 'walk'
          ? 0
          : Math.max(0, Number(transportCost) || 0),
      transportCostCurrency,
      cost: Math.max(0, Number(cost) || 0),
      costCurrency,
      address: address.trim() || undefined,
      coordinates,
      mapUrl: finalMapUrl,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur-xs">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {initialItem ? '編輯景點項目' : `新增景點至 Day ${dayNumber}`}
            </h3>
            <p className="text-xs text-slate-500">
              儲存後將自動重新計算當日時間軸並更新地圖標記
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          )}

          {/* 地點搜尋自動完成 */}
          <div className="relative rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-indigo-800">
              <Search className="h-3.5 w-3.5" />
              搜尋地點自動帶入座標與地址（OpenStreetMap / 河內精選地標）
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="輸入關鍵字，如：還劍湖、Hoan Kiem、Phở 10、Hạ Long..."
                className="w-full rounded-lg border border-indigo-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              {isSearching && (
                <Loader2 className="absolute top-2.5 right-3 h-4 w-4 animate-spin text-indigo-500" />
              )}
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <ul className="mt-2 max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSuggestion(s)}
                      className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition hover:bg-indigo-50"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-slate-900">
                            {s.name}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {s.source === 'curated' ? '精選地標' : 'OSM'}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-slate-500">{s.address}</div>
                        <div className="font-mono text-[10px] text-indigo-600">
                          {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 地點名稱與分類 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                地點／活動名稱 *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：Phở 10 Lý Quốc Sư 午餐"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3E3A39]">分類標籤</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                className="w-full rounded-xl border-2 border-[#3E3A39] bg-white px-3 py-2 text-sm text-[#3E3A39] focus:outline-none"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#3E3A39] bg-[#F2A497]/40 px-3 py-1.5 text-xs font-bold text-[#3E3A39]">
            <input
              type="checkbox"
              checked={isMustVisit}
              onChange={(e) => setIsMustVisit(e.target.checked)}
              className="h-4 w-4 rounded border-[#3E3A39]"
            />
            <Star className="h-3.5 w-3.5 fill-[#F6D27A] text-[#3E3A39]" />
            標記為重點「必去」行程
          </label>

          {/* 經緯度座標與地址 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">緯度 (Latitude)</label>
                {(latStr || lngStr) && (
                  <button
                    type="button"
                    onClick={handleClearCoords}
                    className="text-[11px] font-medium text-slate-400 hover:text-rose-600"
                  >
                    清除座標
                  </button>
                )}
              </div>
              <input
                type="number"
                step="any"
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                placeholder="例：21.0285"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                經度 (Longitude)
              </label>
              <input
                type="number"
                step="any"
                value={lngStr}
                onChange={(e) => setLngStr(e.target.value)}
                placeholder="例：105.8542"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">詳細地址</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="街道地址（選填）"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Google Maps 連結
              </label>
              <input
                type="url"
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="留空將自動依座標或名稱產生"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 時間與停留設定 */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={isTimePinned}
                  onChange={(e) => setIsTimePinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <Lock className="h-3.5 w-3.5 text-amber-600" />
                鎖定固定開始時間（航班／預約時適用）
              </label>

              {isTimePinned && (
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  預計停留（分鐘）
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  往下一站交通方式
                </label>
                <select
                  value={transportMode}
                  onChange={(e) => handleTransportModeChange(e.target.value as TransportMode)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {TRANSPORT_MODE_LIST.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  往下一站耗時（分鐘）
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  disabled={transportMode === 'none'}
                  value={transportMode === 'none' ? 0 : travelMinutes}
                  onChange={(e) => setTravelMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  該程預計交通費（含 Grab 叫車／包車）
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  disabled={transportMode === 'none' || transportMode === 'walk'}
                  value={transportMode === 'none' || transportMode === 'walk' ? 0 : transportCost}
                  onChange={(e) => setTransportCost(Number(e.target.value))}
                  placeholder="例如：95000"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">交通費幣別</label>
                <select
                  disabled={transportMode === 'none' || transportMode === 'walk'}
                  value={transportCostCurrency}
                  onChange={(e) => setTransportCostCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-indigo-500 focus:outline-none"
                >
                  {CURRENCY_LIST.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grab 叫車自動距離與車資估算提示 */}
            {transportMode === 'grab' && (
              <div className="mt-3 rounded-xl border-2 border-[#3E3A39] bg-[#F6D27A]/40 p-2.5 text-xs text-[#3E3A39]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    {isEstimatingGrab ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Calculator className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isEstimatingGrab
                        ? '正在依路線計算距離與 Grab 車資...'
                        : grabEstimateInfo
                        ? `已自動計算往「${nextItem?.title}」：約 ${grabEstimateInfo.distanceKm} km · ${grabEstimateInfo.durationMinutes} 分鐘 · 預估 ₫${grabEstimateInfo.fareVnd.toLocaleString('en-US')}`
                        : nextItem?.coordinates
                        ? `可自動計算往「${nextItem.title}」的距離與 Grab 車資`
                        : '請先為起點與下一站設定座標，即可自動計算距離與車資'}
                    </span>
                  </div>

                  {nextItem?.coordinates &&
                    latStr.trim() !== '' &&
                    lngStr.trim() !== '' &&
                    Number.isFinite(Number(latStr)) &&
                    Number.isFinite(Number(lngStr)) && (
                      <button
                        type="button"
                        disabled={isEstimatingGrab}
                        onClick={() => runGrabCalculation(Number(latStr), Number(lngStr))}
                        className="rounded-full border-2 border-[#3E3A39] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#3E3A39] hover:bg-[#A8D3E6] disabled:opacity-50"
                      >
                        計算距離與車資
                      </button>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* 預估花費與幣別 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                預估花費（整組合計）
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={cost}
                onChange={(e) => setCost(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">輸入幣別</label>
              <select
                value={costCurrency}
                onChange={(e) => setCostCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {CURRENCY_LIST.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 自訂地方相片縮圖網址（選填） */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              地方相片縮圖網址（選填，留空將自動依地點名稱搜尋實景相片）
            </label>
            <input
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://...（若有設定 VITE_GOOGLE_MAPS_API_KEY 會優先從 Google Places 取相片）"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* 備註 */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">備註 / 必吃推薦</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：必點蛋咖啡、建議提前訂位..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* 操作按鈕 */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              {initialItem ? '儲存修改' : '加入行程'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
