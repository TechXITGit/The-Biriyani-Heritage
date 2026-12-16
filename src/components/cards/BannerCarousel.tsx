import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BannerItem } from '@/data/banners';
import { getBrandBanners } from '@/data/brandMenus';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useCartStore, useBrandCart } from '@/store/cartStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useLoyaltyProgress } from '@/store/loyaltyStore';
import { useAppTheme } from '@/store/dietStore';
import type { BackendOfferRecord } from '@/services/backendApi';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

interface BannerSlide extends BannerItem {
  offerCode?: string;
}

function formatMobileOfferLabel(offer: BackendOfferRecord): string {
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
    return `BUY ${offer.bogo_buy_qty || 1} GET ${offer.bogo_get_qty || 1} FREE`;
  }
  return offer.name;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_WIDTH = Math.min(SCREEN_WIDTH - 32, 420);

interface BannerCarouselProps {
  onBannerCtaPress?: (categoryTarget?: string) => void;
}

export const BannerCarousel: React.FC<BannerCarouselProps> = ({ onBannerCtaPress }) => {
  const router = useRouter();
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const theme = useAppTheme();
  const staticBanners = getBrandBanners(activeBrand);
  const liveOffers = useCatalogStore((s) => s.brands[activeBrand]?.offers ?? []);
  const outletId = useCatalogStore((s) => s.getActiveOutlet(activeBrand)?.id ?? null);
  const accessToken = useCustomerAuthStore((s) => s.accessToken);
  const loyalty = useLoyaltyProgress();
  const { items: cartItems } = useBrandCart();
  const applyServerCoupon = useCartStore((s) => s.applyServerCoupon);

  const banners: BannerSlide[] = useMemo(() => {
    const template = staticBanners[0];
    const offerSlides: BannerSlide[] = liveOffers.map((offer, idx) => {
      const refBanner = staticBanners[idx % staticBanners.length] || template;
      const minOrder = offer.min_order_paise
        ? ` • Min ₹${Math.round(offer.min_order_paise / 100)}`
        : '';
      return {
        id: `live-offer-${offer.id}`,
        badge: `OFFER • ${offer.internal_code}`,
        title: `${formatMobileOfferLabel(offer)} — ${offer.name}`,
        subtitle: `${offer.description || 'Tap to unlock this live deal'}${minOrder}`,
        tagline: offer.min_order_paise
          ? `Min order ₹${Math.round(offer.min_order_paise / 100)}`
          : 'Live promo code',
        ctaText: cartItems.length > 0 ? `Apply ${offer.internal_code}` : `Use ${offer.internal_code}`,
        image: refBanner?.image || '',
        bgColor:
          activeBrand === 'crave-it'
            ? '#1C1917'
            : activeBrand === 'bawaal'
            ? '#191512'
            : '#2B1220',
        accentColor:
          activeBrand === 'crave-it'
            ? '#FFBE0B'
            : activeBrand === 'bawaal'
            ? '#FFC928'
            : '#E36B9A',
        offerCode: offer.internal_code,
      };
    });
    return [...offerSlides, ...staticBanners];
  }, [liveOffers, staticBanners, activeBrand, cartItems.length]);

  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<any>(null);

  React.useEffect(() => {
    setActiveIndex(0);
    if (scrollRef.current?.scrollTo) {
      scrollRef.current.scrollTo({ x: 0, animated: false });
    }
  }, [activeBrand]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffset / (BANNER_WIDTH + 12));
    if (index !== activeIndex && index >= 0 && index < banners.length) {
      setActiveIndex(index);
    }
  };

  const handlePress = async (banner: BannerSlide) => {
    if (banner.offerCode) {
      if (cartItems.length > 0) {
        await applyServerCoupon({
          code: banner.offerCode,
          brandId: activeBrand,
          outletId,
          applyLoyaltyReward: loyalty.isNinthOrderFree,
          accessToken,
        });
        router.push('/cart' as any);
      } else {
        router.push('/explore' as any);
      }
      return;
    }
    if (onBannerCtaPress) {
      onBannerCtaPress(banner.categoryTarget);
    } else {
      router.push('/explore' as any);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={BANNER_WIDTH + 12}
        snapToAlignment="start"
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {banners.map((banner) => {
          const isLightBadge = banner.accentColor === '#FFBE0B' || banner.accentColor === '#FFC928' || banner.accentColor === '#FCE8F0' || banner.accentColor === '#F5B4CC';
          const badgeTextColor = isLightBadge ? '#1C1917' : '#FFFFFF';
          const ctaBg = activeBrand === 'crave-it' ? '#FFBE0B' : activeBrand === 'bawaal' ? '#FFC928' : theme.primary;
          const ctaFg = activeBrand === 'tbh' ? '#FFFFFF' : '#191512';

          return (
            <TouchableOpacity
              key={banner.id}
              style={[
                styles.card,
                {
                  backgroundColor: banner.bgColor,
                  borderWidth: activeBrand === 'tbh' ? 0 : 1.5,
                  borderColor: theme.strongBorder,
                },
              ]}
              onPress={() => handlePress(banner)}
              activeOpacity={0.92}
            >
              {/* Background Image / Food Showcase */}
              <Image
                source={{ uri: banner.image }}
                style={styles.cardBgImage}
                contentFit="cover"
              />
              {/* Subtle Gradient / Overlay */}
              <View style={styles.overlay} />

              {/* Left Content */}
              <View style={styles.contentWrap}>
                <View style={styles.badgeRow}>
                  <View style={[styles.badge, { backgroundColor: banner.accentColor }]}>
                    <Text style={[styles.badgeText, { color: badgeTextColor }]}>
                      {banner.badge}
                    </Text>
                  </View>
                </View>

                <Text style={styles.title} numberOfLines={2}>
                  {banner.title}
                </Text>
                <Text style={styles.subtitle} numberOfLines={2}>
                  {banner.subtitle}
                </Text>

                <View style={[styles.ctaButton, { backgroundColor: ctaBg, marginTop: 8 }]}>
                  <Text style={[styles.ctaText, { color: ctaFg }]}>{banner.ctaText}</Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={14}
                    color={ctaFg}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Pagination Dots */}
      <View style={styles.pagination}>
        {banners.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === activeIndex
                ? [styles.activeDot, { backgroundColor: theme.primary }]
                : [styles.inactiveDot, { backgroundColor: theme.divider }],
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 14,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: 12,
  },
  card: {
    width: BANNER_WIDTH,
    height: 175,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    position: 'relative',
    ...Shadows.md,
  },
  cardBgImage: {
    position: 'absolute',
    right: -25,
    bottom: -15,
    width: 200,
    height: 200,
    opacity: 0.95,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(41, 42, 53, 0.45)',
  },
  contentWrap: {
    padding: 16,
    maxWidth: '68%',
    justifyContent: 'center',
    height: '100%',
  },
  badgeRow: {
    marginBottom: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    lineHeight: 20,
    marginBottom: 4,
  },
  subtitle: {
    color: '#FCE8F0',
    fontSize: 11,
    lineHeight: 14,
    opacity: 0.95,
    marginBottom: 4,
  },
  tagline: {
    color: '#F5B4CC',
    fontSize: 9.5,
    fontWeight: Typography.weights.medium,
    marginBottom: 10,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E36B9A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    alignSelf: 'flex-start',
    gap: 4,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.2,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    gap: 5,
  },
  dot: {
    height: 4,
    borderRadius: 2,
  },
  activeDot: {
    width: 18,
    backgroundColor: '#E36B9A',
  },
  inactiveDot: {
    width: 6,
    backgroundColor: '#F0E5E9',
  },
});
