import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { BackendLoyaltySummary } from '@/services/backendApi';

export const ORDERS_REQUIRED_FOR_FREE = 8;

export interface LoyaltyProgress {
  totalOrdersPlaced: number;
  freeOrdersClaimed: number;
  /** Number of paid orders completed in current 8-order cycle (0..8) */
  completedInCycle: number;
  /** Orders remaining before 9th order is free (0 when unlocked) */
  remainingToFree: number;
  /** True when user has completed 8 orders and current/next order is the 9th FREE order */
  isNinthOrderFree: boolean;
  /** 1-based index of the next order in the cycle (1..9) */
  nextOrderInCycle: number;
}

interface LoyaltyState {
  totalOrdersPlaced: number;
  freeOrdersClaimed: number;
  syncedFromServer: boolean;
  recordOrderPlaced: (usedFreeReward: boolean) => void;
  syncFromBackend: (summary: BackendLoyaltySummary | null | undefined) => void;
  resetLoyalty: () => void;
  getProgress: () => LoyaltyProgress;
}

export function computeLoyaltyProgress(
  totalOrdersPlaced: number,
  freeOrdersClaimed: number,
  serverCompletedInCycle?: number,
  serverFreeReady?: boolean
): LoyaltyProgress {
  const cycleLength = ORDERS_REQUIRED_FOR_FREE + 1;
  const completedInCycle =
    serverCompletedInCycle !== undefined
      ? Math.max(0, Math.min(ORDERS_REQUIRED_FOR_FREE, serverCompletedInCycle))
      : totalOrdersPlaced % cycleLength;
  const isNinthOrderFree =
    serverFreeReady !== undefined ? serverFreeReady : completedInCycle === ORDERS_REQUIRED_FOR_FREE;
  const remainingToFree = isNinthOrderFree ? 0 : Math.max(0, ORDERS_REQUIRED_FOR_FREE - completedInCycle);

  return {
    totalOrdersPlaced,
    freeOrdersClaimed,
    completedInCycle,
    remainingToFree,
    isNinthOrderFree,
    nextOrderInCycle: isNinthOrderFree ? 9 : completedInCycle + 1,
  };
}

export const useLoyaltyStore = create<LoyaltyState>()(
  persist(
    (set, get) => ({
      totalOrdersPlaced: 0,
      freeOrdersClaimed: 0,
      syncedFromServer: false,

      recordOrderPlaced: (usedFreeReward: boolean) => {
        const nextTotal = get().totalOrdersPlaced + 1;
        const nextClaimed = usedFreeReward
          ? get().freeOrdersClaimed + 1
          : get().freeOrdersClaimed;
        set({
          totalOrdersPlaced: nextTotal,
          freeOrdersClaimed: nextClaimed,
        });
      },

      syncFromBackend: (summary) => {
        if (!summary) return;
        set({
          totalOrdersPlaced: Math.max(0, Number(summary.totalPaidOrders || 0)),
          freeOrdersClaimed: Math.max(0, Number(summary.freeOrdersClaimed || 0)),
          syncedFromServer: true,
        });
      },

      resetLoyalty: () => {
        set({
          totalOrdersPlaced: 0,
          freeOrdersClaimed: 0,
          syncedFromServer: false,
        });
      },

      getProgress: () =>
        computeLoyaltyProgress(get().totalOrdersPlaced, get().freeOrdersClaimed),
    }),
    {
      name: 'tbh-multi-brand-loyalty-v1',
      storage: createJSONStorage(() => ({
        getItem: async (name: string) => {
          if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
            return window.localStorage.getItem(name);
          }
          return AsyncStorage.getItem(name);
        },
        setItem: async (name: string, value: string) => {
          if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(name, value);
            return;
          }
          return AsyncStorage.setItem(name, value);
        },
        removeItem: async (name: string) => {
          if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.removeItem(name);
            return;
          }
          return AsyncStorage.removeItem(name);
        },
      })),
    }
  )
);

export function useLoyaltyProgress(): LoyaltyProgress {
  const totalOrdersPlaced = useLoyaltyStore((s) => s.totalOrdersPlaced);
  const freeOrdersClaimed = useLoyaltyStore((s) => s.freeOrdersClaimed);
  return computeLoyaltyProgress(totalOrdersPlaced, freeOrdersClaimed);
}
