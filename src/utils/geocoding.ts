import type { Coordinates } from '../types/itinerary';

export interface GeocodingSuggestion {
  id: string;
  name: string;
  displayName: string;
  address: string;
  lat: number;
  lng: number;
  mapUrl: string;
  source: 'curated' | 'nominatim';
}

/** 預留選填的 Google Maps API Key（預設使用免 Key 的 Leaflet + OpenStreetMap + Nominatim） */
export function getGoogleMapsApiKey(): string | undefined {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return typeof key === 'string' && key.trim().length > 0 ? key.trim() : undefined;
}

/** 依地點名稱或地址建立 Google Maps 搜尋連結（優先顯示地方名稱而非座標） */
export function buildGoogleMapsUrl(coords?: Coordinates, query?: string): string {
  const cleanQuery = query?.trim();
  if (cleanQuery) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanQuery)}&hl=zh-TW`;
  }
  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}&hl=zh-TW`;
  }
  return 'https://www.google.com/maps/search/?api=1&query=Hanoi%2C+Vietnam&hl=zh-TW';
}

/** 判斷 Google Maps 連結是否僅為純經緯度座標 */
export function isCoordinateOnlyMapUrl(url?: string): boolean {
  if (!url) return false;
  return /[?&]query=-?\d+(?:\.\d+)?(?:%2C|,)\s*-?\d+(?:\.\d+)?(?:&|$)/i.test(url);
}

/** 精選河內／下龍灣／朔山常見地標快速匹配清單（確保即時回應與離線可用） */
const CURATED_LANDMARKS: Omit<GeocodingSuggestion, 'source'>[] = [
  {
    id: 'curated-han-airport',
    name: '內排國際機場 (Noi Bai Airport - HAN)',
    displayName: '內排國際機場 (Noi Bai International Airport, Hanoi)',
    address: 'Phú Minh, Sóc Sơn, Hà Nội, Vietnam',
    lat: 21.2187,
    lng: 105.8042,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.2187,105.8042',
  },
  {
    id: 'curated-hoan-kiem',
    name: '還劍湖 (Hoàn Kiếm Lake)',
    displayName: '還劍湖 Hoàn Kiếm Lake, Hanoi',
    address: 'Hàng Trống, Hoàn Kiếm, Hà Nội, Vietnam',
    lat: 21.0287,
    lng: 105.8523,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0287,105.8523',
  },
  {
    id: 'curated-cathedral',
    name: '聖若瑟大教堂 (St. Joseph Cathedral)',
    displayName: '聖若瑟大教堂 Nhà Thờ Lớn Hà Nội',
    address: '40 Nhà Chung, Hàng Trống, Hoàn Kiếm, Hà Nội',
    lat: 21.0288,
    lng: 105.8489,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0288,105.8489',
  },
  {
    id: 'curated-train-street',
    name: '河內火車街 (Hanoi Train Street)',
    displayName: '河內火車街 Phố Đường Tàu, Hoàn Kiếm',
    address: '3 P. Trần Phú, Hàng Bông, Hoàn Kiếm, Hà Nội',
    lat: 21.0298,
    lng: 105.8440,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0298,105.8440',
  },
  {
    id: 'curated-pho-10',
    name: 'Phở 10 Lý Quốc Sư',
    displayName: 'Phở 10 Lý Quốc Sư（米芝蓮必比登牛河）',
    address: '10 Phố Lý Quốc Sư, Hàng Trống, Hoàn Kiếm, Hà Nội',
    lat: 21.0307,
    lng: 105.8489,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0307,105.8489',
  },
  {
    id: 'curated-pho-bat-dan',
    name: 'Phở Gia Truyền Bát Đàn',
    displayName: 'Phở Gia Truyền Bát Đàn（49 號老字號牛河）',
    address: '49 Phố Bát Đàn, Cửa Đông, Hoàn Kiếm, Hà Nội',
    lat: 21.0332,
    lng: 105.8461,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0332,105.8461',
  },
  {
    id: 'curated-bun-cha-ta',
    name: 'Bún Chả Ta',
    displayName: 'Bún Chả Ta（米芝蓮必比登烤豬肉米粉）',
    address: '21 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội',
    lat: 21.0342,
    lng: 105.8543,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0342,105.8543',
  },
  {
    id: 'curated-giang-cafe',
    name: 'Giảng Cafe（蛋咖啡始祖）',
    displayName: 'Giảng Cafe（39 Nguyễn Hữu Huân 蛋咖啡）',
    address: '39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội',
    lat: 21.0337,
    lng: 105.8542,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0337,105.8542',
  },
  {
    id: 'curated-cafe-dinh',
    name: 'Cafe Đinh（還劍湖景蛋咖啡）',
    displayName: 'Cafe Đinh（13 Đinh Tiên Hoàng 二樓湖景）',
    address: '2nd Floor, 13 Đinh Tiên Hoàng, Hàng Bạc, Hoàn Kiếm, Hà Nội',
    lat: 21.0326,
    lng: 105.8524,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0326,105.8524',
  },
  {
    id: 'curated-cha-ca',
    name: 'Chả Cá Thăng Long（百年古法煎魚）',
    displayName: 'Chả Cá Thăng Long（6B Đường Thành）',
    address: '6B Đường Thành, Cửa Đông, Hoàn Kiếm, Hà Nội',
    lat: 21.0322,
    lng: 105.8458,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0322,105.8458',
  },
  {
    id: 'curated-banh-mi-25',
    name: 'Bánh Mì 25',
    displayName: 'Bánh Mì 25（老城區人氣越式法包）',
    address: '25 Hàng Cá, Hàng Bồ, Hoàn Kiếm, Hà Nội',
    lat: 21.0369,
    lng: 105.8485,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0369,105.8485',
  },
  {
    id: 'curated-tam-vi',
    name: 'Tầm Vị（米芝蓮一星）',
    displayName: 'Tầm Vị（米芝蓮一星北越家常私房菜）',
    address: '4B Yên Thế, Văn Miếu, Đống Đa, Hà Nội',
    lat: 21.0303,
    lng: 105.8375,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0303,105.8375',
  },
  {
    id: 'curated-gia',
    name: 'Gia Restaurant（米芝蓮一星 Fine Dining）',
    displayName: 'Gia Restaurant（文廟對面現代越南料理）',
    address: '61 Văn Miếu, Quốc Tử Giám, Đống Đa, Hà Nội',
    lat: 21.0285,
    lng: 105.8355,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0285,105.8355',
  },
  {
    id: 'curated-summit-bar',
    name: 'The Summit Bar（Pan Pacific Hanoi）',
    displayName: 'The Summit Bar（西湖高空日落酒吧）',
    address: '20th Floor, Pan Pacific Hanoi, 1 Đường Thanh Niên, Ba Đình, Hà Nội',
    lat: 21.0496,
    lng: 105.8390,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.0496,105.8390',
  },
  {
    id: 'curated-halong-tuan-chau',
    name: '下龍灣團洲國際碼頭 (Tuần Châu Port)',
    displayName: '下龍灣團洲國際郵輪碼頭 Tuần Châu Marina',
    address: 'Tuần Châu, Hạ Long, Quảng Ninh, Vietnam',
    lat: 20.9197,
    lng: 106.9886,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=20.9197,106.9886',
  },
  {
    id: 'curated-soc-son-villa',
    name: '朔山松林泳池 Villa (Sóc Sơn Pine Villa)',
    displayName: '朔山 Minh Phú 松林泳池 Villa 區',
    address: 'Minh Phú, Sóc Sơn, Hà Nội, Vietnam',
    lat: 21.2858,
    lng: 105.7865,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=21.2858,105.7865',
  },
  {
    id: 'curated-ninh-binh',
    name: '寧平陸龍灣長安風景區 (Tràng An, Ninh Bình)',
    displayName: '寧平長安名勝群 Tràng An Landscape Complex',
    address: 'Trường Yên, Hoa Lư, Ninh Bình, Vietnam',
    lat: 20.2506,
    lng: 105.9375,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=20.2506,105.9375',
  },
];

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
}

