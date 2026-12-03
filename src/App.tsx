import { CalendarDays, Map, Wallet } from 'lucide-react';
import { useState } from 'react';
import { BudgetDashboard } from './components/budget/BudgetDashboard';
import { ItineraryBoard } from './components/itinerary/ItineraryBoard';
import { Navbar } from './components/layout/Navbar';
import { ItineraryMap } from './components/map/ItineraryMap';
import { ActivityFormModal } from './components/modals/ActivityFormModal';
import { CurrencySettingsModal } from './components/modals/CurrencySettingsModal';
import { PrintView } from './components/print/PrintView';
import { useItinerary } from './hooks/useItinerary';
import type { ItineraryItem, ItineraryItemInput } from './types/itinerary';
import { exportTripAsJson, parseImportedTripJson } from './utils/storage';

type MobileTab = 'itinerary' | 'map' | 'budget';

export default function App() {
  const {
    trip,
    selectedDayId,
    setSelectedDayId,
    focusedItemId,
    setFocusedItemId,
    updateTripMeta,
    addDay,
    deleteDay,
    updateDay,
    addItem,
    updateItem,
    deleteItem,
    moveItem,
    importTrip,
    resetToSampleTrip,
    resetToBlankTrip,
  } = useItinerary();

  const [isPrintMode, setIsPrintMode] = useState(false);
  const [isAllDaysMapMode, setIsAllDaysMapMode] = useState(true);
  const [mobileTab, setMobileTab] = useState<MobileTab>('itinerary');
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);

  // 新增／編輯景點 Modal 狀態
  const [activityModalState, setActivityModalState] = useState<{
    isOpen: boolean;
    dayId: string;
    editingItem: ItineraryItem | null;
  }>({
    isOpen: false,
    dayId: trip.days[0]?.id || 'day-1',
    editingItem: null,
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleImportJson = (text: string) => {
    const parsed = parseImportedTripJson(text);
    if (!parsed) {
      showToast('匯入失敗：JSON 格式不正確或缺少天數資料');
      return;
    }
    importTrip(parsed);
    showToast('已成功匯入行程並儲存至本機！');
  };

  const handleOpenAddModal = (dayId: string) => {
    setActivityModalState({
      isOpen: true,
      dayId,
      editingItem: null,
    });
  };

  const handleOpenEditModal = (dayId: string, item: ItineraryItem) => {
    setActivityModalState({
      isOpen: true,
      dayId,
      editingItem: item,
    });
  };

  const handleSaveActivity = (input: ItineraryItemInput) => {
    if (activityModalState.editingItem) {
      updateItem(activityModalState.dayId, activityModalState.editingItem.id, input);
      showToast('已更新景點並重新計算時間軸');
    } else {
      addItem(activityModalState.dayId, input);
      showToast('已新增景點至行程');
    }
  };

  const handleFocusDay = (dayId: string) => {
    setSelectedDayId(dayId);
    setIsAllDaysMapMode(false);
    setFocusedItemId(null);
  };

  const activeModalDayNumber =
    trip.days.find((d) => d.id === activityModalState.dayId)?.dayNumber || 1;

  if (isPrintMode) {
    return <PrintView trip={trip} onExitPrintMode={() => setIsPrintMode(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        trip={trip}
        onUpdateMeta={updateTripMeta}
        onOpenBudgetSettings={() => setIsBudgetModalOpen(true)}
        onExportJson={() => {
          exportTripAsJson(trip);
          showToast('已下載 JSON 行程備份檔');
        }}
        onImportJson={handleImportJson}
        onResetSample={() => {
          resetToSampleTrip();
          setIsAllDaysMapMode(true);
          showToast('已還原 2027 河內 6 日範例行程');
        }}
        onResetBlank={() => {
          resetToBlankTrip();
          setIsAllDaysMapMode(false);
          showToast('已建立全新空白行程');
        }}
        onEnterPrintMode={() => setIsPrintMode(true)}
      />

      {/* 手機版分頁切換器 */}
      <div className="sticky top-[76px] z-20 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-xs lg:hidden">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMobileTab('itinerary')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
              mobileTab === 'itinerary'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            行程列表
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('map')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
              mobileTab === 'map'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <Map className="h-3.5 w-3.5" />
            互動地圖
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('budget')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
              mobileTab === 'budget'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            預算統計
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        {/* 預算看板（桌面恆常顯示；手機於 budget 分頁顯示） */}
        <div className={mobileTab === 'budget' ? 'block' : 'hidden lg:block'}>
          <BudgetDashboard
            trip={trip}
            selectedDayId={isAllDaysMapMode ? '' : selectedDayId}
            onSelectDay={handleFocusDay}
            onOpenBudgetSettings={() => setIsBudgetModalOpen(true)}
          />
        </div>

        {/* 雙欄主要工作區：左側行程拖曳時間軸 + 右側 Google Maps 路線地圖 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* 左側：多天數行程列表 */}
          <div
            className={`lg:col-span-7 ${
              mobileTab === 'itinerary' ? 'block' : 'hidden lg:block'
            }`}
          >
            <ItineraryBoard
              trip={trip}
              selectedDayId={isAllDaysMapMode ? '' : selectedDayId}
              focusedItemId={focusedItemId}
              onSelectDay={handleFocusDay}
              onAddDay={() => {
                addDay();
                setIsAllDaysMapMode(false);
              }}
              onDeleteDay={deleteDay}
              onUpdateDay={updateDay}
              onAddItemClick={handleOpenAddModal}
              onEditItemClick={handleOpenEditModal}
              onDeleteItem={deleteItem}
              onMoveItem={moveItem}
              onFocusItemOnMap={(itemId) => {
                setIsAllDaysMapMode(false);
                setFocusedItemId(itemId);
                if (window.innerWidth < 1024) {
                  setMobileTab('map');
                }
              }}
            />
          </div>

          {/* 右側：Google Maps 路線地圖（桌面版固定懸浮） */}
          <aside
            className={`lg:sticky lg:top-24 lg:col-span-5 lg:h-[calc(100vh-7.5rem)] ${
              mobileTab === 'map' ? 'block h-[72vh]' : 'hidden lg:block'
            }`}
          >
            <ItineraryMap
              days={trip.days}
              selectedDayId={selectedDayId}
              isAllDaysMode={isAllDaysMapMode}
              focusedItemId={focusedItemId}
              onToggleAllDays={(val) => {
                setIsAllDaysMapMode(val);
                if (val) setFocusedItemId(null);
              }}
              onSelectDay={(id) => {
                setSelectedDayId(id);
                setIsAllDaysMapMode(false);
                setFocusedItemId(null);
              }}
              onSelectItem={(itemId) => setFocusedItemId(itemId)}
            />
          </aside>
        </div>
      </main>

      {/* Modals */}
      <ActivityFormModal
        isOpen={activityModalState.isOpen}
        dayNumber={activeModalDayNumber}
        initialItem={activityModalState.editingItem}
        defaultCurrency={trip.displayCurrency}
        onClose={() =>
          setActivityModalState((prev) => ({ ...prev, isOpen: false, editingItem: null }))
        }
        onSave={handleSaveActivity}
      />

      <CurrencySettingsModal
        isOpen={isBudgetModalOpen}
        trip={trip}
        onClose={() => setIsBudgetModalOpen(false)}
        onSave={(patch) => {
          updateTripMeta(patch);
          showToast('已更新預算上限與匯率設定');
        }}
      />

      {/* 輕量提示氣泡 */}
      {toastMessage && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
