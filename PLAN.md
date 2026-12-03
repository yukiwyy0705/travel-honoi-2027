# 旅遊行程規劃網站架構設計文件 (PLAN.md)

本文件為 `travel-hanoi-2027` 旅遊行程規劃網站之技術選型、資料結構（Data Schema）、核心演算法與元件拆分架構規劃（含互動地圖預覽與地點搜尋功能）。

---

## 1. 專案概覽與技術選型 (Tech Stack)

| 項目 | 選用方案 | 選型理由 |
| :--- | :--- | :--- |
| **前端框架** | **React 19 + TypeScript + Vite 6** | 相較於 Next.js SSR，純前端 SPA 架構在使用 `LocalStorage` 即時讀寫與跨日拖曳互動時，完全不會發生 SSR Hydration Mismatch 問題；本地開發伺服器啟動極快、穩定且零後端依賴。 |
| **樣式與圖示** | **Tailwind CSS v4 + `lucide-react`** | 現代極簡卡片風格，支援 Desktop 左側行程＋右側固定地圖雙欄配置與 Mobile 分頁切換 RWD，並內建 `@media print` 列印專用樣式。 |
| **拖曳排序引擎** | **`@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`** | 原生支援同日清單排序與跨天數容器拖曳，並兼顧滑鼠、觸控裝置（Touch）及鍵盤無障礙操作。 |
| **互動地圖與搜尋** | **`leaflet` (`^1.9.4`) + Google Maps 圖磚 + OSRM 道路路徑 + Nominatim API** | 支援 Google 標準地圖／衛星混合圖磚（繁體中文 `hl=zh-TW`）、全天多色路線總覽與單日實際道路路線繪製，並於 `.env.example` 預留 `VITE_GOOGLE_MAPS_API_KEY`。 |
| **預設種子資料** | **2027 越南河內 & 下龍灣 6 日 Chill 之旅** | 預載 3 人（2 女 1 男）河內老城美食、西湖、下龍灣郵輪與朔山泳池 Villa 完整行程、真實經緯度座標與 Google Maps 連結作為初始範例（支援一鍵清空重設或匯入自訂 JSON）。 |

---

## 2. 資料結構設計 (Data Schema — TypeScript Interfaces)

所有資料型別定義於 `src/types/itinerary.ts`：

```ts
/** 支援的顯示與輸入幣別 */
export type CurrencyCode = 'TWD' | 'HKD' | 'JPY' | 'USD' | 'VND';

/** 地理經緯度座標 */
export interface Coordinates {
  lat: number; // 緯度 (-90 ~ 90)
  lng: number; // 經度 (-180 ~ 180)
}

/** 前往下一站的交通方式 */
export type TransportMode =
  | 'walk'        // 步行
  | 'grab'        // Grab 叫車
  | 'private_car' // 私人包車
  | 'transit'     // 大眾運輸 / 接駁車
  | 'cruise'      // 郵輪 / 船隻
  | 'flight'      // 飛機
  | 'none';       // 當日最後一站 / 無須移動

/** 景點與活動分類（用於色標、圖示、地圖圖釘顏色與預算分類統計） */
export type ActivityCategory =
  | 'sightseeing' // 景點觀光
  | 'food'        // 餐廳美食
  | 'cafe'        // 咖啡廳 / 酒吧
  | 'stay'        // 住宿 / Villa / 郵輪 Check-in
  | 'transport'   // 航班 / 長途接駁
  | 'relax';      // Spa / 放空休息

/** 單一景點／活動卡片 */
export interface ItineraryItem {
  id: string;                      // UUID
  title: string;                   // 地點或活動名稱
  category: ActivityCategory;      // 分類標籤與圖示
  startTime: string;               // "HH:mm"（由時間軸引擎自動計算，或依鎖定時間保留）
  endTime: string;                 // "HH:mm"（由 startTime + durationMinutes 自動推算）
  isTimePinned: boolean;           // 是否鎖定開始時間（例如航班起飛、郵輪接送；未鎖定項目會隨拖曳自動順延重算）
  durationMinutes: number;         // 預計停留時間（分鐘）
  transportMode: TransportMode;    // 前往下一站的交通方式
  travelMinutes: number;           // 前往下一站的預估車程／步行時間（分鐘，參與時間軸自動推算）
  cost: number;                    // 預估花費金額（以 costCurrency 計）
  costCurrency: CurrencyCode;      // 該筆花費的原始輸入幣別（支援 VND / HKD / TWD 等混用，看板即時換算）
  address?: string;                // 詳細地址
  coordinates?: Coordinates;       // 經緯度座標（用於地圖圖釘與當日順序路線連線）
  mapUrl?: string;                 // Google Maps 連結
  notes: string;                   // 備註（訂位資訊、推薦菜色等）
}

/** 單日行程容器 */
export interface DayPlan {
  id: string;                      // UUID
  dayNumber: number;               // 第幾天（1, 2, 3... 隨增刪天數自動重新編號）
  date: string;                    // "YYYY-MM-DD"（依 trip.startDate + (dayNumber - 1) 自動推算）
  title: string;                   // 當日主題名稱（例如：抵達河內 → 法式老城慢遊）
  dayStartTime: string;            // "HH:mm"，每日預設出發時間（預設 "09:00"）
  items: ItineraryItem[];          // 當日景點清單（依順序排列）
}

/** 整趟旅程根物件（儲存於 LocalStorage） */
export interface TripPlan {
  id: string;                                       // UUID
  name: string;                                     // 旅程標題
  startDate: string;                                // "YYYY-MM-DD"（預設 "2027-03-24"）
  travelersCount: number;                           // 同行人數（預設 3，用於即時計算人均花費）
  budgetLimit: number;                              // 總預算上限（以 baseCurrency 計）
  baseCurrency: CurrencyCode;                       // 預算基準幣別（預設 'HKD'，可自由切換）
  displayCurrency: CurrencyCode;                    // 目前看板顯示幣別（TWD | HKD | JPY | USD | VND）
  exchangeRatesToUSD: Record<CurrencyCode, number>; // 1 USD 等於多少該幣別（內建預設匯率並支援自訂微調）
  days: DayPlan[];                                  // 多天數行程列表
  updatedAt: string;                                // ISO 8601 時間戳記
}
```

