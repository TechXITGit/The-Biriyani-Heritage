import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Dish } from '@/types/menu';
import { Palette, Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { VegIndicator } from '@/components/common/VegIndicator';
import { Badge } from '@/components/common/Badge';
import { useCartStore, useBrandCart } from '@/store/cartStore';
import { useAppTheme } from '@/store/dietStore';
import { PortionModal } from '@/components/common/PortionModal';

interface FoodCardHorizontalProps {
  dish: Dish;
}

export const FoodCardHorizontal: React.FC<FoodCardHorizontalProps> = ({ dish }) => {
  const router = useRouter();
  const theme = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const addToCart = useCartStore((state) => state.addToCart);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const { items } = useBrandCart(dish.brandId);
  const quantity = items
    .filter((i) => i.dish.id === dish.id)
    .reduce((sum, i) => sum + i.quantity, 0);

  const handleAddPress = (e: any) => {
    e.stopPropagation();
    if (dish.isAvailable === false) return;
    if (dish.halfPrice) {
      setModalVisible(true);
    } else {
      addToCart(dish, 'full', 1, dish.brandId);
    }
  };

  const handleCardPress = () => {
    router.push({
      pathname: '/dish/[id]',
      params: { id: dish.id },
    } as any);
  };

  const basePrice = dish.halfPrice ? dish.halfPrice : dish.fullPrice;
  const addBtnBg =
    theme.brandId === 'crave-it'
      ? '#FFBE0B'
      : theme.brandId === 'bawaal'
      ? '#D92720'
      : theme.isVegOnly
      ? '#E8F5E9'
      : '#FFFFFF';
  const addBtnFg =
    theme.brandId === 'crave-it'
      ? '#1C1917'
      : theme.brandId === 'bawaal'
      ? '#FFFFFF'
      : theme.primary;
  const addBtnBorder =
    theme.brandId === 'crave-it'
      ? '#1C1917'
      : theme.brandId === 'bawaal'
      ? '#191512'
      : theme.primary;

  return (
    <>
      <TouchableOpacity
        style={[
          styles.card,
          {
            backgroundColor: theme.card,
            borderBottomColor: theme.divider,
          },
        ]}
        onPress={handleCardPress}
        activeOpacity={0.88}
      >
        {/* Left Information */}
        <View style={styles.leftInfo}>
          {/* Top row: veg indicator & tags */}
          <View style={styles.tagRow}>
            <VegIndicator isVeg={dish.isVeg} size={15} />
            {dish.isAvailable !== false && dish.manualStatus === 'low_stock' && (
              <View style={styles.lowStockPill}>
                <Text style={styles.lowStockText}>LOW STOCK</Text>
              </View>
            )}
            {dish.isBestseller && (
              <Badge type="bestseller" text="Bestseller" size="sm" />
            )}
            {dish.isChefSpecial && (
              <Badge type="chef" text="Chef's Pick" size="sm" />
            )}
            {dish.isSpicy && <Badge type="spicy" text="Spicy" size="sm" />}
          </View>

          {/* Dish Name */}
          <Text style={[styles.name, { color: theme.textPrimary }]}>{dish.name}</Text>

          {dish.restaurantName ? (
            <Text style={[styles.restaurantSub, { color: theme.textSecondary }]}>
              {dish.restaurantName}
            </Text>
          ) : null}

          {/* Pricing */}
          <View style={styles.priceRow}>
            <Text
              style={[
                styles.price,
                {
                  color:
                    theme.brandId === 'crave-it' ? theme.textPrimary : theme.primary,
                },
              ]}
            >
              ₹{basePrice}
            </Text>
            {dish.originalPrice && (
              <Text style={styles.originalPrice}>₹{dish.originalPrice}</Text>
            )}
            {dish.halfPrice && (
              <Text style={[styles.portionHint, { color: theme.textSecondary }]}>
                (Half: ₹{dish.halfPrice} • Full: ₹{dish.fullPrice})
              </Text>
            )}
          </View>

          {/* Rating */}
          <View style={styles.ratingRow}>
            <View style={[styles.starWrap, { backgroundColor: theme.ratingBadgeBg }]}>
              <Ionicons name="star" size={11} color="#FFFFFF" />
              <Text style={styles.ratingText}>{dish.rating}</Text>
            </View>
            <Text style={[styles.ratingCount, { color: theme.textSecondary }]}>
              ({dish.ratingCount} ratings)
            </Text>
            <Text style={styles.dot}>•</Text>
            <Text style={[styles.prepTime, { color: theme.textSecondary }]}>
              {dish.prepTime}
            </Text>
          </View>
        </View>

        {/* Right Image & Floating Add Button */}
        <View style={styles.rightImageWrap}>
          <Image
            source={{ uri: dish.image }}
            style={[styles.image, dish.isAvailable === false && styles.soldOutImage]}
            contentFit="cover"
            transition={300}
          />

          {dish.isAvailable === false && (
            <View style={styles.soldOutImageOverlay}>
              <View style={styles.soldOutImageBadge}>
                <Text style={styles.soldOutImageText}>SOLD OUT</Text>
              </View>
            </View>
          )}

          {/* Overlay Add Button */}
          <View style={styles.btnPositioner}>
            {dish.isAvailable === false ? (
              <View
                style={[
                  styles.addButton,
                  {
                    borderColor: '#D4C4B9',
                    backgroundColor: '#F3F4F6',
                    opacity: 0.85,
                  },
                ]}
              >
                <Text style={[styles.addText, { color: '#6B7280', fontSize: 10 }]}>SOLD OUT</Text>
              </View>
            ) : quantity === 0 ? (
              <TouchableOpacity
                style={[
                  styles.addButton,
                  {
                    borderColor: addBtnBorder,
                    backgroundColor: addBtnBg,
                  },
                ]}
                onPress={handleAddPress}
                activeOpacity={0.85}
              >
                <Text style={[styles.addText, { color: addBtnFg }]}>ADD</Text>
                {dish.halfPrice && (
                  <Text style={[styles.addPlus, { color: addBtnFg }]}>+</Text>
                )}
              </TouchableOpacity>
            ) : (
              <View style={[styles.qtyContainer, { backgroundColor: theme.pillActive }]}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    decrementItem(dish.id, 'full', dish.brandId);
                  }}
                >
                  <Ionicons name="remove" size={15} color={theme.pillActiveText} />
                </TouchableOpacity>
                <Text style={[styles.qtyText, { color: theme.pillActiveText }]}>{quantity}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    incrementItem(dish.id, 'full', dish.brandId);
                  }}
                >
                  <Ionicons name="add" size={15} color={theme.pillActiveText} />
                </TouchableOpacity>
              </View>
            )}
            {dish.halfPrice && quantity === 0 && (
              <Text style={styles.customizableText}>Customisable</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <PortionModal
        visible={modalVisible}
        dish={dish}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#F0E5E9',
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  leftInfo: {
    flex: 1,
    marginRight: 16,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Palette.textPrimary,
    lineHeight: 21,
    marginBottom: 4,
  },
  restaurantSub: {
    fontSize: 11,
    fontWeight: Typography.weights.semibold,
    marginBottom: 4,
  },
  originalPrice: {
    fontSize: 12,
    color: Palette.textSecondary,
    textDecorationLine: 'line-through',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  price: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  portionHint: {
    fontSize: 11,
    color: Palette.textSecondary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  starWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E6F37',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    gap: 2,
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  ratingCount: {
    fontSize: 10,
    color: Palette.textSecondary,
  },
  dot: {
    color: Palette.textSecondary,
    fontSize: 8,
  },
  prepTime: {
    fontSize: 10,
    color: Palette.textSecondary,
  },
  desc: {
    fontSize: Typography.sizes.xs,
    color: Palette.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  rightImageWrap: {
    width: 124,
    height: 124,
    position: 'relative',
    alignItems: 'center',
  },
  image: {
    width: 124,
    height: 114,
    borderRadius: BorderRadius.lg,
    backgroundColor: '#FAF4EC',
  },
  soldOutImage: {
    opacity: 0.45,
  },
  soldOutImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 124,
    height: 114,
    borderRadius: BorderRadius.lg,
    backgroundColor: 'rgba(17, 24, 39, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOutImageBadge: {
    backgroundColor: 'rgba(153, 27, 27, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  soldOutImageText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.8,
  },
  lowStockPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: BorderRadius.sm,
  },
  lowStockText: {
    color: '#B45309',
    fontSize: 9,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  btnPositioner: {
    position: 'absolute',
    bottom: -6,
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    paddingHorizontal: 22,
    paddingVertical: 6,
    borderRadius: 14, // 14px button radius
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    ...Shadows.md,
  },
  addText: {
    fontSize: 13,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  addPlus: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 2,
    paddingVertical: 3,
    ...Shadows.md,
  },
  qtyBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  qtyText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    minWidth: 18,
    textAlign: 'center',
  },
  customizableText: {
    fontSize: 9,
    color: Palette.textSecondary,
    marginTop: 2,
  },
});
