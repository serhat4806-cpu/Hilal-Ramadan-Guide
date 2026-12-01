const { withAndroidManifest } = require('expo/config-plugins');

const NOTIFICATION_SERVICE_PATTERNS = [
  'expo.modules.notifications',
  'expo.modules.taskManager',
  'NotificationService',
  'TaskService',
  'BackgroundFetchService',
];

function addForegroundServiceType(androidManifest) {
  const application = androidManifest.manifest.application?.[0];
  if (!application) return androidManifest;

  const services = application.service || [];
  for (const service of services) {
    const serviceName = service.$?.['android:name'] || '';
    const isNotificationRelated = NOTIFICATION_SERVICE_PATTERNS.some(
      (pattern) => serviceName.includes(pattern)
    );

    if (isNotificationRelated && !service.$['android:foregroundServiceType']) {
      service.$['android:foregroundServiceType'] = 'shortService';
    }
  }

  return androidManifest;
}

const withAndroidForegroundService = (config) => {
  return withAndroidManifest(config, (config) => {
    config.modResults = addForegroundServiceType(config.modResults);
    return config;
  });
};

module.exports = withAndroidForegroundService;
