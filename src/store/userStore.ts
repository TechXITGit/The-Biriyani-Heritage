import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { DeliveryAddress } from '@/types/menu';
import { AppNotificationRecord, storefrontApi } from '@/services/backendApi';
import { useLoyaltyStore } from '@/store/loyaltyStore';

interface UserProfile {
  name: string;
  phone: string;
  email: string;
}

interface UserState {
  profile: UserProfile;
  addresses: DeliveryAddress[];
  selectedAddressId: string;
  favoriteProductIds: string[];
  notifications: AppNotificationRecord[];
  hydrating: boolean;
  updateProfile: (profile: Partial<UserProfile>) => void;
  saveProfileRemote: (patch: { fullName?: string; email?: string }, accessToken: string | null) => Promise<void>;
  hydrateFromBackend: (accessToken: string, customerId?: string | null) => Promise<void>;
  addAddress: (address: Omit<DeliveryAddress, 'id'>) => void;
  addAddressRemote: (address: Omit<DeliveryAddress, 'id'>, accessToken: string | null) => Promise<void>;
  updateAddress: (id: string, updates: Partial<DeliveryAddress>) => void;
  setCurrentLocationAddress: (data: {
    area: string;
    addressLine: string;
    city: string;
    pincode: string;
    landmark?: string;
    label?: 'Home' | 'Office' | 'Other';
  }) => void;
  removeAddress: (id: string) => void;
  removeAddressRemote: (id: string, accessToken: string | null) => Promise<void>;
  selectAddress: (id: string) => void;
  getSelectedAddress: () => DeliveryAddress | undefined;
  toggleFavorite: (productId: string, brandUuid?: string | null, customerId?: string | null, accessToken?: string | null) => Promise<void>;
  isFavorite: (productId: string) => boolean;
  pushRealtimeNotification: (note: AppNotificationRecord) => void;
  markNotificationRead: (id: string, accessToken: string | null) => Promise<void>;
  clearSessionData: () => void;
}

