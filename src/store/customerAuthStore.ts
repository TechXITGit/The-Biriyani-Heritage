import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { customerAuthApi } from '@/services/backendApi';
import { useLoyaltyStore } from '@/store/loyaltyStore';
import { useOrderStore } from '@/store/orderStore';
import { useUserStore } from '@/store/userStore';

interface CustomerAuthState {
  isAuthenticated: boolean;
  accessToken: string | null;
  authUserId: string | null;
  customerId: string | null;
  phone: string | null;
  isLoading: boolean;
  sessionChecked: boolean;
  error: string | null;
  requestOtp: (phone: string) => Promise<boolean>;
  verifyOtp: (phone: string, otpCode: string) => Promise<boolean>;
  restoreSession: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      accessToken: null,
      authUserId: null,
      customerId: null,
      phone: null,
      isLoading: false,
      sessionChecked: false,
      error: null,

      requestOtp: async (phone: string) => {
        set({ isLoading: true, error: null });
        try {
          await customerAuthApi.requestOtp(phone);
          set({ isLoading: false, phone });
          return true;
        } catch (err) {
          set({
            isLoading: false,
            error: err instanceof Error ? err.message : 'Unable to send OTP',
          });
          return false;
        }
      },

      verifyOtp: async (phone: string, otpCode: string) => {
        set({ isLoading: true, error: null });
        try {
          const session = await customerAuthApi.verifyOtp(phone, otpCode);
          set({
            isAuthenticated: true,
            accessToken: session.accessToken,
            authUserId: session.authUserId,
            customerId: session.customerId,
            phone: session.phone,
            isLoading: false,
            sessionChecked: true,
            error: null,
          });

          if (session.fullName || session.email || session.phone) {
            useUserStore.getState().updateProfile({
              ...(session.fullName ? { name: session.fullName } : {}),
              ...(session.email ? { email: session.email } : {}),
              ...(session.phone ? { phone: session.phone } : {}),
            });
          }
          if (session.loyalty) {
            useLoyaltyStore.getState().syncFromBackend(session.loyalty);
          }

          void Promise.all([
            useUserStore.getState().hydrateFromBackend(session.accessToken, session.customerId),
            useOrderStore.getState().hydrateFromBackend(session.accessToken),
          ]);

          return true;
        } catch (err) {
          set({
            isLoading: false,
            error: err instanceof Error ? err.message : 'OTP verification failed',
          });
          return false;
        }
      },

      restoreSession: async () => {
        const token = get().accessToken;
        if (!token) {
          set({ sessionChecked: true });
          return;
        }
        try {
          const verified = await customerAuthApi.validateSession(token);
          if (!verified) {
            set({ sessionChecked: true });
            return;
          }
          set({
            isAuthenticated: true,
            authUserId: verified.userId,
            customerId: verified.customer?.id ?? get().customerId,
            phone: verified.customer?.phone ?? verified.phone ?? get().phone,
            sessionChecked: true,
          });
          if (verified.loyalty) {
            useLoyaltyStore.getState().syncFromBackend(verified.loyalty);
          }
          await Promise.all([
            useUserStore.getState().hydrateFromBackend(token, verified.customer?.id ?? get().customerId),
            useOrderStore.getState().hydrateFromBackend(token),
          ]);
        } catch {
          // Token expired or rejected — clear client session cleanly
          await get().signOut();
          set({ sessionChecked: true });
        }
      },

      signOut: async () => {
        const token = get().accessToken;
        try {
          await customerAuthApi.signOut(token);
        } finally {
          useUserStore.getState().clearSessionData();
          useOrderStore.getState().clearSessionOrders();
          useLoyaltyStore.getState().resetLoyalty();
          set({
            isAuthenticated: false,
            accessToken: null,
            authUserId: null,
            customerId: null,
            phone: null,
            error: null,
          });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'tbh-customer-auth-v1',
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
