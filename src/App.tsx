import {
  Calendar,
  Download,
  Printer,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BudgetDashboard } from './components/budget/BudgetDashboard';
import { ChecklistPanel } from './components/checklists/ChecklistPanel';
import { HomeDashboard } from './components/home/HomeDashboard';
import { ItineraryBoard } from './components/itinerary/ItineraryBoard';
import { Navbar, type AppTab } from './components/layout/Navbar';
import { ItineraryMap } from './components/map/ItineraryMap';
import { ActivityFormModal } from './components/modals/ActivityFormModal';
import { CurrencySettingsModal } from './components/modals/CurrencySettingsModal';
import { PrintView } from './components/print/PrintView';
import { CloudSyncSettingsCard } from './components/tools/CloudSyncSettingsCard';
import { useItinerary } from './hooks/useItinerary';
import type {
  ChecklistCategory,
  ChecklistItem,
  ItineraryItem,
  ItineraryItemInput,
} from './types/itinerary';
import {
  getActiveFirebaseConfig,
  pushCloudTrip,
  subscribeCloudTrip,
  type FirebaseSyncConfig,
  type SyncStatus,
} from './utils/firebaseSync';
import {
  exportTripAsJson,
  loadChecklistsFromStorage,
  loadReducedMotion,
  parseImportedTripJson,
  saveChecklistsToStorage,
  saveReducedMotion,
} from './utils/storage';

