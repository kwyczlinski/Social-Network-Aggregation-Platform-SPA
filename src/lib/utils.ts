"use client";

export const generateId = () =>
  `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export const createConversationId = (id1: string, id2: string) =>
  [id1, id2].slice().sort().join("_");

export const createStore = <T>(key: string) => ({
  load: (): T[] => {
    const data = localStorage.getItem(key);
    if (!data) {
      localStorage.setItem(key, JSON.stringify([]));
      return [];
    }
    return JSON.parse(data) as T[];
  },
  save: (data: T[]) => localStorage.setItem(key, JSON.stringify(data)),
  updateItem: (id: string, callback: (item: T) => void): T => {
    const items = JSON.parse(localStorage.getItem(key) || "[]") as T[];
    const item = items.find((i: any) => i.id === id);
    if (!item) throw new Error("Could not update, not found");
    callback(item);
    localStorage.setItem(key, JSON.stringify(items));
    return item;
  },
});

// uniwersalna funkcja do blokowania
export const toggleBlock = <T extends { isBlocked: boolean }>(
  store: ReturnType<typeof createStore<T>>,
  id: string,
  block: boolean
) => {
  return store.updateItem(id, (item) => {
    item.isBlocked = !!block;
  });
};
