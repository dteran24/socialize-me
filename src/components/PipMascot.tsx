import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';

import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { PipGrowthStage, PipMood, PipOutfitId } from '@/types/models';

export interface PipMascotProps {
  mood?: PipMood;
  stage?: PipGrowthStage;
  outfit?: PipOutfitId;
  size?: number;
  speech?: string;
  showBackdrop?: boolean;
}

export function PipMascot({
  mood = 'encouraging',
  stage = 1,
  outfit = 'none',
  size = 128,
  speech,
  showBackdrop = true,
}: PipMascotProps) {
  const showSparkles = mood === 'celebrating' || mood === 'proud';
  const showCalmWaves = mood === 'calm';
  const showCuriousMark = mood === 'curious';

  return (
    <View style={styles.wrapper}>
      {speech ? (
        <View style={styles.speechBubble}>
          <Text style={styles.speechText}>{speech}</Text>
          <View style={styles.speechTail} />
        </View>
      ) : null}

      <Svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        accessibilityRole="image"
        accessibilityLabel={`Pip the Fox feeling ${mood}, stage ${stage}`}
      >
        {/* Stage 4: Radiant golden aura behind Pip */}
        {showBackdrop ? (
          stage >= 4 ? (
            <G>
              <Circle cx="80" cy="84" r="68" fill="#FCF0D2" opacity={0.75} />
              <Circle cx="80" cy="84" r="56" fill="#FBE3AF" opacity={0.65} />
            </G>
          ) : (
            <Circle cx="80" cy="88" r="56" fill="#F4EFE6" />
          )
        ) : stage >= 4 ? (
          <Circle cx="80" cy="84" r="58" fill="#FBE3AF" opacity={0.45} />
        ) : null}

        {/* Calm breathing rings */}
        {showCalmWaves ? (
          <G opacity={0.55}>
            <Circle
              cx="80"
              cy="84"
              r="63"
              stroke={colors.tealBlue}
              strokeWidth="2.5"
              strokeDasharray="6 6"
              fill="none"
            />
          </G>
        ) : null}

        {/* Fluffy Fox Tail peeking from the right */}
        <Path
          d="M 110 128 C 142 126, 150 96, 134 86 C 122 80, 114 96, 108 112 Z"
          fill={colors.amber}
        />
        <Path
          d="M 134 86 C 143 90, 144 102, 134 106 C 126 108, 124 98, 127 90 Z"
          fill="#FFFDF9"
        />

        {/* Body */}
        <Path
          d="M 46 138 C 46 106, 114 106, 114 138 Z"
          fill={colors.amber}
        />
        {/* Cream belly */}
        <Ellipse cx="80" cy="130" rx="20" ry="15" fill="#FFFDF9" />

        {/* Stage 2+: Emerald Neckerchief / Explorer Bandana */}
        {stage >= 2 ? (
          <G>
            <Path
              d="M 54 112 Q 80 124 106 112 L 96 126 L 80 133 L 64 126 Z"
              fill={stage >= 3 ? colors.emerald : '#54B595'}
            />
            <Path
              d="M 54 112 Q 80 122 106 112"
              stroke={colors.emeraldLip}
              strokeWidth="2.5"
              fill="none"
            />
          </G>
        ) : null}

        {/* Stage 3+: Gold Star Pin on Bandana */}
        {stage >= 3 ? (
          <Polygon
            points="80,117 82.2,121.6 87.2,122.3 83.6,125.8 84.5,130.8 80,128.4 75.5,130.8 76.4,125.8 72.8,122.3 77.8,121.6"
            fill={colors.gold}
            stroke="#FFFDF9"
            strokeWidth="1"
          />
        ) : null}

        {/* Left Ear */}
        <Path
          d={
            mood === 'shy'
              ? 'M 44 68 L 32 34 L 68 50 Z'
              : 'M 42 66 L 38 26 L 68 48 Z'
          }
          fill={colors.amber}
        />
        <Path
          d={
            mood === 'shy'
              ? 'M 46 62 L 39 41 L 61 52 Z'
              : 'M 46 60 L 44 35 L 61 50 Z'
          }
          fill="#FAD3B8"
        />

        {/* Right Ear */}
        <Path
          d={
            mood === 'curious'
              ? 'M 118 66 L 128 24 L 92 48 Z'
              : mood === 'shy'
                ? 'M 116 68 L 128 34 L 92 50 Z'
                : 'M 118 66 L 122 26 L 92 48 Z'
          }
          fill={colors.amber}
        />
        <Path
          d={
            mood === 'curious'
              ? 'M 114 60 L 121 34 L 99 50 Z'
              : mood === 'shy'
                ? 'M 114 62 L 121 41 L 99 52 Z'
                : 'M 114 60 L 116 35 L 99 50 Z'
          }
          fill="#FAD3B8"
        />

        {/* Stage 4: Little Radiant Leaf Crown */}
        {stage >= 4 ? (
          <G>
            <Path
              d="M 68 42 L 73 29 L 80 37 L 87 29 L 92 42 Z"
              fill={colors.gold}
              stroke={colors.goldLip}
              strokeWidth="1.5"
            />
            <Circle cx="80" cy="36" r="2.2" fill="#FFFDF9" />
          </G>
        ) : null}

        {/* Fox Head */}
        <Ellipse cx="80" cy="78" rx="42" ry="34" fill={colors.amber} />

        {/* Cream Cheeks / Mask */}
        <Path
          d="M 39 81 C 44 102, 64 112, 80 112 C 96 112, 116 102, 121 81 C 109 82, 95 88, 80 92 C 65 88, 51 82, 39 81 Z"
          fill="#FFFDF9"
        />

        {/* Cheek Blush */}
        <Ellipse
          cx="54"
          cy="89"
          rx={mood === 'shy' ? 8 : 6.5}
          ry={mood === 'shy' ? 4.5 : 3.8}
          fill="#F49B86"
          opacity={mood === 'shy' ? 0.75 : 0.45}
        />
        <Ellipse
          cx="106"
          cy="89"
          rx={mood === 'shy' ? 8 : 6.5}
          ry={mood === 'shy' ? 4.5 : 3.8}
          fill="#F49B86"
          opacity={mood === 'shy' ? 0.75 : 0.45}
        />

        {/* Eyes by Mood */}
        {mood === 'calm' ? (
          <G>
            <Path
              d="M 56 76 Q 63 82 70 76"
              stroke={colors.textPrimary}
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 90 76 Q 97 82 104 76"
              stroke={colors.textPrimary}
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        ) : mood === 'celebrating' ? (
          <G>
            <Path
              d="M 56 78 Q 63 69 70 78"
              stroke={colors.textPrimary}
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 90 78 Q 97 69 104 78"
              stroke={colors.textPrimary}
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        ) : (
          <G>
            {/* Left Eye */}
            <Circle cx="63" cy="75" r={mood === 'shy' ? 5.2 : 5.8} fill={colors.textPrimary} />
            <Circle cx="61" cy="73" r="2" fill="#FFFFFF" />
            {/* Right Eye */}
            <Circle
              cx="97"
              cy="75"
              r={mood === 'curious' ? 6.6 : mood === 'shy' ? 5.2 : 5.8}
              fill={colors.textPrimary}
            />
            <Circle cx="95" cy="73" r="2" fill="#FFFFFF" />
          </G>
        )}

        {/* Eyebrows for extra warmth */}
        {mood === 'shy' ? (
          <G>
            <Path
              d="M 55 64 Q 63 67 69 65"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 91 65 Q 97 67 105 64"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        ) : mood === 'curious' ? (
          <G>
            <Path
              d="M 56 64 Q 63 63 69 64"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 91 61 Q 98 57 105 61"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        ) : mood === 'proud' ? (
          <G>
            <Path
              d="M 56 63 Q 63 60 69 63"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 91 63 Q 97 60 104 63"
              stroke="#9D4C19"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        ) : null}

        {/* Cute Fox Nose */}
        <Ellipse cx="80" cy="87" rx="5.2" ry="3.8" fill={colors.textPrimary} />
        <Ellipse cx="78.5" cy="85.8" rx="1.5" ry="1" fill="#FFFFFF" opacity={0.6} />

        {/* Mouth by Mood */}
        {mood === 'shy' ? (
          <Path
            d="M 75 96 Q 80 99 85 96"
            stroke={colors.textPrimary}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        ) : mood === 'curious' ? (
          <Circle cx="80" cy="97" r="3.2" fill={colors.textPrimary} />
        ) : mood === 'celebrating' ? (
          <Path
            d="M 71 93 Q 80 106 89 93 Z"
            fill="#C95944"
            stroke={colors.textPrimary}
            strokeWidth="2"
          />
        ) : (
          <Path
            d="M 72 94 Q 80 102 88 94"
            stroke={colors.textPrimary}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Little Paws (raised slightly when celebrating or shy) */}
        {mood === 'celebrating' ? (
          <G>
            <Ellipse cx="44" cy="112" rx="8" ry="11" fill={colors.amber} />
            <Ellipse cx="116" cy="112" rx="8" ry="11" fill={colors.amber} />
          </G>
        ) : mood === 'shy' ? (
          <G>
            <Ellipse cx="64" cy="116" rx="8" ry="7" fill={colors.amber} />
            <Ellipse cx="96" cy="116" rx="8" ry="7" fill={colors.amber} />
          </G>
        ) : null}

        {/* Sparkles for Proud / Celebrating */}
        {showSparkles ? (
          <G>
            <Rect
              x="22"
              y="32"
              width="7"
              height="7"
              rx="1.5"
              fill={colors.gold}
              transform="rotate(45 25.5 35.5)"
            />
            <Circle cx="136" cy="40" r="4" fill={colors.emerald} />
            <Rect
              x="132"
              y="62"
              width="6"
              height="6"
              rx="1.5"
              fill={colors.gold}
              transform="rotate(45 135 65)"
            />
          </G>
        ) : null}

        {/* Outfit: Autumn Scarf */}
        {outfit === 'scarf' ? (
          <G>
            <Path
              d="M 48 110 Q 80 123 112 110 L 109 121 Q 80 133 51 121 Z"
              fill={colors.tealBlue}
            />
            <Path
              d="M 60 115 L 60 124 M 74 118 L 74 127 M 88 118 L 88 127 M 100 115 L 100 124"
              stroke="#FFFDF9"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <Path
              d="M 94 118 L 106 118 L 109 138 L 96 138 Z"
              fill={colors.tealBlue}
            />
            <Path
              d="M 96 126 L 107 126 M 96 133 L 108 133"
              stroke="#FFFDF9"
              strokeWidth="2"
            />
          </G>
        ) : null}

        {/* Outfit: Curious Specs (Round Gold Glasses) */}
        {outfit === 'glasses' ? (
          <G>
            <Circle
              cx="63"
              cy="75"
              r="11.5"
              fill="#FFFFFF"
              fillOpacity={0.22}
              stroke={colors.goldLip}
              strokeWidth="2.6"
            />
            <Circle
              cx="97"
              cy="75"
              r="11.5"
              fill="#FFFFFF"
              fillOpacity={0.22}
              stroke={colors.goldLip}
              strokeWidth="2.6"
            />
            <Path
              d="M 74.5 75 Q 80 72 85.5 75"
              stroke={colors.goldLip}
              strokeWidth="2.6"
              fill="none"
            />
          </G>
        ) : null}

        {/* Outfit: Cozy Beanie */}
        {outfit === 'beanie' ? (
          <G>
            <Path
              d="M 52 50 C 56 29, 104 29, 108 50 Z"
              fill={colors.emerald}
            />
            <Rect
              x="50"
              y="46"
              width="60"
              height="9"
              rx="4.5"
              fill={colors.emeraldLip}
            />
            <Circle cx="80" cy="30" r="6" fill="#FFFDF9" />
          </G>
        ) : null}

        {/* Outfit: Meadow Flower Crown */}
        {outfit === 'flower_crown' ? (
          <G>
            <Path
              d="M 48 52 Q 80 42 112 52"
              stroke={colors.emerald}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="58" cy="49" r="5" fill={colors.lavender} />
            <Circle cx="58" cy="49" r="2" fill={colors.gold} />
            <Circle cx="80" cy="45" r="5.5" fill="#FFFDF9" stroke={colors.border} strokeWidth="1" />
            <Circle cx="80" cy="45" r="2.2" fill={colors.gold} />
            <Circle cx="102" cy="49" r="5" fill="#F49B86" />
            <Circle cx="102" cy="49" r="2" fill={colors.gold} />
          </G>
        ) : null}

        {/* Curious accent dot */}
        {showCuriousMark ? (
          <G>
            <Circle cx="136" cy="36" r="4.5" fill={colors.tealBlue} opacity={0.85} />
            <Circle cx="144" cy="48" r="2.8" fill={colors.tealBlue} opacity={0.6} />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  speechBubble: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    maxWidth: 320,
    ...shadows.card,
  },
  speechText: {
    ...typography.body,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  speechTail: {
    position: 'absolute',
    bottom: -7,
    alignSelf: 'center',
    width: 12,
    height: 12,
    backgroundColor: colors.card,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
});
