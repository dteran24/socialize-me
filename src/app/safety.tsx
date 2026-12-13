import { useRouter } from 'expo-router';
import {
  ExternalLink,
  HeartHandshake,
  MessageSquare,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

interface ResourceItem {
  title: string;
  subtitle: string;
  actionLabel: string;
  url: string;
  icon: React.ReactNode;
}

const RESOURCES: ResourceItem[] = [
  {
    title: '988 Suicide & Crisis Lifeline (US & Canada)',
    subtitle: 'Free, confidential 24/7 support by call or text.',
    actionLabel: 'Call or Text 988',
    url: 'tel:988',
    icon: <Phone size={20} color={colors.terracotta} />,
  },
  {
    title: 'Crisis Text Line',
    subtitle: 'Text HOME to 741741 to connect with a trained crisis counselor (24/7, free).',
    actionLabel: 'Text 741741',
    url: 'sms:741741',
    icon: <MessageSquare size={20} color={colors.tealBlue} />,
  },
  {
    title: 'Find A Helpline (International)',
    subtitle: 'Free, confidential crisis and mental health helplines worldwide.',
    actionLabel: 'Open findahelpline.com',
    url: 'https://findahelpline.com/',
    icon: <HeartHandshake size={20} color={colors.emerald} />,
  },
  {
    title: 'ADAA Therapist Directory',
    subtitle: 'Anxiety & Depression Association of America directory of licensed CBT clinicians.',
    actionLabel: 'Open adaa.org',
    url: 'https://adaa.org/find-help',
    icon: <ExternalLink size={20} color={colors.lavender} />,
  },
];

export default function SafetyResourcesScreen() {
  const router = useRouter();

  const handleOpen = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      // Ignore if platform cannot open tel/sms scheme (e.g. desktop Web)
    }
  };

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>Safety & Support</Text>
          <Text style={styles.subtitle}>
            Free, confidential help is always available
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityLabel="Close"
        >
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.disclaimerCard}>
        <View style={styles.disclaimerHeader}>
          <ShieldCheck size={20} color={colors.tealBlue} />
          <Text style={styles.disclaimerTitle}>Educational Self-Help Note</Text>
        </View>
        <Text style={styles.disclaimerText}>
          Socialize Me is an educational self-help companion inspired by
          evidence-based CBT protocols (NICE CG159, Clark & Wells, Craske et
          al.). It does not provide medical advice, clinical diagnosis, or
          emergency care. If you are in crisis or feeling overwhelmed, please
          reach out to a human who can support you right now.
        </Text>
      </View>

      <View style={styles.list}>
        {RESOURCES.map((item) => (
          <View key={item.title} style={styles.card}>
            <View style={styles.resourceRow}>
              <View style={styles.iconBox}>{item.icon}</View>
              <View style={styles.flexOne}>
                <Text style={styles.resTitle}>{item.title}</Text>
                <Text style={styles.resSub}>{item.subtitle}</Text>
              </View>
            </View>
            <TactileButton
              label={item.actionLabel}
              variant="outline"
              size="sm"
              fullWidth
              onPress={() => void handleOpen(item.url)}
              style={{ marginTop: spacing.md }}
            />
          </View>
        ))}
      </View>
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
  flexOne: { flex: 1 },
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
  disclaimerCard: {
    backgroundColor: colors.tealBlueSoft,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#C6DFEC',
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  disclaimerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  disclaimerText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  resSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 3,
  },
});
