import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { BRAND_META } from '@/constants/brandThemes';
import {
  BackendOrderRow,
  mapBackendStatusToOrderStage,
  storefrontApi,
} from '@/services/backendApi';
import { useCatalogStore } from '@/store/catalogStore';
import { BrandId, CartItem, DeliveryAddress, Dish, Order, OrderStage } from '@/types/menu';

interface OrderState {
  orders: Order[];
  activeOrderId: string | null;
  hydrating: boolean;
  hydrateFromBackend: (accessToken: string) => Promise<void>;
  syncSingleOrder: (orderIdOrNumber: string, accessToken: string | null) => Promise<void>;
  upsertBackendOrder: (row: BackendOrderRow, brandHint?: BrandId, addressHint?: DeliveryAddress, itemsHint?: CartItem[]) => Order;
  createOrder: (data: {
    brandId?: BrandId;
    outletId?: string;
    backendOrderId?: string;
    orderNumberOverride?: string;
    paymentStatusOverride?: 'Pending' | 'Paid' | 'Failed';
    isFreeRewardOrder?: boolean;
    items: CartItem[];
    itemTotal: number;
    deliveryCharge: number;
    tax: number;
    discount: number;
    totalAmount: number;
    deliveryAddress: DeliveryAddress;
    paymentMethod: 'Cash on Delivery' | 'UPI / Online' | 'Credit/Debit Card';
    deliveryInstruction?: string;
  }) => Order;
  getOrder: (id: string) => Order | undefined;
  updateOrderStage: (id: string, stage: OrderStage) => void;
  updatePaymentStatus: (id: string, status: 'Pending' | 'Paid' | 'Failed') => void;
  setActiveOrder: (id: string | null) => void;
  clearSessionOrders: () => void;
}

const STAGE_SEQUENCE: OrderStage[] = [
  'Order Placed',
  'Order Confirmed',
  'Preparing Your Food',
  'Out for Delivery',
  'Delivered',
];

function inferBrandId(row: BackendOrderRow, fallback?: BrandId): BrandId {
  const fromCatalog = useCatalogStore.getState().resolveBrandIdFromUuid(row.brand_id);
  if (fromCatalog) return fromCatalog;
  if (fallback) return fallback;
  const num = String(row.order_number || '').toUpperCase();
  if (num.startsWith('CRV')) return 'crave-it';
  if (num.startsWith('BWL')) return 'bawaal';
  return 'tbh';
}

function buildTimelineForStage(stage: OrderStage, brandName: string, timeStr: string) {
  if (stage === 'Cancelled') {
    return [
      {
        stage: 'Order Placed' as OrderStage,
        description: `Order submitted to ${brandName}`,
        time: timeStr,
        isCompleted: true,
        isCurrent: false,
      },
      {
        stage: 'Cancelled' as OrderStage,
        description: 'Order was cancelled',
        time: timeStr,
        isCompleted: true,
        isCurrent: true,
      },
    ];
  }
  const idx = Math.max(0, STAGE_SEQUENCE.indexOf(stage));
  const descriptions = [
    `Received by ${brandName} kitchen`,
    'Kitchen has accepted your order',
    'Fresh preparation in progress',
    'Assigned to delivery partner',
    'Delivered piping hot to your doorstep',
  ];
  return STAGE_SEQUENCE.map((st, sIdx) => ({
    stage: st,
    description: descriptions[sIdx],
    time: sIdx <= idx ? timeStr : 'Pending',
    isCompleted: sIdx < idx || (sIdx === idx && stage === 'Delivered'),
    isCurrent: sIdx === idx && stage !== 'Delivered',
  }));
}

