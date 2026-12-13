import { useRouter } from 'expo-router';
import {
  Brain,
  ChevronRight,
  RefreshCw,
  Wind,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

export default function ToolkitHubScreen() {
  const router = useRouter();
  const resetCount = useAppStore((s) => s.resetCount);
  const reframeEntries = useAppStore((s) => s.reframeEntries);
  const ruminationEntries = useAppStore((s) => s.ruminationEntries);

  const tools = [
    {
      id: 'reset',
      route: '/toolkit/reset' as const,
      title: '60-Second Calm & Outward Reset',
      subtitle: 'Box breathing + 3-2-1 outward attention shift before or during a moment.',
      meta: `${resetCount} completed · +10 🌰`,
      accent: colors.tealBlue,
      soft: colors.tealBlueSoft,
      icon: <Wind size={24} color={colors.tealBlue} />,
    },
    {
      id: 'reframer',
      route: '/toolkit/reframer' as const,
      title: 'Quick Thought Reframer',
      subtitle: 'Spot mind-reading or spotlight traps and build a balanced, realistic thought.',
      meta: `${reframeEntries.length} saved · +12 🌰`,
      accent: colors.lavender,
      soft: colors.lavenderSoft,
      icon: <Brain size={24} color={colors.lavender} />,
    },
    {
      id: 'rumination',
      route: '/toolkit/rumination' as const,
      title: '2-Minute Rumination Breaker',
      subtitle: 'Stop replaying a conversation afterward with friend-level perspective & release.',
      meta: `${ruminationEntries.length} loops closed · +12 🌰`,
      accent: colors.amber,
      soft: colors.amberSoft,
      icon: <RefreshCw size={24} color={colors.amber} />,
    },
  ];

  return (
    <ScreenShell>
      <Text style={styles.title}>Offline CBT Toolkit</Text>
      <Text style={styles.subtitle}>
        Fast, science-backed resets — works 100% offline whenever nerves spike.
      </Text>

      <View style={styles.toolsStack}>
        {tools.map((tool) => (
          <Pressable
            key={tool.id}
            onPress={() => router.push(tool.route)}
            style={styles.toolCard}
          >
            <View style={[styles.iconBox, { backgroundColor: tool.soft }]}>
              {tool.icon}
            </View>
            <View style={styles.toolBody}>
              <Text style={styles.toolTitle}>{tool.title}</Text>
              <Text style={styles.toolSub}>{tool.subtitle}</Text>
              <Text style={[styles.toolMeta, { color: tool.accent }]}>
                {tool.meta}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>

      <View style={styles.tipCard}>
        <PipMascot
          mood="calm"
          size={86}
          speech="Every toolkit reset also fills +20% of my Courage Glow and earns Acorns for our den!"
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  toolsStack: {
    gap: spacing.md,
  },
  toolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolBody: {
    flex: 1,
  },
  toolTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  toolSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 3,
  },
  toolMeta: {
    ...typography.caption,
    fontWeight: '700',
    marginTop: 6,
  },
  tipCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.card,
  },
});
