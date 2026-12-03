# 2027 越南河內 & 下龍灣旅遊行程規劃網站 (`travel-hanoi-2027`)

一個以 **React 19 + TypeScript + Vite + Tailwind CSS + Leaflet** 打造的現代化互動旅遊行程規劃工具，預載 **2027/3/24 – 2027/3/29 越南河內・下龍灣・朔山泳池 Villa 6 日 Chill 之旅（3 人 2 女 1 男）** 完整範例行程。

## 核心功能

1. **多天數行程管理與自動時間軸**
   - 支援新增／刪除天數、編輯當日主題與每日出發時間。
   - 每個景點可設定停留時間、往下一站交通方式與耗時、備註、地址與預估花費，並支援 **`isTimePinned` 固定時間鎖定**（如航班、郵輪接送）。
2. **拖曳排序與跨天數移動 (`@dnd-kit`)**
   - 支援同一天內拖曳調整順序或跨天數移動景點卡片，拖放後自動重新計算來源與目標天數的完整時間軸。
3. **互動式地圖預覽與地點搜尋 (`Leaflet` + `OpenStreetMap`)**
   - **免 API Key** 即可顯示互動式地圖（另於 `.env.example` 預留 `VITE_GOOGLE_MAPS_API_KEY`）。
   - 點擊任意天數時，地圖會自動標記當日所有景點的順序編號圖釘（`1`, `2`, `3`...）並依序繪製路線連線。
   - 新增／編輯景點表單內建 **地點搜尋自動完成**（OpenStreetMap Nominatim + 河內精選地標快速建議），選取後自動帶入地址、經緯度座標及 Google Maps 連結。
4. **即時多幣別預算統計看板**
   - 支援以 `HKD / TWD / JPY / USD / VND` 任意混用輸入花費，頂部可一鍵切換看板顯示幣別與調整自訂匯率，即時統計總花費、每人平均花費、每日佔比與預算進度條。
5. **自動儲存、JSON 備份與列印友善模式**
   - 所有編輯自動儲存至瀏覽器 `LocalStorage`（`travel_planner_hanoi_2027_v1`）。
   - 支援匯出／匯入 `.json` 行程檔，以及 A4 **列印友善檢視模式（Print-friendly）**。

## 本機啟動方式

```bash
npm install
npm run dev
```

建置正式版本：

```bash
npm run build
```

## 環境變數（選填）

預設使用免 API Key 的 Leaflet + OpenStreetMap 圖磚與 Nominatim 搜尋；若需預留 Google Maps API Key，可複製 `.env.example` 為 `.env` 並填入：

```env
VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```
