import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';

interface StreakBadgeProps {
  days: number;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export function StreakBadge({ days, size = 'md', animated = true }: StreakBadgeProps) {
  const glow = useSharedValue(1);

  React.useEffect(() => {
    if (animated && days > 0) {
      glow.value = withRepeat(
        withTiming(1.15, { duration: 1200, easing: Easing.inOut(Easing.sine) }),
        -1,
        true,
      );
    }
  }, [days, animated]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glow.value }],
  }));

  if (days === 0) return null;

  const isHot = days >= 7;

  return (
    <Animated.View style={[styles.container, styles[size], isHot && styles.hot, animated && animatedStyle]}>
      <Text style={styles[`${size}Emoji`]}>{isHot ? '🔥' : '⚡'}</Text>
      <Text style={[styles.text, styles[`${size}Text`]]}>
        {days}
        <Text style={styles.suffix}> day{days !== 1 ? 's' : ''}</Text>
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.full,
    gap: Spacing.xs,
  },
  hot: {
    backgroundColor: '#FFF3E0',
  },
  sm: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  md: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  lg: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  text: {
    fontWeight: '700',
    color: Colors.accent,
  },
  suffix: {
    fontWeight: '500',
    color: Colors.gray500,
  },
  smEmoji: { fontSize: 12 },
  mdEmoji: { fontSize: 16 },
  lgEmoji: { fontSize: 20 },
  smText: { fontSize: Typography.sm },
  mdText: { fontSize: Typography.base },
  lgText: { fontSize: Typography.md },
});
