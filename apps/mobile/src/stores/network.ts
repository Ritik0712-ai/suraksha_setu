import { create } from "zustand";

interface NetworkState {
  isConnected: boolean;
  serverReachable: boolean;
  setConnected: (connected: boolean) => void;
  requestOk: () => void;
  requestFailed: () => void;
}

export const useNetwork = create<NetworkState>((set) => ({
  isConnected: true,
  serverReachable: true,
  setConnected: (isConnected) =>
    set((s) => ({ isConnected, serverReachable: isConnected ? s.serverReachable : false })),
  requestOk: () => set({ serverReachable: true }),
  requestFailed: () => set({ serverReachable: false }),
}));

export const isOfflineNow = (state: NetworkState): boolean =>
  !state.isConnected || !state.serverReachable;