export default function App() {
  const {
    trip,
    localMutationVersion,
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
    replaceTripFromCloud,
    resetToSampleTrip,
    resetToBlankTrip,
  } = useItinerary();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [isAllDaysMapMode, setIsAllDaysMapMode] = useState(true);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => loadReducedMotion());
  const [checklists, setChecklists] = useState<ChecklistItem[]>(() => loadChecklistsFromStorage());
  const [localChecklistVersion, setLocalChecklistVersion] = useState(0);

  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseSyncConfig | null>(() =>
    getActiveFirebaseConfig()
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    getActiveFirebaseConfig() ? 'connecting' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestStateRef = useRef({ trip, checklists });
  latestStateRef.current = { trip, checklists };

  // 訂閱 Firebase Firestore 即時同步
  useEffect(() => {
    if (!firebaseConfig) {
      setSyncStatus('local');
      setSyncError(null);
      return;
    }

    setSyncError(null);
    const unsubscribe = subscribeCloudTrip(firebaseConfig, {
      getCurrentState: () => latestStateRef.current,
      onRemoteData: (remoteTrip, remoteChecklists) => {
        replaceTripFromCloud(remoteTrip);
        setChecklists(remoteChecklists);
      },
      onStatusChange: (status, errMsg) => {
        setSyncStatus(status);
        if (errMsg) setSyncError(errMsg);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [firebaseConfig, replaceTripFromCloud]);

  // 本機使用者修改行程或清單時，防抖寫入 Firestore
  useEffect(() => {
    if (!firebaseConfig) return;
    if (localMutationVersion === 0 && localChecklistVersion === 0) return;

    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      pushCloudTrip(
        firebaseConfig,
        latestStateRef.current.trip,
        latestStateRef.current.checklists
      )
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : '雲端寫入失敗');
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [firebaseConfig, localMutationVersion, localChecklistVersion]);

  // 套用「減少動態效果」至 html 根屬性並寫入 LocalStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false');
    saveReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // 自動儲存待辦／出發前／行李清單
  useEffect(() => {
    saveChecklistsToStorage(checklists);
  }, [checklists]);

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

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const parsed = parseImportedTripJson(reader.result);
        if (!parsed) {
          showToast('匯入失敗：JSON 格式不正確或缺少天數資料');
          return;
        }
        importTrip(parsed);
        showToast('已成功匯入行程並儲存至本機！');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleToggleChecklist = (id: string) => {
    setChecklists((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
    setLocalChecklistVersion((v) => v + 1);
  };

  const handleAddChecklist = (category: ChecklistCategory, text: string) => {
    setChecklists((prev) => [
      ...prev,
      {
        id: `${category}-${Date.now()}`,
        category,
        text,
        checked: false,
      },
    ]);
    setLocalChecklistVersion((v) => v + 1);
  };

  const handleDeleteChecklist = (id: string) => {
    setChecklists((prev) => prev.filter((item) => item.id !== id));
    setLocalChecklistVersion((v) => v + 1);
  };

  const handleFocusDay = (dayId: string) => {
    setSelectedDayId(dayId);
    setIsAllDaysMapMode(false);
    setFocusedItemId(null);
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

  const activeModalDay = trip.days.find((d) => d.id === activityModalState.dayId);
  const activeModalDayNumber = activeModalDay?.dayNumber || 1;
  const activeModalNextItem = (() => {
    if (!activeModalDay || !activityModalState.editingItem) return undefined;
    const idx = activeModalDay.items.findIndex(
      (i) => i.id === activityModalState.editingItem!.id
    );
    if (idx === -1) return undefined;
    return (
      activeModalDay.items[idx + 1] ||
      (idx === activeModalDay.items.length - 1
        ? activeModalDay.items.find(
            (c) => c.category === 'stay' && c.id !== activityModalState.editingItem!.id
          )
        : undefined)
    );
  })();

  if (isPrintMode) {
    return <PrintView trip={trip} onExitPrintMode={() => setIsPrintMode(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#FFFCF6] text-[#3E3A39]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        trip={trip}
        onChangeCurrency={(currency) => updateTripMeta({ displayCurrency: currency })}
        syncStatus={syncStatus}
      />

      <main className="mx-auto max-w-[1380px] px-3.5 py-5 sm:px-6">
        {/* 分頁 1：首頁（繪本插圖＋標題＋倒數＋航班＋住宿） */}
        {activeTab === 'home' && (
          <HomeDashboard
            trip={trip}
            checklists={checklists}
            onGoToItinerary={() => {
              setActiveTab('itinerary');
              setIsAllDaysMapMode(false);
            }}
            onGoToChecklists={() => setActiveTab('checklists')}
            onGoToBudget={() => setActiveTab('budget')}
          />
        )}

        {/* 分頁 2：每日行程（上方日期切換彈跳＋繪本時間軸；桌面版右側同步顯示 Google Maps） */}
        {activeTab === 'itinerary' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <ItineraryBoard
                trip={trip}
                selectedDayId={selectedDayId}
                activeMapDayId={isAllDaysMapMode ? '' : selectedDayId}
                focusedItemId={focusedItemId}
                onSelectDay={handleFocusDay}
                onAddDay={() => {
                  addDay();
                  setIsAllDaysMapMode(false);
                }}
                onDeleteDay={deleteDay}
                onUpdateDay={updateDay}
                onAddItemClick={(dayId) =>
                  setActivityModalState({ isOpen: true, dayId, editingItem: null })
                }
                onEditItemClick={(dayId, item) =>
                  setActivityModalState({ isOpen: true, dayId, editingItem: item })
                }
                onDeleteItem={deleteItem}
                onMoveItem={moveItem}
                onFocusItemOnMap={(itemId) => {
                  setIsAllDaysMapMode(false);
                  setFocusedItemId(itemId);
                  if (window.innerWidth < 1024) {
                    setActiveTab('map');
                  }
                }}
              />
            </div>

            <aside className="hidden lg:sticky lg:top-32 lg:col-span-5 lg:block lg:h-[calc(100vh-9.5rem)]">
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
        )}

        {/* 分頁 3：互動 Google Maps 行程路線 */}
        {activeTab === 'map' && (
          <div className="h-[76vh] min-h-[480px]">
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
          </div>
        )}

        {/* 分頁 4：待辦／出發前／行李清單 */}
        {activeTab === 'checklists' && (
          <ChecklistPanel
            items={checklists}
            onToggle={handleToggleChecklist}
            onAdd={handleAddChecklist}
            onDelete={handleDeleteChecklist}
          />
        )}

        {/* 分頁 5：多幣別即時預算統計看板 */}
        {activeTab === 'budget' && (
          <BudgetDashboard
            trip={trip}
            selectedDayId={isAllDaysMapMode ? '' : selectedDayId}
            onSelectDay={(id) => {
              handleFocusDay(id);
              setActiveTab('itinerary');
            }}
            onOpenBudgetSettings={() => setIsBudgetModalOpen(true)}
          />
        )}

        {/* 分頁 6：工具與設定（雲端同步、旅程資訊、減少動態效果、JSON 備份、列印模式） */}
        {activeTab === 'tools' && (
          <div className="mx-auto max-w-2xl space-y-5">
            <CloudSyncSettingsCard
              syncStatus={syncStatus}
              syncError={syncError}
              onConfigChanged={(nextConfig) => {
                setFirebaseConfig(nextConfig);
                showToast(nextConfig ? '已儲存 Firebase 設定並開始連線' : '已切換為本機模式');
              }}
            />

            {/* 旅程基本資訊 */}
            <section className="ehon-card bg-[#FFFCF6] p-5">
              <h2 className="text-base font-bold text-[#3E3A39]">旅程基本資訊</h2>
              <div className="mt-3 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3E3A39]">旅程名稱</label>
                  <input
                    type="text"
                    value={trip.name}
                    onChange={(e) => updateTripMeta({ name: e.target.value })}
                    className="w-full rounded-2xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-2 text-sm font-bold text-[#3E3A39] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 flex items-center gap-1 text-xs font-bold text-[#3E3A39]">
                      <Calendar className="h-3.5 w-3.5" /> 出發日期
                    </span>
                    <input
                      type="date"
                      value={trip.startDate}
                      onChange={(e) => updateTripMeta({ startDate: e.target.value })}
                      className="w-full rounded-2xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-2 text-sm font-bold text-[#3E3A39] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 flex items-center gap-1 text-xs font-bold text-[#3E3A39]">
                      <Users className="h-3.5 w-3.5" /> 同行人數
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={trip.travelersCount}
                      onChange={(e) =>
                        updateTripMeta({
                          travelersCount: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-2xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-2 text-sm font-bold text-[#3E3A39] focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* 減少動態效果設定 */}
            <section className="ehon-card bg-[#FFFCF6] p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-[#3E3A39] bg-[#A8D3E6] text-[#3E3A39]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#3E3A39]">減少動態效果</h2>
                    <p className="text-xs text-[#3E3A39]/75">
                      開啟後會停止首頁插圖浮動與切換日期時的彈跳動畫（亦自動支援系統設定）。
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  onClick={() => setReducedMotion((v) => !v)}
                  className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-[#3E3A39] transition ${
                    reducedMotion ? 'bg-[#B9DAA5]' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <span
                    className={`block h-6 w-6 rounded-full border-2 border-[#3E3A39] bg-[#F6D27A] transition-transform ${
                      reducedMotion ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </section>

            {/* 匯出、匯入、列印與重設 */}
            <section className="ehon-card bg-[#FFFCF6] p-5">
              <h2 className="text-base font-bold text-[#3E3A39]">資料備份、匯率與列印</h2>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJsonFile}
                className="hidden"
              />
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsBudgetModalOpen(true)}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#F6D27A] px-4 py-2.5 text-xs font-bold text-[#3E3A39]"
                >
                  <Settings2 className="h-4 w-4" />
                  預算上限與匯率設定
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintMode(true)}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#A8D3E6] px-4 py-2.5 text-xs font-bold text-[#3E3A39]"
                >
                  <Printer className="h-4 w-4" />
                  列印友善檢視模式 (A4)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportTripAsJson(trip);
                    showToast('已下載 JSON 行程備份檔');
                  }}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#3E3A39] hover:bg-[#B9DAA5]"
                >
                  <Download className="h-4 w-4" />
                  匯出 JSON 備份
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#3E3A39] hover:bg-[#B9DAA5]"
                >
                  <Upload className="h-4 w-4" />
                  匯入 JSON 還原
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetToSampleTrip();
                    setIsAllDaysMapMode(true);
                    showToast('已還原 2027 河內 6 日範例行程');
                  }}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#3E3A39] hover:bg-[#F6D27A]"
                >
                  <RotateCcw className="h-4 w-4" />
                  還原 2027 河內範例
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetToBlankTrip();
                    setIsAllDaysMapMode(false);
                    showToast('已建立全新空白行程');
                  }}
                  className="ehon-btn inline-flex items-center justify-center gap-2 bg-[#F2A497] px-4 py-2.5 text-xs font-bold text-[#3E3A39]"
                >
                  <Trash2 className="h-4 w-4" />
                  清空建立空白行程
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      <ActivityFormModal
        isOpen={activityModalState.isOpen}
        dayNumber={activeModalDayNumber}
        initialItem={activityModalState.editingItem}
        nextItem={activeModalNextItem}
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

      {/* 繪本風提示氣泡 */}
      {toastMessage && (
        <div className="fixed right-5 bottom-5 z-50 rounded-full border-[3px] border-[#3E3A39] bg-[#F6D27A] px-4 py-2 text-xs font-bold text-[#3E3A39]">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
