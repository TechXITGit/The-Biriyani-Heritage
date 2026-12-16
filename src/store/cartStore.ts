import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { BrandId, CartItem, Dish, PortionOption } from '@/types/menu';
import { useBrandStore } from '@/store/brandStore';
import { CentralCartQuoteResponse, storefrontApi } from '@/services/backendApi';

export interface BrandCartData {
  items: CartItem[];
  appliedCoupon: string | null;
  couponDiscount: number;
  deliveryInstruction: string;
}

export interface BrandQuoteState {
  subtotal: number;
  deliveryCharge: number;
  taxes: number;
  discount: number;
  grandTotal: number;
  appliedOfferId: string | null;
  isQuoting: boolean;
  quoteError: string | null;
  priceChangedCount: number;
  soldOutNames: string[];
}

const emptyQuote = (): BrandQuoteState => ({
  subtotal: 0,
  deliveryCharge: 0,
  taxes: 0,
  discount: 0,
  grandTotal: 0,
  appliedOfferId: null,
  isQuoting: false,
  quoteError: null,
  priceChangedCount: 0,
  soldOutNames: [],
});

const createEmptyBrandCart = (): BrandCartData => ({
  items: [],
  appliedCoupon: null,
  couponDiscount: 0,
  deliveryInstruction: '',
});

const resolveTargetBrand = (brandId?: BrandId, dish?: Dish): BrandId => {
  if (brandId) return brandId;
  if (dish?.brandId) return dish.brandId;
  return useBrandStore.getState().activeBrand;
};

interface CartState {
  carts: Record<BrandId, BrandCartData>;
  quotes: Record<BrandId, BrandQuoteState>;
  setDeliveryInstruction: (instruction: string, brandId?: BrandId) => void;
  addToCart: (dish: Dish, portion?: PortionOption, qty?: number, brandId?: BrandId) => void;
  removeFromCart: (itemId: string, brandId?: BrandId) => void;
  updateQuantity: (itemId: string, quantity: number, brandId?: BrandId) => void;
  decrementItem: (dishId: string, portion?: PortionOption, brandId?: BrandId) => void;
  incrementItem: (dishId: string, portion?: PortionOption, brandId?: BrandId) => void;
  clearCart: (brandId?: BrandId) => void;
  syncBrandCatalogItems: (brandId: BrandId, liveDishes: Dish[]) => void;
  removeUnavailableItems: (brandId?: BrandId) => void;
  refreshQuote: (params: {
    brandId?: BrandId;
    outletId: string | null | undefined;
    applyLoyaltyReward?: boolean;
    accessToken?: string | null;
  }) => Promise<CentralCartQuoteResponse | null>;
  applyServerCoupon: (params: {
    code: string;
    brandId?: BrandId;
    outletId: string | null | undefined;
    applyLoyaltyReward?: boolean;
    accessToken?: string | null;
  }) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: (brandId?: BrandId) => void;
  getBrandCart: (brandId?: BrandId) => BrandCartData;
  getItemCount: (brandId?: BrandId) => number;
  getDishQuantity: (dishId: string, portion?: PortionOption, brandId?: BrandId) => number;
  getItemTotal: (brandId?: BrandId) => number;
  getDeliveryCharge: (brandId?: BrandId) => number;
  getTaxes: (brandId?: BrandId) => number;
  getGrandTotal: (brandId?: BrandId) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      carts: {
        tbh: createEmptyBrandCart(),
        'crave-it': createEmptyBrandCart(),
        bawaal: createEmptyBrandCart(),
      },
      quotes: {
        tbh: emptyQuote(),
        'crave-it': emptyQuote(),
        bawaal: emptyQuote(),
      },

      getBrandCart: (brandId?: BrandId) => {
        const target = brandId || useBrandStore.getState().activeBrand;
        return get().carts[target] || createEmptyBrandCart();
      },

      setDeliveryInstruction: (instruction: string, brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        set({
          carts: {
            ...get().carts,
            [target]: { ...current, deliveryInstruction: instruction },
          },
        });
      },