function mapBackendOrderRow(
  row: BackendOrderRow,
  brandHint?: BrandId,
  addressHint?: DeliveryAddress,
  itemsHint?: CartItem[]
): Order {
  const brandId = inferBrandId(row, brandHint);
  const brandName = BRAND_META[brandId].name;
  const stage = mapBackendStatusToOrderStage(row.status);
  const placedDate = row.placed_at ? new Date(row.placed_at) : new Date();
  const timeStr = placedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = placedDate.toLocaleDateString([], { day: 'numeric', month: 'short' }) + `, ${timeStr}`;

  const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
  const items: CartItem[] =
    rawItems.length > 0
      ? rawItems.map((it, idx) => {
          const portion = (it.portion_snapshot === 'half' || it.portion_snapshot === 'single'
            ? it.portion_snapshot
            : 'full') as 'half' | 'full' | 'single';
          const price = Math.round(Number(it.unit_price_paise || 0) / 100);
          const pid = String(it.product_id || `item-${idx}`);
          const catalogDish = useCatalogStore.getState().findDish(pid, brandId);
          const dish: Dish = catalogDish || {
            id: pid,
            backendProductId: it.product_id ? String(it.product_id) : undefined,
            brandId,
            name: String(it.product_name_snapshot || 'Menu Item'),
            category: 'Biryani',
            isVeg: true,
            description: '',
            fullPrice: price,
            rating: 4.8,
            ratingCount: 100,
            image: '',
            prepTime: '25-30 mins',
          };
          return {
            id: `${pid}_${portion}`,
            dish,
            portion,
            quantity: Number(it.quantity || 1),
            unitPrice: price,
            instructions: it.instructions ? String(it.instructions) : undefined,
          };
        })
      : itemsHint || [];

  const addrObj = (row.address_snapshot && typeof row.address_snapshot === 'object'
    ? row.address_snapshot
    : {}) as Record<string, unknown>;
  const deliveryAddress: DeliveryAddress = addressHint || {
    id: 'addr-order',
    name: String(addrObj.recipientName || addrObj.name || 'Customer'),
    phone: String(addrObj.recipientPhone || addrObj.phone || ''),
    label: (['Home', 'Office', 'Other'].includes(String(addrObj.label))
      ? String(addrObj.label)
      : 'Home') as 'Home' | 'Office' | 'Other',
    addressLine: String(addrObj.addressLine || addrObj.address_line || 'Saved Delivery Address'),
    area: String(addrObj.area || ''),
    city: String(addrObj.city || 'Lucknow'),
    landmark: addrObj.landmark ? String(addrObj.landmark) : '',
    pincode: String(addrObj.pincode || ''),
    isDefault: false,
  };

  const payMethodRaw = String(row.payment_method || '').toLowerCase();
  const paymentMethod: Order['paymentMethod'] =
    payMethodRaw === 'cod'
      ? 'Cash on Delivery'
      : payMethodRaw === 'card'
        ? 'Credit/Debit Card'
        : 'UPI / Online';

  const paymentStatus: Order['paymentStatus'] =
    row.payment_status === 'paid'
      ? 'Paid'
      : row.payment_status === 'failed'
        ? 'Failed'
        : 'Pending';

  return {
    id: row.id,
    brandId,
    outletId: row.outlet_id,
    isFreeRewardOrder: Boolean(row.is_loyalty_reward_order),
    orderNumber: row.order_number,
    date: dateStr,
    items,
    itemTotal: Math.round(Number(row.subtotal_paise || 0) / 100),
    deliveryCharge: Math.round(Number(row.delivery_charge_paise || 0) / 100),
    tax: Math.round(Number(row.tax_paise || 0) / 100),
    discount: Math.round(Number(row.discount_paise || 0) / 100),
    totalAmount: Math.round(Number(row.total_paise || 0) / 100),
    deliveryAddress,
    paymentMethod,
    paymentStatus,
    deliveryInstruction: row.delivery_instruction || undefined,
    currentStage: stage,
    estimatedDeliveryTime: stage === 'Delivered' ? 'Delivered' : '25-30 mins',
    timeline: buildTimelineForStage(stage, brandName, timeStr),
  };
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      activeOrderId: null,
      hydrating: false,

      hydrateFromBackend: async (accessToken: string) => {
        if (!accessToken || !storefrontApi.isCentralConfigured()) return;
        set({ hydrating: true });
        try {
          const rows = await storefrontApi.fetchOrders(accessToken);
          const mapped = rows.map((r) => mapBackendOrderRow(r));
          set({
            orders: mapped,
            activeOrderId: mapped[0]?.id ?? null,
          });
        } catch {
          // Keep existing cached orders on transient failure
        } finally {
          set({ hydrating: false });
        }
      },

      syncSingleOrder: async (orderIdOrNumber: string, accessToken: string | null) => {
        if (!accessToken || !storefrontApi.isCentralConfigured()) return;
        const existing = get().orders.find(
          (o) => o.id === orderIdOrNumber || o.orderNumber === orderIdOrNumber
        );
        const lookupKey = existing?.orderNumber || orderIdOrNumber;
        try {
          const remote = await storefrontApi.fetchOrderByNumber(lookupKey, accessToken);
          if (!remote) return;
          get().upsertBackendOrder(remote, existing?.brandId, existing?.deliveryAddress, existing?.items);
        } catch {
          // Ignore offline error cleanly
        }
      },

      upsertBackendOrder: (row, brandHint, addressHint, itemsHint) => {
        const mapped = mapBackendOrderRow(row, brandHint, addressHint, itemsHint);
        const current = get().orders;
        const exists = current.some((o) => o.id === mapped.id || o.orderNumber === mapped.orderNumber);
        set({
          orders: exists
            ? current.map((o) => (o.id === mapped.id || o.orderNumber === mapped.orderNumber ? mapped : o))
            : [mapped, ...current],
          activeOrderId: mapped.id,
        });
        return mapped;
      },

      createOrder: (data) => {
        const brandId: BrandId = data.brandId || 'tbh';
        const prefix = brandId === 'crave-it' ? 'CRV' : brandId === 'bawaal' ? 'BWL' : 'TBH';
        const brandName = BRAND_META[brandId].name;
        const orderId = data.backendOrderId || `ord-${Date.now()}`;
        const orderNumber =
          data.orderNumberOverride || `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const newOrder: Order = {
          id: orderId,
          brandId,
          outletId: data.outletId,
          isFreeRewardOrder: data.isFreeRewardOrder || false,
          orderNumber,
          date: `Today, ${timeStr}`,
          items: data.items,
          itemTotal: data.itemTotal,
          deliveryCharge: data.deliveryCharge,
          tax: data.tax,
          discount: data.discount,
          totalAmount: data.totalAmount,
          deliveryAddress: data.deliveryAddress,
          paymentMethod: data.paymentMethod,
          paymentStatus:
            data.paymentStatusOverride ??
            (data.isFreeRewardOrder || data.paymentMethod === 'Cash on Delivery' ? 'Paid' : 'Pending'),
          deliveryInstruction: data.deliveryInstruction,
          currentStage: 'Order Placed',
          estimatedDeliveryTime: '25-30 mins',
          timeline: buildTimelineForStage('Order Placed', brandName, timeStr),
        };

        set({
          orders: [newOrder, ...get().orders],
          activeOrderId: orderId,
        });

        return newOrder;
      },

      getOrder: (id) =>
        get().orders.find((o) => o.id === id || o.orderNumber === id),

      updateOrderStage: (id, stage) => {
        const order = get().orders.find((o) => o.id === id || o.orderNumber === id);
        if (!order) return;
        const brandName = BRAND_META[order.brandId || 'tbh'].name;
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const timeline = buildTimelineForStage(stage, brandName, timeStr);
        set({
          orders: get().orders.map((o) =>
            o.id === order.id ? { ...o, currentStage: stage, timeline } : o
          ),
        });
      },

      updatePaymentStatus: (id, status) => {
        set({
          orders: get().orders.map((o) =>
            o.id === id || o.orderNumber === id ? { ...o, paymentStatus: status } : o
          ),
        });
      },

      setActiveOrder: (id) => {
        set({ activeOrderId: id });
      },

      clearSessionOrders: () => {
        set({ orders: [], activeOrderId: null });
      },
    }),
    {
      name: 'biryani-heritage-orders',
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
