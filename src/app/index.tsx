import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '@/components/common/Header';
import { BannerCarousel } from '@/components/cards/BannerCarousel';
import { CategoryPill } from '@/components/cards/CategoryPill';
import { FoodCardVertical } from '@/components/cards/FoodCardVertical';
import { FoodCardHorizontal } from '@/components/cards/FoodCardHorizontal';
import { LocationModal } from '@/components/common/LocationModal';
import {
  getBrandCategories,
  getBrandDishes,
  matchesBrandCategory,
} from '@/data/brandMenus';
import { BRAND_META } from '@/constants/brandThemes';
import { BrandId, CategoryId } from '@/types/menu';
import { Palette, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useBrandCart } from '@/store/cartStore';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useDietStore, useAppTheme } from '@/store/dietStore';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const activeBrand = useBrandStore((state) => state.activeBrand);
  const isVegOnly = useDietStore((state) => state.isVegOnly);
  const setVegOnly = useDietStore((state) => state.setVegOnly);

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { itemCount: cartItemCount, grandTotal: cartGrandTotal } = useBrandCart();
  const brandMeta = BRAND_META[activeBrand];
  const hydrateBrand = useCatalogStore((s) => s.hydrateBrand);
  const storeDishes = useCatalogStore((s) => s.brands[activeBrand]?.dishes);

  const brandCategories = useMemo(() => getBrandCategories(activeBrand), [activeBrand]);
  const brandDishes = useMemo(
    () => (storeDishes && storeDishes.length > 0 ? storeDishes : getBrandDishes(activeBrand)),
    [activeBrand, storeDishes]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await hydrateBrand(activeBrand, true);
    } finally {
      setRefreshing(false);
    }
  };

  const handleBrandChange = (_brand: BrandId) => {
    setSelectedCategory('all');
  };

  // Filtered dishes for current brand, selected category & veg state
  const filteredDishes = useMemo(() => {
    return brandDishes.filter((dish) => {
      if (isVegOnly && !dish.isVeg) return false;
      return matchesBrandCategory(dish, selectedCategory);
    });
  }, [brandDishes, selectedCategory, isVegOnly]);

  // Curated collections per brand
  const bestsellerDishes = useMemo(() => {
    return brandDishes
      .filter((d) => (isVegOnly ? d.isVeg : true) && d.isBestseller)
      .slice(0, 8);
  }, [brandDishes, isVegOnly]);

  const primaryCollection = useMemo(() => {
    if (activeBrand === 'crave-it') {
      return {
        title: isVegOnly ? 'Veg Biryani & Thali Hits' : 'Crave It Top Kitchens',
        subtitle: 'Nawabi Dastarkhwan, Pizza Pagal & Momo Mohalla',
        targetCat: 'biryani' as CategoryId,
        dishes: brandDishes
          .filter(
            (d) =>
              (isVegOnly ? d.isVeg : true) &&
              (d.category === 'Biryani' || d.category === 'Pizza' || d.category === 'Thali')
          )
          .slice(0, 8),
      };
    }
    if (activeBrand === 'bawaal') {
      return {
        title: isVegOnly ? 'Veg Tawa Kathi Rolls' : 'Garma-Garam Kathi Rolls',
        subtitle: 'Flaky hand-tossed parathas & charcoal tikkas',
        targetCat: 'rolls' as CategoryId,
        dishes: brandDishes
          .filter((d) => d.category === 'Rolls' && (isVegOnly ? d.isVeg : true))
          .slice(0, 8),
      };
    }
    return {
      title: isVegOnly ? 'Handi Veg Dum Biryani' : 'Signature Dum Biryani',
      subtitle: 'Slow cooked in dough-sealed earthen handis',
      targetCat: 'biryani' as CategoryId,
      dishes: brandDishes
        .filter((d) => d.category === 'Biryani' && (isVegOnly ? d.isVeg : true))
        .slice(0, 8),
    };
  }, [activeBrand, brandDishes, isVegOnly]);

  const secondaryCollection = useMemo(() => {
    if (activeBrand === 'crave-it') {
      return {
        title: isVegOnly ? 'Chaat, Dosa & Mithai' : 'Momos, Kebabs & Chaat',
        subtitle: 'Steam Gang, Chatori Gali & Mithai Mafia',
        targetCat: 'momos' as CategoryId,
        dishes: brandDishes
          .filter(
            (d) =>
              (isVegOnly ? d.isVeg : true) &&
              (d.category === 'Momos' ||
                d.category === 'Chaat' ||
                d.category === 'Kebabs' ||
                d.category === 'Desserts')
          )
          .slice(0, 8),
      };
    }
    if (activeBrand === 'bawaal') {
      return {
        title: isVegOnly ? 'Steamed & Tandoori Veg Momos' : 'Himalayan Momos & Wok',
        subtitle: 'Bamboo-steamed, crispy & charcoal tandoori',
        targetCat: 'momos' as CategoryId,
        dishes: brandDishes
          .filter(
            (d) =>
              (isVegOnly ? d.isVeg : true) &&
              (d.category === 'Momos' || d.category === 'Chinese')
          )
          .slice(0, 8),
      };
    }
    return {
      title: isVegOnly ? 'Shahi Veg Kebabs' : 'Royal Awadhi Kebabs',
      subtitle: isVegOnly
        ? 'Veg Galauti, Paneer Seekh & Shami Kebabs'
        : 'Melt-in-mouth Galauti & clay-oven skewers',
      targetCat: 'kebabs' as CategoryId,
      dishes: brandDishes.filter(
        (d) => d.category === 'Kebabs' && (isVegOnly ? d.isVeg : true)
      ),
    };
  }, [activeBrand, brandDishes, isVegOnly]);

  const vegFavouriteDishes = useMemo(() => {
    return brandDishes
      .filter((d) => d.isVeg && (d.isBestseller || d.rating >= 4.7))
      .slice(0, 8);
  }, [brandDishes]);

  const handleCategorySelect = (catId: CategoryId) => {
    setSelectedCategory(catId);
    if (catId === 'veg') {
      setVegOnly(true);
    } else if (catId === 'non-veg') {
      setVegOnly(false);
    }
    router.push({
      pathname: '/explore',
      params: { category: catId },
    } as any);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
        >
          {/* Top Header with Location, Fancy Loyalty Icon, Cart, Search & 3-Brand Tabs below Search */}
          <Header
            onLocationPress={() => setLocationModalVisible(true)}
            showSearchRow={true}
            onBrandChange={handleBrandChange}
          />

          {/* Hero Promotional Banner Carousel */}
          <BannerCarousel
            onBannerCtaPress={(catTarget) => {
              if (catTarget) {
                setSelectedCategory(catTarget as CategoryId);
                router.push({
                  pathname: '/explore',
                  params: { category: catTarget },
                } as any);
              } else {
                router.push({
                  pathname: '/explore',
                  params: { category: selectedCategory },
                } as any);
              }
            }}
          />

          {/* Section: Categories */}
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                {activeBrand === 'crave-it'
                  ? 'MOOD KYA HAI AAJ?'
                  : activeBrand === 'bawaal'
                  ? 'BAWAAL CATEGORIES'
                  : 'EXPLORE BY CUISINE'}
              </Text>
            </View>
          </View>

          {/* Horizontally Scrollable Category Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {brandCategories.map((cat) => (
              <CategoryPill
                key={cat.id}
                category={cat}
                isSelected={selectedCategory === cat.id}
                onSelect={handleCategorySelect}
                layout="avatar"
              />
            ))}
          </ScrollView>

          {/* Active Category Items Row */}
          {selectedCategory !== 'all' && filteredDishes.length > 0 && (
            <View
              style={[
                styles.categoryDishesSection,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  borderWidth: theme.cardBorderWidth,
                },
              ]}
            >
              <View style={styles.categoryDishesHeader}>
                <View>
                  <Text style={[styles.categoryDishesTitle, { color: theme.textPrimary }]}>
                    {brandCategories.find((c) => c.id === selectedCategory)?.name || 'Category'}{' '}
                    Specialities
                  </Text>
                  <Text style={[styles.categoryDishesSubtitle, { color: theme.textSecondary }]}>
                    {filteredDishes.length} authentic dishes ready to order
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.categoryDishesBtn, { backgroundColor: theme.primarySoft }]}
                  onPress={() =>
                    router.push({
                      pathname: '/explore',
                      params: { category: selectedCategory },
                    } as any)
                  }
                  activeOpacity={0.7}
                >
                  <Text style={[styles.categoryDishesBtnText, { color: theme.textPrimary }]}>
                    Open All ({filteredDishes.length}) →
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardScroll}
              >
                {filteredDishes.map((dish) => (
                  <View key={dish.id} style={styles.cardWrapper}>
                    <FoodCardVertical dish={dish} width={175} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Section: Bestsellers */}
          {bestsellerDishes.length > 0 && (
            <View style={styles.collectionSection}>
              <View style={styles.collectionHeader}>
                <View>
                  <View style={styles.titleWithIcon}>
                    <Text style={[styles.collectionTitle, { color: theme.textPrimary }]}>
                      {activeBrand === 'crave-it'
                        ? isVegOnly
                          ? 'Veg Crave Bestsellers'
                          : 'Aaj Ke Crave Bestsellers'
                        : activeBrand === 'bawaal'
                        ? isVegOnly
                          ? 'Veg Bawaal Hits'
                          : 'Bawaal Kitchen Bestsellers'
                        : isVegOnly
                        ? 'Veg Royal Bestsellers'
                        : 'Royal Bestsellers'}
                    </Text>
                  </View>
                  <Text style={[styles.collectionSubtitle, { color: theme.textSecondary }]}>
                    {brandMeta.subtitle}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/explore',
                      params: { category: 'all' },
                    } as any)
                  }
                >
                  <Text
                    style={[
                      styles.seeAllText,
                      {
                        color:
                          activeBrand === 'crave-it' ? theme.textPrimary : theme.primary,
                      },
                    ]}
                  >
                    See all
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardScroll}
              >
                {bestsellerDishes.map((dish) => (
                  <View key={dish.id} style={styles.cardWrapper}>
                    <FoodCardVertical dish={dish} width={175} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Section: Primary Brand Collection */}
          {primaryCollection.dishes.length > 0 && (
            <View style={styles.collectionSection}>
              <View style={styles.collectionHeader}>
                <View>
                  <View style={styles.titleWithIcon}>
                    <Text style={[styles.collectionTitle, { color: theme.textPrimary }]}>
                      {primaryCollection.title}
                    </Text>
                  </View>
                  <Text style={[styles.collectionSubtitle, { color: theme.textSecondary }]}>
                    {primaryCollection.subtitle}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedCategory(primaryCollection.targetCat);
                    router.push({
                      pathname: '/explore',
                      params: { category: primaryCollection.targetCat },
                    } as any);
                  }}
                >
                  <Text
                    style={[
                      styles.seeAllText,
                      {
                        color:
                          activeBrand === 'crave-it' ? theme.textPrimary : theme.primary,
                      },
                    ]}
                  >
                    See all
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardScroll}
              >
                {primaryCollection.dishes.map((dish) => (
                  <View key={dish.id} style={styles.cardWrapper}>
                    <FoodCardVertical dish={dish} width={175} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Section: Secondary Brand Collection */}
          {secondaryCollection.dishes.length > 0 && (
            <View style={styles.collectionSection}>
              <View style={styles.collectionHeader}>
                <View>
                  <View style={styles.titleWithIcon}>
                    <Text style={[styles.collectionTitle, { color: theme.textPrimary }]}>
                      {secondaryCollection.title}
                    </Text>
                  </View>
                  <Text style={[styles.collectionSubtitle, { color: theme.textSecondary }]}>
                    {secondaryCollection.subtitle}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedCategory(secondaryCollection.targetCat);
                    router.push({
                      pathname: '/explore',
                      params: { category: secondaryCollection.targetCat },
                    } as any);
                  }}
                >
                  <Text
                    style={[
                      styles.seeAllText,
                      {
                        color:
                          activeBrand === 'crave-it' ? theme.textPrimary : theme.primary,
                      },
                    ]}
                  >
                    See all
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardScroll}
              >
                {secondaryCollection.dishes.map((dish) => (
                  <View key={dish.id} style={styles.cardWrapper}>
                    <FoodCardVertical dish={dish} width={175} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Section: Veg Delights */}
          {!isVegOnly && vegFavouriteDishes.length > 0 && (
            <View style={styles.collectionSection}>
              <View style={styles.collectionHeader}>
                <View>
                  <View style={styles.titleWithIcon}>
                    <Text style={[styles.collectionTitle, { color: theme.textPrimary }]}>
                      {activeBrand === 'tbh'
                        ? 'Shahi Vegetarian Favourites'
                        : 'Pure Veg Crowd Favourites'}
                    </Text>
                  </View>
                  <Text style={[styles.collectionSubtitle, { color: theme.textSecondary }]}>
                    Top-rated vegetarian specialities from {brandMeta.shortName}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedCategory('veg');
                    router.push({
                      pathname: '/explore',
                      params: { category: 'veg' },
                    } as any);
                  }}
                >
                  <Text
                    style={[
                      styles.seeAllText,
                      {
                        color:
                          activeBrand === 'crave-it' ? theme.textPrimary : theme.primary,
                      },
                    ]}
                  >
                    See all
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardScroll}
              >
                {vegFavouriteDishes.map((dish) => (
                  <View key={dish.id} style={styles.cardWrapper}>
                    <FoodCardVertical dish={dish} width={175} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Complete Brand Menu Vertical List */}
          <View style={styles.menuListHeader}>
            <View>
              <Text style={[styles.menuListTitle, { color: theme.textPrimary }]}>
                {selectedCategory === 'all'
                  ? isVegOnly
                    ? `ALL VEG ${brandMeta.shortName.toUpperCase()} MENU`
                    : `COMPLETE ${brandMeta.shortName.toUpperCase()} MENU`
                  : `${selectedCategory.toUpperCase()} DELICACIES`}
              </Text>
              <Text style={[styles.menuListSubtitle, { color: theme.textSecondary }]}>
                Showing {filteredDishes.length} {isVegOnly ? 'veg ' : ''}dishes on{' '}
                {brandMeta.name}
              </Text>
            </View>

            {selectedCategory !== 'all' && (
              <TouchableOpacity
                onPress={() => setSelectedCategory('all')}
                style={styles.clearCatBtn}
              >
                <Text
                  style={[
                    styles.clearCatText,
                    {
                      color:
                        activeBrand === 'crave-it' ? theme.textPrimary : theme.primary,
                    },
                  ]}
                >
                  Show All
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View
            style={[
              styles.verticalListContainer,
              {
                backgroundColor: theme.card,
                borderTopColor: theme.divider,
              },
            ]}
          >
            {filteredDishes.map((dish) => (
              <FoodCardHorizontal key={dish.id} dish={dish} />
            ))}
          </View>

          <View style={{ height: cartItemCount > 0 ? 120 : 90 }} />
        </ScrollView>

        {/* Brand-Specific Floating Cart Bar */}
        {cartItemCount > 0 && (
          <View style={[styles.floatingCartBar, { backgroundColor: theme.floatingBarBg }]}>
            <View style={styles.cartBarLeft}>
              <View style={styles.cartIconBadge}>
                <Ionicons name="bag-handle" size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[styles.cartBarCount, { color: theme.primaryLight }]}>
                  {brandMeta.shortName.toUpperCase()} • {cartItemCount}{' '}
                  {cartItemCount === 1 ? 'ITEM' : 'ITEMS'}
                </Text>
                <Text style={styles.cartBarTotal}>₹{cartGrandTotal} plus taxes</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.cartBarCta, { backgroundColor: theme.floatingBarCta }]}
              onPress={() => router.push('/cart' as any)}
              activeOpacity={0.85}
            >
              <Text style={[styles.cartBarCtaText, { color: theme.floatingBarCtaText }]}>
                View Cart
              </Text>
              <Ionicons
                name="arrow-forward"
                size={16}
                color={theme.floatingBarCtaText}
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Location Picker Modal */}
        <LocationModal
          visible={locationModalVisible}
          onClose={() => setLocationModalVisible(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    marginTop: 14,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.8,
  },
  seeAllText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  categoryScroll: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
  },
  collectionSection: {
    marginTop: 18,
    marginBottom: 8,
  },
  collectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    marginBottom: 10,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  collectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
  },
  collectionSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  cardScroll: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 4,
  },
  cardWrapper: {
    marginRight: 14,
  },
  menuListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginTop: 22,
    marginBottom: 8,
  },
  menuListTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
  },
  menuListSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  clearCatBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  clearCatText: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
  },
  verticalListContainer: {
    borderTopWidth: 1,
  },
  floatingCartBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 86,
    left: 16,
    right: 16,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.lg,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cartIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBarCount: {
    fontSize: 10,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  cartBarTotal: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  cartBarCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  cartBarCtaText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
  categoryDishesSection: {
    marginTop: 14,
    marginBottom: 6,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.md,
    ...Shadows.sm,
  },
  categoryDishesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: 12,
  },
  categoryDishesTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  categoryDishesSubtitle: {
    fontSize: Typography.sizes.xs,
    marginTop: 1,
  },
  categoryDishesBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  categoryDishesBtnText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
});
