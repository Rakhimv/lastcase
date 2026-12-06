"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Состояние в localStorage с подпиской (useSyncExternalStore).
 * На сервере и при первом рендере — initial, после гидрации — сохранённое значение.
 * TODO: прогресс игрока переедет в сессии на бэке.
 */

const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function emit(key: string) {
  listeners.get(key)?.forEach((l) => l());
}

export function useLocalState<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      let set = listeners.get(key);
      if (!set) listeners.set(key, (set = new Set()));
      set.add(cb);
      const onStorage = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        set.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );

  const getSnapshot = useCallback((): T => {
    const raw = localStorage.getItem(key);
    // пусто — у каждого вызова своё значение по умолчанию; кэшировать его нельзя,
    // иначе каталог ({ solved }) подсунет урезанный объект экрану дела
    if (raw === null) return initial;
    const hit = cache.get(key);
    if (hit && hit.raw === raw) return hit.value as T;
    let value: T = initial;
    if (raw !== null) {
      try {
        value = JSON.parse(raw) as T;
      } catch {
        /* битое значение — берём initial */
      }
    }
    cache.set(key, { raw, value });
    return value;
    // initial намеренно не в зависимостях: это значение по умолчанию
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const getServerSnapshot = useCallback(() => initial, [initial]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = getSnapshot();
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      localStorage.setItem(key, JSON.stringify(v));
      emit(key);
    },
    [key, getSnapshot],
  );

  return [value, set];
}