      addToCart: (dish: Dish, portion: PortionOption = 'full', qty = 1, brandId?: BrandId) => {
        if (dish.isAvailable === false) return;
        const target = resolveTargetBrand(brandId, dish);
        const current = get().carts[target] || createEmptyBrandCart();
        const portionKey = portion;
        const unitPrice =
          portion === 'half' && dish.halfPrice ? dish.halfPrice : dish.fullPrice;
        const itemId = `${dish.id}_${portionKey}`;

        const existingItem = current.items.find((i) => i.id === itemId);
        const nextItems = existingItem
          ? current.items.map((i) =>
              i.id === itemId ? { ...i, dish: { ...dish, brandId: target }, unitPrice, quantity: i.quantity + qty } : i
            )
          : [
              ...current.items,
              {
                id: itemId,
                dish: { ...dish, brandId: target },
                portion: portionKey,
                quantity: qty,
                unitPrice,
              } as CartItem,
            ];

        set({
          carts: {
            ...get().carts,
            [target]: { ...current, items: nextItems },
          },
        });
      },

      removeFromCart: (itemId: string, brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        const nextItems = current.items.filter((i) => i.id !== itemId);
        set({
          carts: {
            ...get().carts,
            [target]: {
              ...current,
              items: nextItems,
              ...(nextItems.length === 0 ? { appliedCoupon: null, couponDiscount: 0 } : {}),
            },
          },
          ...(nextItems.length === 0
            ? { quotes: { ...get().quotes, [target]: emptyQuote() } }
            : {}),
        });
      },

      updateQuantity: (itemId: string, quantity: number, brandId?: BrandId) => {
        if (quantity <= 0) {
          get().removeFromCart(itemId, brandId);
          return;
        }
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        set({
          carts: {
            ...get().carts,
            [target]: {
              ...current,
              items: current.items.map((i) =>
                i.id === itemId ? { ...i, quantity } : i
              ),
            },
          },
        });
      },

      incrementItem: (dishId: string, portion: PortionOption = 'full', brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        const exactId = `${dishId}_${portion}`;
        const item =
          current.items.find((i) => i.id === exactId) ||
          current.items.find((i) => i.dish.id === dishId);
        if (item && item.dish.isAvailable !== false) {
          get().updateQuantity(item.id, item.quantity + 1, target);
        }
      },

      decrementItem: (dishId: string, portion: PortionOption = 'full', brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        const exactId = `${dishId}_${portion}`;
        const item =
          current.items.find((i) => i.id === exactId) ||
          current.items.find((i) => i.dish.id === dishId);
        if (item) {
          if (item.quantity <= 1) {
            get().removeFromCart(item.id, target);
          } else {
            get().updateQuantity(item.id, item.quantity - 1, target);
          }
        }
      },

