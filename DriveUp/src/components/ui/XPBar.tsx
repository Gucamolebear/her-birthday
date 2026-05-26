import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';

interface XPBarProps {
  currentXP: number;
  requiredXP: number;
  level: number;
  badge?: string;
  showLabel?: boolean;
}

export function XPBar({ currentXP, requiredXP, level, badge = '⭐', showLabel = true }: XPBarProps) {
  const progress = useSharedValue(0);
  const pct = requiredXP > 0 ? Math.min(1, currentXP / requiredXP) : 1;

  useEffect(() => {
    progress.value = withSpring(pct, { damping: 15, stiffness: 80 });
  }, [pct]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.levelBadge}>
          <Text style={styles.badge}>{badge}</Text>
          <Text style={styles.level}>Lv. {level}</Text>
        </View>
        {showLabel && (
          <Text style={styles.xpLabel}>
            {currentXP.toLocaleString()} / {requiredXP.toLocaleString()} XP
          </Text>
        )}
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  badge: {
    fontSize: 18,
  },
  level: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.primary,
  },
  xpLabel: {
    fontSize: Typography.xs,
    color: Colors.gray500,
    fontWeight: '500',
  },
  track: {
    height: 8,
    backgroundColor: Colors.gray100,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.xpGold,
    borderRadius: Radius.full,
  },
});
