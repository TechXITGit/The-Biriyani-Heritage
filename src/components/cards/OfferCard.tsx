import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Palette, Typography, BorderRadius, Shadows } from '@/constants/theme';
import { useCartStore, useBrandCart } from '@/store/cartStore';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useLoyaltyProgress } from '@/store/loyaltyStore';
import { useAppTheme } from '@/store/dietStore';

interface OfferCardProps {
  code: string;
  title: string;
  description: string;
  minOrder: string;
  onApply?: () => void;
}

export const OfferCard: React.FC<OfferCardProps> = ({
  code,
  title,
  description,
  minOrder,
  onApply,
}) => {
  const theme = useAppTheme();
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const outletId = useCatalogStore((s) => s.getActiveOutlet(activeBrand)?.id ?? null);
  const accessToken = useCustomerAuthStore((s) => s.accessToken);
  const loyalty = useLoyaltyProgress();
  const { appliedCoupon } = useBrandCart();
  const applyServerCoupon = useCartStore((state) => state.applyServerCoupon);
  const removeCoupon = useCartStore((state) => state.removeCoupon);

  const isApplied = appliedCoupon === code;

  const handleToggle = async () => {
    if (isApplied) {
      removeCoupon();
    } else {
      const res = await applyServerCoupon({
        code,
        brandId: activeBrand,
        outletId,
        applyLoyaltyReward: loyalty.isNinthOrderFree,
        accessToken,
      });
      if (res.ok && onApply) onApply();
    }
  };
   
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
        isApplied && { borderColor: theme.strongBorder, backgroundColor: theme.primarySoft },
      ]}
    >
      <View style={[styles.leftBorder, { backgroundColor: theme.primary }]} />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.codeWrap, { backgroundColor: theme.primarySoft }]}>
            <MaterialCommunityIcons
              name="ticket-percent-outline"
              size={14}
              color={theme.primaryDark}
            />
            <Text style={[styles.codeText, { color: theme.primaryDark }]}>{code}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.applyBtn,
              { borderColor: theme.strongBorder },
              isApplied && { backgroundColor: theme.pillActive, borderColor: theme.strongBorder },
            ]}
            onPress={handleToggle}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.applyBtnText,
                { color: theme.textPrimary },
                isApplied && { color: theme.pillActiveText },
              ]}
            >
              {isApplied ? 'APPLIED' : 'APPLY'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={[styles.desc, { color: theme.textSecondary }]}>{description}</Text>
        <Text style={[styles.minOrder, { color: theme.textSecondary }]}>{minOrder}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 250,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#F0E5E9',
    overflow: 'hidden',
    position: 'relative',
    marginRight: 12,
    ...Shadows.sm,
  },
  cardApplied: {
    borderColor: Palette.primary,
    backgroundColor: '#FCE8F0',
  },
  leftBorder: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: Palette.primary,
  },
  content: {
    padding: 12,
    paddingLeft: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  codeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE8F0',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    gap: 4,
  },
  codeText: {
    fontSize: 11,
    fontWeight: Typography.weights.extraBold,
    color: Palette.primary,
    letterSpacing: 0.5,
  },
  applyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: Palette.primary,
  },
  appliedBtn: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  applyBtnText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Palette.primary,
  },
  appliedBtnText: {
    color: '#FFFFFF',
  },
  title: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  desc: {
    fontSize: 11,
    color: Palette.textSecondary,
    marginBottom: 4,
  },
  minOrder: {
    fontSize: 9.5,
    color: Palette.textSecondary,
    fontWeight: Typography.weights.medium,
  },
});
