import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, Platform, AppState } from 'react-native';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { LiveOfferPopup } from '@/components/common/LiveOfferPopup';
import { Palette } from '@/constants/theme';
import { useAppTheme } from '@/store/dietStore';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useCartStore } from '@/store/cartStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useOrderStore } from '@/store/orderStore';
import { useUserStore } from '@/store/userStore';
import { subscribeToRealtimeTable } from '@/services/realtimeService';
import type { AppNotificationRecord } from '@/services/backendApi';
import '@/global.css';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const theme = useAppTheme();
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const hydrateBrand = useCatalogStore((s) => s.hydrateBrand);
  const activeOutletId = useCatalogStore((s) => s.brands[activeBrand]?.selectedOutletId);
  const liveDishes = useCatalogStore((s) => s.brands[activeBrand]?.dishes);
  const syncBrandCatalogItems = useCartStore((s) => s.syncBrandCatalogItems);
  const { restoreSession, isAuthenticated, accessToken, customerId, authUserId } =
    useCustomerAuthStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    void hydrateBrand(activeBrand);
  }, [activeBrand, hydrateBrand]);

  useEffect(() => {
    const refreshCatalog = () => {
      void hydrateBrand(activeBrand, true);
    };

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshCatalog();
      }
    });

    const handleWebFocus = () => {
      refreshCatalog();
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('focus', handleWebFocus);
    }

    const pollInterval = setInterval(() => {
      if (AppState.currentState && AppState.currentState !== 'active') {
        return;
      }
      if (
        Platform.OS === 'web' &&
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      refreshCatalog();
    }, 8000);

    return () => {
      appStateSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWebFocus);
      }
      clearInterval(pollInterval);
    };
  }, [activeBrand, hydrateBrand]);

  useEffect(() => {
    if (liveDishes?.length) {
      syncBrandCatalogItems(activeBrand, liveDishes);
    }
  }, [activeBrand, liveDishes, syncBrandCatalogItems]);

  useEffect(() => {
    const unsubs: Array<() => void> = [];

    if (activeOutletId) {
      unsubs.push(
        subscribeToRealtimeTable({
          table: 'outlet_product_availability',
          filter: `outlet_id=eq.${activeOutletId}`,
          accessToken,
          onChange: () => {
            void hydrateBrand(activeBrand, true);
          },
        })
      );
    }

    if (isAuthenticated && accessToken && customerId) {
      unsubs.push(
        subscribeToRealtimeTable({
          table: 'orders',
          filter: `customer_id=eq.${customerId}`,
          accessToken,
          onChange: () => {
            void useOrderStore.getState().hydrateFromBackend(accessToken);
          },
        })
      );
    }

    if (isAuthenticated && accessToken && authUserId) {
      unsubs.push(
        subscribeToRealtimeTable({
          table: 'notifications',
          filter: `recipient_user_id=eq.${authUserId}`,
          accessToken,
          onChange: (payload) => {
            const record = payload.record as AppNotificationRecord | undefined;
            if (record?.id) {
              useUserStore.getState().pushRealtimeNotification(record);
            }
          },
        })
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [activeBrand, activeOutletId, isAuthenticated, accessToken, customerId, authUserId, hydrateBrand]);

  return (
    <SafeAreaProvider>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <StatusBar style={theme.statusBarStyle} />
        <AnimatedSplashOverlay />

        <Stack
          screenOptions={{
            headerShown: false,
            animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
            contentStyle: { backgroundColor: theme.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Home' }} />
          <Stack.Screen name="explore" options={{ title: 'Menu' }} />
          <Stack.Screen name="orders" options={{ title: 'My Orders' }} />
          <Stack.Screen name="cart" options={{ title: 'Cart' }} />
          <Stack.Screen name="profile" options={{ title: 'Profile' }} />
          <Stack.Screen name="search" options={{ title: 'Search' }} />
          <Stack.Screen
            name="dish/[id]"
            options={{
              title: 'Dish Details',
              presentation: 'card',
            }}
          />
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="tracking/[orderId]" options={{ title: 'Track Order' }} />
          <Stack.Screen name="addresses" options={{ title: 'Saved Addresses' }} />
          <Stack.Screen name="about" options={{ title: 'About' }} />
          <Stack.Screen name="contact" options={{ title: 'Contact' }} />
        </Stack>

        {/* Global Bottom Tab Bar for Main Tabs */}
        <BottomTabBar />
        <LiveOfferPopup />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background.main,
  },
});
