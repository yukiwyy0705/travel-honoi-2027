import type { Coordinates, ItineraryItem } from '../types/itinerary';
import { getGoogleMapsApiKey } from './geocoding';

export const DAY_ROUTE_COLORS = [
  '#2563eb', // Day 1: Royal Blue
  '#ea580c', // Day 2: Vibrant Orange
  '#059669', // Day 3: Emerald Green
  '#e11d48', // Day 4: Rose Red
  '#7c3aed', // Day 5: Violet Purple
  '#0891b2', // Day 6: Cyan Teal
  '#ca8a04', // Day 7: Amber
  '#be185d', // Day 8+: Pink
];

export function getDayRouteColor(dayNumber: number): string {
  return DAY_ROUTE_COLORS[(Math.max(1, dayNumber) - 1) % DAY_ROUTE_COLORS.length];
}

export interface RouteSegment {
  positions: [number, number][];
  isDashed: boolean;
}

export interface MappedStop {
  item: ItineraryItem & { coordinates: Coordinates };
  orderNumber: number;
}

export function getMappedStops(items: ItineraryItem[]): MappedStop[] {
  return items
    .map((item, idx) => ({ item, orderNumber: idx + 1 }))
    .filter(
      (entry): entry is MappedStop =>
        Boolean(
          entry.item.coordinates &&
            Number.isFinite(entry.item.coordinates.lat) &&
            Number.isFinite(entry.item.coordinates.lng)
        )
    );
}

/** 從景點項目萃取適合 Google Maps 顯示的地方名稱／地址（避免顯示冷冰冰的經緯度數字） */
export function getGoogleMapsPlaceEndpoint(item: ItineraryItem): string {
  // 若 mapUrl 已內含明確地點名稱 query（非純座標），優先沿用最精準的地名
  if (item.mapUrl) {
    try {
      const parsed = new URL(item.mapUrl);
      const q = parsed.searchParams.get('query')?.trim();
      if (q && !/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(q)) {
        return q;
      }
    } catch {
      // ignore invalid URL
    }
  }

  const cleanAddress = item.address?.trim();
  if (cleanAddress && !cleanAddress.includes('→')) {
    return `${item.title.trim()}, ${cleanAddress}`;
  }

  if (item.title.trim()) {
    return item.title.trim();
  }

  if (
    item.coordinates &&
    Number.isFinite(item.coordinates.lat) &&
    Number.isFinite(item.coordinates.lng)
  ) {
    return `${item.coordinates.lat.toFixed(6)},${item.coordinates.lng.toFixed(6)}`;
  }

  return '';
}

/** 建立整天多站點 Google Maps 路線導航連結（顯示地方名稱而非純座標） */
export function buildGoogleMapsDirectionsUrl(items: ItineraryItem[]): string {
  const mapped = getMappedStops(items);
  if (mapped.length === 0) {
    return 'https://www.google.com/maps/@21.0285,105.8542,12z?hl=zh-TW';
  }
  if (mapped.length === 1) {
    const place = getGoogleMapsPlaceEndpoint(mapped[0].item);
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}&hl=zh-TW`;
  }

  const origin = getGoogleMapsPlaceEndpoint(mapped[0].item);
  const destination = getGoogleMapsPlaceEndpoint(mapped[mapped.length - 1].item);

  const middle = mapped
    .slice(1, -1)
    .slice(0, 9)
    .map((m) => getGoogleMapsPlaceEndpoint(m.item))
    .filter(Boolean)
    .join('|');

  const base = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}`;
  const waypointsParam = middle ? `&waypoints=${encodeURIComponent(middle)}` : '';
  return `${base}${waypointsParam}&travelmode=driving&hl=zh-TW`;
}

