import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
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

interface FoodCardVerticalProps {
  dish: Dish;
  width?: number;
}

export const FoodCardVertical: React.FC<FoodCardVerticalProps> = ({ dish, width = 168 }) => {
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

  const displayPrice = dish.halfPrice ? dish.halfPrice : dish.fullPrice;
  const addBtnBg =
    theme.brandId === 'crave-it'
      ? '#FFBE0B'
      : theme.brandId === 'bawaal'
      ? '#D92720'
      : theme.isVegOnly
      ? '#E8F5E9'
      : Palette.primarySoft;
  const addBtnText =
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
            width,
            backgroundColor: theme.card,
            borderColor:
              dish.isAvailable !== false && dish.manualStatus === 'low_stock'
                ? '#F59E0B'
                : theme.border,
            borderWidth:
              dish.isAvailable !== false && dish.manualStatus === 'low_stock'
                ? 1.5
                : theme.cardBorderWidth,
          },
        ]}
        onPress={handleCardPress}
        activeOpacity={0.9}
      >
        {/* Image Container with Badges */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: dish.image }}
            style={[styles.image, dish.isAvailable === false && styles.soldOutImage]}
            contentFit="cover"
            transition={300}
          />

          {dish.isAvailable !== false && dish.manualStatus === 'low_stock' && (
            <View style={styles.lowStockCornerBadge}>
              <Text style={styles.lowStockCornerText}>LOW STOCK</Text>
            </View>
          )}

          {dish.isAvailable === false && (
            <View style={styles.soldOutOverlay}>
              <View style={styles.soldOutOverlayBadge}>
                <Text style={styles.soldOutOverlayText}>SOLD OUT</Text>
              </View>
            </View>
          )}

          {/* Rating tag overlay */}
          <View style={[styles.ratingBadge, { backgroundColor: theme.ratingBadgeBg }]}>
            <Ionicons name="star" size={10} color="#FFFFFF" style={{ marginRight: 2 }} />
            <Text style={styles.ratingText}>{dish.rating}</Text>
          </View>

          {/* Special tag (Bestseller / Chef's) */}
          {dish.isBestseller && (
            <View
              style={[
                styles.bestsellerTag,
                {
                  backgroundColor:
                    theme.brandId === 'bawaal'
                      ? '#FFC928'
                      : theme.brandId === 'crave-it'
                      ? '#1C1917'
                      : theme.primary,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="crown"
                size={10}
                color={
                  theme.brandId === 'bawaal'
                    ? '#191512'
                    : theme.brandId === 'crave-it'
                    ? '#FFBE0B'
                    : '#FFFFFF'
                }
              />
              <Text
                style={[
                  styles.bestsellerText,
                  {
                    color:
                      theme.brandId === 'bawaal'
                        ? '#191512'
                        : theme.brandId === 'crave-it'
                        ? '#FFBE0B'
                        : '#FFFFFF',
                  },
                ]}
              >
                {theme.brandId === 'bawaal'
                  ? 'BAWAAL'
                  : theme.brandId === 'crave-it'
                  ? 'TOP PICK'
                  : 'ROYAL'}
              </Text>
            </View>
          )}

          {/* Prep time */}
          <View style={styles.prepTimeBadge}>
            <Text style={styles.prepTimeText}>{dish.prepTime}</Text>
          </View>
        </View>

        {/* Content Container */}
        <View style={styles.content}>
          {/* Veg / Non-Veg & Name */}
          <View style={styles.nameRow}>
            <VegIndicator isVeg={dish.isVeg} size={13} />
            <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={2}>
              {dish.name}
            </Text>
          </View>

          {/* Price & Add Action */}
          <View style={[styles.bottomRow, { borderTopColor: theme.divider }]}>
            <View>
              <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>Price</Text>
              <Text style={[styles.price, { color: theme.textPrimary }]}>₹{displayPrice}</Text>
            </View>

            {dish.isAvailable === false ? (
              <View
                style={[
                  styles.addButton,
                  {
                    borderColor: '#D4C4B9',
                    backgroundColor: '#F3F4F6',
                    opacity: 0.75,
                  },
                ]}
              >
                <Text style={[styles.addText, { color: '#6B7280', fontSize: 10 }]}>
                  SOLD OUT
                </Text>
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
                activeOpacity={0.8}
              >
                <Text style={[styles.addText, { color: addBtnText }]}>ADD</Text>
                {dish.halfPrice && (
                  <Text style={[styles.customText, { color: addBtnText }]}>+</Text>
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
                  <Ionicons name="remove" size={14} color={theme.pillActiveText} />
                </TouchableOpacity>
                <Text style={[styles.qtyText, { color: theme.pillActiveText }]}>{quantity}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    incrementItem(dish.id, 'full', dish.brandId);
                  }}
                >
                  <Ionicons name="add" size={14} color={theme.pillActiveText} />
                </TouchableOpacity>
              </View>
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
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#F0E5E9',
    overflow: 'hidden',
    ...Shadows.sm,
  },
  imageContainer: {
    width: '100%',
    height: 120,
    backgroundColor: '#FAF4EC',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  soldOutImage: {
    opacity: 0.45,
  },
  soldOutOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  soldOutOverlayBadge: {
    backgroundColor: 'rgba(153, 27, 27, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  soldOutOverlayText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.8,
  },
  lowStockCornerBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    zIndex: 5,
  },
  lowStockCornerText: {
    color: '#B45309',
    fontSize: 8.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  ratingBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(36, 32, 31, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  bestsellerTag: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    gap: 3,
  },
  bestsellerText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.5,
  },
  prepTimeBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  prepTimeText: {
    fontSize: 9,
    color: Palette.textPrimary,
    fontWeight: Typography.weights.medium,
  },
  content: {
    padding: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginBottom: 8,
    minHeight: 34,
  },
  name: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.textPrimary,
    flex: 1,
  },
  description: {
    fontSize: 11,
    color: Palette.textSecondary,
    lineHeight: 14,
    marginBottom: 6,
  },
  portionText: {
    fontSize: 10,
    color: Palette.textSecondary,
    fontWeight: Typography.weights.semibold,
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F3E9ED',
  },
  priceLabel: {
    fontSize: 9,
    color: Palette.textSecondary,
  },
  price: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Palette.textPrimary,
  },
  addButton: {
    backgroundColor: '#FCE8F0',
    borderWidth: 1.2,
    borderColor: Palette.primary,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    ...Shadows.sm,
  },
  addText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    color: Palette.primary,
    letterSpacing: 0.4,
  },
  customText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    color: Palette.primary,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.primary,
    borderRadius: 14,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  qtyBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  qtyText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    minWidth: 16,
    textAlign: 'center',
  },
});