const guestDefaultAddress: DeliveryAddress = {
  id: 'addr-guest-1',
  name: 'Guest Customer',
  phone: '',
  label: 'Home',
  addressLine: 'Flat 402, Nawabi Enclave, Sector G',
  area: 'LDA Colony',
  city: 'Lucknow',
  landmark: 'Opposite Power House Chauraha',
  pincode: '226012',
  isDefault: true,
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      profile: {
        name: 'Guest Customer',
        phone: '',
        email: '',
      },
      addresses: [guestDefaultAddress],
      selectedAddressId: guestDefaultAddress.id,
      favoriteProductIds: [],
      notifications: [],
      hydrating: false,

      updateProfile: (updates) => {
        set({ profile: { ...get().profile, ...updates } });
      },

      saveProfileRemote: async (patch, accessToken) => {
        if (accessToken && storefrontApi.isCentralConfigured()) {
          const updated = await storefrontApi.updateProfile(patch, accessToken);
          set({
            profile: {
              name: updated?.full_name || patch.fullName || get().profile.name,
              email: updated?.email || patch.email || get().profile.email,
              phone: get().profile.phone,
            },
          });
          return;
        }
        set({
          profile: {
            name: patch.fullName ?? get().profile.name,
            email: patch.email ?? get().profile.email,
            phone: get().profile.phone,
          },
        });
      },

      hydrateFromBackend: async (accessToken, customerId) => {
        if (!accessToken || !storefrontApi.isConfigured()) return;
        set({ hydrating: true });
        try {
          const [meRes, addrRes, noteRes, favRes] = await Promise.allSettled([
            storefrontApi.fetchProfileAndLoyalty(accessToken),
            storefrontApi.listAddresses(accessToken),
            storefrontApi.listNotifications(accessToken),
            customerId ? storefrontApi.listFavorites(customerId, accessToken) : Promise.resolve([]),
          ]);

          if (meRes.status === 'fulfilled' && meRes.value) {
            const cust = meRes.value.customer;
            if (cust) {
              set({
                profile: {
                  name: cust.full_name || get().profile.name || 'Customer',
                  phone: cust.phone || get().profile.phone,
                  email: cust.email || get().profile.email,
                },
              });
            }
            if (meRes.value.loyalty) {
              useLoyaltyStore.getState().syncFromBackend(meRes.value.loyalty);
            }
          }

          if (addrRes.status === 'fulfilled' && Array.isArray(addrRes.value)) {
            const mapped: DeliveryAddress[] = addrRes.value.map((r) => ({
              id: String(r.id),
              name: String(r.recipient_name || get().profile.name || 'Customer'),
              phone: String(r.recipient_phone || get().profile.phone || ''),
              label: (['Home', 'Office', 'Other'].includes(String(r.label)) ? r.label : 'Home') as
                | 'Home'
                | 'Office'
                | 'Other',
              addressLine: String(r.address_line || ''),
              area: String(r.area || ''),
              city: String(r.city || 'Lucknow'),
              landmark: r.landmark ? String(r.landmark) : '',
              pincode: String(r.pincode || '226012'),
              isDefault: Boolean(r.is_default),
            }));
            if (mapped.length > 0) {
              const currentSelected = get().selectedAddressId;
              const defaultHit = mapped.find((a) => a.isDefault) || mapped[0];
              set({
                addresses: mapped,
                selectedAddressId: mapped.some((a) => a.id === currentSelected)
                  ? currentSelected
                  : defaultHit.id,
              });
            }
          }

          if (noteRes.status === 'fulfilled' && Array.isArray(noteRes.value)) {
            set({ notifications: noteRes.value });
          }

          if (favRes.status === 'fulfilled' && Array.isArray(favRes.value) && favRes.value.length > 0) {
            set({ favoriteProductIds: favRes.value });
          }
        } finally {
          set({ hydrating: false });
        }
      },

      addAddress: (newAddr) => {
        const id = `addr-${Date.now()}`;
        const address: DeliveryAddress = { ...newAddr, id };
        if (address.isDefault) {
          const updated = get().addresses.map((a) => ({ ...a, isDefault: false }));
          set({ addresses: [address, ...updated], selectedAddressId: id });
        } else {
          set({ addresses: [address, ...get().addresses], selectedAddressId: id });
        }
      },

      addAddressRemote: async (newAddr, accessToken) => {
        if (accessToken && storefrontApi.isCentralConfigured()) {
          const created = await storefrontApi.createAddress(
            {
              label: newAddr.label,
              recipient_name: newAddr.name,
              recipient_phone: newAddr.phone,
              address_line: newAddr.addressLine,
              area: newAddr.area,
              city: newAddr.city,
              landmark: newAddr.landmark,
              pincode: newAddr.pincode,
              is_default: newAddr.isDefault,
            },
            accessToken
          );
          if (created?.id) {
            const mapped: DeliveryAddress = { ...newAddr, id: String(created.id) };
            const others = get().addresses.filter((a) => a.id !== guestDefaultAddress.id && a.id !== mapped.id);
            set({
              addresses: [mapped, ...others],
              selectedAddressId: mapped.id,
            });
            return;
          }
        }
        get().addAddress(newAddr);
      },

      updateAddress: (id, updates) => {
        const updated = get().addresses.map((a) => (a.id === id ? { ...a, ...updates } : a));
        set({ addresses: updated });
      },

      setCurrentLocationAddress: (data) => {
        const existingLive = get().addresses.find((a) => a.id === 'addr-live');
        const liveAddr: DeliveryAddress = {
          id: 'addr-live',
          name: get().profile.name || 'Current Location',
          phone: get().profile.phone || '',
          label: data.label || existingLive?.label || 'Home',
          addressLine: data.addressLine,
          area: data.area,
          city: data.city || 'Lucknow',
          landmark: data.landmark || 'Current Location (GPS)',
          pincode: data.pincode || '226012',
          isDefault: true,
        };

        const otherAddrs = get().addresses.filter((a) => a.id !== 'addr-live');
        set({
          addresses: [liveAddr, ...otherAddrs],
          selectedAddressId: 'addr-live',
        });
      },

      removeAddress: (id: string) => {
        const remaining = get().addresses.filter((a) => a.id !== id);
        const newSelected =
          get().selectedAddressId === id ? remaining[0]?.id || '' : get().selectedAddressId;
        set({ addresses: remaining, selectedAddressId: newSelected });
      },

      removeAddressRemote: async (id: string, accessToken: string | null) => {
        if (accessToken && storefrontApi.isCentralConfigured() && !id.startsWith('addr-')) {
          await storefrontApi.deleteAddress(id, accessToken);
        }
        get().removeAddress(id);
      },

      selectAddress: (id: string) => {
        set({ selectedAddressId: id });
      },

      getSelectedAddress: () => {
        const addr = get().addresses.find((a) => a.id === get().selectedAddressId);
        return addr || get().addresses[0];
      },

      toggleFavorite: async (productId, brandUuid, customerId, accessToken) => {
        const current = get().favoriteProductIds;
        const already = current.includes(productId);
        const next = already
          ? current.filter((id) => id !== productId)
          : [...current, productId];
        set({ favoriteProductIds: next });

        if (accessToken && customerId && brandUuid) {
          await storefrontApi
            .toggleFavoriteRemote({
              customerId,
              brandUuid,
              productId,
              isFavorite: already,
              accessToken,
            })
            .catch(() => {});
        }
      },

      isFavorite: (productId) => get().favoriteProductIds.includes(productId),

      pushRealtimeNotification: (note) => {
        const exists = get().notifications.some((n) => n.id === note.id);
        if (!exists) {
          set({ notifications: [note, ...get().notifications].slice(0, 50) });
        }
      },

      markNotificationRead: async (id, accessToken) => {
        set({
          notifications: get().notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
        });
        if (accessToken && storefrontApi.isCentralConfigured()) {
          await storefrontApi.markNotificationRead(id, accessToken).catch(() => {});
        }
      },

      clearSessionData: () => {
        set({
          profile: { name: 'Guest Customer', phone: '', email: '' },
          addresses: [guestDefaultAddress],
          selectedAddressId: guestDefaultAddress.id,
          favoriteProductIds: [],
          notifications: [],
        });
      },
    }),
    {
      name: 'biryani-heritage-user',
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
