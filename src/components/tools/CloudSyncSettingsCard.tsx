import { CheckCircle2, Cloud, CloudOff, KeyRound } from 'lucide-react';
import { useState } from 'react';
import {
  getActiveFirebaseConfig,
  isEnvFirebaseConfigured,
  saveCustomFirebaseConfig,
  type FirebaseSyncConfig,
  type SyncStatus,
} from '../../utils/firebaseSync';

interface CloudSyncSettingsCardProps {
  syncStatus: SyncStatus;
  syncError: string | null;
  onConfigChanged: (config: FirebaseSyncConfig | null) => void;
}

export function CloudSyncSettingsCard({
  syncStatus,
  syncError,
  onConfigChanged,
}: CloudSyncSettingsCardProps) {
  const existing = getActiveFirebaseConfig();
  const isFromEnv = isEnvFirebaseConfigured();

  const [apiKey, setApiKey] = useState(existing?.apiKey || '');
  const [projectId, setProjectId] = useState(existing?.projectId || '');
  const [appId, setAppId] = useState(existing?.appId || '');
  const [roomId, setRoomId] = useState(existing?.roomId || 'hanoi-2027-chill');
  const [snippetInput, setSnippetInput] = useState('');

  const handleParseSnippet = () => {
    const extract = (key: string) => {
      const m = new RegExp(`${key}\\s*[:=]\\s*["'\`]([^"'\`]+)["'\`]`).exec(snippetInput);
      return m?.[1]?.trim() || '';
    };
    const foundKey = extract('apiKey');
    const foundProject = extract('projectId');
    const foundAppId = extract('appId');
    if (foundKey) setApiKey(foundKey);
    if (foundProject) setProjectId(foundProject);
    if (foundAppId) setAppId(foundAppId);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim() || !projectId.trim()) return;
    const nextConfig: FirebaseSyncConfig = {
      apiKey: apiKey.trim(),
      authDomain: `${projectId.trim()}.firebaseapp.com`,
      projectId: projectId.trim(),
      appId: appId.trim() || undefined,
      roomId: roomId.trim() || 'hanoi-2027-chill',
    };
    saveCustomFirebaseConfig(nextConfig);
    onConfigChanged(nextConfig);
  };

  const handleDisconnect = () => {
    saveCustomFirebaseConfig(null);
    setApiKey('');
    setProjectId('');
    setAppId('');
    onConfigChanged(null);
  };

  return (
    <section className="ehon-card bg-[#FFFCF6] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-[#3E3A39] text-[#3E3A39] ${
              syncStatus === 'synced' ? 'bg-[#B9DAA5]' : 'bg-[#F6D27A]'
            }`}
          >
            {syncStatus === 'synced' ? (
              <Cloud className="h-4 w-4" />
            ) : (
              <CloudOff className="h-4 w-4" />
            )}
          </span>
          <div>
            <h2 className="text-base font-bold text-[#3E3A39]">
              Firebase Firestore 多人即時雲端同步
            </h2>
            <p className="text-xs text-[#3E3A39]/75">
              {syncStatus === 'synced'
                ? `已連線房間「${existing?.roomId || roomId}」：修改行程與打勾清單會即時同步給所有旅伴！`
                : '連線後，3 位同行者打開同一個網址即可秒級同步所有行程與清單。'}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full border-2 border-[#3E3A39] px-3 py-0.5 text-xs font-bold text-[#3E3A39] ${
            syncStatus === 'synced'
              ? 'bg-[#B9DAA5]'
              : syncStatus === 'error'
              ? 'bg-[#F2A497]'
              : 'bg-[#FFFFFF]'
          }`}
        >
          {syncStatus === 'synced'
            ? '即時同步中'
            : syncStatus === 'connecting' || syncStatus === 'syncing'
            ? '連線同步中...'
            : syncStatus === 'error'
            ? '連線失敗'
            : '未連線（僅存本機）'}
        </span>
      </div>

      {syncError && (
        <div className="mt-3 rounded-2xl border-2 border-[#3E3A39] bg-[#F2A497]/50 px-3 py-2 text-xs font-bold text-[#3E3A39]">
          錯誤訊息：{syncError}
        </div>
      )}

      {isFromEnv ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border-2 border-[#3E3A39] bg-[#B9DAA5]/45 px-3 py-2.5 text-xs font-bold text-[#3E3A39]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            已由網站環境變數（GitHub Actions Variables）自動載入 Firebase 設定，所有同行者打開網址即自動同步！
          </span>
        </div>
      ) : (
        <form onSubmit={handleConnect} className="mt-4 space-y-3">
          {/* 快速貼上 firebaseConfig 片段 */}
          <div className="rounded-2xl border-2 border-dashed border-[#3E3A39]/40 bg-[#FFFFFF] p-3">
            <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#3E3A39]">
              <KeyRound className="h-3.5 w-3.5" />
              貼上 Firebase Console 的 firebaseConfig 程式碼（自動解析）
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                rows={2}
                value={snippetInput}
                onChange={(e) => setSnippetInput(e.target.value)}
                placeholder={'const firebaseConfig = { apiKey: "...", projectId: "...", ... };'}
                className="min-w-0 flex-1 rounded-xl border-2 border-[#3E3A39] bg-[#FFFCF6] px-2.5 py-1.5 font-mono text-[11px] text-[#3E3A39] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleParseSnippet}
                className="ehon-btn shrink-0 bg-[#A8D3E6] px-3 py-1.5 text-xs font-bold text-[#3E3A39]"
              >
                自動填入
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3E3A39]">apiKey *</label>
              <input
                type="text"
                required
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#3E3A39] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3E3A39]">projectId *</label>
              <input
                type="text"
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="travel-hanoi-2027"
                className="w-full rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#3E3A39] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3E3A39]">
                appId（選填）
              </label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="1:123456:web:..."
                className="w-full rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#3E3A39] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3E3A39]">
                同步房間 ID（3 人須相同）
              </label>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="hanoi-2027-chill"
                className="w-full rounded-xl border-2 border-[#3E3A39] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#3E3A39] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              className="ehon-btn bg-[#B9DAA5] px-4 py-2 text-xs font-bold text-[#3E3A39] hover:bg-[#a6cf8e]"
            >
              儲存並連線即時同步
            </button>
            {existing && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="ehon-btn bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#3E3A39] hover:bg-[#F2A497]"
              >
                中斷雲端連線
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
