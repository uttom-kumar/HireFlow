import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { IUser } from "@/types/auth.types";

interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  isAuthInitialized: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isAuthInitialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<IUser>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isAuthInitialized = true;
    },
    clearAuth: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.isAuthInitialized = true;
    },
    setAuthInitialized: (state, action: PayloadAction<boolean>) => {
      state.isAuthInitialized = action.payload;
    },
  },
});

export const { setUser, clearAuth, setAuthInitialized } = authSlice.actions;
export default authSlice.reducer;