此外，前端介面狀態包含 `selectedDayId`（目前選中並於地圖展示路線的天數）與 `focusedItemId`（點擊卡片定位圖釘時聚焦的景點 ID）。

---

## 3. 核心商業邏輯設計

### 3.1 時間軸自動重算演算法 (`recalculateDayTimeline`)
當「新增／刪除景點」、「修改停留或交通時間」、「修改每日出發時間」或「同日／跨日拖曳排序」後自動觸發：
1. **第 1 個景點 (`index === 0`)**：
   - 若 `item.isTimePinned === true`，保留其手動設定的 `startTime`；否則設為該日的 `day.dayStartTime`。
   - `endTime = addMinutes(startTime, item.durationMinutes)`。
2. **後續景點 (`index > 0`)**：
   - 若 `item.isTimePinned === true`，保留其手動設定的 `startTime`。
   - 否則 `startTime = addMinutes(prevItem.endTime, prevItem.travelMinutes)`。
   - `endTime = addMinutes(startTime, item.durationMinutes)`（若超過 `23:59`，於時間標籤旁標註 `+1d` 跨午夜提示）。
3. **跨日拖曳處理**：
   - 拖曳項目離開原天數並進入目標天數後，同時對「來源天數」與「目標天數」執行 `recalculateDayTimeline`，並同步更新地圖路線。

### 3.2 互動式地圖預覽與地點搜尋 (`ItineraryMap` + `geocoding`)
- **地點自動完成搜尋 (`src/utils/geocoding.ts`)**：
  - 於「新增／編輯景點」表單提供即時地點搜尋欄，透過防抖（Debounce）呼叫 **OpenStreetMap Nominatim Geocoding API**，並結合精選河內／下龍灣地標快速匹配清單（確保離線或網路受限時依然可用）。
  - 選取搜尋結果後自動填入名稱、詳細地址、`coordinates.lat`、`coordinates.lng` 與 Google Maps 連結，亦可直接手動編輯經緯度數值。
- **互動式地圖 (`src/components/map/ItineraryMap.tsx` + `src/utils/routing.ts`)**：
  - 使用 `leaflet` 原生實例搭配 `useRef` 與 `ResizeObserver`，載入 **Google Maps 圖磚（標準地圖／衛星混合，`hl=zh-TW`）**，並於 `.env.example` 預留 `VITE_GOOGLE_MAPS_API_KEY`。
  - **全部天數總覽與單日路線切換**：支援「全部天數」以不同代表色同時顯示各天行程路線與圖例，或點擊特定天數（`D1`–`D6`）聚焦當日路線與可點擊站點順序列。
  - **實際道路幾何與 Google Maps 多站導航**：陸路交通段透過 OSRM 自動繪製貼合道路的路線（海空段保留虛線），並提供一鍵開啟 Google Maps 官方多站路線導航 (`google.com/maps/dir/...`)。
  - **RWD 版面配置**：桌面版（`lg` 以上）於右側固定顯示地圖看板（Sticky Split Pane）；手機版提供「📅 行程列表 / 🗺️ 互動地圖 / 💰 預算統計」分頁切換。

