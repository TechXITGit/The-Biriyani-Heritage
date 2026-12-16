import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useUserStore } from '@/store/userStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useOrderStore } from '@/store/orderStore';
import { useAppTheme } from '@/store/dietStore';
import { LoyaltyBanner } from '@/components/common/LoyaltyBanner';
import { PhoneOtpModal } from '@/components/common/PhoneOtpModal';
import { restaurantInfo } from '@/data/restaurantInfo';
import { Palette, Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { profile, notifications, markNotificationRead } = useUserStore();
  const { isAuthenticated, phone, accessToken, signOut } = useCustomerAuthStore();
  const { orders } = useOrderStore();
  const recentOrder = orders && orders.length > 0 ? orders[0] : null;
  const [otpModalVisible, setOtpModalVisible] = useState(false);

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.headerBg,
              borderBottomWidth: 1.5,
              borderBottomColor: theme.headerBorder,
            },
          ]}
        >
          <Text style={[styles.headerTitle, { color: theme.headerText }]}>
            Profile & Rewards
          </Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* User Card */}
          <View style={styles.userCard}>
            <View style={[styles.avatarWrap, { backgroundColor: theme.primary }]}>
              <Text style={[styles.avatarText, { color: theme.primaryText }]}>
                {(profile.name || 'G').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <View style={styles.userNameRow}>
                <Text style={styles.userName}>{profile.name || 'Guest Customer'}</Text>
                <View style={[styles.royalMemberTag, { backgroundColor: theme.charcoal }]}>
                  <MaterialCommunityIcons name="crown" size={11} color="#FFC928" />
                  <Text style={styles.royalMemberText}>
                    {isAuthenticated ? 'VERIFIED' : 'GUEST'}
                  </Text>
                </View>
              </View>
              <Text style={styles.userPhone}>{phone || profile.phone || 'Not signed in'}</Text>
              {profile.email ? <Text style={styles.userEmail}>{profile.email}</Text> : null}
              <TouchableOpacity
                onPress={() => {
                  if (isAuthenticated) {
                    void signOut();
                  } else {
                    setOtpModalVisible(true);
                  }
                }}
                style={{
                  marginTop: 8,
                  alignSelf: 'flex-start',
                  backgroundColor: isAuthenticated ? '#FEF2F2' : theme.primary,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <Text
                  style={{
                    color: isAuthenticated ? '#B91C1C' : theme.primaryText,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {isAuthenticated ? 'Sign Out' : 'Login / Register with OTP'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {notifications.length > 0 && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>NOTIFICATIONS ({notifications.filter((n) => !n.is_read).length} UNREAD)</Text>
              {notifications.slice(0, 3).map((n) => (
                <TouchableOpacity
                  key={n.id}
                  style={styles.menuItem}
                  onPress={() => void markNotificationRead(n.id, accessToken)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuItemTitle, !n.is_read && { color: theme.primary }]}>
                      {n.title}
                    </Text>
                    <Text style={styles.menuItemSub}>{n.body}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* 8+1 Free Order Loyalty Card */}
          <View style={{ marginHorizontal: -Spacing.lg, marginBottom: 4 }}>
            <LoyaltyBanner />
          </View>

          {/* Dedicated My Orders & Reorder Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>MY ORDERS & REORDER</Text>
              <TouchableOpacity onPress={() => router.push('/orders' as any)}>
                <Text style={[styles.viewAllText, { color: theme.primary }]}>
                  View All ({orders.length}) →
                </Text>
              </TouchableOpacity>
            </View>

            {recentOrder && (
              <View style={styles.recentOrderCard}>
                <View style={styles.orderTopRow}>
                  <View>
                    <Text style={styles.orderNumberText}>Order #{recentOrder.orderNumber}</Text>
                    <Text style={styles.orderDateText}>{recentOrder.date}</Text>
                  </View>
                  <View style={[styles.orderStatusBadge, { backgroundColor: Palette.primarySoft }]}>
                    <Text style={[styles.orderStatusText, { color: theme.primary }]}>
                      {recentOrder.currentStage}
                    </Text>
                  </View>
                </View>

                <View style={styles.orderItemsRow}>
                  <Ionicons name="restaurant-outline" size={14} color={Palette.text.secondary} />
                  <Text style={styles.orderItemsText} numberOfLines={1}>
                    {recentOrder.items.map((i) => `${i.dish.name} (x${i.quantity})`).join(', ')}
                  </Text>
                </View>

                <View style={styles.orderFooterRow}>
                  <Text style={styles.orderTotalText}>₹{recentOrder.totalAmount}</Text>
                  <View style={styles.orderActionsRow}>
                    {recentOrder.currentStage !== 'Delivered' ? (
                      <TouchableOpacity
                        style={[styles.trackBtn, { backgroundColor: theme.primary }]}
                        onPress={() => router.push(`/tracking/${recentOrder.id}` as any)}
                        activeOpacity={0.85}
                      >
                        <MaterialCommunityIcons name="moped" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.trackBtnText}>Track</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      style={[styles.reorderSmallBtn, { borderColor: theme.primary, backgroundColor: Palette.primarySoft }]}
                      onPress={() => router.push('/orders' as any)}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="repeat" size={13} color={theme.primary} style={{ marginRight: 4 }} />
                      <Text style={[styles.reorderSmallText, { color: theme.primary }]}>Reorder</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/orders' as any)}
            >
              <View style={styles.menuItemLeft}>
                <View style={styles.menuIconWrap}>
                  <Ionicons name="receipt-outline" size={18} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>Complete Order History</Text>
                  <Text style={styles.menuItemSub}>Past feasts, invoices & receipts</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D4C4B9" />
            </TouchableOpacity>
          </View>

          {/* Quick Account Links */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>ACCOUNT & PREFERENCES</Text>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/addresses' as any)}
            >
              <View style={styles.menuItemLeft}>
                <View style={styles.menuIconWrap}>
                  <Ionicons name="location-outline" size={18} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>Saved Addresses</Text>
                  <Text style={styles.menuItemSub}>Home, Office & favourite drop points</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D4C4B9" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/cart' as any)}
            >
              <View style={styles.menuItemLeft}>
                <View style={styles.menuIconWrap}>
                  <Ionicons name="bag-handle-outline" size={18} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>My Cart</Text>
                  <Text style={styles.menuItemSub}>Review selected items & checkout</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D4C4B9" />
            </TouchableOpacity>
          </View>

          {/* Restaurant & Heritage Info */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>THE BIRYANI HERITAGE</Text>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/about' as any)}
            >
              <View style={styles.menuItemLeft}>
                <View style={[styles.menuIconWrap, { backgroundColor: `${theme.primary}15` }]}>
                  <MaterialCommunityIcons
                    name="book-open-page-variant"
                    size={18}
                    color={theme.primary}
                  />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>Our Nawabi Heritage</Text>
                  <Text style={styles.menuItemSub}>The 200-year Dum Pukht culinary story</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D4C4B9" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/contact' as any)}
            >
              <View style={styles.menuItemLeft}>
                <View style={[styles.menuIconWrap, { backgroundColor: `${theme.primary}15` }]}>
                  <Ionicons name="call-outline" size={18} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>Contact & Catering</Text>
                  <Text style={styles.menuItemSub}>Address, phone & bulk event orders</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D4C4B9" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() =>
                handleOpenLink('https://clinquant-shortbread-e4c92f.netlify.app/')
              }
            >
              <View style={styles.menuItemLeft}>
                <View style={[styles.menuIconWrap, { backgroundColor: `${theme.primary}15` }]}>
                  <Ionicons name="globe-outline" size={18} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.menuItemTitle}>Official Website</Text>
                  <Text style={styles.menuItemSub}>clinquant-shortbread-e4c92f.netlify.app</Text>
                </View>
              </View>
              <Ionicons name="open-outline" size={16} color="#D4C4B9" />
            </TouchableOpacity>
          </View>

          {/* Verified Restaurant Hours & Location Banner */}
          <View style={styles.infoBanner}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={theme.primary} />
              <Text style={styles.infoText}>
                Operating Hours: {restaurantInfo.openingHours} (Open 7 Days)
              </Text>
            </View>
            <View style={[styles.infoRow, { marginTop: 8 }]}>
              <Ionicons name="location-outline" size={16} color={theme.primary} />
              <Text style={styles.infoText}>
                {restaurantInfo.address}, {restaurantInfo.city} - {restaurantInfo.pincode}
              </Text>
            </View>

            {/* Social Links */}
            <View style={styles.socialsRow}>
              <TouchableOpacity
                style={styles.socialBtn}
                onPress={() => handleOpenLink(restaurantInfo.socials.instagram)}
              >
                <Ionicons name="logo-instagram" size={16} color="#E1306C" />
                <Text style={styles.socialBtnText}>Instagram</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.socialBtn}
                onPress={() => handleOpenLink(restaurantInfo.socials.facebook)}
              >
                <Ionicons name="logo-facebook" size={16} color="#1877F2" />
                <Text style={styles.socialBtnText}>Facebook</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.socialBtn}
                onPress={() => handleOpenLink(`tel:${restaurantInfo.phone}`)}
              >
                <Ionicons name="call" size={16} color="#2E7D32" />
                <Text style={styles.socialBtnText}>Call</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* App Version Info */}
          <Text style={styles.versionText}>
            Biryani Heritage App v1.0.0 • Royal Food-Tech Edition
          </Text>

          <View style={{ height: 90 }} />
        </ScrollView>
        <PhoneOtpModal visible={otpModalVisible} onClose={() => setOtpModalVisible(false)} />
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
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 8 : 12,
    paddingBottom: 16,
    ...Shadows.md,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.warmCream,
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 110,
    gap: 14,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadows.sm,
  },
  avatarWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Shadows.sm,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  royalMemberTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.pill,
    gap: 3,
  },
  royalMemberText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: 0.5,
  },
  userPhone: {
    fontSize: 12,
    color: Palette.text.secondary,
    marginTop: 2,
  },
  userEmail: {
    fontSize: 11,
    color: Palette.text.secondary,
    marginTop: 1,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadows.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  viewAllText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
  },
  recentOrderCard: {
    backgroundColor: '#FFF8F5',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 8,
    marginTop: 4,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  orderNumberText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  orderDateText: {
    fontSize: 10.5,
    color: Palette.text.secondary,
    marginTop: 1,
  },
  orderStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  orderStatusText: {
    fontSize: 10,
    fontWeight: Typography.weights.extraBold,
  },
  orderItemsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  orderItemsText: {
    fontSize: 11,
    color: Palette.text.secondary,
    flex: 1,
  },
  orderFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.divider,
  },
  orderTotalText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  orderActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  reorderSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  reorderSmallText: {
    fontSize: 10.5,
    fontWeight: Typography.weights.bold,
  },
  trackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  trackBtnText: {
    fontSize: 10.5,
    fontWeight: Typography.weights.bold,
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: Typography.weights.extraBold,
    color: Palette.text.secondary,
    letterSpacing: 0.8,
    marginVertical: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Palette.divider,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItemTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  menuItemSub: {
    fontSize: 11,
    color: Palette.text.secondary,
    marginTop: 1,
  },
  infoBanner: {
    backgroundColor: Palette.primarySoft,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.primaryLight,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: Typography.sizes.xs,
    color: Palette.text.primary,
    flex: 1,
    lineHeight: 18,
  },
  socialsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  socialBtnText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  versionText: {
    fontSize: 11,
    color: Palette.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
