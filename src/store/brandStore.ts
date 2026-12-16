import { create } from 'zustand';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BrandId } from '@/types/menu';

interface BrandState {
  activeBrand: BrandId;
  setActiveBrand: (brand: BrandId) => void;
}

export const useBrandStore = create<BrandState>((set, get) => ({
  // Default to TBH (The Biryani Heritage) on every app load
  activeBrand: 'tbh',

  setActiveBrand: (brand: BrandId) => {
    if (get().activeBrand === brand) return;
    set({ activeBrand: brand });
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {}
    }
  },
}));
