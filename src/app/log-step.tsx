import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

export default function LogStepStubScreen() {
  const router = useRouter();

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>Log a Brave Step</Text>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityLabel="Close"
        >
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <PipMascot
          mood="encouraging"
          size={124}
          speech="Step 6 builds the full Quick Log & Guided Brave Step logger (with Fear vs. Reality SUDS, Safety Shields, and Acorn rewards)!"
        />
        <TactileButton
          label="Back to Pip’s Den"
          variant="emerald"
          fullWidth
          onPress={() => router.back()}
          style={styles.btn}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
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
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.card,
  },
  btn: {
    marginTop: spacing.lg,
  },
});
