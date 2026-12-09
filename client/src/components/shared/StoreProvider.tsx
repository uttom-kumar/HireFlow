"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { authApi } from "@/features/auth/authApi";
import { AppStore, makeStore } from "@/store/store";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());

  useEffect(() => {
    if (!store.getState().auth.isAuthInitialized) {
      store.dispatch(authApi.endpoints.getMe.initiate(undefined));
    }
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
