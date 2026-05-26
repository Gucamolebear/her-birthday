import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuthStore } from '../../stores/authStore';
import { STRIPE_PRODUCTS, useSubscription } from '../../services/stripe';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';

const FREE_FEATURES = [
  'Manual drive logging',
  'Basic DMV prep (50 questions)',
  'Basic progress tracking',
  'Parent dashboard',
  'Achievement badges',
];

const PREMIUM_FEATURES = [
  'Automatic GPS drive tracking',
  'AI driving coach insights',
  'Full DMV question bank (500+)',
  'Advanced analytics & trends',
  'Unlimited mock exams',
  'Priority parent notifications',
  'Skill tree progression',
  'Weekly goal bonuses',
];

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, teenProfile } = useAuthStore();
  const { subscribe } = useSubscription();

  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('annual');
  const [loading, setLoading] = useState(false);

  const isPremium = teenProfile?.subscriptionTier === 'premium';

  const handleSubscribe = async () => {
    if (!user) return;
    const plan = selectedPlan === 'monthly'
      ? STRIPE_PRODUCTS.premium_monthly
      : STRIPE_PRODUCTS.premium_annual;

    setLoading(true);
    try {
      await subscribe(user.id, plan.priceId);
      Alert.alert('Welcome to Premium! 🎉', 'Your subscription is now active. Enjoy all features!', [
        { text: 'Start Exploring', onPress: () => router.back() },
      ]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Subscription failed';
      Alert.alert('Payment failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary, '#7C3AED']}
        style={styles.hero}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.heroEmoji}>⭐</Text>
        <Text style={styles.heroTitle}>DriveUp Premium</Text>
        <Text style={styles.heroSubtitle}>
          Unlock auto-tracking, AI coaching, and the full DMV prep experience.
        </Text>
      </LinearGradient>

      <View style={styles.body}>
        {/* Plan selector */}
        {!isPremium && (
          <Animated.View entering={FadeInDown.delay(80).springify()}>
            <View style={styles.planRow}>
              <TouchableOpacity
                onPress={() => setSelectedPlan('monthly')}
                style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardActive]}
              >
                <Text style={styles.planInterval}>Monthly</Text>
                <Text style={[styles.planPrice, selectedPlan === 'monthly' && styles.planPriceActive]}>
                  ${STRIPE_PRODUCTS.premium_monthly.price}
                </Text>
                <Text style={styles.planUnit}>/mo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedPlan('annual')}
                style={[styles.planCard, selectedPlan === 'annual' && styles.planCardActive]}
              >
                <View style={styles.saveBadge}>
                  <Text style={styles.saveText}>Save 33%</Text>
                </View>
                <Text style={styles.planInterval}>Annual</Text>
                <Text style={[styles.planPrice, selectedPlan === 'annual' && styles.planPriceActive]}>
                  ${(STRIPE_PRODUCTS.premium_annual.price / 12).toFixed(2)}
                </Text>
                <Text style={styles.planUnit}>/mo</Text>
                <Text style={styles.planBilled}>${STRIPE_PRODUCTS.premium_annual.price}/yr</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* Features comparison */}
        <Animated.View entering={FadeInDown.delay(160).springify()}>
          <Card style={styles.featuresCard}>
            <View style={styles.featureHeader}>
              <Text style={styles.featureColumnTitle}>Free</Text>
              <Text style={[styles.featureColumnTitle, { color: Colors.primary }]}>Premium ⭐</Text>
            </View>

            {FREE_FEATURES.map((f, i) => (
              <FeatureRow key={i} feature={f} free premium />
            ))}
            {PREMIUM_FEATURES.map((f, i) => (
              <FeatureRow key={i} feature={f} free={false} premium />
            ))}
          </Card>
        </Animated.View>

        {/* CTA */}
        {!isPremium ? (
          <Animated.View entering={FadeInDown.delay(240).springify()} style={styles.cta}>
            <Button
              label={loading ? 'Processing...' : `Start Premium — ${selectedPlan === 'annual' ? '$79.99/yr' : '$9.99/mo'}`}
              onPress={handleSubscribe}
              loading={loading}
              fullWidth
              size="lg"
            />
            <Text style={styles.cancelNote}>Cancel anytime. No commitment.</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.delay(240).springify()}>
            <Card style={styles.activeCard}>
              <Text style={styles.activeEmoji}>✅</Text>
              <Text style={styles.activeTitle}>You're on Premium!</Text>
              <Text style={styles.activeText}>Enjoy all DriveUp features with no limits.</Text>
            </Card>
          </Animated.View>
        )}
      </View>
    </ScrollView>
  );
}

function FeatureRow({ feature, free, premium }: { feature: string; free: boolean; premium: boolean }) {
  return (
    <View style={frStyles.row}>
      <Text style={frStyles.feature}>{feature}</Text>
      <View style={frStyles.checks}>
        <Text style={frStyles.check}>{free ? '✓' : '—'}</Text>
        <Text style={[frStyles.check, frStyles.premiumCheck]}>{premium ? '✓' : '—'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { gap: 0 },
  hero: {
    padding: Spacing['2xl'],
    paddingTop: Spacing['4xl'],
    paddingBottom: Spacing['3xl'],
    alignItems: 'center',
    gap: Spacing.md,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 20,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: Colors.white, fontWeight: '700', fontSize: 14 },
  heroEmoji: { fontSize: 48 },
  heroTitle: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.white, letterSpacing: -0.5 },
  heroSubtitle: {
    fontSize: Typography.base,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: Typography.base * 1.6,
  },
  body: { padding: Spacing.base, gap: Spacing.base },
  planRow: { flexDirection: 'row', gap: Spacing.md },
  planCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 2,
    borderColor: Colors.border,
    gap: 2,
    position: 'relative',
  },
  planCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  saveBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  saveText: { fontSize: Typography.xs, color: Colors.white, fontWeight: '700' },
  planInterval: { fontSize: Typography.sm, color: Colors.gray600, fontWeight: '600' },
  planPrice: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900 },
  planPriceActive: { color: Colors.primary },
  planUnit: { fontSize: Typography.sm, color: Colors.gray500 },
  planBilled: { fontSize: Typography.xs, color: Colors.gray400 },
  featuresCard: { gap: Spacing.sm },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing['2xl'],
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  featureColumnTitle: { fontSize: Typography.sm, fontWeight: '700', color: Colors.gray500, width: 60, textAlign: 'center' },
  cta: { gap: Spacing.sm },
  cancelNote: { textAlign: 'center', fontSize: Typography.xs, color: Colors.gray400 },
  activeCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing['2xl'] },
  activeEmoji: { fontSize: 40 },
  activeTitle: { fontSize: Typography.lg, fontWeight: '700', color: Colors.success },
  activeText: { fontSize: Typography.sm, color: Colors.gray500 },
});

const frStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  feature: { flex: 1, fontSize: Typography.sm, color: Colors.gray700 },
  checks: { flexDirection: 'row', gap: Spacing['2xl'] },
  check: { width: 60, textAlign: 'center', fontSize: Typography.sm, color: Colors.gray300, fontWeight: '600' },
  premiumCheck: { color: Colors.success },
});
