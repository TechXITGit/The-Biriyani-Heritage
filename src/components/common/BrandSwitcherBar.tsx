import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { BrandId } from '@/types/menu';
import { BRAND_META, BRAND_ORDER } from '@/constants/brandThemes';
import { useBrandStore } from '@/store/brandStore';
import { useDietStore } from '@/store/dietStore';
import { useCartStore } from '@/store/cartStore';
import { Shadows, Typography } from '@/constants/theme';

interface BrandSwitcherBarProps {
  onBrandChange?: (brand: BrandId) => void;
  compact?: boolean;
}

export const BrandSwitcherBar: React.FC<BrandSwitcherBarProps> = ({
  onBrandChange,
  compact = false,
}) => {
  const activeBrand = useBrandStore((state) => state.activeBrand);
  const setActiveBrand = useBrandStore((state) => state.setActiveBrand);
  const isVegOnly = useDietStore((state) => state.isVegOnly);

  // Subscribe to all 3 brand cart counts so each tab displays its own cart badge
  const tbhCount = useCartStore((s) =>
    s.carts.tbh.items.reduce((sum, i) => sum + i.quantity, 0)
  );
  const craveCount = useCartStore((s) =>
    s.carts['crave-it'].items.reduce((sum, i) => sum + i.quantity, 0)
  );
  const bawaalCount = useCartStore((s) =>
    s.carts.bawaal.items.reduce((sum, i) => sum + i.quantity, 0)
  );

  const countByBrand: Record<BrandId, number> = {
    tbh: tbhCount,
    'crave-it': craveCount,
    bawaal: bawaalCount,
  };

  const handleSelect = (brand: BrandId) => {
    setActiveBrand(brand);
    if (onBrandChange) {
      onBrandChange(brand);
    }
  };

  const getTabVisuals = (brandId: BrandId, isActive: boolean) => {
    if (brandId === 'tbh') {
      const accent = isVegOnly ? '#0E7E38' : '#E36B9A';
      const deep = isVegOnly ? '#0A5D28' : '#B94D79';
      return {
        bg: isActive ? '#FFFFFF' : 'rgba(255, 248, 245, 0.88)',
        border: isActive ? deep : 'rgba(255, 255, 255, 0.6)',
        mainText: deep,
        secondText: accent,
        subText: '#6B5E64',
        stripe: accent,
        badgeBg: deep,
      };
    }

    if (brandId === 'crave-it') {
      return {
        bg: isActive ? '#1C1917' : 'rgba(28, 25, 23, 0.84)',
        border: isActive ? '#FFBE0B' : 'rgba(255, 190, 11, 0.45)',
        mainText: '#FFBE0B',
        secondText: '#F45B84',
        subText: '#FFF8EC',
        stripe: '#FFBE0B',
        badgeBg: '#F45B84',
      };
    }

    // bawaal
    return {
      bg: isActive ? '#FFC928' : 'rgba(255, 244, 223, 0.92)',
      border: isActive ? '#191512' : 'rgba(25, 21, 18, 0.35)',
      mainText: '#191512',
      secondText: '#D92720',
      subText: '#D92720',
      stripe: '#D92720',
      badgeBg: '#D92720',
    };
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.row, compact && styles.rowCompact]}>
        {BRAND_ORDER.map((brandId) => {
          const meta = BRAND_META[brandId];
          const isActive = activeBrand === brandId;
          const brandCartCount = countByBrand[brandId];
          const v = getTabVisuals(brandId, isActive);

          return (
            <TouchableOpacity
              key={brandId}
              onPress={() => handleSelect(brandId)}
              activeOpacity={0.86}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`Switch to ${meta.name}`}
              style={[
                styles.tabCard,
                compact && styles.tabCardCompact,
                {
                  backgroundColor: v.bg,
                  borderColor: v.border,
                  borderWidth: isActive ? 2 : 1,
                  opacity: isActive ? 1 : 0.92,
                },
                isActive && Shadows.md,
              ]}
            >
              {/* Fancy Heavy Wordmark (Text-only, no icons) */}
              {brandId === 'tbh' && (
                <View style={styles.wordmarkWrap}>
                  <Text
                    style={[
                      styles.heavyWord,
                      compact && styles.heavyWordCompact,
                      styles.tbhWord,
                      { color: v.mainText },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    TBH
                  </Text>
                  <Text
                    style={[styles.subWord, { color: v.secondText }]}
                    numberOfLines={1}
                  >
                    HERITAGE
                  </Text>
                </View>
              )}

              {brandId === 'crave-it' && (
                <View style={styles.wordmarkWrap}>
                  <Text
                    style={[
                      styles.heavyWord,
                      compact && styles.heavyWordCompact,
                      { color: v.mainText },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    CRAVE <Text style={{ color: v.secondText }}>IT</Text>
                  </Text>
                  <Text
                    style={[styles.subWord, { color: v.subText }]}
                    numberOfLines={1}
                  >
                    BHOOKH BUSTER
                  </Text>
                </View>
              )}

              {brandId === 'bawaal' && (
                <View style={styles.wordmarkWrap}>
                  <Text
                    style={[
                      styles.heavyWord,
                      compact && styles.heavyWordCompact,
                      { color: v.mainText },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.72}
                  >
                    BAWAAL
                  </Text>
                  <Text
                    style={[styles.subWord, { color: v.secondText }]}
                    numberOfLines={1}
                  >
                    FOODS
                  </Text>
                </View>
              )}

              {/* Active bottom color bar */}
              {isActive && (
                <View style={[styles.activeStripe, { backgroundColor: v.stripe }]} />
              )}

              {/* Independent per-brand cart count pill */}
              {brandCartCount > 0 && (
                <View
                  style={[
                    styles.cartDotBadge,
                    { backgroundColor: v.badgeBg },
                  ]}
                >
                  <Text style={styles.cartDotText}>{brandCartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingTop: 2,
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    width: '100%',
  },
  rowCompact: {
    gap: 6,
  },
  tabCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
    ...Platform.select({
      web: { cursor: 'pointer' as any },
    }),
  },
  tabCardCompact: {
    borderRadius: 12,
    paddingVertical: 6,
  },
  wordmarkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  heavyWord: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  heavyWordCompact: {
    fontSize: 13,
  },
  tbhWord: {
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: 1.8,
  },
  subWord: {
    fontSize: 7.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 1.3,
    marginTop: 1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  activeStripe: {
    position: 'absolute',
    bottom: 2,
    width: '44%',
    height: 3,
    borderRadius: 2,
  },
  cartDotBadge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartDotText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: Typography.weights.extraBold,
  },
});
