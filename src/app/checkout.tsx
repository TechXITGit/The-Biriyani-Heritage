import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useCartStore, useBrandCart } from '@/store/cartStore';
import { useBrandStore } from '@/store/brandStore';
import { useCatalogStore } from '@/store/catalogStore';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useLoyaltyProgress } from '@/store/loyaltyStore';
import { useUserStore } from '@/store/userStore';
import { useOrderStore } from '@/store/orderStore';
import { useAppTheme } from '@/store/dietStore';
import { storefrontApi } from '@/services/backendApi';
import { PhoneOtpModal } from '@/components/common/PhoneOtpModal';
import { BRAND_META } from '@/constants/brandThemes';
import { BorderRadius, Colors, Palette, Shadows, Spacing, Typography } from '@/constants/theme';

interface WebRazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface WebRazorpayInstance {
  open: () => void;
  on: (event: string, cb: () => void) => void;
}

function loadWebRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const activeBrand = useBrandStore((s) => s.activeBrand);
  const brandMeta = BRAND_META[activeBrand];
  const loyalty = useLoyaltyProgress();
  const activeOutlet = useCatalogStore((s) => s.getActiveOutlet(activeBrand));
  const paymentConfig = useCatalogStore((s) => s.brands[activeBrand]?.payment);
  const hydrateBrand = useCatalogStore((s) => s.hydrateBrand);

  const {
    items,
    appliedCoupon,
    itemTotal,
    deliveryCharge,
    taxes,
    couponDiscount,
    grandTotal,
    deliveryInstruction,
    isQuoting,
  } = useBrandCart();
  const clearCart = useCartStore((s) => s.clearCart);
  const refreshQuote = useCartStore((s) => s.refreshQuote);

  const { profile, addresses, selectedAddressId, selectAddress } = useUserStore();
  const { upsertBackendOrder } = useOrderStore();
  const { isAuthenticated, accessToken, phone: authPhone } = useCustomerAuthStore();

  const initialName = profile.name && profile.name !== 'Guest Customer' ? profile.name : '';
  const initialPhoneDigits = (authPhone || profile.phone || '').replace(/\D/g, '').slice(-10);

  const [customerName, setCustomerName] = useState(initialName);
  const [customerPhone, setCustomerPhone] = useState(initialPhoneDigits);
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash on Delivery' | 'UPI / Online' | 'Credit/Debit Card'
  >('UPI / Online');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otpModalVisible, setOtpModalVisible] = useState(false);

  const idempotencyKeyRef = useRef<string>(
    `rn_${activeBrand}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  const selectedAddr =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const isFreeOrder = loyalty.isNinthOrderFree && items.length > 0;
  const finalPayable = isFreeOrder ? 0 : grandTotal;

  useEffect(() => {
    void hydrateBrand(activeBrand);
  }, [activeBrand, hydrateBrand]);

  useEffect(() => {
    if (!customerName && profile.name && profile.name !== 'Guest Customer') {
      setCustomerName(profile.name);
    }
    if (!customerPhone && (authPhone || profile.phone)) {
      setCustomerPhone((authPhone || profile.phone || '').replace(/\D/g, '').slice(-10));
    }
  }, [profile.name, profile.phone, authPhone, customerName, customerPhone]);

  useEffect(() => {
    if (items.length > 0 && activeOutlet?.id) {
      void refreshQuote({
        brandId: activeBrand,
        outletId: activeOutlet.id,
        applyLoyaltyReward: isFreeOrder,
        accessToken,
      });
    }
  }, [activeBrand, activeOutlet?.id, items, appliedCoupon, isFreeOrder, accessToken, refreshQuote]);

  useEffect(() => {
    idempotencyKeyRef.current = `rn_${activeBrand}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }, [activeBrand, items, appliedCoupon, selectedAddressId, paymentMethod]);

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      setErrorMsg('Your cart is empty');
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg('Please enter customer name');
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!selectedAddr) {
      setErrorMsg('Please select a delivery address');
      return;
    }
    if (!storefrontApi.isCentralConfigured()) {
      setErrorMsg(
        'Central backend URL is not configured (set EXPO_PUBLIC_BACKEND_URL in .env before placing orders).'
      );
      return;
    }
    if (!activeOutlet?.id) {
      setErrorMsg('Loading active kitchen outlet. Please try again in a moment.');
      void hydrateBrand(activeBrand, true);
      return;
    }
    if (!isAuthenticated || !accessToken) {
      setErrorMsg('');
      setOtpModalVisible(true);
      return;
    }

    setErrorMsg('');
    setIsPlacingOrder(true);

    try {
      const apiMethod: 'razorpay' | 'cod' =
        paymentMethod === 'Cash on Delivery' && !isFreeOrder ? 'cod' : 'razorpay';

      const created = await storefrontApi.placeVerifiedOrder(
        {
          brandSlug: activeBrand,
          outletId: activeOutlet.id,
          idempotencyKey: idempotencyKeyRef.current,
          paymentMethod: apiMethod,
          customerName: customerName.trim(),
          customerPhone: cleanPhone,
          customerEmail: profile.email || undefined,
          deliveryAddress: selectedAddr,
          deliveryInstruction,
          couponCode: appliedCoupon,
          applyLoyaltyReward: isFreeOrder,
          items,
        },
        accessToken
      );

      const syncAndComplete = async (verifiedRow = created.order) => {
        const savedOrder = upsertBackendOrder(verifiedRow, activeBrand, selectedAddr, items);
        void useUserStore.getState().hydrateFromBackend(accessToken);
        clearCart(activeBrand);
        idempotencyKeyRef.current = `rn_${activeBrand}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        setIsPlacingOrder(false);
        router.replace({
          pathname: '/tracking/[orderId]',
          params: { orderId: savedOrder.orderNumber },
        } as any);
      };

      // COD or 9th Free Reward (server confirmed 0-rupee order) completes immediately
      if (apiMethod === 'cod' || created.order.payment_status === 'paid' || isFreeOrder) {
        await syncAndComplete(created.order);
        return;
      }

      if (!created.razorpay?.orderId) {
        throw new Error('Payment gateway order was not initialized by server.');
      }

      // Online payment: NEVER mark paid without backend signature verification
      if (Platform.OS === 'web') {
        const loaded = await loadWebRazorpayScript();
        const RazorpayCtor = (
          window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => WebRazorpayInstance }
        ).Razorpay;
        if (!loaded || !RazorpayCtor) {
          throw new Error('Unable to load Razorpay Checkout SDK on web.');
        }

        const rzp = new RazorpayCtor({
          key: created.razorpay.keyId || paymentConfig?.publicKeyId || '',
          amount: created.razorpay.amountPaise,
          currency: created.razorpay.currency || 'INR',
          name: brandMeta.name,
          description: `Order ${created.order.order_number}`,
          order_id: created.razorpay.orderId,
          prefill: {
            name: customerName.trim(),
            contact: cleanPhone,
          },
          theme: { color: theme.primary },
          handler: async (resp: WebRazorpayResponse) => {
            try {
              const verified = await storefrontApi.verifyRazorpayPayment(
                {
                  orderId: created.order.id,
                  razorpay_order_id: resp.razorpay_order_id,
                  razorpay_payment_id: resp.razorpay_payment_id,
                  razorpay_signature: resp.razorpay_signature,
                },
                accessToken
              );
              await syncAndComplete(verified.order ?? created.order);
            } catch (verifyErr) {
              setIsPlacingOrder(false);
              setErrorMsg(
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Payment verification failed on server. Please retry.'
              );
            }
          },
          modal: {
            ondismiss: () => {
              setIsPlacingOrder(false);
              setErrorMsg('Payment was cancelled. Tap Place Order to retry or choose Cash on Delivery.');
            },
          },
        });

        rzp.on('payment.failed', () => {
          setIsPlacingOrder(false);
          setErrorMsg('Payment failed. Please retry or switch to Cash on Delivery.');
        });

        rzp.open();
        return;
      }

      // Native Android / iOS: launch secure backend Razorpay checkout session via expo-web-browser
      const redirectUri = Linking.createURL('checkout-callback');
      const checkoutUrl = storefrontApi.buildMobileCheckoutUrl({
        keyId: created.razorpay.keyId || paymentConfig?.publicKeyId || null,
        orderId: created.razorpay.orderId,
        amountPaise: created.razorpay.amountPaise,
        currency: created.razorpay.currency || 'INR',
        orderNumber: created.order.order_number,
        brandName: brandMeta.name,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        redirectUri,
      });

      const browserRes = await WebBrowser.openAuthSessionAsync(checkoutUrl, redirectUri);
      if (browserRes.type !== 'success' || !browserRes.url) {
        setIsPlacingOrder(false);
        setErrorMsg('Payment was cancelled or interrupted. Tap Place Order to retry.');
        return;
      }

      const parsedUrl = Linking.parse(browserRes.url);
      const qp = parsedUrl.queryParams ?? {};
      if (qp.status !== 'success') {
        setIsPlacingOrder(false);
        setErrorMsg(
          typeof qp.reason === 'string' && qp.reason
            ? `Payment failed: ${qp.reason}`
            : 'Payment was not completed. Please retry.'
        );
        return;
      }

      const verified = await storefrontApi.verifyRazorpayPayment(
        {
          orderId: created.order.id,
          razorpay_order_id: String(qp.razorpay_order_id || ''),
          razorpay_payment_id: String(qp.razorpay_payment_id || ''),
          razorpay_signature: String(qp.razorpay_signature || ''),
        },
        accessToken
      );
      await syncAndComplete(verified.order ?? created.order);
    } catch (err) {
      setIsPlacingOrder(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to place verified order. Please try again.'
      );
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right', 'bottom']}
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
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={theme.headerText} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.headerText }]}>
            {brandMeta.shortName} Checkout
          </Text>
          <View style={{ width: 22 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Customer Contact Details */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons
                name="account-check-outline"
                size={18}
                color={theme.primary}
              />
              <Text style={styles.cardTitle}>CUSTOMER DETAILS</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Enter your name"
                placeholderTextColor="#9C938D"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Mobile Number (for delivery updates)</Text>
              <View style={styles.phoneInputRow}>
                <View style={styles.countryCodeBadge}>
                  <Text style={styles.countryCodeText}>+91</Text>
                </View>
                <TextInput
                  style={[styles.input, styles.phoneInput]}
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  placeholder="10-digit number"
                  placeholderTextColor="#9C938D"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
            </View>
          </View>

          {/* Delivery Address */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="location-outline" size={18} color={theme.primary} />
              <Text style={styles.cardTitle}>DELIVERY ADDRESS</Text>
            </View>

            {addresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId;
              return (
                <TouchableOpacity
                  key={addr.id}
                  style={[
                    styles.addressOption,
                    isSelected && [
                      styles.addressOptionSelected,
                      { borderColor: theme.primary },
                    ],
                  ]}
                  onPress={() => selectAddress(addr.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.radio}>
                    {isSelected && (
                      <View
                        style={[
                          styles.radioInner,
                          { backgroundColor: theme.primary },
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.addressInfo}>
                    <View style={styles.labelRow}>
                      <Text style={styles.addressLabel}>{addr.label}</Text>
                      {addr.landmark ? (
                        <Text style={styles.landmarkText}>• {addr.landmark}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.addressText} numberOfLines={2}>
                      {addr.addressLine}, {addr.area}, {addr.city} - {addr.pincode}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.addAddressBtn}
              onPress={() => router.push('/addresses' as any)}
            >
              <Ionicons name="add-circle-outline" size={18} color={theme.primary} />
              <Text style={[styles.addAddressText, { color: theme.primary }]}>
                Add or Manage Addresses
              </Text>
            </TouchableOpacity>
          </View>

          {/* Payment Method Selector */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons
                name="credit-card-outline"
                size={18}
                color={theme.primary}
              />
              <Text style={styles.cardTitle}>PAYMENT METHOD</Text>
            </View>

            {/* UPI Option */}
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'UPI / Online' && [
                  styles.paymentOptionSelected,
                  { borderColor: theme.primary },
                ],
              ]}
              onPress={() => setPaymentMethod('UPI / Online')}
              activeOpacity={0.8}
            >
              <View style={styles.radio}>
                {paymentMethod === 'UPI / Online' && (
                  <View
                    style={[
                      styles.radioInner,
                      { backgroundColor: theme.primary },
                    ]}
                  />
                )}
              </View>
              <View style={styles.paymentInfo}>
                <View style={styles.paymentTitleRow}>
                  <Text style={styles.paymentTitle}>UPI (GPay / PhonePe / Paytm)</Text>
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>INSTANT</Text>
                  </View>
                </View>
                <Text style={styles.paymentSubtitle}>
                  Pay via any UPI app or Net Banking
                </Text>
              </View>
              <MaterialCommunityIcons
                name="integrated-circuit-chip"
                size={22}
                color={theme.accentGold}
              />
            </TouchableOpacity>

            {/* Cash on Delivery */}
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'Cash on Delivery' && [
                  styles.paymentOptionSelected,
                  { borderColor: theme.primary },
                ],
              ]}
              onPress={() => setPaymentMethod('Cash on Delivery')}
              activeOpacity={0.8}
            >
              <View style={styles.radio}>
                {paymentMethod === 'Cash on Delivery' && (
                  <View
                    style={[
                      styles.radioInner,
                      { backgroundColor: theme.primary },
                    ]}
                  />
                )}
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentTitle}>Cash on Delivery</Text>
                <Text style={styles.paymentSubtitle}>
                  Pay cash or UPI to delivery valet at doorstep
                </Text>
              </View>
              <MaterialCommunityIcons
                name="cash-multiple"
                size={22}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            {/* Credit / Debit Card */}
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'Credit/Debit Card' && [
                  styles.paymentOptionSelected,
                  { borderColor: theme.primary },
                ],
              ]}
              onPress={() => setPaymentMethod('Credit/Debit Card')}
              activeOpacity={0.8}
            >
              <View style={styles.radio}>
                {paymentMethod === 'Credit/Debit Card' && (
                  <View
                    style={[
                      styles.radioInner,
                      { backgroundColor: theme.primary },
                    ]}
                  />
                )}
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentTitle}>Credit / Debit Card</Text>
                <Text style={styles.paymentSubtitle}>Visa, Mastercard, RuPay cards</Text>
              </View>
              <MaterialCommunityIcons
                name="credit-card"
                size={22}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          {/* Order Summary & Final Bill */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={18}
                color={theme.primary}
              />
              <Text style={styles.cardTitle}>ORDER SUMMARY</Text>
            </View>

            {items.map((item) => (
              <View key={item.id} style={styles.summaryItemRow}>
                <Text style={styles.summaryItemName} numberOfLines={1}>
                  {item.quantity}x {item.dish.name} ({item.portion})
                </Text>
                <Text style={styles.summaryItemPrice}>
                  ₹{item.unitPrice * item.quantity}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Item Subtotal</Text>
              <Text style={styles.billValue}>₹{itemTotal}</Text>
            </View>

            {couponDiscount > 0 && (
              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: '#2E7D32' }]}>
                  Coupon Savings
                </Text>
                <Text style={[styles.billValue, { color: '#2E7D32' }]}>
                  -₹{couponDiscount}
                </Text>
              </View>
            )}

            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Delivery Fee</Text>
              <Text style={styles.billValue}>
                {deliveryCharge === 0 || isFreeOrder ? 'FREE' : `₹${deliveryCharge}`}
              </Text>
            </View>

            <View style={styles.billRow}>
              <Text style={styles.billLabel}>GST (5%)</Text>
              <Text style={styles.billValue}>{isFreeOrder ? '₹0' : `₹${taxes}`}</Text>
            </View>

            {isFreeOrder && (
              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: '#15803D', fontWeight: '700' }]}>
                  🎉 9th Order FREE Loyalty Reward
                </Text>
                <Text style={[styles.billValue, { color: '#15803D', fontWeight: '700' }]}>
                  -₹{grandTotal}
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text
                style={[
                  styles.totalAmount,
                  { color: isFreeOrder ? '#15803D' : theme.textPrimary },
                ]}
              >
                ₹{finalPayable}
              </Text>
            </View>
          </View>

          {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Bottom Place Order CTA */}
        <View style={styles.bottomBar}>
          <View>
            <Text style={styles.bottomPayLabel}>
              {isFreeOrder ? '9TH ORDER FREE' : 'AMOUNT PAYABLE'}
            </Text>
            <Text
              style={[
                styles.bottomPayAmount,
                { color: isFreeOrder ? '#15803D' : theme.textPrimary },
              ]}
            >
              ₹{finalPayable}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.placeOrderBtn,
              { backgroundColor: isFreeOrder ? '#16A34A' : theme.primary },
              (isPlacingOrder || isQuoting) && styles.placeOrderBtnDisabled,
            ]}
            onPress={() => void handlePlaceOrder()}
            disabled={isPlacingOrder || isQuoting}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.placeOrderText,
                { color: isFreeOrder ? '#FFFFFF' : theme.primaryText },
              ]}
            >
              {isPlacingOrder
                ? 'Confirming Order...'
                : !isAuthenticated
                ? 'Verify OTP & Place Order'
                : isFreeOrder
                ? 'Place FREE 9th Order'
                : `Place ${brandMeta.shortName} Order`}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color={isFreeOrder ? '#FFFFFF' : theme.primaryText}
            />
          </TouchableOpacity>
        </View>
        <PhoneOtpModal
          visible={otpModalVisible}
          initialPhone={customerPhone}
          onClose={() => setOtpModalVisible(false)}
          onSuccess={() => {
            void handlePlaceOrder();
          }}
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
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 8 : 12,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.md,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.warmCream,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadows.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: Typography.weights.extraBold,
    color: Palette.text.secondary,
    letterSpacing: 0.8,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: Typography.sizes.xs,
    color: Palette.text.secondary,
    fontWeight: Typography.weights.semibold,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFF8F5',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Typography.sizes.sm,
    color: Palette.text.primary,
    borderWidth: 1,
    borderColor: Palette.border,
    outlineStyle: 'none' as any,
  },
  phoneInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countryCodeBadge: {
    backgroundColor: '#FFF8F5',
    borderRadius: 14,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  countryCodeText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  phoneInput: {
    flex: 1,
  },
  addressOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Palette.border,
    marginBottom: 10,
  },
  addressOptionSelected: {
    backgroundColor: '#FFF8F5',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Palette.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  addressInfo: {
    flex: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  landmarkText: {
    fontSize: 11,
    color: Palette.text.secondary,
  },
  addressText: {
    fontSize: Typography.sizes.xs,
    color: Palette.text.secondary,
    marginTop: 2,
  },
  addAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: 4,
  },
  addAddressText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Palette.border,
    marginBottom: 10,
  },
  paymentOptionSelected: {
    backgroundColor: '#FFF8F5',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  recommendedBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.pill,
  },
  recommendedText: {
    fontSize: 8.5,
    fontWeight: Typography.weights.extraBold,
    color: '#1B5E20',
  },
  paymentSubtitle: {
    fontSize: 11,
    color: Palette.text.secondary,
    marginTop: 2,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  summaryItemName: {
    fontSize: Typography.sizes.xs,
    color: Palette.text.primary,
    flex: 1,
    marginRight: 8,
  },
  summaryItemPrice: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.divider,
    marginVertical: 10,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  billLabel: {
    fontSize: Typography.sizes.xs,
    color: Palette.text.secondary,
  },
  billValue: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Palette.text.primary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Palette.text.primary,
  },
  totalAmount: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
  },
  errorBanner: {
    backgroundColor: '#FFEBEE',
    color: Colors.nonVegRed,
    padding: 10,
    borderRadius: 14,
    fontSize: Typography.sizes.xs,
    textAlign: 'center',
    fontWeight: Typography.weights.semibold,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.lg,
  },
  bottomPayLabel: {
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    color: Palette.text.secondary,
    letterSpacing: 0.5,
  },
  bottomPayAmount: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
  },
  placeOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    ...Shadows.md,
  },
  placeOrderBtnDisabled: {
    opacity: 0.7,
  },
  placeOrderText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
});
