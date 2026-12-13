import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Plus,
  ShieldOff,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { SudsSlider } from '@/components/SudsSlider';
import { TactileButton } from '@/components/TactileButton';
import { useAppStore } from '@/store/useAppStore';
import {
  colors,
  getSudsColor,
  radius,
  shadows,
  spacing,
  typography,
} from '@/theme/tokens';
import { FOCUS_AREAS, FocusArea } from '@/types/models';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

function getComfortBand(suds: number): string {
  if (suds <= 35) return 'Easy';
  if (suds <= 60) return 'Medium';
  return 'Bold';
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function StepsScreen() {
  const router = useRouter();
  const fearLadder = useAppStore((s) => s.fearLadder);
  const missionLogs = useAppStore((s) => s.missionLogs);
  const addCustomLadderItem = useAppStore((s) => s.addCustomLadderItem);
  const removeLadderItem = useAppStore((s) => s.removeLadderItem);

  const [tab, setTab] = useState<'ladder' | 'history'>('ladder');
  const [filterArea, setFilterArea] = useState<FocusArea | 'all'>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // Custom item form state
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customArea, setCustomArea] = useState<FocusArea>('everyday_public');
  const [customSuds, setCustomSuds] = useState(40);

  const filteredLadder = useMemo(() => {
    const base =
      filterArea === 'all'
        ? fearLadder
        : fearLadder.filter((item) => item.focusArea === filterArea);
    return [...base].sort((a, b) => a.targetSuds - b.targetSuds);
  }, [fearLadder, filterArea]);

  const handleAddCustom = async () => {
    if (!customTitle.trim()) return;
    await addCustomLadderItem({
      title: customTitle.trim(),
      description:
        customDesc.trim() || 'Personal social step from my Fear Ladder.',
      focusArea: customArea,
      targetSuds: customSuds,
    });
    void triggerSuccessHaptic();
    setCustomTitle('');
    setCustomDesc('');
    setCustomSuds(40);
    setShowAddForm(false);
  };

  return (
    <ScreenShell>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>Steps & Ladder</Text>
          <Text style={styles.subtitle}>
            Graded ideas from Easy → Bold · {missionLogs.length} steps logged
          </Text>
        </View>
        <TactileButton
          label="Log Step"
          variant="emerald"
          size="sm"
          icon={<Plus size={15} color="#FFFFFF" />}
          onPress={() => router.push('/log-step')}
        />
      </View>

      {/* Segmented Switch */}
      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setTab('ladder');
          }}
          style={[styles.segmentBtn, tab === 'ladder' && styles.segmentBtnActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'ladder' && styles.segmentTextActive,
            ]}
          >
            My Fear Ladder ({fearLadder.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setTab('history');
          }}
          style={[
            styles.segmentBtn,
            tab === 'history' && styles.segmentBtnActive,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'history' && styles.segmentTextActive,
            ]}
          >
            History ({missionLogs.length})
          </Text>
        </Pressable>
      </View>

      {/* ================================================================= */}
      {/* TAB 1: MY FEAR LADDER                                             */}
      {/* ================================================================= */}
      {tab === 'ladder' ? (
        <View style={styles.stack}>
          {/* Focus Area Filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              onPress={() => setFilterArea('all')}
              style={[
                styles.filterChip,
                filterArea === 'all' && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filterArea === 'all' && styles.filterTextActive,
                ]}
              >
                All
              </Text>
            </Pressable>
            {FOCUS_AREAS.map((area) => {
              const active = filterArea === area.id;
              return (
                <Pressable
                  key={area.id}
                  onPress={() => setFilterArea(area.id)}
                  style={[
                    styles.filterChip,
                    active && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.filterTextActive,
                    ]}
                  >
                    {area.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Toggle Custom Challenge Form */}
          {!showAddForm ? (
            <TactileButton
              label="Add Your Own Ladder Step"
              variant="outline"
              size="sm"
              fullWidth
              icon={<Plus size={15} color={colors.textPrimary} />}
              onPress={() => setShowAddForm(true)}
            />
          ) : (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>New Custom Step</Text>
              <TextInput
                value={customTitle}
                onChangeText={setCustomTitle}
                placeholder="e.g., Introduce myself to a classmate"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <TextInput
                value={customDesc}
                onChangeText={setCustomDesc}
                placeholder="Optional tip or context..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { marginTop: spacing.sm }]}
              />

              <Text style={styles.miniLabel}>Focus Area</Text>
              <View style={styles.areaChips}>
                {FOCUS_AREAS.map((area) => {
                  const active = customArea === area.id;
                  return (
                    <Pressable
                      key={area.id}
                      onPress={() => setCustomArea(area.id)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          active && styles.filterTextActive,
                        ]}
                      >
                        {area.shortLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ marginTop: spacing.md }}>
                <SudsSlider
                  value={customSuds}
                  onChange={setCustomSuds}
                  label="Expected Comfort / SUDS"
                />
              </View>

              <View style={styles.formActions}>
                <TactileButton
                  label="Save Step"
                  variant="emerald"
                  size="sm"
                  disabled={!customTitle.trim()}
                  onPress={handleAddCustom}
                  style={styles.flexOne}
                />
                <TactileButton
                  label="Cancel"
                  variant="outline"
                  size="sm"
                  onPress={() => setShowAddForm(false)}
                />
              </View>
            </View>
          )}

          {/* Ladder Items */}
          {filteredLadder.map((item) => {
            const sudsColor = getSudsColor(item.targetSuds);
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.itemTopRow}>
                  <View
                    style={[
                      styles.sudsPill,
                      { backgroundColor: `${sudsColor}20` },
                    ]}
                  >
                    <Text style={[styles.sudsPillText, { color: sudsColor }]}>
                      {getComfortBand(item.targetSuds)} · SUDS {item.targetSuds}
                    </Text>
                  </View>

                  <View style={styles.topRightRow}>
                    {item.attempts > 0 ? (
                      <View style={styles.donePill}>
                        <CheckCircle2 size={13} color={colors.emerald} />
                        <Text style={styles.donePillText}>
                          {item.attempts}× done
                        </Text>
                      </View>
                    ) : null}
                    {item.isCustom ? (
                      <Pressable
                        onPress={() => void removeLadderItem(item.id)}
                        accessibilityLabel="Remove custom step"
                        style={styles.trashBtn}
                      >
                        <Trash2 size={15} color={colors.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemDesc}>{item.description}</Text>

                <View style={styles.itemFooter}>
                  {item.bestActualSuds !== undefined ? (
                    <Text style={styles.bestSuds}>
                      Lowest actual SUDS: {item.bestActualSuds}/100
                    </Text>
                  ) : (
                    <Text style={styles.bestSuds}>+25 🌰 when logged</Text>
                  )}
                  <TactileButton
                    label="Try / Log"
                    variant="teal"
                    size="sm"
                    onPress={() =>
                      router.push({
                        pathname: '/log-step',
                        params: { ladderItemId: item.id },
                      })
                    }
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* TAB 2: STEP HISTORY                                               */}
      {/* ================================================================= */}
      {tab === 'history' ? (
        <View style={styles.stack}>
          {missionLogs.length === 0 ? (
            <View style={[styles.card, styles.emptyCard]}>
              <PipMascot
                mood="encouraging"
                size={112}
                speech="Your brave step timeline starts with one tiny rep!"
              />
              <TactileButton
                label="Log Your First Brave Step"
                variant="emerald"
                fullWidth
                onPress={() => router.push('/log-step')}
                style={{ marginTop: spacing.md }}
              />
            </View>
          ) : (
            missionLogs.map((log) => (
              <View key={log.id} style={styles.card}>
                <View style={styles.itemTopRow}>
                  <Text style={styles.dateText}>
                    {formatShortDate(log.completedAt)}
                  </Text>
                  <View style={styles.historySudsRow}>
                    <Text style={styles.historySuds}>
                      Expected {log.expectedSuds} →{' '}
                      <Text
                        style={{
                          color: getSudsColor(log.actualSuds),
                          fontWeight: '800',
                        }}
                      >
                        Actual {log.actualSuds}
                      </Text>
                    </Text>
                  </View>
                </View>
                <Text style={styles.itemTitle}>{log.title}</Text>
                {log.realityOutcome ? (
                  <Text style={styles.itemDesc}>“{log.realityOutcome}”</Text>
                ) : null}
                {log.droppedSafetyBehavior ? (
                  <View style={styles.shieldRow}>
                    <ShieldOff size={13} color={colors.emerald} />
                    <Text style={styles.shieldText}>
                      Dropped: {log.droppedSafetyBehavior}
                    </Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardMuted,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.card,
    ...shadows.card,
  },
  segmentText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.textPrimary,
  },
  stack: {
    gap: spacing.md,
  },
  filterRow: {
    gap: spacing.xs,
    paddingBottom: 2,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emeraldLip,
  },
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.textInverse,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    ...typography.body,
    color: colors.textPrimary,
  },
  miniLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  areaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  formActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sudsPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  sudsPillText: {
    ...typography.caption,
    fontWeight: '700',
  },
  donePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.emeraldSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  donePillText: {
    ...typography.caption,
    color: colors.emeraldLip,
    fontWeight: '700',
  },
  trashBtn: {
    padding: 4,
  },
  itemTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  itemDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 4,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bestSuds: {
    ...typography.caption,
    color: colors.textMuted,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  dateText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  historySudsRow: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historySuds: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  shieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  shieldText: {
    ...typography.caption,
    color: colors.emeraldLip,
  },
});
