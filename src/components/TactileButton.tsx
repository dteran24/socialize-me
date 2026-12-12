import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { colors, layout, radius, spacing, typography } from '@/theme/tokens';
import { triggerLightHaptic } from '@/utils/haptics';

export type TactileButtonVariant =
  | 'emerald'
  | 'amber'
  | 'teal'
  | 'lavender'
  | 'gold'
  | 'outline'
  | 'ghost';

export type TactileButtonSize = 'sm' | 'md' | 'lg';

export interface TactileButtonProps {
  label: string;
  onPress: () => void;
  variant?: TactileButtonVariant;
  size?: TactileButtonSize;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const VARIANT_STYLES: Record<
  TactileButtonVariant,
  { bg: string; lip: string; text: string; border?: string }
> = {
  emerald: {
    bg: colors.emerald,
    lip: colors.emeraldLip,
    text: colors.textInverse,
  },
  amber: {
    bg: colors.amber,
    lip: colors.amberLip,
    text: colors.textInverse,
  },
  teal: {
    bg: colors.tealBlue,
    lip: colors.tealBlueLip,
    text: colors.textInverse,
  },
  lavender: {
    bg: colors.lavender,
    lip: colors.lavenderLip,
    text: colors.textInverse,
  },
  gold: {
    bg: colors.gold,
    lip: colors.goldLip,
    text: colors.textPrimary,
  },
  outline: {
    bg: colors.card,
    lip: colors.borderStrong,
    text: colors.textPrimary,
    border: colors.border,
  },
  ghost: {
    bg: 'transparent',
    lip: 'transparent',
    text: colors.textSecondary,
  },
};

const SIZE_PADDING: Record<
  TactileButtonSize,
  { paddingVertical: number; paddingHorizontal: number; fontSize: number }
> = {
  sm: { paddingVertical: 10, paddingHorizontal: 14, fontSize: 14 },
  md: { paddingVertical: 14, paddingHorizontal: 20, fontSize: 16 },
  lg: { paddingVertical: 16, paddingHorizontal: 24, fontSize: 17 },
};

export function TactileButton({
  label,
  onPress,
  variant = 'emerald',
  size = 'md',
  disabled = false,
  fullWidth = false,
  icon,
  style,
  testID,
}: TactileButtonProps) {
  const pressed = useSharedValue(0);
  const lipHeight = variant === 'ghost' ? 0 : layout.tactileLipHeight;

  const palette = disabled
    ? {
        bg: colors.disabledBg,
        lip: colors.disabledLip,
        text: colors.disabledText,
        border: undefined,
      }
    : VARIANT_STYLES[variant];

  const metrics = SIZE_PADDING[size];

  const animatedFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * lipHeight }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    pressed.value = withSpring(1, { damping: 18, stiffness: 360 });
  };

  const handlePressOut = () => {
    pressed.value = withSpring(0, { damping: 16, stiffness: 320 });
  };

  const handlePress = () => {
    if (disabled) return;
    void triggerLightHaptic();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      testID={testID}
      style={[
        styles.outer,
        fullWidth && styles.fullWidth,
        { paddingBottom: lipHeight },
        style,
      ]}
    >
      {lipHeight > 0 ? (
        <View
          style={[
            styles.lip,
            {
              backgroundColor: palette.lip,
              top: lipHeight,
            },
          ]}
        />
      ) : null}
      <Animated.View
        style={[
          styles.face,
          animatedFaceStyle,
          {
            backgroundColor: palette.bg,
            paddingVertical: metrics.paddingVertical,
            paddingHorizontal: metrics.paddingHorizontal,
            borderColor: palette.border ?? 'transparent',
            borderWidth: palette.border ? 1.5 : 0,
          },
        ]}
      >
        {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
        <Text
          style={[
            styles.label,
            { color: palette.text, fontSize: metrics.fontSize },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  lip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.lg,
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
  },
  iconWrap: {
    marginRight: spacing.sm,
  },
  label: {
    ...typography.button,
    textAlign: 'center',
  },
});
