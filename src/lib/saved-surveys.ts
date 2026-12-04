// 回答者がログインなしで募集をブックマークできるよう、保存した募集の ID をブラウザに記録する。
// 募集の中身は保存せず、表示時に get_surveys の結果から引く。
// 将来ログインユーザーを DB 保存に切り替えるときは、このファイルの中身を差し替える
export type SavedSurvey = {
  id: string;
  // 保存した時刻（Date.now() のミリ秒）
  savedAt: number;
};

const STORAGE_KEY = "tsukubaban:saved-surveys:v1";

const listeners = new Set<() => void>();

function getStorage(): Storage | null {
  // SSR 中や、Safari のプライベートモードなどでアクセス自体が例外になる環境では使わない
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readSavedSurveysRaw(): string | null {
  try {
    return getStorage()?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function isSavedSurvey(value: unknown): value is SavedSurvey {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    v.id !== "" &&
    typeof v.savedAt === "number" &&
    Number.isFinite(v.savedAt)
  );
}

// 形が崩れた値は描画で落ちないよう捨て、同じ ID は新しく保存したほうを残す
export function parseSavedSurveys(raw: string | null): SavedSurvey[] {
  if (raw === null) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const byId = new Map<string, SavedSurvey>();
  for (const item of value) {
    if (!isSavedSurvey(item)) continue;
    const current = byId.get(item.id);
    if (!current || item.savedAt > current.savedAt) {
      byId.set(item.id, { id: item.id, savedAt: item.savedAt });
    }
  }

  return [...byId.values()].sort((a, b) => b.savedAt - a.savedAt);
}

export function readSavedSurveys(): SavedSurvey[] {
  return parseSavedSurveys(readSavedSurveysRaw());
}

function notify(): void {
  for (const listener of listeners) listener();
}

// 容量超過などで書けなくても例外は出さず、保存されなかったものとして扱う
function writeSavedSurveys(savedSurveys: SavedSurvey[]): void {
  try {
    getStorage()?.setItem(STORAGE_KEY, JSON.stringify(savedSurveys));
  } catch {
    return;
  }
  notify();
}

export function addSavedSurvey(id: string): void {
  const rest = readSavedSurveys().filter((saved) => saved.id !== id);
  writeSavedSurveys([{ id, savedAt: Date.now() }, ...rest]);
}

export function removeSavedSurvey(id: string): void {
  const savedSurveys = readSavedSurveys();
  if (!savedSurveys.some((saved) => saved.id === id)) return;
  writeSavedSurveys(savedSurveys.filter((saved) => saved.id !== id));
}

export function toggleSavedSurvey(id: string): void {
  if (readSavedSurveys().some((saved) => saved.id === id)) {
    removeSavedSurvey(id);
  } else {
    addSavedSurvey(id);
  }
}

// 削除された募集の ID を残すとヘッダーの件数と保存一覧の表示がずれるため、
// 取得に成功した募集一覧に含まれない ID を消す。取得に失敗したときは呼ばないこと。
// 取得後に別のタブで保存された募集は取得結果に含まれないことがあるため、
// fetchedAt より後に保存したものは消さない
export function pruneSavedSurveys(
  existingIds: Iterable<string>,
  fetchedAt: number,
): void {
  const existing = new Set(existingIds);
  const savedSurveys = readSavedSurveys();
  const kept = savedSurveys.filter(
    (saved) => existing.has(saved.id) || saved.savedAt > fetchedAt,
  );
  if (kept.length === savedSurveys.length) return;
  writeSavedSurveys(kept);
}

// storage イベントは書き換えたタブ自身では発火しないため、同じタブの変更は notify で伝え、
// 他のタブの変更は storage イベントで受け取る
function handleStorage(event: StorageEvent): void {
  // key が null になるのは localStorage.clear() のとき
  if (event.key === STORAGE_KEY || event.key === null) notify();
}

export function subscribeSavedSurveys(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
