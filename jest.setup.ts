jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Patch LogBox on jest-expo's react-native mock so module-level
// LogBox.ignoreLogs() calls in lib/notifications.ts are no-ops under test.
{
  const rn = jest.requireMock('react-native') as { LogBox?: Record<string, unknown> };
  if (rn.LogBox) {
    rn.LogBox.ignoreLogs = jest.fn();
    rn.LogBox.ignoreAllLogs = jest.fn();
  }
}

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
}));