### 3.3 多幣別即時換算引擎 (`currencyUtils`)
- 每張景點卡片可獨立選擇任意幣別輸入（例如河內餐廳填 `VND`、機票郵輪填 `HKD`），看板與單日小計即時依 `exchangeRatesToUSD` 統一換算為 `displayCurrency`（`TWD / HKD / JPY / USD / VND`）。
- 即時計算「總花費」、「人均花費（總花費 ÷ `travelersCount`）」、「每日花費分佈」與「預算使用率進度條」。

### 3.4 資料保存、匯入匯出與列印模式
- **LocalStorage 自動保存**：Key 為 `travel_planner_hanoi_2027_v1`，自動存檔並含結構校驗與容錯。
- **JSON 匯出／匯入**：一鍵匯出 `.json` 備份檔或還原行程。
- **Print-friendly 列印友善檢視模式**：提供「列印檢視」切換按鈕與 `@media print` CSS，自動隱藏控制項並展開所有天數為 A4 行程時間表與預算總表。

---

## 4. 元件拆分與目錄架構 (Component & Directory Structure)

```text
travel-hanoi-2027/
├── .env.example                                   # 預留 VITE_GOOGLE_MAPS_API_KEY 環境變數範本
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── vite.config.ts
├── PLAN.md
├── README.md
└── src/
    ├── main.tsx                                   # 引入 leaflet/dist/leaflet.css 與應用程式入口
    ├── App.tsx                                    # 主畫面配置（桌面雙欄＋手機分頁＋列印模式切換）
    ├── index.css                                  # Tailwind v4 引入、Leaflet 修正與 @media print 樣式
    ├── types/
    │   └── itinerary.ts                           # TripPlan / DayPlan / ItineraryItem / Coordinates 型別
    ├── constants/
    │   └── currencies.ts                          # 幣別格式、預設匯率與分類／交通方式設定
    ├── data/
    │   └── defaultHanoiTrip.ts                    # 預設「2027 越南河內＋下龍灣＋朔山 Villa 6 日行程」含真實經緯度
    ├── utils/
    │   ├── timeline.ts                            # 時間字串轉換、分鐘加減與 recalculateDayTimeline 純函式
    │   ├── currency.ts                            # 多幣別換算與金額格式化工具
    │   ├── storage.ts                             # LocalStorage 讀寫與 JSON 匯出／匯入驗證工具
    │   └── geocoding.ts                           # Nominatim 地點自動完成搜尋＋河內常用地標快速建議＋API Key 預留工具
    ├── hooks/
    │   └── useItinerary.ts                        # 核心狀態 Hook（天數增刪、景點 CRUD、跨日拖曳、選中日期與存檔）
    └── components/
        ├── layout/
        │   └── Navbar.tsx                         # 頂部導覽列（旅程標題/日期/人數編輯、幣別切換、JSON 匯入匯出、列印切換、重置）
        ├── budget/
        │   └── BudgetDashboard.tsx                # 預算統計看板（總花費、人均花費、進度條、每日花費長條與分類統計）
        ├── itinerary/
        │   ├── ItineraryBoard.tsx                 # DndContext 拖曳總容器與天數快速切換列
        │   ├── DayColumn.tsx                      # 單日行程欄位（點擊選取連動地圖、出發時間設定、當日小計、SortableContext）
        │   └── ActivityCard.tsx                   # 可拖曳景點卡片（編號對應地圖圖釘、時間鎖定、定位地圖按鈕、交通連線）
        ├── map/
        │   └── ItineraryMap.tsx                   # Leaflet 互動地圖元件（順序圖釘、路線連線 Polyline、彈窗與自動縮放）
        ├── modals/
        │   ├── ActivityFormModal.tsx              # 新增／編輯景點表單（含地點搜尋自動完成與經緯度座標輸入欄位）
        │   └── CurrencySettingsModal.tsx          # 自訂匯率與總預算上限設定 Modal
        └── print/
            └── PrintView.tsx                      # 列印友善（Print-friendly）完整行程表與預算摘要檢視元件
```