/** 搜尋地點（先匹配本地精選地標，再以 OpenStreetMap Nominatim 補充即時搜尋） */
export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingSuggestion[]> {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length < 2) return [];

  const curatedMatches: GeocodingSuggestion[] = CURATED_LANDMARKS.filter(
    (item) =>
      item.name.toLowerCase().includes(trimmed) ||
      item.displayName.toLowerCase().includes(trimmed) ||
      item.address.toLowerCase().includes(trimmed)
  )
    .slice(0, 4)
    .map((item) => ({
      ...item,
      mapUrl: buildGoogleMapsUrl({ lat: item.lat, lng: item.lng }, `${item.name}, ${item.address}`),
      source: 'curated' as const,
    }));

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      query.trim()
    )}&limit=5&accept-language=zh-TW,en`;
    const response = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) return curatedMatches;

    const data = (await response.json()) as NominatimResult[];
    const remoteMatches: GeocodingSuggestion[] = data
      .map((entry): GeocodingSuggestion | null => {
        const lat = Number(entry.lat);
        const lng = Number(entry.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const shortName = entry.name?.trim() || entry.display_name.split(',')[0].trim();
        return {
          id: `nom-${entry.place_id}`,
          name: shortName,
          displayName: entry.display_name,
          address: entry.display_name,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          mapUrl: buildGoogleMapsUrl({ lat, lng }, entry.display_name || shortName),
          source: 'nominatim',
        };
      })
      .filter((item): item is GeocodingSuggestion => item !== null);

    // 合併結果並去除極近重複座標
    const merged = [...curatedMatches];
    for (const remote of remoteMatches) {
      const duplicate = merged.some(
        (existing) =>
          Math.abs(existing.lat - remote.lat) < 0.0008 &&
          Math.abs(existing.lng - remote.lng) < 0.0008
      );
      if (!duplicate) merged.push(remote);
    }
    return merged.slice(0, 7);
  } catch {
    // 網路中止或離線時安靜退回本地匹配，避免未捕捉錯誤
    return curatedMatches;
  }
}
