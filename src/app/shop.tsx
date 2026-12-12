import { useRouter } from 'expo-router';
import { Check, Sparkles, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PipDenScene } from '@/components/PipDenScene';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import {
  DEN_SLOTS,
  getNextDenUpgrade,
  PIP_OUTFITS,
} from '@/data/denCatalog';
import { getLevelInfo } from '@/domain/gamification';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { DenSlotId, PipOutfitId } from '@/types/models';
import { triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';

export default function AcornShopScreen() {
  const router = useRouter();
  const xp = useAppStore((s) => s.xp);
  const acorns = useAppStore((s) => s.acorns);
  const den = useAppStore((s) => s.den);
  const ownedOutfits = useAppStore((s) => s.ownedOutfits);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const buyOrUpgradeDenSlot = useAppStore((s) => s.buyOrUpgradeDenSlot);
  const buyOrEquipOutfit = useAppStore((s) => s.buyOrEquipOutfit);

  const [tab, setTab] = useState<'den' | 'outfits'>('den');
  const [banner, setBanner] = useState<string | null>(null);

  const levelInfo = getLevelInfo(xp);

  const showBanner = (msg: string) => {
    setBanner(msg);
    setTimeout(() => {
      setBanner((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleUpgradeSlot = async (slotId: DenSlotId, label: string) => {
    const res = await buyOrUpgradeDenSlot(slotId);
    if (res.ok) {
      void triggerSuccessHaptic();
      showBanner(`${label} upgraded to Lv ${res.newLevel}!`);
    } else {
      void triggerWarningHaptic();
      showBanner(res.reason ?? 'Could not upgrade right now.');
    }
  };

  const handleOutfit = async (outfitId: PipOutfitId, name: string) => {
    const res = await buyOrEquipOutfit(outfitId);
    if (res.ok) {
      void triggerSuccessHaptic();
      showBanner(
        res.purchased ? `Unlocked & equipped ${name}!` : `Equipped ${name}!`,
      );
    } else {
      void triggerWarningHaptic();
      showBanner(res.reason ?? 'Not enough Acorns yet.');
    }
  };

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      {/* Modal Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Pip’s Acorn Shop</Text>
          <Text style={styles.subtitle}>
            Spend Acorns from brave steps to upgrade Pip’s Cozy Den
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityLabel="Close shop"
        >
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Acorn Balance & Feedback Banner */}
      <View style={styles.balanceBar}>
        <View style={styles.balancePill}>
          <Text style={styles.acornEmoji}>🌰</Text>
          <Text style={styles.balanceValue}>{acorns} Acorns</Text>
        </View>
        {banner ? (
          <View style={styles.toastPill}>
            <Sparkles size={14} color={colors.emerald} />
            <Text style={styles.toastText} numberOfLines={1}>
              {banner}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Live Preview of Pip's Den */}
      <PipDenScene
        den={den}
        mood="proud"
        stage={levelInfo.pipStage}
        outfit={equippedOutfit}
        petHint="Live preview — upgrades appear here right away!"
      />

      {/* Segmented Control */}
      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => setTab('den')}
          style={[styles.segmentBtn, tab === 'den' && styles.segmentBtnActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'den' && styles.segmentTextActive,
            ]}
          >
            Cozy Den (5 Slots)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('outfits')}
          style={[
            styles.segmentBtn,
            tab === 'outfits' && styles.segmentBtnActive,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'outfits' && styles.segmentTextActive,
            ]}
          >
            Pip Outfits
          </Text>
        </Pressable>
      </View>

      {/* Den Slots Catalog */}
      {tab === 'den' ? (
        <View style={styles.catalogList}>
          {DEN_SLOTS.map((slot) => {
            const currentLevel = den[slot.id] ?? 0;
            const nextUpgrade = getNextDenUpgrade(slot.id, currentLevel);
            const currentName =
              currentLevel > 0
                ? slot.levels[currentLevel - 1].name
                : 'Empty spot';
            const canAfford = nextUpgrade ? acorns >= nextUpgrade.cost : false;

            return (
              <View key={slot.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemEmoji}>{slot.emoji}</Text>
                  <View style={styles.itemMeta}>
                    <Text style={styles.itemTitle}>{slot.label}</Text>
                    <Text style={styles.itemCurrent}>
                      Now: {currentName} (Lv {currentLevel}/3)
                    </Text>
                  </View>
                </View>

                {nextUpgrade ? (
                  <>
                    <Text style={styles.itemNextDesc}>
                      Next (Lv {nextUpgrade.level}):{' '}
                      <Text style={styles.boldName}>{nextUpgrade.name}</Text> —{' '}
                      {nextUpgrade.description}
                    </Text>
                    <TactileButton
                      label={
                        currentLevel === 0
                          ? `Buy for ${nextUpgrade.cost} 🌰`
                          : `Upgrade to Lv ${nextUpgrade.level} (${nextUpgrade.cost} 🌰)`
                      }
                      variant={canAfford ? 'emerald' : 'outline'}
                      size="sm"
                      fullWidth
                      onPress={() => handleUpgradeSlot(slot.id, slot.label)}
                    />
                  </>
                ) : (
                  <View style={styles.maxBadge}>
                    <Check size={15} color={colors.emerald} />
                    <Text style={styles.maxText}>Max Level Reached (Lv 3)</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.catalogList}>
          {PIP_OUTFITS.map((outfit) => {
            const owned = ownedOutfits.includes(outfit.id);
            const equipped = equippedOutfit === outfit.id;
            const canAfford = acorns >= outfit.cost;

            return (
              <View key={outfit.id} style={styles.itemCard}>
                <View style={styles.outfitRow}>
                  <View style={styles.itemMeta}>
                    <Text style={styles.itemTitle}>{outfit.name}</Text>
                    <Text style={styles.itemCurrent}>{outfit.description}</Text>
                  </View>
                  <TactileButton
                    label={
                      equipped
                        ? 'Wearing'
                        : owned
                          ? 'Wear'
                          : `${outfit.cost} 🌰`
                    }
                    variant={
                      equipped
                        ? 'outline'
                        : owned
                          ? 'teal'
                          : canAfford
                            ? 'amber'
                            : 'outline'
                    }
                    size="sm"
                    disabled={equipped}
                    onPress={() => handleOutfit(outfit.id, outfit.name)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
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
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    flexWrap: 'wrap',
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.amberSoft,
    borderWidth: 1.5,
    borderColor: '#F2CFAF',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  acornEmoji: {
    fontSize: 15,
  },
  balanceValue: {
    ...typography.h3,
    color: colors.amberLip,
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.emeraldSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexShrink: 1,
  },
  toastText: {
    ...typography.caption,
    color: colors.emeraldLip,
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardMuted,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.lg,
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
  catalogList: {
    gap: spacing.md,
  },
  itemCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemEmoji: {
    fontSize: 28,
  },
  itemMeta: {
    flex: 1,
  },
  itemTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  itemCurrent: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemNextDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  boldName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  maxBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.emeraldSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    alignSelf: 'flex-start',
  },
  maxText: {
    ...typography.caption,
    color: colors.emeraldLip,
    fontWeight: '700',
  },
  outfitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});
