import React, { useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  colors,
  getSudsColor,
  getSudsLabel,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';

export interface SudsSliderProps {
  value: number;
  onChange: (nextValue: number) => void;
  label?: string;
  mode?: 'suds' | 'belief';
  step?: number;
}

const PRESETS = [10, 30, 50, 70, 90];

export function SudsSlider({
  value,
  onChange,
  label,
  mode = 'suds',
  step = 5,
}: SudsSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const accentColor =
    mode === 'suds' ? getSudsColor(clamped) : colors.tealBlue;

  const statusText =
    mode === 'suds'
      ? getSudsLabel(clamped)
      : clamped <= 25
        ? 'Low belief'
        : clamped <= 60
          ? 'Unsure'
          : 'Strong belief';

  const updateFromLocationX = (locationX: number) => {
    if (trackWidth <= 0) return;
    const raw = (locationX / trackWidth) * 100;
    const stepped = Math.round(raw / step) * step;
    const next = Math.max(0, Math.min(100, stepped));
    if (next !== clamped) {
      void triggerSelectionHaptic();
      onChange(next);
    }
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const handleResponder = (event: GestureResponderEvent) => {
    updateFromLocationX(event.nativeEvent.locationX);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>
          {label ?? (mode === 'suds' ? 'Anxiety Level (SUDS)' : 'Belief Strength')}
        </Text>
        <View style={[styles.badge, { backgroundColor: `${accentColor}20` }]}>
          <Text style={[styles.badgeValue, { color: accentColor }]}>
            {mode === 'suds' ? `${clamped}/100` : `${clamped}%`}
          </Text>
          <Text style={[styles.badgeStatus, { color: accentColor }]}>
            {' '}
            · {statusText}
          </Text>
        </View>
      </View>

      <View
        style={styles.trackHitArea}
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleResponder}
        onResponderMove={handleResponder}
      >
        <View style={styles.trackBg}>
          <View
            style={[
              styles.trackFill,
              {
                width: `${clamped}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: `${clamped}%`,
              borderColor: accentColor,
            },
          ]}
        />
      </View>

      <View style={styles.scaleRow}>
        <Text style={styles.scaleText}>
          {mode === 'suds' ? '0 · Calm' : '0% · Not at all'}
        </Text>
        <Text style={styles.scaleText}>
          {mode === 'suds' ? '100 · Peak' : '100% · Certain'}
        </Text>
      </View>

      <View style={styles.presetsRow}>
        {PRESETS.map((preset) => {
          const active = Math.abs(clamped - preset) <= 2;
          return (
            <Pressable
              key={preset}
              onPress={() => {
                void triggerSelectionHaptic();
                onChange(preset);
              }}
              style={[
                styles.presetChip,
                active && {
                  backgroundColor: accentColor,
                  borderColor: accentColor,
                },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  active && { color: colors.textInverse },
                ]}
              >
                {mode === 'suds' ? preset : `${preset}%`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  label: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  badgeValue: {
    ...typography.caption,
    fontWeight: '800',
  },
  badgeStatus: {
    ...typography.caption,
  },
  trackHitArea: {
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.cardMuted,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  trackFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  thumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    marginLeft: -13,
    backgroundColor: colors.card,
    borderWidth: 3.5,
    shadowColor: '#1F2A24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  scaleText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  presetText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
