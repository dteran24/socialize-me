import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

export async function triggerLightHaptic(): Promise<void> {
  if (!isNative) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore on unsupported devices/simulators
  }
}

export async function triggerMediumHaptic(): Promise<void> {
  if (!isNative) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Ignore on unsupported devices/simulators
  }
}

export async function triggerSelectionHaptic(): Promise<void> {
  if (!isNative) return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore on unsupported devices/simulators
  }
}

export async function triggerSuccessHaptic(): Promise<void> {
  if (!isNative) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore on unsupported devices/simulators
  }
}

export async function triggerWarningHaptic(): Promise<void> {
  if (!isNative) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // Ignore on unsupported devices/simulators
  }
}
