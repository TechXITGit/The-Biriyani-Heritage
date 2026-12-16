import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/store/dietStore';
import {
  ORDERS_REQUIRED_FOR_FREE,
  useLoyaltyProgress,
} from '@/store/loyaltyStore';
import { BorderRadius, Shadows, Spacing, Typography } from '@/constants/theme';

interface LoyaltyDetailsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LoyaltyDetailsModal: React.FC<LoyaltyDetailsModalProps> = ({
  visible,
  onClose,
}) => {
  const router = useRouter();
  const theme = useAppTheme();
  const loyalty = useLoyaltyProgress();
  const stamps = Array.from({ length: ORDERS_REQUIRED_FOR_FREE }, (_, i) => i + 1);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.modalCard,
            { backgroundColor: theme.card, borderColor: theme.strongBorder },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderLeft}>
              <View
                style={[styles.modalIconWrap, { backgroundColor: theme.primarySoft }]}
              >
                <MaterialCommunityIcons
                  name={loyalty.isNinthOrderFree ? 'party-popper' : 'gift-open'}
                  size={26}
                  color={theme.brandId === 'crave-it' ? '#1C1917' : theme.primary}
                />
              </View>
              <View style={styles.openPill}>
                <Text style={styles.openPillText}>OPEN FOR ALL • FIRST TIME FREE PASS</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
            {loyalty.isNinthOrderFree
              ? '🎉 9th Order FREE Unlocked!'
              : 'Order 8 Times, Get 9th Order FREE!'}
          </Text>
          <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
            {loyalty.isNinthOrderFree
              ? 'Amazing! You have completed 8 orders. Your next (9th) order on TBH, Crave It, or Bawaal Foods is 100% FREE (₹0)!'
              : `First-time & all users welcome! Place 8 orders across TBH, Crave It, or Bawaal Foods and your 9th order is completely FREE. You need ${loyalty.remainingToFree} more order${
                  loyalty.remainingToFree === 1 ? '' : 's'
                }.`}
          </Text>

          {/* 8-Stamp Progress Tracker inside Modal */}
          <View style={styles.modalStampsWrap}>
            <Text style={[styles.modalStampsLabel, { color: theme.textSecondary }]}>
              YOUR 8-ORDER STREAK TRACKER ({loyalty.completedInCycle}/8)
            </Text>
            <View style={styles.stampsRow}>
              {stamps.map((step) => {
                const filled = step <= loyalty.completedInCycle;
                return (
                  <View
                    key={step}
                    style={[
                      styles.stampDot,
                      filled
                        ? {
                            backgroundColor: theme.primary,
                            borderColor: theme.strongBorder,
                          }
                        : {
                            backgroundColor: theme.primarySoft,
                            borderColor: theme.border,
                          },
                    ]}
                  >
                    {filled ? (
                      <Ionicons
                        name="checkmark"
                        size={11}
                        color={theme.primaryText}
                      />
                    ) : (
                      <Text style={[styles.stampNum, { color: theme.textSecondary }]}>
                        {step}
                      </Text>
                    )}
                  </View>
                );
              })}

              <View
                style={[
                  styles.ninthBadge,
                  {
                    backgroundColor: loyalty.isNinthOrderFree
                      ? '#16A34A'
                      : theme.charcoal,
                  },
                ]}
              >
                <Text style={styles.ninthBadgeText}>9th FREE</Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.statsGrid,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}
          >
            <View style={styles.statBox}>
              <Text
                style={[
                  styles.statValue,
                  { color: theme.brandId === 'crave-it' ? theme.textPrimary : theme.primary },
                ]}
              >
                {loyalty.completedInCycle}/8
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Current Streak
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {loyalty.totalOrdersPlaced}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Total Orders
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#16A34A' }]}>
                {loyalty.freeOrdersClaimed}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Free Claimed
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.modalCta, { backgroundColor: theme.primary }]}
            onPress={() => {
              onClose();
              router.push('/explore' as any);
            }}
            activeOpacity={0.85}
          >
            <Text style={[styles.modalCtaText, { color: theme.primaryText }]}>
              {loyalty.isNinthOrderFree
                ? 'Claim My FREE 9th Order Now'
                : 'Order Now & Build Streak'}
            </Text>
            <Ionicons name="arrow-forward" size={16} color={theme.primaryText} />
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

/**
 * Fancy compact circular "FREE" badge icon in the header for "8 Orders -> 9th Free".
 * Clicking opens the full LoyaltyDetailsModal.
 */
export const LoyaltyHeaderButton: React.FC = () => {
  const loyalty = useLoyaltyProgress();
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={[
          styles.fancyCircleBtn,
          loyalty.isNinthOrderFree ? styles.fancyCircleUnlocked : styles.fancyCircleDefault,
        ]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.82}
        accessibilityLabel="9th Order Free Loyalty Reward Details"
      >
        <View
          style={[
            styles.fancyTopRibbon,
            {
              backgroundColor: loyalty.isNinthOrderFree ? '#16A34A' : '#191512',
              borderColor: loyalty.isNinthOrderFree ? '#FFFFFF' : '#FFC928',
            },
          ]}
        >
          <Text style={styles.fancyRibbonText}>FREE</Text>
        </View>
        <View style={styles.fancyCenterRow}>
          <MaterialCommunityIcons
            name={loyalty.isNinthOrderFree ? 'party-popper' : 'gift'}
            size={13}
            color={loyalty.isNinthOrderFree ? '#FFFFFF' : '#D92720'}
          />
          <Text
            style={[
              styles.fancyCountText,
              { color: loyalty.isNinthOrderFree ? '#FFFFFF' : '#191512' },
            ]}
          >
            {loyalty.isNinthOrderFree ? '9th' : `${loyalty.completedInCycle}/8`}
          </Text>
        </View>
      </TouchableOpacity>

      <LoyaltyDetailsModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};

