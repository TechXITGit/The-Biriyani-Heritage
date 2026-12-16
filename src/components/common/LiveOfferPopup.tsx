import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useCartStore, useBrandCart } from '@/store/cartStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useLoyaltyProgress } from '@/store/loyaltyStore';
import { useAppTheme } from '@/store/dietStore';
import { BRAND_META } from '@/constants/brandThemes';
import type { BackendOfferRecord } from '@/services/backendApi';
import { BorderRadius, Shadows, Typography } from '@/constants/theme';

function formatDiscountHeadline(offer: BackendOfferRecord): string {
  const kind = String(offer.discount_kind || '').toLowerCase();
  const cap = offer.max_discount_cap_paise
    ? ` up to ₹${Math.round(offer.max_discount_cap_paise / 100)}`
    : '';
  if (kind === 'percentage' && offer.percentage_value) {
    return `${Math.round(Number(offer.percentage_value))}% OFF${cap}`;
  }
  if (
    (kind === 'flat' || kind === 'product_specific') &&
    (offer.flat_amount_paise || offer.product_discount_paise)
  ) {
    const paise = offer.flat_amount_paise || offer.product_discount_paise;
    return `FLAT ₹${Math.round(Number(paise) / 100)} OFF`;
  }
  if (kind === 'bogo') {
    return `Buy ${offer.bogo_buy_qty || 1} Get ${offer.bogo_get_qty || 1} Free`;
  }
  return offer.name || 'Special Offer';
}

export const LiveOfferPopup: React.FC = () => {
  const router = useRouter();
  const theme = useAppTheme();
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const brandMeta = BRAND_META[activeBrand];
  const offers = useCatalogStore((s) => s.brands[activeBrand]?.offers ?? []);
  const outletId = useCatalogStore((s) => s.getActiveOutlet(activeBrand)?.id ?? null);
  const accessToken = useCustomerAuthStore((s) => s.accessToken);
  const loyalty = useLoyaltyProgress();
  const { items: cartItems } = useBrandCart();
  const applyServerCoupon = useCartStore((s) => s.applyServerCoupon);

  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);

  const activePopupOffer = useMemo(() => {
    return (
      offers.find((o) => !dismissedKeys.includes(`${activeBrand}:${o.id}`)) ?? null
    );
  }, [offers, dismissedKeys, activeBrand]);

  if (!activePopupOffer) return null;

  const minOrder = activePopupOffer.min_order_paise
    ? Math.round(activePopupOffer.min_order_paise / 100)
    : 0;

  const dismiss = () => {
    const key = `${activeBrand}:${activePopupOffer.id}`;
    setDismissedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handleApplyAndOrder = async () => {
    if (cartItems.length > 0) {
      await applyServerCoupon({
        code: activePopupOffer.internal_code,
        brandId: activeBrand,
        outletId,
        applyLoyaltyReward: loyalty.isNinthOrderFree,
        accessToken,
      });
    }
    dismiss();
    router.push((cartItems.length > 0 ? '/cart' : '/explore') as any);
  };

  const headerBg =
    activeBrand === 'crave-it'
      ? '#1C1917'
      : activeBrand === 'bawaal'
      ? '#D92720'
      : theme.primary;
  const headerAccent =
    activeBrand === 'crave-it' || activeBrand === 'bawaal' ? '#FFC928' : '#FFFFFF';

  return (
    <Modal
      visible={Boolean(activePopupOffer)}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.strongBorder,
            },
          ]}
        >
          <View style={[styles.headerBand, { backgroundColor: headerBg }]}>
            <TouchableOpacity
              onPress={dismiss}
              style={styles.closeBtn}
              hitSlop={10}
              accessibilityLabel="Close offer popup"
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.liveTag}>
              <MaterialCommunityIcons
                name="ticket-percent"
                size={13}
                color={headerAccent}
              />
              <Text style={[styles.liveTagText, { color: headerAccent }]}>
                {brandMeta.shortName} LIVE OFFER
              </Text>
            </View>

            <Text style={styles.headline}>
              {formatDiscountHeadline(activePopupOffer)}
            </Text>
            <Text style={styles.offerTitle}>{activePopupOffer.name}</Text>
          </View>

          <View style={styles.body}>
            <Text style={[styles.desc, { color: theme.textSecondary }]}>
              {activePopupOffer.description ||
                'Exclusive deal just unlocked! Apply this promo code at checkout.'}
            </Text>

            <View
              style={[
                styles.codeBox,
                {
                  borderColor: theme.strongBorder,
                  backgroundColor: theme.primarySoft,
                },
              ]}
            >
              <View>
                <Text style={[styles.codeLabel, { color: theme.textSecondary }]}>
                  PROMO CODE
                </Text>
                <Text style={[styles.codeValue, { color: theme.primaryDark }]}>
                  {activePopupOffer.internal_code}
                </Text>
              </View>
              {minOrder > 0 && (
                <View style={styles.minBadge}>
                  <Text style={styles.minText}>Min ₹{minOrder}</Text>
                </View>
              )}
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                onPress={() => void handleApplyAndOrder()}
                activeOpacity={0.88}
              >
                <Text style={[styles.primaryBtnText, { color: theme.primaryText }]}>
                  {cartItems.length > 0 ? 'Apply & Checkout' : 'Use Code & Order'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, { borderColor: theme.border }]}
                onPress={dismiss}
                activeOpacity={0.8}
              >
                <Text style={[styles.secondaryBtnText, { color: theme.textSecondary }]}>
                  Later
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  headerBand: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  liveTagText: {
    fontSize: 10,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 1,
  },
  headline: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: Typography.weights.extraBold,
    lineHeight: 28,
  },
  offerTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: Typography.weights.semibold,
    marginTop: 3,
  },
  body: {
    padding: 20,
    gap: 14,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
  },
  codeBox: {
    borderWidth: 1.5,
    borderStyle: Platform.OS === 'web' ? 'dashed' : 'solid',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeLabel: {
    fontSize: 9.5,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.8,
  },
  codeValue: {
    fontSize: 18,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 1.2,
    marginTop: 2,
  },
  minBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.pill,
  },
  minText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    color: '#1F2937',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: Typography.weights.extraBold,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: Typography.weights.semibold,
  },
});
