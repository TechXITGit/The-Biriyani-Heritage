import {
  centralBackendFetch,
  customerRest,
  customerSupabaseFetch,
  isBackendConfigured,
  isCentralBackendConfigured,
  isSupabaseDirectConfigured,
  RAZORPAY_PUBLIC_KEY,
  resolveBackendBaseUrl,
} from '@/lib/supabaseClient';
import { BrandId, CartItem, DeliveryAddress, Dish, DishVariant, OrderStage, PortionOption } from '@/types/menu';

export interface BackendOutlet {
  id: string;
  brand_id: string;
  code: string;
  name: string;
  address_line?: string | null;
  pincode?: string | null;
  base_delivery_fee_paise?: number;
  free_delivery_above_paise?: number;
  operational_status?: string;
}

export interface BrandConfigResponse {
  brand: { id: string; slug: string; name: string; short_name?: string; accent_hex?: string };
  outlets: BackendOutlet[];
  payment: {
    provider: 'razorpay';
    publicKeyId: string | null;
    codEnabled: boolean;
    upiEnabled: boolean;
    cardEnabled: boolean;
  };
}

export interface BackendOfferRecord {
  id: string;
  internal_code: string;
  name: string;
  description?: string | null;
  discount_kind?: string;
  percentage_value?: number | null;
  flat_amount_paise?: number | null;
  product_discount_paise?: number | null;
  bogo_buy_qty?: number | null;
  bogo_get_qty?: number | null;
  min_order_paise?: number | null;
  max_discount_cap_paise?: number | null;
}

export interface BackendOrderRow {
  id: string;
  order_number: string;
  brand_id: string;
  outlet_id: string;
  status: string;
  payment_status: string;
  payment_method?: string;
  total_paise: number;
  subtotal_paise: number;
  delivery_charge_paise: number;
  tax_paise: number;
  discount_paise: number;
  is_loyalty_reward_order?: boolean;
  delivery_instruction?: string | null;
  address_snapshot?: Record<string, unknown>;
  order_items?: Array<Record<string, unknown>>;
  placed_at: string;
}

export interface CentralCartQuoteResponse {
  brandId: string;
  brandSlug: BrandId;
  outletId: string;
  subtotalPaise: number;
  deliveryChargePaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  appliedOfferId: string | null;
  isLoyaltyRewardOrder?: boolean;
}

export interface BackendLoyaltySummary {
  totalPaidOrders: number;
  freeOrdersClaimed: number;
  completedInCycle: number;
  isNinthOrderFree: boolean;
}

export interface CustomerAddressRecord {
  id: string;
  label?: string;
  recipient_name?: string;
  recipient_phone?: string;
  address_line?: string;
  area?: string;
  city?: string;
  landmark?: string | null;
  pincode?: string;
  is_default?: boolean;
}

export interface AppNotificationRecord {
  id: string;
  title: string;
  body: string;
  type?: string;
  is_read?: boolean;
  created_at: string;
}

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (String(raw).trim().startsWith('+')) return String(raw).trim();
  return `+91${digits}`;
}

export function mapBackendStatusToOrderStage(status: string): OrderStage {
  switch (String(status || '').toLowerCase()) {
    case 'confirmed':
      return 'Order Confirmed';
    case 'preparing':
    case 'ready':
      return 'Preparing Your Food';
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Order Placed';
  }
}

