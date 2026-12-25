import { Lock, MapPin } from 'lucide-react-native';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { TactileButton } from '@/components/TactileButton';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

interface LocationDisclosureModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onDismiss?: () => void;
}

export function LocationDisclosureModal({
  visible,
  onAccept,
  onDecline,
  onDismiss,
}: LocationDisclosureModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss ?? onDecline}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <MapPin size={26} color={colors.emerald} />
          </View>

          <Text style={styles.title}>Smart Location Reminders</Text>
          <Text style={styles.body}>
            Socialize Me uses your location in the background — even when the
            app is closed — to recognize Home automatically and send reminders
            only when they help:
          </Text>

          <View style={styles.bulletList}>
            <Text style={styles.bullet}>
              • Stay quiet while you are relaxing at home
            </Text>
            <Text style={styles.bullet}>
              • Gently check in every 5 days if you stay indoors
            </Text>
            <Text style={styles.bullet}>
              • Suggest a quick Fear Ladder step when you head out
            </Text>
          </View>

          <View style={styles.privacyRow}>
            <Lock size={15} color={colors.tealBlue} />
            <Text style={styles.privacyText}>
              100% private: your location stays on this device and is never sent
              to a server.
            </Text>
          </View>

          <View style={styles.actions}>
            <TactileButton
              label="Continue"
              variant="emerald"
              fullWidth
              onPress={onAccept}
            />
            <TactileButton
              label="Use Daily Reminder Instead"
              variant="ghost"
              size="sm"
              fullWidth
              onPress={onDecline}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  bulletList: {
    backgroundColor: colors.canvas,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  bullet: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.tealBlueSoft,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  privacyText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
