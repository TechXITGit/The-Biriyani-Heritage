import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useCustomerAuthStore } from '@/store/customerAuthStore';
import { useAppTheme } from '@/store/dietStore';
import { BorderRadius, Palette, Shadows, Spacing, Typography } from '@/constants/theme';

interface PhoneOtpModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialPhone?: string;
}

export const PhoneOtpModal: React.FC<PhoneOtpModalProps> = ({
  visible,
  onClose,
  onSuccess,
  initialPhone = '',
}) => {
  const theme = useAppTheme();
  const { requestOtp, verifyOtp, isLoading, error, clearError } = useCustomerAuthStore();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState(initialPhone.replace(/\D/g, '').slice(-10));
  const [otp, setOtp] = useState('');
  const [localError, setLocalError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (visible) {
      setStep('phone');
      setOtp('');
      setLocalError('');
      clearError();
      if (initialPhone) {
        setPhone(initialPhone.replace(/\D/g, '').slice(-10));
      }
    }
  }, [visible, initialPhone, clearError]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    const clean = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setLocalError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLocalError('');
    const ok = await requestOtp(clean);
    if (ok) {
      setStep('otp');
      setResendTimer(30);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length < 4 || cleanOtp.length > 6) {
      setLocalError('Enter the verification code sent to your phone.');
      return;
    }
    setLocalError('');
    const ok = await verifyOtp(phone.replace(/\D/g, ''), cleanOtp);
    if (ok) {
      onClose();
      if (onSuccess) onSuccess();
    }
  };

  const displayError = localError || error || '';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.strongBorder }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.headerRow}>
            <View style={[styles.iconWrap, { backgroundColor: theme.primarySoft }]}>
              <MaterialCommunityIcons
                name="shield-account-outline"
                size={22}
                color={theme.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {step === 'phone' ? 'Verify Mobile Number' : 'Enter Verification OTP'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {step === 'phone'
                  ? 'Sign in with Phone OTP for live orders, rewards & saved addresses'
                  : `Code sent to +91 ${phone}`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {step === 'phone' ? (
            <>
              <View style={styles.phoneRow}>
                <View style={styles.prefixBox}>
                  <Text style={styles.prefixText}>+91</Text>
                </View>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={(txt) => {
                    setPhone(txt.replace(/\D/g, '').slice(0, 10));
                    setLocalError('');
                  }}
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#9C938D"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
              {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}
              <TouchableOpacity
                style={[styles.ctaBtn, { backgroundColor: theme.primary }]}
                onPress={handleSendOtp}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <Text style={[styles.ctaText, { color: theme.primaryText }]}>
                  {isLoading ? 'Sending OTP...' : 'Send OTP'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput
                style={styles.otpInput}
                value={otp}
                onChangeText={(txt) => {
                  setOtp(txt.replace(/\D/g, '').slice(0, 6));
                  setLocalError('');
                }}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor="#9C938D"
                keyboardType="number-pad"
                maxLength={6}
              />
              {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}
              <TouchableOpacity
                style={[styles.ctaBtn, { backgroundColor: theme.primary }]}
                onPress={handleVerifyOtp}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <Text style={[styles.ctaText, { color: theme.primaryText }]}>
                  {isLoading ? 'Verifying...' : 'Verify & Continue'}
                </Text>
              </TouchableOpacity>
              <View style={styles.footerActions}>
                <TouchableOpacity onPress={() => setStep('phone')}>
                  <Text style={[styles.linkText, { color: theme.primary }]}>Change number</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={resendTimer > 0 || isLoading} onPress={handleSendOtp}>
                  <Text
                    style={[
                      styles.linkText,
                      { color: resendTimer > 0 ? '#9C938D' : theme.primary },
                    ]}
                  >
                    {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.65)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    padding: Spacing.lg,
    gap: 14,
    ...Shadows.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
  },
  subtitle: {
    fontSize: Typography.sizes.xs,
    marginTop: 2,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 4,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefixBox: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: '#FAF4EC',
    justifyContent: 'center',
  },
  prefixText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Palette.charcoal,
  },
  input: {
    flex: 1,
    height: 46,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    fontSize: Typography.sizes.base,
    color: Palette.charcoal,
    backgroundColor: '#FFFFFF',
  },
  otpInput: {
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    letterSpacing: 6,
    textAlign: 'center',
    color: Palette.charcoal,
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    fontSize: Typography.sizes.xs,
    color: '#B91C1C',
    fontWeight: Typography.weights.semibold,
  },
  ctaBtn: {
    height: 46,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  linkText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
});
