import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Button';
import { Colors, Typography, Spacing } from '../../design/theme';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[Colors.night, Colors.primaryDark, Colors.primary]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circleTopRight]} />
      <View style={[styles.circle, styles.circleBottomLeft]} />

      <View style={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 }]}>
        {/* Hero section */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.hero}>
          <View style={styles.iconWrapper}>
            <Text style={styles.heroIcon}>🚗</Text>
          </View>
          <Text style={styles.appName}>DriveUp</Text>
          <Text style={styles.tagline}>
            Level up your{'\n'}driving skills
          </Text>
          <Text style={styles.description}>
            Track practice hours, prep for your DMV test, and earn achievements on your journey to a license.
          </Text>
        </Animated.View>

        {/* Feature pills */}
        <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.pills}>
          {['🎮 Gamified', '🤖 AI Coach', '👨‍👩‍👧 Parent Dashboard'].map((pill) => (
            <View key={pill} style={styles.pill}>
              <Text style={styles.pillText}>{pill}</Text>
            </View>
          ))}
        </Animated.View>

        {/* CTA Buttons */}
        <Animated.View entering={FadeInUp.delay(400).springify()} style={styles.cta}>
          <Button
            label="Get Started"
            onPress={() => router.push('/(auth)/signup')}
            size="lg"
            fullWidth
            style={styles.primaryBtn}
            textStyle={{ color: Colors.primary, fontWeight: '700' }}
            variant="secondary"
          />
          <Button
            label="I already have an account"
            onPress={() => router.push('/(auth)/login')}
            variant="ghost"
            size="md"
            fullWidth
            textStyle={{ color: 'rgba(255,255,255,0.85)' }}
          />
        </Animated.View>

        <Animated.Text
          entering={FadeInUp.delay(600)}
          style={styles.terms}
        >
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.night,
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  circleTopRight: {
    width: 300,
    height: 300,
    top: -80,
    right: -80,
  },
  circleBottomLeft: {
    width: 200,
    height: 200,
    bottom: 150,
    left: -60,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing['2xl'],
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  heroIcon: {
    fontSize: 44,
  },
  appName: {
    fontSize: Typography['3xl'],
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: Typography['2xl'],
    fontWeight: '700',
    color: Colors.white,
    textAlign: 'center',
    lineHeight: Typography['2xl'] * 1.2,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: Typography.base,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: Typography.base * 1.6,
    marginTop: Spacing.sm,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  pillText: {
    color: Colors.white,
    fontSize: Typography.sm,
    fontWeight: '500',
  },
  cta: {
    gap: Spacing.md,
  },
  primaryBtn: {
    backgroundColor: Colors.white,
  },
  terms: {
    textAlign: 'center',
    fontSize: Typography.xs,
    color: 'rgba(255,255,255,0.4)',
    lineHeight: Typography.xs * 1.5,
  },
});
