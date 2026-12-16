import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Palette, Typography, Spacing, Shadows } from '@/constants/theme';
import { BrandId } from '@/types/menu';
import { useBrandCart } from '@/store/cartStore';
import { useUserStore } from '@/store/userStore';
import { useDietStore, useAppTheme } from '@/store/dietStore';
import { SearchBar } from '@/components/common/SearchBar';
import { VegToggle } from '@/components/common/VegToggle';
import { BrandSwitcherBar } from '@/components/common/BrandSwitcherBar';
import { LoyaltyHeaderButton } from '@/components/common/LoyaltyBanner';
import { HeaderCurveEdge } from '@/components/common/HeaderCurveEdge';

interface HeaderProps {
  onLocationPress?: () => void;
  showSearchRow?: boolean;
  onBrandChange?: (brand: BrandId) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onLocationPress,
  showSearchRow = false,
  onBrandChange,
}) => {
  const router = useRouter();
  const isVegOnly = useDietStore((state) => state.isVegOnly);
  const theme = useAppTheme();
  const { itemCount: cartCount } = useBrandCart();
  const selectedAddress = useUserStore((state) => state.getSelectedAddress());

  const locationTitle = selectedAddress
    ? `${selectedAddress.label} • ${selectedAddress.area}`
    : 'LDA Colony, Sector G';

  const locationSubtitle = selectedAddress
    ? selectedAddress.addressLine
    : 'Opp. Shakuntalam Hotel, Lucknow';

  const isLightHeader = theme.statusBarStyle === 'dark';

  return (
    <View style={styles.outerWrap}>
      {/* Top Colored Header Band: Location + Fancy FREE Reward Icon + Bag + 3 Brand Tabs */}
      <View
        style={[
          styles.topColoredBand,
          {
            backgroundColor: theme.headerBg,
          },
        ]}
      >
        {/* Location & Top-Right Actions Row */}
        <View style={styles.topRow}>
          <View style={styles.locationContainer}>
            <TouchableOpacity
              style={styles.locationButton}
              onPress={onLocationPress}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.locationIconWrap,
                  {
                    backgroundColor: isLightHeader
                      ? 'rgba(28, 25, 23, 0.12)'
                      : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                <Ionicons name="location" size={18} color={theme.headerText} />
              </View>
              <View style={styles.locationTextWrap}>
                <View style={styles.locationTitleRow}>
                  <Text
                    style={[styles.locationTitle, { color: theme.headerText }]}
                    numberOfLines={1}
                  >
                    {locationTitle}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-down"
                    size={18}
                    color={theme.headerText}
                  />
                </View>
                <Text
                  style={[styles.locationSubtitle, { color: theme.headerSubtext }]}
                  numberOfLines={1}
                >
                  {locationSubtitle}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Right Actions: Fancy FREE Loyalty Icon + Brand Cart Button */}
          <View style={styles.actionsRow}>
            <LoyaltyHeaderButton />

            <TouchableOpacity
              style={[
                styles.iconCircle,
                {
                  backgroundColor: '#FFFFFF',
                  borderColor: isLightHeader ? '#1C1917' : 'rgba(255, 255, 255, 0.45)',
                },
              ]}
              onPress={() =>
                router.push({ pathname: '/cart', params: { tab: 'current' } } as any)
              }
              activeOpacity={0.7}
            >
              <Ionicons
                name="bag-handle"
                size={18}
                color={isLightHeader ? '#1C1917' : theme.primary}
              />
              {cartCount > 0 && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: isVegOnly
                        ? Palette.veg.primaryDark
                        : theme.charcoal,
                    },
                  ]}
                >
                  <Text style={styles.badgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 3-Brand Switcher Tabs (TBH | Crave It | Bawaal Foods) */}
        <BrandSwitcherBar onBrandChange={onBrandChange} />
      </View>

      {/* Smooth U-Shaped Curvy Bottom Border transitioning from Header into Page Background */}
      <HeaderCurveEdge height={34} />

      {/* Search Bar & Veg Toggle Positioned BELOW the Tilted Curvy Header */}
      {showSearchRow && (
        <View
          style={[
            styles.searchSection,
            {
              backgroundColor: theme.background,
            },
          ]}
        >
          <View style={styles.searchBarFlex}>
            <SearchBar isClickableOnly />
          </View>
          <VegToggle />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    width: '100%',
  },
  topColoredBand: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 8 : 10,
    paddingBottom: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  locationContainer: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  locationTextWrap: {
    flex: 1,
  },
  locationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    marginRight: 2,
    letterSpacing: 0.2,
  },
  locationSubtitle: {
    fontSize: Typography.sizes.xs,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    position: 'relative',
    ...Shadows.sm,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: Typography.weights.extraBold,
  },
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 10,
  },
  searchBarFlex: {
    flex: 1,
  },
});
