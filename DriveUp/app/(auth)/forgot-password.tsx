import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useAuthStore } from '../../src/stores/authStore';
import { Colors, Typography, Spacing } from '../../src/design/theme';

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { resetPassword } = useAuthStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email.includes('@')) {
      Alert.alert('Invalid email', 'Enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim().toLowerCase());
      setSent(true);
    } catch {
      Alert.alert('Error', 'Could not send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>

      {sent ? (
        <View style={styles.successContent}>
          <Text style={styles.successEmoji}>📧</Text>
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            We sent password reset instructions to {email}
          </Text>
          <Button label="Back to Login" onPress={() => router.replace('/(auth)/login')} fullWidth size="lg" style={styles.topMargin} />
        </View>
      ) : (
        <View style={styles.content}>
          <Text style={styles.title}>Forgot password?</Text>
          <Text style={styles.subtitle}>
            Enter your email and we'll send you a reset link.
          </Text>
          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            containerStyle={styles.topMargin}
          />
          <Button label="Send Reset Link" onPress={handleReset} loading={loading} fullWidth size="lg" style={styles.topMargin} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white, paddingHorizontal: Spacing['2xl'] },
  back: { marginBottom: Spacing.xl },
  backIcon: { fontSize: 24, color: Colors.gray700 },
  content: { flex: 1, gap: Spacing.md },
  successContent: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.base },
  successEmoji: { fontSize: 56 },
  title: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -1 },
  subtitle: { fontSize: Typography.base, color: Colors.gray500, lineHeight: Typography.base * 1.6 },
  topMargin: { marginTop: Spacing.md },
});