export const customerAuthApi = {
  isConfigured: () => isBackendConfigured(),

  async requestOtp(phone: string): Promise<void> {
    const normalized = normalizeIndianPhone(phone);
    if (isCentralBackendConfigured()) {
      await centralBackendFetch('/api/v1/auth/customer/otp', {
        method: 'POST',
        body: { phone: normalized },
      });
      return;
    }
    if (isSupabaseDirectConfigured()) {
      await customerSupabaseFetch('/auth/v1/otp', {
        method: 'POST',
        body: { phone: normalized },
      });
    }
  },

  async verifyOtp(phone: string, token: string) {
    const normalized = normalizeIndianPhone(phone);
    if (isCentralBackendConfigured()) {
      const res = await centralBackendFetch<{
        accessToken: string;
        expiresIn?: number;
        user: { id: string; phone?: string };
        customer?: { id: string; full_name?: string; email?: string; phone?: string } | null;
        loyalty?: BackendLoyaltySummary | null;
      }>('/api/v1/auth/customer/verify', {
        method: 'POST',
        body: { phone: normalized, token: token.trim() },
      });
      return {
        accessToken: res.accessToken,
        authUserId: res.user.id,
        customerId: res.customer?.id ?? null,
        fullName: res.customer?.full_name ?? '',
        email: res.customer?.email ?? '',
        phone: res.customer?.phone ?? res.user.phone ?? normalized,
        loyalty: res.loyalty ?? null,
      };
    }

    const res = await customerSupabaseFetch<{ access_token: string; user: { id: string; phone?: string } }>(
      '/auth/v1/verify',
      {
        method: 'POST',
        body: { phone: normalized, token: token.trim(), type: 'sms' },
      }
    );
    const customers = await customerRest<Array<{ id: string; full_name?: string; email?: string; phone?: string }>>(
      `customers?auth_user_id=eq.${encodeURIComponent(res.user.id)}&select=id,full_name,email,phone`,
      res.access_token
    );
    return {
      accessToken: res.access_token,
      authUserId: res.user.id,
      customerId: customers[0]?.id ?? null,
      fullName: customers[0]?.full_name ?? '',
      email: customers[0]?.email ?? '',
      phone: customers[0]?.phone ?? res.user.phone ?? normalized,
      loyalty: null as BackendLoyaltySummary | null,
    };
  },

  async validateSession(accessToken: string) {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<{
      userId: string;
      phone: string | null;
      customer: { id: string; full_name?: string; email?: string; phone?: string } | null;
      loyalty: BackendLoyaltySummary | null;
    }>('/api/v1/auth/me', { accessToken });
  },

  async signOut(accessToken: string | null): Promise<void> {
    if (!accessToken) return;
    if (isSupabaseDirectConfigured()) {
      await customerSupabaseFetch('/auth/v1/logout', {
        method: 'POST',
        accessToken,
      }).catch(() => {});
    }
  },
};

