"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { authApi } from "@/features/auth/authApi";
import { NotificationSocketListener } from "@/features/notifications/components/NotificationSocketListener";
import { AppStore, makeStore } from "@/store/store";

const globalStoreRegistry = globalThis as typeof globalThis & {
  __hireflowStoreSeq?: number;
};

const storeIds = new WeakMap<AppStore, number>();
let clientStore: AppStore | undefined;

function getStoreInstance(): { store: AppStore; storeKey: number } {
  if (typeof window === "undefined") {
    return { store: makeStore(), storeKey: 0 };
  }

  if (!clientStore) {
    clientStore = makeStore();
    const nextId = (globalStoreRegistry.__hireflowStoreSeq ?? 0) + 1;
    globalStoreRegistry.__hireflowStoreSeq = nextId;
    storeIds.set(clientStore, nextId);
  }

  return {
    store: clientStore,
    storeKey: storeIds.get(clientStore) ?? 1,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { store, storeKey } = getStoreInstance();

  useEffect(() => {
    if (!store.getState().auth.isAuthInitialized) {
      store.dispatch(authApi.endpoints.getMe.initiate(undefined));
    }
  }, [store]);

  return (
    <Provider store={store} key={storeKey}>
      <NotificationSocketListener />
      {children}
    </Provider>
  );
}
