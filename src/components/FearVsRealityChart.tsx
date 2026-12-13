import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { colors, radius, spacing, typography } from '@/theme/tokens';
import { MissionLog } from '@/types/models';

export interface FearVsRealityChartProps {
  logs: MissionLog[];
}

export function FearVsRealityChart({ logs }: FearVsRealityChartProps) {
  // Show up to last 8 steps in chronological order (oldest -> newest)
  const recent = [...logs].slice(0, 8).reverse();

  if (recent.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyTitle}>No brave steps logged yet</Text>
        <Text style={styles.emptySub}>
          Log your first social step to see Expected Anxiety vs. Actual Reality
          plotted here.
        </Text>
      </View>
    );
  }

  const width = 320;
  const height = 165;
  const padLeft = 30;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 26;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const getX = (index: number) => {
    if (recent.length === 1) return padLeft + chartW / 2;
    return padLeft + (index / (recent.length - 1)) * chartW;
  };

  const getY = (suds: number) => {
    const clamped = Math.max(0, Math.min(100, suds));
    return padTop + chartH - (clamped / 100) * chartH;
  };

  const expectedPath = recent
    .map(
      (log, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(log.expectedSuds).toFixed(1)}`,
    )
    .join(' ');

  const actualPath = recent
    .map(
      (log, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(log.actualSuds).toFixed(1)}`,
    )
    .join(' ');

  const avgExpected = Math.round(
    recent.reduce((sum, l) => sum + l.expectedSuds, 0) / recent.length,
  );
  const avgActual = Math.round(
    recent.reduce((sum, l) => sum + l.actualSuds, 0) / recent.length,
  );
  const avgDiff = avgExpected - avgActual;

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: colors.amber }]}
          />
          <Text style={styles.legendText}>Expected ({avgExpected} avg)</Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: colors.emerald }]}
          />
          <Text style={styles.legendText}>Actual ({avgActual} avg)</Text>
        </View>
      </View>

      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        accessibilityRole="image"
        accessibilityLabel="Fear versus Reality SUDS chart"
      >
        {/* Horizontal grid lines */}
        {[0, 50, 100].map((tick) => {
          const y = getY(tick);
          return (
            <React.Fragment key={tick}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={colors.border}
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '4 4'}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fontSize="10"
                fill={colors.textMuted}
                textAnchor="end"
              >
                {tick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Lines */}
        {recent.length > 1 ? (
          <>
            <Path
              d={expectedPath}
              stroke={colors.amber}
              strokeWidth="2.5"
              strokeDasharray="5 4"
              fill="none"
            />
            <Path
              d={actualPath}
              stroke={colors.emerald}
              strokeWidth="3"
              fill="none"
            />
          </>
        ) : null}

        {/* Data points */}
        {recent.map((log, idx) => {
          const cx = getX(idx);
          return (
            <React.Fragment key={log.id}>
              <Circle
                cx={cx}
                cy={getY(log.expectedSuds)}
                r="4.5"
                fill={colors.card}
                stroke={colors.amber}
                strokeWidth="2.5"
              />
              <Circle
                cx={cx}
                cy={getY(log.actualSuds)}
                r="5"
                fill={colors.emerald}
                stroke={colors.card}
                strokeWidth="2"
              />
              <SvgText
                x={cx}
                y={height - 6}
                fontSize="10"
                fill={colors.textMuted}
                textAnchor="middle"
              >
                #{idx + 1}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <Text style={styles.summaryText}>
        {avgDiff > 0
          ? `On average, reality has been ${avgDiff} points calmer than your anxious predictions.`
          : 'You are showing up even when anxiety is high — that builds deep, lasting courage.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    backgroundColor: colors.canvas,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  emptySub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginBottom: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  summaryText: {
    ...typography.bodySmall,
    color: colors.emeraldLip,
    textAlign: 'center',
    marginTop: spacing.xs,
    fontWeight: '600',
  },
});
