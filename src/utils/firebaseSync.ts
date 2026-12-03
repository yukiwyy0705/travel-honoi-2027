import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ChecklistItem, TripPlan } from '../types/itinerary';
import { normalizeTripPlan } from './storage';

export interface FirebaseSyncConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  roomId: string;
}

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

const FIREBASE_CONFIG_STORAGE_KEY = 'travel_planner_firebase_config_v1';

/** 產生當前瀏覽器分頁的唯一識別碼，避免自己寫入觸發回彈更新 */
export const CLIENT_SESSION_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `client-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** 遞迴移除物件中的 undefined 欄位，避免 Firestore 寫入報錯 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefined(v)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

/** 讀取 Firebase 設定（優先讀取環境變數，其次讀取使用者於工具頁儲存的設定） */
export function getActiveFirebaseConfig(): FirebaseSyncConfig | null {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();

  if (envApiKey && envProjectId) {
    return {
      apiKey: envApiKey,
      authDomain:
        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
      appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || undefined,
      roomId: import.meta.env.VITE_FIREBASE_ROOM_ID?.trim() || 'hanoi-2027-chill',
    };
  }

  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseSyncConfig>;
    if (!parsed.apiKey?.trim() || !parsed.projectId?.trim()) return null;
    return {
      apiKey: parsed.apiKey.trim(),
      authDomain: parsed.authDomain?.trim() || `${parsed.projectId.trim()}.firebaseapp.com`,
      projectId: parsed.projectId.trim(),
      storageBucket: parsed.storageBucket?.trim() || undefined,
      messagingSenderId: parsed.messagingSenderId?.trim() || undefined,
      appId: parsed.appId?.trim() || undefined,
      roomId: parsed.roomId?.trim() || 'hanoi-2027-chill',
    };
  } catch {
    return null;
  }
}

export function isEnvFirebaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY?.trim() &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim()
  );
}

export function saveCustomFirebaseConfig(config: FirebaseSyncConfig | null): void {
  try {
    if (!config) {
      localStorage.removeItem(FIREBASE_CONFIG_STORAGE_KEY);
    } else {
      localStorage.setItem(FIREBASE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // ignore storage errors
  }
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedKey = '';

function getFirestoreInstance(config: FirebaseSyncConfig): Firestore {
  const sig = `${config.apiKey}:${config.projectId}`;
  if (cachedDb && cachedKey === sig) return cachedDb;

  const existing = getApps().find((a) => a.name === sig);
  const app =
    existing ||
    initializeApp(
      {
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        storageBucket: config.storageBucket,
        messagingSenderId: config.messagingSenderId,
        appId: config.appId,
      },
      sig
    );

  cachedApp = app;
  cachedDb = getFirestore(cachedApp);
  cachedKey = sig;
  return cachedDb;
}

interface CloudTripDocument {
  trip?: TripPlan;
  checklists?: ChecklistItem[];
  clientUpdatedBy?: string;
  updatedAt?: string;
}

/** 訂閱 Firestore 即時同步（onSnapshot） */
export function subscribeCloudTrip(
  config: FirebaseSyncConfig,
  callbacks: {
    getCurrentState: () => { trip: TripPlan; checklists: ChecklistItem[] };
    onRemoteData: (trip: TripPlan, checklists: ChecklistItem[]) => void;
    onStatusChange: (status: SyncStatus, errorMessage?: string) => void;
  }
): Unsubscribe {
  callbacks.onStatusChange('connecting');
  const db = getFirestoreInstance(config);
  const docRef = doc(db, 'trips', config.roomId || 'hanoi-2027-chill');

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        // 雲端尚無資料時，將本機目前行程自動上傳作為初始資料
        const current = callbacks.getCurrentState();
        pushCloudTrip(config, current.trip, current.checklists)
          .then(() => callbacks.onStatusChange('synced'))
          .catch((err) =>
            callbacks.onStatusChange(
              'error',
              err instanceof Error ? err.message : '初始化雲端資料失敗'
            )
          );
        return;
      }

      const data = snapshot.data() as CloudTripDocument;
      if (data.clientUpdatedBy === CLIENT_SESSION_ID) {
        callbacks.onStatusChange('synced');
        return;
      }

      const normalized = normalizeTripPlan(data.trip);
      if (normalized) {
        const nextChecklists = Array.isArray(data.checklists)
          ? data.checklists
          : callbacks.getCurrentState().checklists;
        callbacks.onRemoteData(normalized, nextChecklists);
      }
      callbacks.onStatusChange('synced');
    },
    (error) => {
      callbacks.onStatusChange('error', error.message || '雲端連線失敗');
    }
  );
}

/** 將行程與清單寫入 Firestore */
export async function pushCloudTrip(
  config: FirebaseSyncConfig,
  trip: TripPlan,
  checklists: ChecklistItem[]
): Promise<void> {
  const db = getFirestoreInstance(config);
  const docRef = doc(db, 'trips', config.roomId || 'hanoi-2027-chill');
  const payload = stripUndefined({
    trip,
    checklists,
    clientUpdatedBy: CLIENT_SESSION_ID,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(docRef, payload);
}
