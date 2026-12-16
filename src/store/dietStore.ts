import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Palette, Colors } from '@/constants/theme';
import { getBrandTheme } from '@/constants/brandThemes';
import { useBrandStore } from '@/store/brandStore';

interface DietState {
  isVegOnly: boolean;
  setVegOnly: (val: boolean) => void;
  toggleVegOnly: () => void;
}

export const useDietStore = create<DietState>()(
  persist(
    (set, get) => ({
      // By default: false (shows Non-Veg / All dishes as requested)
      isVegOnly: false,

      setVegOnly: (val: boolean) => {
        set({ isVegOnly: val });
        if (Platform.OS !== 'web') {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          } catch {}
        }
      },

      toggleVegOnly: () => {
        const nextVal = !get().isVegOnly;
        set({ isVegOnly: nextVal });
        if (Platform.OS !== 'web') {
          try {
            Haptics.impactAsync(
              nextVal
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light
            ).catch(() => {});
          } catch {}
        }
      },
    }),
    {
      name: 'biryani-heritage-diet-mode',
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

/**
 * Hook to retrieve active theme tokens based on the currently selected brand tab
 * (TBH, Crave It, Bawaal Foods) and Veg / Non-Veg mode.
 */
export const useAppTheme = () => {
  const activeBrand = useBrandStore((state) => state.activeBrand);
  const isVegOnly = useDietStore((state) => state.isVegOnly);

  return getBrandTheme(activeBrand, isVegOnly);
};
