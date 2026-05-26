import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '../../src/components/ui/Button';
import { useAuthStore } from '../../src/stores/authStore';
import { Colors, Typography, Spacing, Radius } from '../../src/design/theme';

const { width } = Dimensions.get('window');

const STEPS = [
  {
    emoji: '🗺️',
    title: 'Track Every Drive',
    subtitle: 'Automatic GPS tracking logs your distance, time, and driving conditions. No manual input needed.',
    color: Colors.primary,
  },
  {
    emoji: '🏆',
    title: 'Earn XP & Level Up',
    subtitle: 'Every drive earns XP points. Unlock achievements and climb levels on your road to a license.',
    color: Colors.accent,
  },
  {
    emoji: '📚',
    title: 'Ace Your DMV Test',
    subtitle: 'Practice with state-specific questions, flashcards, and timed mock exams. Know the rules before the test.',
    color: Colors.success,
  },
  {
    emoji: '👨‍👩‍👧',
    title: 'Parent Visibility',
    subtitle: 'Parents approve sessions, track progress, and stay in the loop — building trust and safety.',
    color: Colors.night,
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(s => s + 1);
    } else {
      router.replace(user?.role === 'parent' ? '/(parent)' : '/(teen)');
    }
  };

  const step = STEPS[currentStep];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}>
      <LinearGradient
        colors={[step.color + '15', Colors.white]}
        style={StyleSheet.absoluteFill}
      />

      {/* Skip */}
      <TouchableOpacity
        onPress={() => router.replace(user?.role === 'parent' ? '/(parent)' : '/(teen)')}
        style={styles.skipBtn}
      >
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Content */}
      <Animated.View key={currentStep} entering={FadeInDown.springify()} style={styles.content}>
        <View style={[styles.emojiWrapper, { backgroundColor: step.color + '18' }]}>
          <Text style={styles.emoji}>{step.emoji}</Text>
        </View>
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.subtitle}>{step.subtitle}</Text>
      </Animated.View>

      {/* Dots */}
      <View style={styles.dots}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === currentStep && { ...styles.dotActive, backgroundColor: step.color },
            ]}
          />
        ))}
      </View>

      {/* CTA */}
      <Button
        label={currentStep < STEPS.length - 1 ? 'Next →' : "Let's Go! 🚗"}
        onPress={handleNext}
        fullWidth
        size="lg"
        style={[styles.cta, { backgroundColor: step.color }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing['2xl'],
    justifyContent: 'center',
    gap: Spacing['2xl'],
    backgroundColor: Colors.white,
  },
  skipBtn: { position: 'absolute', top: 60, right: Spacing['2xl'] },
  skipText: { color: Colors.gray400, fontWeight: '600', fontSize: Typography.base },
  content: { alignItems: 'center', gap: Spacing.lg },
  emojiWrapper: {
    width: 100,
    height: 100,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 52 },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.base,
    color: Colors.gray500,
    textAlign: 'center',
    lineHeight: Typography.base * 1.65,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray200,
  },
  dotActive: {
    width: 24,
    borderRadius: 4,
  },
  cta: {},
});
