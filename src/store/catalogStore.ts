import { create } from 'zustand';
import { getBrandDishes } from '@/data/brandMenus';
import {
  BackendOfferRecord,
  BackendOutlet,
  BrandConfigResponse,
  storefrontApi,
} from '@/services/backendApi';
import { BrandId, Dish } from '@/types/menu';

const normalizeName = (val: string) =>
  String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

interface BrandCatalogBucket {
  brandUuid: string | null;
  outlets: BackendOutlet[];
  selectedOutletId: string | null;
  payment: BrandConfigResponse['payment'];
  dishes: Dish[];
  offers: BackendOfferRecord[];
  categories: Array<{ id: string; name: string; slug?: string }>;
  loading: boolean;
  error: string | null;
  lastFetchedAt: number;
}

const emptyBucket = (brandId: BrandId): BrandCatalogBucket => ({
  brandUuid: null,
  outlets: [],
  selectedOutletId: null,
  payment: {
    provider: 'razorpay',
    publicKeyId: null,
    codEnabled: true,
    upiEnabled: true,
    cardEnabled: true,
  },
  dishes: getBrandDishes(brandId),
  offers: [],
  categories: [],
  loading: false,
  error: null,
  lastFetchedAt: 0,
});

interface CatalogState {
  brands: Record<BrandId, BrandCatalogBucket>;
  hydrateBrand: (brandId: BrandId, force?: boolean) => Promise<void>;
  setSelectedOutlet: (brandId: BrandId, outletId: string) => Promise<void>;
  selectOutletForPincode: (brandId: BrandId, pincode: string) => Promise<string | null>;
  getDishes: (brandId: BrandId) => Dish[];
  getOffers: (brandId: BrandId) => BackendOfferRecord[];
  getActiveOutlet: (brandId: BrandId) => BackendOutlet | null;
  getBrandUuidByBrandId: (brandId: BrandId) => string | null;
  resolveBrandIdFromUuid: (brandUuid: string | null | undefined) => BrandId | null;
  findDish: (id: string, preferredBrand?: BrandId) => Dish | undefined;
}

function mergeCatalogWithLocal(brandId: BrandId, backendDishes: Dish[]): Dish[] {
  const localDishes = getBrandDishes(brandId);
  const backendByName = new Map<string, Dish>();
  for (const d of backendDishes) {
    backendByName.set(normalizeName(d.name), d);
  }

  const matchedIds = new Set<string>();
  const mergedLocal = localDishes.map((local) => {
    const match = backendByName.get(normalizeName(local.name));
    if (!match) return local;
    matchedIds.add(match.id);
    return {
      ...local,
      backendProductId: match.backendProductId,
      fullPrice: match.fullPrice || local.fullPrice,
      halfPrice: match.halfPrice ?? local.halfPrice,
      variantId: match.variantId ?? local.variantId,
      variants: match.variants ?? local.variants,
      addonGroupIds: match.addonGroupIds ?? local.addonGroupIds,
      image: match.image || local.image,
      isAvailable: match.isAvailable,
      manualStatus: match.manualStatus,
    };
  });

  const extraBackend = backendDishes.filter((d) => !matchedIds.has(d.id));
  return [...extraBackend, ...mergedLocal];
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
  brands: {
    tbh: emptyBucket('tbh'),
    'crave-it': emptyBucket('crave-it'),
    bawaal: emptyBucket('bawaal'),
  },

  hydrateBrand: async (brandId: BrandId, force = false) => {
    if (!storefrontApi.isCentralConfigured()) return;
    const current = get().brands[brandId];
    if (!force && current.loading) return;
    if (!force && current.lastFetchedAt > 0 && Date.now() - current.lastFetchedAt < 5000) {
      return;
    }

    set((s) => ({
      brands: {
        ...s.brands,
        [brandId]: { ...s.brands[brandId], loading: true, error: null },
      },
    }));

    try {
      const cfg = await storefrontApi.fetchBrandConfig(brandId);
      const outlets = cfg?.outlets ?? [];
      const resolvedOutletId =
        current.selectedOutletId && outlets.some((o) => o.id === current.selectedOutletId)
          ? current.selectedOutletId
          : outlets[0]?.id ?? null;

      const [menuRes, offersRes] = await Promise.all([
        storefrontApi.fetchBrandMenu(brandId, resolvedOutletId),
        storefrontApi.fetchApplicableOffers(brandId, resolvedOutletId).catch(() => []),
      ]);

      const mergedDishes =
        menuRes && menuRes.dishes.length > 0
          ? mergeCatalogWithLocal(brandId, menuRes.dishes)
          : current.dishes;

      set((s) => ({
        brands: {
          ...s.brands,
          [brandId]: {
            brandUuid: cfg?.brand?.id ?? current.brandUuid,
            outlets,
            selectedOutletId: resolvedOutletId,
            payment: cfg?.payment ?? current.payment,
            dishes: mergedDishes,
            offers: offersRes,
            categories: menuRes?.categories ?? current.categories,
            loading: false,
            error: null,
            lastFetchedAt: Date.now(),
          },
        },
      }));
    } catch (err) {
      set((s) => ({
        brands: {
          ...s.brands,
          [brandId]: {
            ...s.brands[brandId],
            loading: false,
            error: err instanceof Error ? err.message : 'Unable to refresh catalog',
          },
        },
      }));
    }
  },

  setSelectedOutlet: async (brandId: BrandId, outletId: string) => {
    set((s) => ({
      brands: {
        ...s.brands,
        [brandId]: { ...s.brands[brandId], selectedOutletId: outletId, lastFetchedAt: 0 },
      },
    }));
    await get().hydrateBrand(brandId, true);
  },

  selectOutletForPincode: async (brandId: BrandId, pincode: string) => {
    if (!storefrontApi.isCentralConfigured()) return null;
    try {
      const outlets = await storefrontApi.fetchServiceableOutlets(brandId, pincode);
      const matched = outlets[0] ?? get().brands[brandId].outlets[0] ?? null;
      if (matched) {
        await get().setSelectedOutlet(brandId, matched.id);
        return matched.id;
      }
      return null;
    } catch {
      return get().brands[brandId].selectedOutletId;
    }
  },

  getDishes: (brandId: BrandId) => get().brands[brandId]?.dishes ?? getBrandDishes(brandId),
  getOffers: (brandId: BrandId) => get().brands[brandId]?.offers ?? [],
  getActiveOutlet: (brandId: BrandId) => {
    const b = get().brands[brandId];
    return b.outlets.find((o) => o.id === b.selectedOutletId) || b.outlets[0] || null;
  },
  getBrandUuidByBrandId: (brandId: BrandId) => get().brands[brandId]?.brandUuid ?? null,
  resolveBrandIdFromUuid: (brandUuid: string | null | undefined) => {
    if (!brandUuid) return null;
    const entries = Object.entries(get().brands) as Array<[BrandId, BrandCatalogBucket]>;
    const found = entries.find(([, b]) => b.brandUuid === brandUuid);
    return found ? found[0] : null;
  },

  findDish: (id: string, preferredBrand?: BrandId) => {
    const order: BrandId[] = preferredBrand
      ? [preferredBrand, ...(['tbh', 'crave-it', 'bawaal'] as BrandId[]).filter((b) => b !== preferredBrand)]
      : ['tbh', 'crave-it', 'bawaal'];
    for (const b of order) {
      const list = get().brands[b]?.dishes ?? [];
      const hit = list.find((d) => d.id === id || d.backendProductId === id);
      if (hit) return hit;
    }
    return undefined;
  },
}));
