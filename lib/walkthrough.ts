// Architecture note:
// This file is the single extension point for walkthrough versioning.
// In future, isWalkthroughNeeded() could consult feature-usage analytics
// (e.g. "user has never opened Quran tab") to return true for specific steps
// even after the current version is completed — without breaking the simple
// version-gate contract. Feature-flag or A/B-test driven onboarding can also
// be layered here by introducing a step-level completion map alongside the
// version number.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';

export const STORAGE_KEY = 'walkthrough_completed_version';
export const WALKTHROUGH_VERSION = 1;

export async function isWalkthroughNeeded(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return true;
    const stored = Number(raw);
    if (!Number.isFinite(stored)) return true;
    return stored < WALKTHROUGH_VERSION;
  } catch (e) {
    logError('Walkthrough:isNeeded', e);
    return true;
  }
}

export async function markWalkthroughCompleted(): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, String(WALKTHROUGH_VERSION));
  } catch (e) {
    logError('Walkthrough:markCompleted', e);
  }
}

export async function resetWalkthrough(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    logError('Walkthrough:reset', e);
  }
}