/**
 * Full Loyalty Card (used on Profile screen).
 */
export const LoyaltyBanner: React.FC = () => {
  const theme = useAppTheme();
  const loyalty = useLoyaltyProgress();
  const [modalVisible, setModalVisible] = useState(false);
  const stamps = Array.from({ length: ORDERS_REQUIRED_FOR_FREE }, (_, i) => i + 1);

  return (
    <>
      <TouchableOpacity
        style={[
          styles.bannerCard,
          {
            backgroundColor: loyalty.isNinthOrderFree ? theme.primary : theme.card,
            borderColor: loyalty.isNinthOrderFree ? theme.strongBorder : theme.border,
            borderWidth: theme.cardBorderWidth,
          },
        ]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.88}
      >
        <View style={styles.topRow}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.giftCircle,
                {
                  backgroundColor: loyalty.isNinthOrderFree
                    ? 'rgba(255,255,255,0.22)'
                    : theme.primarySoft,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="gift-outline"
                size={16}
                color={loyalty.isNinthOrderFree ? theme.primaryText : theme.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.badgeLine}>
                <Text
                  style={[
                    styles.title,
                    {
                      color: loyalty.isNinthOrderFree
                        ? theme.primaryText
                        : theme.textPrimary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {loyalty.isNinthOrderFree
                    ? '9th Order FREE Unlocked!'
                    : '8 Orders = 9th Order FREE'}
                </Text>
                <View
                  style={[
                    styles.openTag,
                    {
                      backgroundColor: loyalty.isNinthOrderFree
                        ? '#FFFFFF'
                        : theme.primarySoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.openTagText,
                      {
                        color: loyalty.isNinthOrderFree
                          ? theme.charcoal
                          : theme.primaryDark,
                      },
                    ]}
                  >
                    OPEN FOR ALL
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: loyalty.isNinthOrderFree
                      ? theme.primaryText
                      : theme.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {loyalty.isNinthOrderFree
                  ? 'Order now from TBH, Crave It or Bawaal Foods at ₹0!'
                  : `${loyalty.completedInCycle}/8 orders done • ${loyalty.remainingToFree} more for a FREE feast`}
              </Text>
            </View>
          </View>

          <Ionicons
            name="chevron-forward"
            size={16}
            color={loyalty.isNinthOrderFree ? theme.primaryText : theme.textSecondary}
          />
        </View>

        <View style={styles.stampsRow}>
          {stamps.map((step) => {
            const filled = step <= loyalty.completedInCycle;
            return (
              <View
                key={step}
                style={[
                  styles.stampDot,
                  filled
                    ? {
                        backgroundColor: loyalty.isNinthOrderFree
                          ? '#FFFFFF'
                          : theme.primary,
                        borderColor: loyalty.isNinthOrderFree
                          ? '#FFFFFF'
                          : theme.primary,
                      }
                    : {
                        backgroundColor: theme.primarySoft,
                        borderColor: theme.border,
                      },
                ]}
              >
                {filled ? (
                  <Ionicons
                    name="checkmark"
                    size={10}
                    color={loyalty.isNinthOrderFree ? theme.charcoal : theme.primaryText}
                  />
                ) : (
                  <Text style={[styles.stampNum, { color: theme.textSecondary }]}>
                    {step}
                  </Text>
                )}
              </View>
            );
          })}

          <View
            style={[
              styles.ninthBadge,
              {
                backgroundColor: loyalty.isNinthOrderFree
                  ? '#16A34A'
                  : theme.charcoal,
              },
            ]}
          >
            <Text style={styles.ninthBadgeText}>9th FREE</Text>
          </View>
        </View>
      </TouchableOpacity>

      <LoyaltyDetailsModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  fancyCircleBtn: {
    height: 38,
    minWidth: 46,
    paddingHorizontal: 7,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    position: 'relative',
    ...Shadows.sm,
  },
  fancyCircleDefault: {
    backgroundColor: '#FFF9EE',
    borderColor: '#FFC928',
  },
  fancyCircleUnlocked: {
    backgroundColor: '#16A34A',
    borderColor: '#FFFFFF',
  },
  fancyTopRibbon: {
    position: 'absolute',
    top: -6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
  },
  fancyRibbonText: {
    color: '#FFC928',
    fontSize: 7.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.4,
  },
  fancyCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  fancyCountText: {
    fontSize: 10.5,
    fontWeight: Typography.weights.extraBold,
  },
  bannerCard: {
    marginHorizontal: Spacing.lg,
    marginTop: 12,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...Shadows.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
    marginRight: 8,
  },
  giftCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.extraBold,
  },
  openTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  openTagText: {
    fontSize: 8.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  stampsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stampDot: {
    flex: 1,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampNum: {
    fontSize: 9.5,
    fontWeight: Typography.weights.bold,
  },
  ninthBadge: {
    paddingHorizontal: 8,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ninthBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.3,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25, 21, 18, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: BorderRadius.xl,
    padding: 20,
    borderWidth: 1.5,
    ...Shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openPill: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  openPillText: {
    fontSize: 9,
    fontWeight: Typography.weights.extraBold,
    color: '#15803D',
    letterSpacing: 0.3,
  },
  closeBtn: {
    padding: 4,
  },
  modalTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.extraBold,
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: Typography.sizes.xs,
    lineHeight: 18,
    marginBottom: 14,
  },
  modalStampsWrap: {
    marginBottom: 14,
  },
  modalStampsLabel: {
    fontSize: 9.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.extraBold,
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: Typography.weights.semibold,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  modalCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
  },
  modalCtaText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
});
