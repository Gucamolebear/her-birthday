import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { Colors, Radius, Shadow, Spacing } from '../../design/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  elevated?: boolean;
  padded?: boolean;
  bordered?: boolean;
}

export function Card({ children, style, onPress, elevated = false, padded = true, bordered = false }: CardProps) {
  const content = (
    <View style={[
      styles.card,
      padded && styles.padded,
      elevated && styles.elevated,
      bordered && styles.bordered,
      style,
    ]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    ...Shadow.md,
  },
  padded: {
    padding: Spacing.base,
  },
  elevated: {
    ...Shadow.lg,
  },
  bordered: {
    borderWidth: 1,
    borderColor: Colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
});
