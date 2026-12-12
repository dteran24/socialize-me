import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { PipMascot } from '@/components/PipMascot';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import {
  DenState,
  PipGrowthStage,
  PipMood,
  PipOutfitId,
} from '@/types/models';
import { triggerLightHaptic } from '@/utils/haptics';

export interface PipDenSceneProps {
  den: DenState;
  mood: PipMood;
  stage: PipGrowthStage;
  outfit: PipOutfitId;
  onPetPip?: () => void;
  petHint?: string;
}

const PET_REACTIONS = [
  'Pip wags happily! 🦊💛',
  'Warm ears, warm heart!',
  'Pip is proud of you today.',
  'Cozy vibes in the den!',
];

export function PipDenScene({
  den,
  mood,
  stage,
  outfit,
  onPetPip,
  petHint,
}: PipDenSceneProps) {
  const bounce = useSharedValue(1);
  const [reaction, setReaction] = useState<string | null>(null);

  const animatedPipStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));

  const handlePet = () => {
    void triggerLightHaptic();
    bounce.value = withSequence(
      withSpring(1.09, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 12, stiffness: 260 }),
    );
    const msg =
      PET_REACTIONS[Math.floor(Math.random() * PET_REACTIONS.length)];
    setReaction(msg);
    onPetPip?.();
    setTimeout(() => {
      setReaction((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  return (
    <View style={styles.card}>
      <View style={styles.sceneBox}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 220"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FDF9F1" />
              <Stop offset="100%" stopColor="#F5ECDD" />
            </LinearGradient>
            <LinearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#E6D2B5" />
              <Stop offset="100%" stopColor="#D7BC97" />
            </LinearGradient>
            <LinearGradient id="sunsetGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#6D72B5" />
              <Stop offset="55%" stopColor="#E99A72" />
              <Stop offset="100%" stopColor="#FBE2A8" />
            </LinearGradient>
          </Defs>

          {/* Cozy Room Wall & Floor */}
          <Rect x="0" y="0" width="360" height="148" fill="url(#wallGrad)" />
          <Rect x="0" y="148" width="360" height="72" fill="url(#floorGrad)" />
          {/* Baseboard */}
          <Rect x="0" y="144" width="360" height="7" fill="#EAE0CE" />
          {/* Subtle wood planks */}
          <Path
            d="M 0 170 L 360 170 M 0 194 L 360 194"
            stroke="#C9AB84"
            strokeWidth="1"
            opacity={0.45}
          />

          {/* ==================== WINDOW SLOT ==================== */}
          {den.window === 1 ? (
            <G>
              <Circle cx="180" cy="64" r="34" fill="#CBE7F5" stroke="#B58E65" strokeWidth="5" />
              <Ellipse cx="168" cy="58" rx="11" ry="6" fill="#FFFFFF" opacity={0.9} />
              <Ellipse cx="192" cy="68" rx="10" ry="5" fill="#FFFFFF" opacity={0.85} />
              <Path d="M 180 30 L 180 98 M 146 64 L 214 64" stroke="#B58E65" strokeWidth="3" />
            </G>
          ) : den.window === 2 ? (
            <G>
              <Rect x="132" y="28" width="96" height="72" rx="12" fill="#BFE2F2" stroke="#A67E53" strokeWidth="5" />
              <Circle cx="204" cy="46" r="9" fill="#FBE094" />
              <Path d="M 134 86 Q 162 66 190 84 Q 208 72 226 86 L 226 98 L 134 98 Z" fill="#8CC49E" />
              <Path d="M 180 28 L 180 100" stroke="#A67E53" strokeWidth="3.5" />
            </G>
          ) : den.window >= 3 ? (
            <G>
              <Path
                d="M 118 100 L 118 58 A 62 42 0 0 1 242 58 L 242 100 Z"
                fill="url(#sunsetGrad)"
                stroke="#9A7047"
                strokeWidth="5"
              />
              <Circle cx="152" cy="46" r="2.2" fill="#FFFDF9" />
              <Circle cx="184" cy="36" r="2.5" fill="#FFFDF9" />
              <Circle cx="212" cy="48" r="2" fill="#FFFDF9" />
              <Circle cx="180" cy="84" r="14" fill="#FFF3C4" opacity={0.85} />
              <Path d="M 120 96 Q 154 78 188 92 Q 214 80 240 94 L 240 100 L 120 100 Z" fill="#639A78" />
              <Path d="M 180 18 L 180 100" stroke="#9A7047" strokeWidth="3" />
            </G>
          ) : (
            <Rect
              x="148"
              y="38"
              width="64"
              height="48"
              rx="10"
              fill="none"
              stroke="#DFD5C5"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
          )}

          {/* ==================== LAMP SLOT ==================== */}
          {den.lamp === 1 ? (
            <G>
              <Circle cx="305" cy="116" r="24" fill="#FDE7B2" opacity={0.45} />
              <Rect x="299" y="132" width="12" height="14" rx="3" fill="#B58E65" />
              <Circle cx="305" cy="122" r="11" fill="#FBE094" stroke="#E5A93B" strokeWidth="2" />
            </G>
          ) : den.lamp === 2 ? (
            <G>
              <Circle cx="304" cy="72" r="36" fill="#FDE7B2" opacity={0.5} />
              <Rect x="301" y="78" width="6" height="78" fill="#8C6743" />
              <Ellipse cx="304" cy="156" rx="16" ry="5" fill="#8C6743" />
              <Path d="M 284 82 L 292 56 L 316 56 L 324 82 Z" fill="#FFF6DE" stroke="#D9A84E" strokeWidth="2" />
            </G>
          ) : den.lamp >= 3 ? (
            <G>
              {/* Warm fairy string lights across ceiling */}
              <Path
                d="M 10 18 Q 95 40 180 22 Q 265 40 350 18"
                stroke="#A67E53"
                strokeWidth="2"
                fill="none"
              />
              {[42, 92, 142, 218, 268, 318].map((cx) => (
                <G key={cx}>
                  <Circle cx={cx} cy={cx === 142 || cx === 218 ? 27 : 31} r="8" fill="#FDE7B2" opacity={0.55} />
                  <Circle cx={cx} cy={cx === 142 || cx === 218 ? 27 : 31} r="3.5" fill="#F6C453" />
                </G>
              ))}
              {/* Glowing floor lantern */}
              <Circle cx="308" cy="112" r="30" fill="#FDE7B2" opacity={0.5} />
              <Rect x="296" y="100" width="24" height="32" rx="8" fill="#FFF3C4" stroke="#C98D2B" strokeWidth="2.5" />
              <Rect x="299" y="132" width="18" height="22" rx="4" fill="#8C6743" />
            </G>
          ) : null}

          {/* ==================== PLANT SLOT ==================== */}
          {den.plant === 1 ? (
            <G>
              <Path d="M 40 156 L 44 134 L 66 134 L 70 156 Z" fill="#D47E5A" />
              <Rect x="41" y="130" width="28" height="6" rx="3" fill="#C46B47" />
              <Path d="M 55 130 Q 44 114 38 118 Q 45 128 55 130 Z" fill="#4BA87B" />
              <Path d="M 55 130 Q 68 112 73 118 Q 65 128 55 130 Z" fill="#2E9E7B" />
            </G>
          ) : den.plant === 2 ? (
            <G>
              <Path d="M 36 160 L 42 132 L 70 132 L 76 160 Z" fill="#C97351" />
              <Path d="M 56 132 Q 30 112 28 96 Q 46 104 56 132 Z" fill="#2E9E7B" />
              <Path d="M 56 132 Q 82 108 86 92 Q 66 102 56 132 Z" fill="#3BAE87" />
              <Path d="M 56 132 Q 52 94 58 80 Q 66 96 56 132 Z" fill="#21785D" />
            </G>
          ) : den.plant >= 3 ? (
            <G>
              <Path d="M 34 162 L 40 132 L 72 132 L 78 162 Z" fill="#3B82A6" />
              <Rect x="53" y="88" width="6" height="46" rx="3" fill="#8C6743" />
              <Circle cx="56" cy="82" r="24" fill="#2E9E7B" />
              <Circle cx="38" cy="92" r="16" fill="#43B08A" />
              <Circle cx="74" cy="92" r="16" fill="#21785D" />
              {/* Golden blossoms */}
              <Circle cx="46" cy="76" r="4.5" fill="#FBE094" />
              <Circle cx="66" cy="80" r="4.5" fill="#FBE094" />
              <Circle cx="56" cy="94" r="4" fill="#F49B86" />
            </G>
          ) : null}

          {/* ==================== COZY NOOK / BED SLOT ==================== */}
          {den.bed === 1 ? (
            <G>
              <Ellipse cx="288" cy="176" rx="36" ry="15" fill={colors.lavender} />
              <Ellipse cx="288" cy="172" rx="28" ry="10" fill="#9A89C9" />
            </G>
          ) : den.bed === 2 ? (
            <G>
              <Ellipse cx="288" cy="176" rx="40" ry="17" fill="#B58E65" />
              <Ellipse cx="288" cy="172" rx="32" ry="12" fill="#E6F5F0" />
              <Path d="M 264 172 Q 288 182 312 172" stroke="#2E9E7B" strokeWidth="3" fill="none" />
            </G>
          ) : den.bed >= 3 ? (
            <G>
              <Rect x="256" y="132" width="64" height="48" rx="16" fill="#7A68AE" />
              <Rect x="248" y="152" width="16" height="30" rx="8" fill="#5C4B8C" />
              <Rect x="312" y="152" width="16" height="30" rx="8" fill="#5C4B8C" />
              <Rect x="262" y="156" width="52" height="22" rx="10" fill="#9A89C9" />
              <Rect x="276" y="144" width="22" height="14" rx="5" fill="#FCF5E5" />
            </G>
          ) : null}

          {/* ==================== RUG SLOT ==================== */}
          {den.rug === 1 ? (
            <Ellipse cx="180" cy="186" rx="72" ry="20" fill="#F4EFE6" stroke="#D8CEBE" strokeWidth="2.5" />
          ) : den.rug === 2 ? (
            <G>
              <Ellipse cx="180" cy="186" rx="82" ry="22" fill="#E6F5F0" stroke="#2E9E7B" strokeWidth="3" />
              <Ellipse cx="180" cy="186" rx="60" ry="14" fill="#CBE9DF" />
            </G>
          ) : den.rug >= 3 ? (
            <G>
              <Ellipse cx="180" cy="186" rx="90" ry="24" fill="#2E9E7B" stroke="#E5A93B" strokeWidth="3.5" />
              <Ellipse cx="180" cy="186" rx="70" ry="16" fill="#3BAE87" />
              <Circle cx="136" cy="186" r="3" fill="#FBE094" />
              <Circle cx="224" cy="186" r="3" fill="#FBE094" />
              <Circle cx="180" cy="197" r="3" fill="#FBE094" />
            </G>
          ) : (
            <Ellipse cx="180" cy="188" rx="54" ry="12" fill="#C9AB84" opacity={0.35} />
          )}
        </Svg>

        {/* Interactive Pip positioned in the center of the Cozy Den */}
        <Pressable
          onPress={handlePet}
          style={styles.pipOverlay}
          accessibilityRole="button"
          accessibilityLabel="Pet Pip the Fox"
        >
          {reaction ? (
            <View style={styles.reactionPill}>
              <Text style={styles.reactionText}>{reaction}</Text>
            </View>
          ) : null}
          <Animated.View style={animatedPipStyle}>
            <PipMascot
              mood={reaction ? 'celebrating' : mood}
              stage={stage}
              outfit={outfit}
              size={118}
              showBackdrop={false}
            />
          </Animated.View>
        </Pressable>
      </View>

      <View style={styles.captionBar}>
        <Text style={styles.captionText}>
          {petHint ?? 'Tap Pip to say hi · Decorate the den with Acorns'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  sceneBox: {
    width: '100%',
    height: 224,
    position: 'relative',
    backgroundColor: '#F5ECDD',
  },
  pipOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  reactionPill: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    marginBottom: 4,
    ...shadows.card,
  },
  reactionText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  captionBar: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  captionText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