/** 建立兩站之間的 Google Maps 點對點路線導航連結（顯示地方名稱而非純座標） */
export function buildPointToPointDirectionsUrl(
  from: ItineraryItem,
  to?: ItineraryItem
): string | null {
  if (!to) return null;

  const origin = getGoogleMapsPlaceEndpoint(from);
  const destination = getGoogleMapsPlaceEndpoint(to);
  if (!origin || !destination) return null;

  const travelMode =
    from.transportMode === 'walk'
      ? 'walking'
      : from.transportMode === 'transit'
      ? 'transit'
      : 'driving';

  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}&travelmode=${travelMode}&hl=zh-TW`;
}

const routeSegmentCache = new Map<string, [number, number][]>();

function buildDirectSegments(mapped: MappedStop[]): RouteSegment[] {
  const segments: RouteSegment[] = [];
  for (let i = 0; i < mapped.length - 1; i++) {
    const from = mapped[i].item;
    const to = mapped[i + 1].item;
    const dLat = Math.abs(from.coordinates.lat - to.coordinates.lat);
    const dLng = Math.abs(from.coordinates.lng - to.coordinates.lng);
    if (dLat < 0.0001 && dLng < 0.0001) continue;

    const isDashed = from.transportMode === 'cruise' || from.transportMode === 'flight';
    segments.push({
      positions: [
        [from.coordinates.lat, from.coordinates.lng],
        [to.coordinates.lat, to.coordinates.lng],
      ],
      isDashed,
    });
  }
  return segments;
}

export function getImmediateDaySegments(items: ItineraryItem[]): RouteSegment[] {
  return buildDirectSegments(getMappedStops(items));
}

async function fetchSingleRoadSegment(
  from: Coordinates,
  to: Coordinates,
  parentSignal?: AbortSignal
): Promise<[number, number][]> {
  const key = `${from.lat.toFixed(5)},${from.lng.toFixed(5)}->${to.lat.toFixed(5)},${to.lng.toFixed(5)}`;
  const cached = routeSegmentCache.get(key);
  if (cached) return cached;

  const fallback: [number, number][] = [
    [from.lat, from.lng],
    [to.lat, to.lng],
  ];

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4000);
  const onParentAbort = () => controller.abort();
  parentSignal?.addEventListener('abort', onParentAbort);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
    };
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return fallback;

    const latLngs: [number, number][] = coords.map(([lng, lat]) => [lat, lng]);
    routeSegmentCache.set(key, latLngs);
    return latLngs;
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timeoutId);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }
}

/** 取得單日各段實際道路幾何路線（海空段保留虛線，陸路段依 OSRM 道路繪製並自動降級直線） */
export async function fetchDayRouteSegments(
  items: ItineraryItem[],
  signal?: AbortSignal
): Promise<RouteSegment[]> {
  const mapped = getMappedStops(items);
  if (mapped.length < 2) return [];

  const tasks: Promise<RouteSegment | null>[] = [];
  for (let i = 0; i < mapped.length - 1; i++) {
    const from = mapped[i].item;
    const to = mapped[i + 1].item;
    const dLat = Math.abs(from.coordinates.lat - to.coordinates.lat);
    const dLng = Math.abs(from.coordinates.lng - to.coordinates.lng);
    if (dLat < 0.0001 && dLng < 0.0001) continue;

    const isDashed = from.transportMode === 'cruise' || from.transportMode === 'flight';
    if (isDashed) {
      tasks.push(
        Promise.resolve({
          positions: [
            [from.coordinates.lat, from.coordinates.lng],
            [to.coordinates.lat, to.coordinates.lng],
          ],
          isDashed: true,
        })
      );
    } else {
      tasks.push(
        fetchSingleRoadSegment(from.coordinates, to.coordinates, signal).then((positions) => ({
          positions,
          isDashed: false,
        }))
      );
    }
  }

  const results = await Promise.all(tasks);
  return results.filter((seg): seg is RouteSegment => seg !== null);
}

export interface GrabFareEstimate {
  distanceKm: number;
  durationMinutes: number;
  fareVnd: number;
  source: 'google' | 'osrm' | 'haversine';
}

/** 依河內 GrabCar 4 人座參考費率計算預估車資（VND，四捨五入至千位） */
export function calculateHanoiGrabCarFareVnd(
  distanceKm: number,
  durationMinutes: number
): number {
  const baseFare = 29000; // 起步價（含前 2 公里）
  const extraKm = Math.max(0, distanceKm - 2);
  const raw = baseFare + extraKm * 11500 + Math.max(0, durationMinutes) * 450;
  return Math.max(baseFare, Math.round(raw / 1000) * 1000);
}

function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * 計算兩點實際行車距離與時間，並自動估算 GrabCar 預計車資：
 * 1. 若有設定 VITE_GOOGLE_MAPS_API_KEY，優先呼叫 Google Maps Routes API。
 * 2. 否則透過 OSRM 實際道路路徑計算（失敗時以直線 × 1.35 道路係數估算）。
 */
export async function estimateGrabRouteAndFare(
  from: Coordinates,
  to: Coordinates,
  parentSignal?: AbortSignal
): Promise<GrabFareEstimate> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);
  const onParentAbort = () => controller.abort();
  parentSignal?.addEventListener('abort', onParentAbort);

  const googleKey = getGoogleMapsApiKey();
  if (googleKey) {
    try {
      const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleKey,
          'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
          destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
          travelMode: 'DRIVE',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          routes?: Array<{ distanceMeters?: number; duration?: string }>;
        };
        const route = data.routes?.[0];
        if (route?.distanceMeters) {
          const distanceKm = Number((route.distanceMeters / 1000).toFixed(1));
          const secMatch = /^(\d+)s$/.exec(route.duration || '');
          const durationMinutes = secMatch
            ? Math.max(5, Math.round(Number(secMatch[1]) / 60))
            : Math.max(5, Math.round((distanceKm / 25) * 60));
          window.clearTimeout(timeoutId);
          parentSignal?.removeEventListener('abort', onParentAbort);
          return {
            distanceKm,
            durationMinutes,
            fareVnd: calculateHanoiGrabCarFareVnd(distanceKm, durationMinutes),
            source: 'google',
          };
        }
      }
    } catch {
      // 靜默降級至 OSRM
    }
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{ distance?: number; duration?: number }>;
      };
      const route = data.routes?.[0];
      if (route && typeof route.distance === 'number' && typeof route.duration === 'number') {
        const distanceKm = Number((route.distance / 1000).toFixed(1));
        const durationMinutes = Math.max(5, Math.round(route.duration / 60));
        return {
          distanceKm,
          durationMinutes,
          fareVnd: calculateHanoiGrabCarFareVnd(distanceKm, durationMinutes),
          source: 'osrm',
        };
      }
    }
  } catch {
    // 靜默降級至 Haversine 估算
  } finally {
    window.clearTimeout(timeoutId);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }

  const roadKm = Number((haversineDistanceKm(from, to) * 1.35).toFixed(1));
  const durationMinutes = Math.max(5, Math.round((roadKm / 24) * 60));
  return {
    distanceKm: roadKm,
    durationMinutes,
    fareVnd: calculateHanoiGrabCarFareVnd(roadKm, durationMinutes),
    source: 'haversine',
  };
}
