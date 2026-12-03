import { getGoogleMapsApiKey } from './geocoding';

const photoCache = new Map<string, string | null>();

/**
 * 自動為新地點取得真實相片縮圖：
 * 1. 若有設定 VITE_GOOGLE_MAPS_API_KEY，優先透過 Google Maps Places API (New) 取得官方地點相片。
 * 2. 否則透過 Wikipedia / Wikimedia Commons API 依地點名稱自動搜尋真實地標相片（免 API Key）。
 */
export async function fetchPlacePhoto(
  query: string,
  signal?: AbortSignal
): Promise<string | null> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return null;

  const cacheKey = cleanQuery.toLowerCase();
  if (photoCache.has(cacheKey)) {
    return photoCache.get(cacheKey) ?? null;
  }

  // 1. 優先嘗試 Google Maps Places API (New)（若有設定 API Key）
  const googleKey = getGoogleMapsApiKey();
  if (googleKey) {
    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleKey,
          'X-Goog-FieldMask': 'places.photos',
        },
        body: JSON.stringify({ textQuery: cleanQuery, maxResultCount: 1 }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          places?: Array<{ photos?: Array<{ name?: string }> }>;
        };
        const photoName = data.places?.[0]?.photos?.[0]?.name;
        if (photoName) {
          const photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=320&key=${encodeURIComponent(
            googleKey
          )}`;
          photoCache.set(cacheKey, photoUrl);
          return photoUrl;
        }
      }
    } catch {
      // 靜默降級至 Wikimedia 相片搜尋
    }
  }

  // 2. 免 Key 備援：透過 Wikipedia Search API 取得真實地點／美食相片
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=3&prop=pageimages&pithumbsize=320&format=json&origin=*`;
    const res = await fetch(url, { signal });
    if (res.ok) {
      const data = (await res.json()) as {
        query?: {
          pages?: Record<string, { index?: number; thumbnail?: { source?: string } }>;
        };
      };
      const pages = Object.values(data.query?.pages || {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      const found = pages.find((p) => p.thumbnail?.source)?.thumbnail?.source || null;
      photoCache.set(cacheKey, found);
      return found;
    }
  } catch {
    // 離線或請求中止時靜默回傳 null
  }

  photoCache.set(cacheKey, null);
  return null;
}