      clearCart: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        set({
          carts: {
            ...get().carts,
            [target]: createEmptyBrandCart(),
          },
          quotes: {
            ...get().quotes,
            [target]: emptyQuote(),
          },
        });
      },

      syncBrandCatalogItems: (brandId, liveDishes) => {
        const current = get().carts[brandId];
        if (!current || current.items.length === 0) return;

        let priceChangedCount = 0;
        const soldOutNames: string[] = [];

        const nextItems = current.items.map((item) => {
          const match = liveDishes.find(
            (d) =>
              d.id === item.dish.id ||
              (item.dish.backendProductId && d.backendProductId === item.dish.backendProductId) ||
              d.name.trim().toLowerCase() === item.dish.name.trim().toLowerCase()
          );
          if (!match) return item;
          const nextPrice =
            item.portion === 'half' && match.halfPrice ? match.halfPrice : match.fullPrice;
          if (nextPrice !== item.unitPrice) priceChangedCount += 1;
          if (match.isAvailable === false) soldOutNames.push(match.name);
          return {
            ...item,
            dish: { ...match, brandId },
            unitPrice: nextPrice,
          };
        });

        set({
          carts: {
            ...get().carts,
            [brandId]: { ...current, items: nextItems },
          },
          quotes: {
            ...get().quotes,
            [brandId]: {
              ...(get().quotes[brandId] || emptyQuote()),
              priceChangedCount,
              soldOutNames,
            },
          },
        });
      },

      removeUnavailableItems: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target];
        if (!current) return;
        const kept = current.items.filter((i) => i.dish.isAvailable !== false);
        set({
          carts: {
            ...get().carts,
            [target]: {
              ...current,
              items: kept,
              ...(kept.length === 0 ? { appliedCoupon: null, couponDiscount: 0 } : {}),
            },
          },
          quotes: {
            ...get().quotes,
            [target]: {
              ...(get().quotes[target] || emptyQuote()),
              soldOutNames: [],
              quoteError: null,
            },
          },
        });
      },

      refreshQuote: async ({ brandId, outletId, applyLoyaltyReward, accessToken }) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        if (current.items.length === 0 || !outletId || !storefrontApi.isCentralConfigured()) {
          return null;
        }

        set((s) => ({
          quotes: {
            ...s.quotes,
            [target]: { ...(s.quotes[target] || emptyQuote()), isQuoting: true, quoteError: null },
          },
        }));

        try {
          const quote = await storefrontApi.quoteCart(
            {
              brandSlug: target,
              outletId,
              fulfillmentType: 'delivery',
              couponCode: current.appliedCoupon,
              applyLoyaltyReward,
              items: current.items.map((item) => {
                const variantMatch = item.dish.variants?.find((v) => v.portionKey === item.portion);
                return {
                  ...(item.dish.backendProductId ? { productId: item.dish.backendProductId } : {}),
                  itemName: item.dish.name,
                  ...(variantMatch?.id ? { variantId: variantMatch.id } : {}),
                  plateSize: item.portion,
                  quantity: item.quantity,
                };
              }),
            },
            accessToken
          );

          if (quote) {
            const discountRupees = Math.round(quote.discountPaise / 100);
            set((s) => ({
              carts: {
                ...s.carts,
                [target]: {
                  ...s.carts[target],
                  couponDiscount: discountRupees,
                },
              },
              quotes: {
                ...s.quotes,
                [target]: {
                  ...(s.quotes[target] || emptyQuote()),
                  subtotal: Math.round(quote.subtotalPaise / 100),
                  deliveryCharge: Math.round(quote.deliveryChargePaise / 100),
                  taxes: Math.round(quote.taxPaise / 100),
                  discount: discountRupees,
                  grandTotal: Math.round(quote.totalPaise / 100),
                  appliedOfferId: quote.appliedOfferId,
                  isQuoting: false,
                  quoteError: null,
                },
              },
            }));
          }
          return quote;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to quote cart';
          set((s) => ({
            quotes: {
              ...s.quotes,
              [target]: { ...(s.quotes[target] || emptyQuote()), isQuoting: false, quoteError: msg },
            },
          }));
          return null;
        }
      },

      applyServerCoupon: async ({ code, brandId, outletId, applyLoyaltyReward, accessToken }) => {
        const target = resolveTargetBrand(brandId);
        const upperCode = code.trim().toUpperCase();
        if (!upperCode) {
          return { ok: false, message: 'Enter a promo code first.' };
        }
        if (!storefrontApi.isCentralConfigured() || !outletId) {
          return { ok: false, message: 'Connect to backend to validate promo codes.' };
        }

        const prev = get().carts[target] || createEmptyBrandCart();
        set({
          carts: {
            ...get().carts,
            [target]: { ...prev, appliedCoupon: upperCode },
          },
        });

        try {
          const quote = await storefrontApi.quoteCart(
            {
              brandSlug: target,
              outletId,
              fulfillmentType: 'delivery',
              couponCode: upperCode,
              applyLoyaltyReward,
              items: prev.items.map((item) => {
                const variantMatch = item.dish.variants?.find((v) => v.portionKey === item.portion);
                return {
                  ...(item.dish.backendProductId ? { productId: item.dish.backendProductId } : {}),
                  itemName: item.dish.name,
                  ...(variantMatch?.id ? { variantId: variantMatch.id } : {}),
                  plateSize: item.portion,
                  quantity: item.quantity,
                };
              }),
            },
            accessToken
          );
          if (!quote || quote.discountPaise <= 0) {
            set({
              carts: {
                ...get().carts,
                [target]: { ...prev, appliedCoupon: null, couponDiscount: 0 },
              },
            });
            return { ok: false, message: 'Coupon is not eligible for your current cart.' };
          }

          const discountRupees = Math.round(quote.discountPaise / 100);
          set({
            carts: {
              ...get().carts,
              [target]: { ...prev, appliedCoupon: upperCode, couponDiscount: discountRupees },
            },
            quotes: {
              ...get().quotes,
              [target]: {
                ...(get().quotes[target] || emptyQuote()),
                subtotal: Math.round(quote.subtotalPaise / 100),
                deliveryCharge: Math.round(quote.deliveryChargePaise / 100),
                taxes: Math.round(quote.taxPaise / 100),
                discount: discountRupees,
                grandTotal: Math.round(quote.totalPaise / 100),
                appliedOfferId: quote.appliedOfferId,
                isQuoting: false,
                quoteError: null,
              },
            },
          });
          return { ok: true, message: `${upperCode} applied — ₹${discountRupees} saved.` };
        } catch (err) {
          set({
            carts: {
              ...get().carts,
              [target]: { ...prev, appliedCoupon: null, couponDiscount: 0 },
            },
          });
          return {
            ok: false,
            message: err instanceof Error ? err.message : 'Coupon could not be verified.',
          };
        }
      },

      removeCoupon: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const current = get().carts[target] || createEmptyBrandCart();
        const prevQuote = get().quotes[target] || emptyQuote();
        set({
          carts: {
            ...get().carts,
            [target]: { ...current, appliedCoupon: null, couponDiscount: 0 },
          },
          quotes: {
            ...get().quotes,
            [target]: {
              ...prevQuote,
              discount: 0,
              appliedOfferId: null,
              quoteError: null,
            },
          },
        });
      },

      getItemCount: (brandId?: BrandId) => {
        const cart = get().getBrandCart(brandId);
        return cart.items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getDishQuantity: (dishId: string, portion?: PortionOption, brandId?: BrandId) => {
        const cart = get().getBrandCart(brandId);
        if (portion) {
          const item = cart.items.find((i) => i.id === `${dishId}_${portion}`);
          return item ? item.quantity : 0;
        }
        return cart.items
          .filter((i) => i.dish.id === dishId)
          .reduce((sum, i) => sum + i.quantity, 0);
      },

      getItemTotal: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const cart = get().getBrandCart(target);
        const q = get().quotes[target];
        if (cart.items.length > 0 && q && q.subtotal > 0) return q.subtotal;
        return cart.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      },

      getDeliveryCharge: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const cart = get().getBrandCart(target);
        if (cart.items.length === 0) return 0;
        const q = get().quotes[target];
        if (q && q.subtotal > 0) return q.deliveryCharge;
        const subtotal = get().getItemTotal(target);
        return subtotal >= 499 ? 0 : 35;
      },

      getTaxes: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const cart = get().getBrandCart(target);
        if (cart.items.length === 0) return 0;
        const q = get().quotes[target];
        if (q && q.subtotal > 0) return q.taxes;
        return Math.round(get().getItemTotal(target) * 0.05);
      },

      getGrandTotal: (brandId?: BrandId) => {
        const target = resolveTargetBrand(brandId);
        const cart = get().getBrandCart(target);
        if (cart.items.length === 0) return 0;
        const q = get().quotes[target];
        if (q && q.subtotal > 0) return q.grandTotal;
        const subtotal = get().getItemTotal(target);
        const delivery = get().getDeliveryCharge(target);
        const taxes = get().getTaxes(target);
        return Math.max(0, subtotal + delivery + taxes - cart.couponDiscount);
      },
    }),
    {
      name: 'tbh-multi-brand-carts-v1',
      partialize: (state) => ({ carts: state.carts }),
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
 * Reactive hook for reading the active brand's cart and server quote breakdown.
 */
export function useBrandCart(explicitBrand?: BrandId) {
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const brandId = explicitBrand || activeBrand;
  const cart = useCartStore((s) => s.carts[brandId]) || createEmptyBrandCart();
  const quote = useCartStore((s) => s.quotes[brandId]) || emptyQuote();

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const localSubtotal = cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const hasServerQuote = cart.items.length > 0 && quote.subtotal > 0;

  const itemTotal = hasServerQuote ? quote.subtotal : localSubtotal;
  const deliveryCharge =
    cart.items.length === 0 ? 0 : hasServerQuote ? quote.deliveryCharge : localSubtotal >= 499 ? 0 : 35;
  const taxes =
    cart.items.length === 0 ? 0 : hasServerQuote ? quote.taxes : Math.round(localSubtotal * 0.05);
  const couponDiscount = hasServerQuote ? quote.discount : cart.couponDiscount;
  const grandTotal =
    cart.items.length === 0
      ? 0
      : hasServerQuote
        ? quote.grandTotal
        : Math.max(0, itemTotal + deliveryCharge + taxes - couponDiscount);

  return {
    brandId,
    items: cart.items,
    appliedCoupon: cart.appliedCoupon,
    couponDiscount,
    deliveryInstruction: cart.deliveryInstruction,
    itemCount,
    itemTotal,
    deliveryCharge,
    taxes,
    grandTotal,
    isQuoting: quote.isQuoting,
    quoteError: quote.quoteError,
    priceChangedCount: quote.priceChangedCount,
    soldOutNames: quote.soldOutNames,
  };
}