export const storefrontApi = {
  isConfigured: () => isBackendConfigured(),
  isCentralConfigured: () => isCentralBackendConfigured(),

  async fetchBrandConfig(brandId: BrandId): Promise<BrandConfigResponse | null> {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<BrandConfigResponse>(`/api/v1/brands/${encodeURIComponent(brandId)}/config`);
  },

  async fetchServiceableOutlets(brandId: BrandId, pincode?: string): Promise<BackendOutlet[]> {
    if (!isCentralBackendConfigured()) return [];
    const qs = new URLSearchParams({ brandSlug: brandId });
    if (pincode) qs.set('pincode', pincode.trim());
    const data = await centralBackendFetch<{ outlets: BackendOutlet[] }>(`/api/v1/outlets/serviceable?${qs.toString()}`);
    return Array.isArray(data?.outlets) ? data.outlets : [];
  },

  async fetchBrandMenu(brandId: BrandId, outletId?: string | null): Promise<{
    categories: Array<{ id: string; name: string; slug?: string }>;
    dishes: Dish[];
    soldOutProductIds: string[];
  } | null> {
    if (!isCentralBackendConfigured()) return null;
    const qs = outletId ? `?outletId=${encodeURIComponent(outletId)}` : '';
    const data = await centralBackendFetch<{
      categories: Array<{ id: string; name: string; slug?: string }>;
      products: Array<{
        id: string;
        category_id?: string;
        sku?: string;
        name: string;
        description?: string;
        image_url?: string | null;
        is_veg?: boolean;
        is_bestseller?: boolean;
        is_available?: boolean;
        manual_status?: string;
        price_paise?: number;
        variants?: Array<{
          id: string;
          portion_key?: PortionOption;
          label?: string;
          name?: string;
          price_paise: number;
        }>;
        images?: Array<{ image_url?: string }>;
        addon_group_ids?: string[];
      }>;
    }>(`/api/v1/brands/${encodeURIComponent(brandId)}/menu${qs}`);

    const catById = new Map((data.categories || []).map((c) => [c.id, c.name]));
    const soldOutIds: string[] = [];

    const dishes: Dish[] = (data.products || []).map((p) => {
      const variants: DishVariant[] = (p.variants || []).map((v) => ({
        id: v.id,
        portionKey: (v.portion_key === 'half' || v.portion_key === 'single' ? v.portion_key : 'full') as PortionOption,
        label: v.label || v.name || 'Full Plate',
        pricePaise: Number(v.price_paise || 0),
      }));
      const half = variants.find((v) => v.portionKey === 'half');
      const full = variants.find((v) => v.portionKey === 'full') || variants[0];
      const baseRupees = full
        ? Math.round(full.pricePaise / 100)
        : Math.round(Number(p.price_paise || 0) / 100);
      const halfRupees = half ? Math.round(half.pricePaise / 100) : undefined;
      const available = p.is_available !== false && p.manual_status !== 'sold_out';
      if (!available) soldOutIds.push(p.id);

      const categoryName = (catById.get(p.category_id || '') || 'Biryani') as Dish['category'];
      return {
        id: p.id,
        backendProductId: p.id,
        brandId,
        name: p.name,
        category: categoryName,
        isVeg: p.is_veg !== false,
        description: p.description || '',
        fullPrice: baseRupees,
        ...(halfRupees ? { halfPrice: halfRupees } : {}),
        rating: 4.8,
        ratingCount: 240,
        image: p.image_url || p.images?.[0]?.image_url || '',
        isBestseller: Boolean(p.is_bestseller),
        prepTime: '25-30 mins',
        variantId: full?.id,
        variants,
        addonGroupIds: p.addon_group_ids || [],
        isAvailable: available,
        manualStatus: p.manual_status || (available ? 'in_stock' : 'sold_out'),
      };
    });

    return { categories: data.categories || [], dishes, soldOutProductIds: soldOutIds };
  },

  async fetchApplicableOffers(brandId: BrandId, outletId?: string | null): Promise<BackendOfferRecord[]> {
    if (!isCentralBackendConfigured()) return [];
    const qs = new URLSearchParams({ brandSlug: brandId });
    if (outletId) qs.set('outletId', outletId);
    const list = await centralBackendFetch<BackendOfferRecord[]>(`/api/v1/offers/applicable?${qs.toString()}`);
    return Array.isArray(list) ? list : [];
  },

  async quoteCart(
    params: {
      brandSlug: BrandId;
      outletId: string;
      fulfillmentType?: 'delivery' | 'takeaway';
      couponCode?: string | null;
      applyLoyaltyReward?: boolean;
      items: Array<{
        productId?: string;
        itemName?: string;
        variantId?: string;
        plateSize?: PortionOption;
        quantity: number;
      }>;
    },
    accessToken?: string | null
  ): Promise<CentralCartQuoteResponse | null> {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<CentralCartQuoteResponse>('/api/v1/cart/quote', {
      method: 'POST',
      accessToken,
      body: {
        brandSlug: params.brandSlug,
        outletId: params.outletId,
        fulfillmentType: params.fulfillmentType ?? 'delivery',
        couponCode: params.couponCode || null,
        applyLoyaltyReward: Boolean(params.applyLoyaltyReward),
        items: params.items,
      },
    });
  },

  async placeVerifiedOrder(
    params: {
      brandSlug: BrandId;
      outletId: string;
      idempotencyKey: string;
      paymentMethod: 'razorpay' | 'cod';
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      deliveryAddress: DeliveryAddress;
      deliveryInstruction?: string;
      couponCode?: string | null;
      applyLoyaltyReward?: boolean;
      items: CartItem[];
    },
    accessToken: string
  ) {
    return centralBackendFetch<{
      duplicate: boolean;
      order: BackendOrderRow;
      orderToken: string;
      razorpay?: { orderId: string; amountPaise: number; currency: string; keyId: string } | null;
    }>('/api/v1/orders', {
      method: 'POST',
      accessToken,
      body: {
        brandSlug: params.brandSlug,
        outletId: params.outletId,
        idempotencyKey: params.idempotencyKey,
        fulfillmentType: 'delivery',
        paymentMethod: params.paymentMethod,
        customerName: params.customerName,
        customerPhone: normalizeIndianPhone(params.customerPhone),
        customerEmail: params.customerEmail || undefined,
        deliveryAddress: {
          label: params.deliveryAddress.label,
          recipientName: params.deliveryAddress.name,
          recipientPhone: params.deliveryAddress.phone,
          addressLine: params.deliveryAddress.addressLine,
          area: params.deliveryAddress.area,
          city: params.deliveryAddress.city,
          landmark: params.deliveryAddress.landmark,
          pincode: params.deliveryAddress.pincode,
        },
        deliveryInstruction: params.deliveryInstruction || undefined,
        couponCode: params.couponCode || null,
        applyLoyaltyReward: Boolean(params.applyLoyaltyReward),
        items: params.items.map((item) => {
          const matchedVariant = item.dish.variants?.find((v) => v.portionKey === item.portion);
          return {
            ...(item.dish.backendProductId ? { productId: item.dish.backendProductId } : {}),
            itemName: item.dish.name,
            ...(matchedVariant?.id ? { variantId: matchedVariant.id } : {}),
            plateSize: item.portion,
            quantity: item.quantity,
            instructions: item.instructions,
          };
        }),
      },
    });
  },

  async verifyRazorpayPayment(
    params: {
      orderId?: string;
      orderNumber?: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
    accessToken: string
  ) {
    return centralBackendFetch<{ alreadyVerified?: boolean; order?: BackendOrderRow }>(
      '/api/v1/payments/razorpay/verify',
      {
        method: 'POST',
        accessToken,
        body: params,
      }
    );
  },

  buildMobileCheckoutUrl(params: {
    keyId: string | null;
    orderId: string;
    amountPaise: number;
    currency: string;
    orderNumber: string;
    brandName: string;
    customerName: string;
    customerPhone: string;
    redirectUri: string;
  }): string {
    const baseUrl = resolveBackendBaseUrl();
    const qs = new URLSearchParams({
      keyId: params.keyId || RAZORPAY_PUBLIC_KEY || '',
      orderId: params.orderId,
      amountPaise: String(params.amountPaise),
      currency: params.currency || 'INR',
      orderNumber: params.orderNumber,
      brandName: params.brandName,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      redirectUri: params.redirectUri,
    });
    return `${baseUrl}/api/v1/payments/razorpay/checkout-page?${qs.toString()}`;
  },

  async fetchOrders(accessToken: string, brandId?: BrandId): Promise<BackendOrderRow[]> {
    if (!isCentralBackendConfigured()) return [];
    const qs = brandId ? `?brandSlug=${encodeURIComponent(brandId)}` : '';
    const rows = await centralBackendFetch<BackendOrderRow[]>(`/api/v1/orders${qs}`, { accessToken });
    return Array.isArray(rows) ? rows : [];
  },

  async fetchOrderByNumber(orderNumber: string, accessToken: string | null): Promise<BackendOrderRow | null> {
    if (!isCentralBackendConfigured() || !accessToken) return null;
    return centralBackendFetch<BackendOrderRow>(`/api/v1/orders/${encodeURIComponent(orderNumber)}`, {
      accessToken,
    });
  },

  async fetchProfileAndLoyalty(accessToken: string) {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<{
      customer: { id: string; full_name?: string; email?: string; phone?: string } | null;
      loyalty: BackendLoyaltySummary | null;
    }>('/api/v1/customers/me', { accessToken });
  },

  async updateProfile(patch: { fullName?: string; email?: string }, accessToken: string) {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<{ id: string; full_name?: string; email?: string }>('/api/v1/customers/me', {
      method: 'PATCH',
      accessToken,
      body: patch,
    });
  },

  async listAddresses(accessToken: string): Promise<CustomerAddressRecord[]> {
    if (!isCentralBackendConfigured()) return [];
    const rows = await centralBackendFetch<CustomerAddressRecord[]>('/api/v1/customers/me/addresses', {
      accessToken,
    });
    return Array.isArray(rows) ? rows : [];
  },

  async createAddress(payload: Omit<CustomerAddressRecord, 'id'>, accessToken: string) {
    if (!isCentralBackendConfigured()) return null;
    return centralBackendFetch<CustomerAddressRecord>('/api/v1/customers/me/addresses', {
      method: 'POST',
      accessToken,
      body: payload,
    });
  },

  async deleteAddress(addressId: string, accessToken: string): Promise<void> {
    if (!isCentralBackendConfigured()) return;
    await centralBackendFetch(`/api/v1/customers/me/addresses/${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
      accessToken,
    });
  },

  async listNotifications(accessToken: string): Promise<AppNotificationRecord[]> {
    if (!isCentralBackendConfigured()) return [];
    const rows = await centralBackendFetch<AppNotificationRecord[]>('/api/v1/notifications', {
      accessToken,
    });
    return Array.isArray(rows) ? rows : [];
  },

  async markNotificationRead(notificationId: string, accessToken: string): Promise<void> {
    if (!isCentralBackendConfigured()) return;
    await centralBackendFetch(`/api/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
      accessToken,
    });
  },

  async listFavorites(customerId: string, accessToken: string): Promise<string[]> {
    if (!isSupabaseDirectConfigured()) return [];
    const rows = await customerRest<Array<{ product_id: string }>>(
      `customer_favorites?customer_id=eq.${encodeURIComponent(customerId)}&select=product_id`,
      accessToken
    );
    return Array.isArray(rows) ? rows.map((r) => r.product_id) : [];
  },

  async toggleFavoriteRemote(params: {
    customerId: string;
    brandUuid: string;
    productId: string;
    isFavorite: boolean;
    accessToken: string;
  }): Promise<void> {
    if (!isSupabaseDirectConfigured()) return;
    if (params.isFavorite) {
      await customerRest(
        `customer_favorites?customer_id=eq.${encodeURIComponent(params.customerId)}&product_id=eq.${encodeURIComponent(params.productId)}`,
        params.accessToken,
        { method: 'DELETE' }
      );
    } else {
      await customerRest('customer_favorites', params.accessToken, {
        method: 'POST',
        prefer: 'resolution=merge-duplicates',
        body: {
          customer_id: params.customerId,
          brand_id: params.brandUuid,
          product_id: params.productId,
        },
      });
    }
  },
};
