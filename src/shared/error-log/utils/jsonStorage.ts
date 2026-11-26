import { synchronousStorage } from "@/shared/storage/synchronousStorage";

export function readJson<Value>(key: string, fallback: Value): Value {
  try {
    const raw = synchronousStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as Value);
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    synchronousStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function removeJson(key: string) {
  try {
    synchronousStorage.removeItem(key);
  } catch {}
}
