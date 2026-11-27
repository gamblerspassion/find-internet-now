/** Keyed resource cache shared by SSR prerendering and client hydration. */
const store = new Map<string, any>();

export const resourceCache = {
  get: (key: string) => store.get(key),
  has: (key: string) => store.has(key),
  set: (key: string, value: any) => { store.delete(key);store.set(key,value);if(store.size>64)store.delete(store.keys().next().value!); },
  snapshot: () => Object.fromEntries(store.entries()),
  seed: (data: Record<string, any> | undefined | null) => {
    if (!data) return;
    Object.entries(data).forEach(([k, v]) => store.set(k, v));
  },
  clear: () => store.clear(),
};
